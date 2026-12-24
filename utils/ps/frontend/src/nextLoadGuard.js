/** Early fallback for failed Next.js scripts and stylesheets. */
export const LOAD_ERROR_PATH = "/load-error.html";

const LOAD_ERROR_STORAGE_KEY = "__nextLoadError";
const MAX_ERROR_PAYLOAD_LENGTH = 60_000;
const MAX_ERROR_TEXT_LENGTH = 10_000;
const SENTRY_DSN = process.env.SENTRY_DSN || "https://abe624ec9c6ce09199583046a99d39df@sentry.mon-01.digital-lab.ru/19";
const CHUNK_ERROR_RE =
  /ChunkLoadError|Failed to load chunk|Loading chunk [\d]+ failed|Loading CSS chunk|Failed to fetch dynamically imported module|\/_next\//i;
const sentryUrl = new URL(SENTRY_DSN);
const SENTRY_STORE_URL = `${sentryUrl.protocol}//${sentryUrl.host}/api${sentryUrl.pathname}/store/?sentry_key=${sentryUrl.username}&sentry_version=7`;

export function isChunkLoadError(error) {
  if (error == null) return false;
  const text = [error?.name, error?.message, error?.stack, typeof error === "string" ? error : ""].join(" ");
  return error?.name === "ChunkLoadError" || CHUNK_ERROR_RE.test(text);
}

export function isLoadErrorEvent(event, originalException) {
  if (isChunkLoadError(originalException) || event?.request?.url?.includes("/_next/")) return true;

  return event?.exception?.values?.some(value =>
    isChunkLoadError({
      name: value.type,
      message: value.value,
      stack: value.stacktrace?.frames?.map(frame => frame.filename).join(" "),
    }),
  );
}

function toSafeText(value, fallback = "") {
  try {
    const text = String(value ?? fallback);
    return text.length > MAX_ERROR_TEXT_LENGTH ? `${text.slice(0, MAX_ERROR_TEXT_LENGTH)} [Truncated]` : text;
  } catch {
    return fallback;
  }
}

function readProperty(value, key) {
  try {
    return value?.[key];
  } catch {
    return undefined;
  }
}

function toSafeValue(value, depth = 0, parents = []) {
  if (value == null || typeof value === "boolean") return value;
  if (typeof value === "string") return toSafeText(value);
  if (typeof value === "number") return Number.isFinite(value) ? value : String(value);
  if (["bigint", "function", "symbol"].includes(typeof value)) return toSafeText(value);
  if (depth >= 4) return toSafeText(value);
  if (parents.includes(value)) return "[Circular]";

  const nextParents = [...parents, value];
  if (Array.isArray(value)) return value.slice(0, 50).map(item => toSafeValue(item, depth + 1, nextParents));

  const result = {};
  try {
    Object.keys(value)
      .slice(0, 50)
      .forEach(key => {
        try {
          result[key] = toSafeValue(value[key], depth + 1, nextParents);
        } catch (error) {
          result[key] = `[Unreadable: ${error?.message || error}]`;
        }
      });
  } catch (error) {
    return `[Unreadable: ${error?.message || error}]`;
  }
  return result;
}

function getLoadErrorDetails(error) {
  const name = readProperty(error, "name") || (typeof error === "string" ? "LoadError" : "UnknownError");
  const message = readProperty(error, "message") || (typeof error === "string" ? error : "Unknown load error");
  const stack = readProperty(error, "stack");
  const details = {
    name: toSafeText(name, "UnknownError"),
    message: toSafeText(message, "Unknown load error"),
    stack: stack ? toSafeText(stack) : null,
    code: toSafeValue(readProperty(error, "code")),
    type: toSafeValue(readProperty(error, "type")),
    request: toSafeValue(readProperty(error, "request")),
    status: toSafeValue(readProperty(error, "status")),
    statusText: toSafeValue(readProperty(error, "statusText")),
    digest: toSafeValue(readProperty(error, "digest")),
    properties: toSafeValue(error),
    source: typeof window !== "undefined" ? window.location.href : null,
    timestamp: new Date().toISOString(),
  };

  const cause = readProperty(error, "cause");
  if (cause) {
    details.cause = {
      name: toSafeText(readProperty(cause, "name")) || null,
      message: toSafeText(readProperty(cause, "message") || cause),
      stack: toSafeText(readProperty(cause, "stack")) || null,
      properties: toSafeValue(cause),
    };
  }

  try {
    if (JSON.stringify(details).length <= MAX_ERROR_PAYLOAD_LENGTH) return details;
  } catch {}

  return {...details, stack: details.stack?.slice(0, 4_000), properties: "[Truncated: payload too large]"};
}

function persistLoadError(details) {
  try {
    window.sessionStorage.setItem(LOAD_ERROR_STORAGE_KEY, JSON.stringify(details));
  } catch {}
}

function isLocalhost() {
  return ["localhost", "127.0.0.1", "::1"].includes(window.location.hostname);
}

function sendLoadError(details) {
  const body = JSON.stringify({
    message: "Redirected to load error page",
    level: "warning",
    tags: {channel: "warning", source: "next-load-guard"},
    extra: {error: details},
  });

  console.error("[load-error]", details);

  const sent =
    typeof navigator !== "undefined" &&
    navigator.sendBeacon?.(SENTRY_STORE_URL, new Blob([body], {type: "application/json"}));

  if (!sent)
    fetch(SENTRY_STORE_URL, {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body,
      keepalive: true,
    }).catch(() => {});
}

export function reportLoadError(error) {
  if (typeof window === "undefined") return;

  if (isLocalhost()) {
    console.error("[load-error]", error);
    return;
  }

  if (typeof window.__reportLoadError === "function") {
    window.__reportLoadError(error);
    return;
  }

  let details;
  try {
    details = getLoadErrorDetails(error);
  } catch (detailsError) {
    details = {
      name: "LoadErrorSerializationError",
      message: "Failed to serialize the original load error",
      serializationError: toSafeText(detailsError),
      timestamp: new Date().toISOString(),
    };
  }
  const returnTo = encodeURIComponent(`${window.location.pathname}${window.location.search}`);

  try {
    persistLoadError(details);
    sendLoadError(details);
  } finally {
    window.location.replace(`${LOAD_ERROR_PATH}?returnTo=${returnTo}`);
  }
}

/** Shows the static fallback when a caught dynamic import failed. */
export function reportNextLoadError(error) {
  if (!isChunkLoadError(error)) return;
  reportLoadError(error);
}

function createNextLoadGuardInlineScript(fallbackPath, skipLocalhost) {
  const inlineFallbackPath = JSON.stringify(fallbackPath).replace(/</g, "\\u003c");
  const inlineSentryUrl = JSON.stringify(SENTRY_STORE_URL).replace(/</g, "\\u003c");

  return `(function(){
    if(window.__NEXT_LOAD_GUARD__||(${JSON.stringify(skipLocalhost)}&&["localhost","127.0.0.1","::1"].indexOf(location.hostname)!==-1))return;
    window.__NEXT_LOAD_GUARD__=true;
    var fallback=${inlineFallbackPath};
    var sentryUrl=${inlineSentryUrl};
    var storageKey=${JSON.stringify(LOAD_ERROR_STORAGE_KEY)};
    var maxPayload=${MAX_ERROR_PAYLOAD_LENGTH};
    var maxText=${MAX_ERROR_TEXT_LENGTH};
    var done=false;
    function isNextUrl(value){return typeof value==="string"&&value.indexOf("/_next/")!==-1;}
    function text(value,fallback){try{var result=String(value==null?(fallback||""):value);return result.length>maxText?result.slice(0,maxText)+" [Truncated]":result;}catch(error){return fallback||"";}}
    function read(value,key){try{return value&&value[key];}catch(error){return undefined;}}
    function isChunk(value){
      var name=read(value,"name");var content=text(name)+" "+text(read(value,"message"),text(value))+" "+text(read(value,"stack"));
      return name==="ChunkLoadError"||new RegExp("ChunkLoadError|Failed to load chunk|Loading chunk|Loading CSS chunk|Failed to fetch dynamically imported module|/_next/","i").test(content)||isNextUrl(content);
    }
    function safe(value,depth,parents){
      if(value===null||value===undefined||typeof value==="boolean")return value==null?null:value;
      if(typeof value==="string")return text(value);
      if(typeof value==="number")return isFinite(value)?value:text(value);
      if(typeof value==="bigint"||typeof value==="function"||typeof value==="symbol")return text(value);
      if(depth>=4)return text(value);
      if(parents.indexOf(value)!==-1)return "[Circular]";
      var next=parents.concat([value]);
      if(Array.isArray(value))return value.slice(0,50).map(function(item){return safe(item,depth+1,next);});
      var result={};
      try{Object.keys(value).slice(0,50).forEach(function(key){try{result[key]=safe(value[key],depth+1,next);}catch(error){result[key]="[Unreadable: "+((error&&error.message)||error)+"]";}});}catch(error){return "[Unreadable: "+((error&&error.message)||error)+"]";}
      return result;
    }
    function getDetails(value,resource){
      var name=read(value,"name")||(typeof value==="string"?"LoadError":"UnknownError");
      var message=read(value,"message")||(typeof value==="string"?value:"Unknown load error");
      var stack=read(value,"stack");
      var details={
        name:text(name,"UnknownError"),
        message:text(message,"Unknown load error"),
        stack:stack?text(stack):null,
        code:safe(read(value,"code"),0,[]),
        type:safe(read(value,"type"),0,[]),
        request:safe(read(value,"request"),0,[]),
        status:safe(read(value,"status"),0,[]),
        statusText:safe(read(value,"statusText"),0,[]),
        digest:safe(read(value,"digest"),0,[]),
        properties:safe(value,0,[]),
        resource:resource||null,
        source:location.href,
        timestamp:new Date().toISOString()
      };
      var cause=read(value,"cause");
      if(cause)details.cause={name:text(read(cause,"name"))||null,message:text(read(cause,"message")||cause),stack:text(read(cause,"stack"))||null,properties:safe(cause,0,[])};
      return details;
    }
    function normalize(value,resource){try{return getDetails(value,resource);}catch(error){return{name:"LoadErrorSerializationError",message:"Failed to serialize the original load error",serializationError:text(error),resource:resource||null,source:location.href,timestamp:new Date().toISOString()};}}
    function compact(details){
      try{var serialized=JSON.stringify(details);if(serialized.length<=maxPayload)return{details:details,serialized:serialized};}catch(error){}
      var compactDetails={name:details.name||"LoadError",message:text(details.message,"Unknown load error"),stack:details.stack?text(details.stack).slice(0,4000):null,resource:details.resource||null,source:details.source||location.href,timestamp:details.timestamp||new Date().toISOString(),properties:"[Truncated: payload too large]"};
      return{details:compactDetails,serialized:JSON.stringify(compactDetails)};
    }
    function inspectResource(url){
      var controller=new AbortController();
      var timeout=setTimeout(function(){controller.abort();},3000);
      return fetch(url,{cache:"no-store",signal:controller.signal}).then(function(response){
        return response.text().then(function(text){return url+" | HTTP "+response.status+" "+response.statusText+(text?" | "+text.slice(0,500):"");});
      }).catch(function(error){return url+" | request failed: "+((error&&error.message)||error);}).then(function(result){clearTimeout(timeout);return result;});
    }
    function finish(details){
      var payload=compact(details);details=payload.details;
      try{sessionStorage.setItem(storageKey,payload.serialized);}catch(error){}
      console.error("[load-error]",details);
      var query="returnTo="+encodeURIComponent(location.pathname+location.search);
      try{
        var body=JSON.stringify({message:"Redirected to load error page",level:"warning",tags:{channel:"warning",source:"next-load-guard"},extra:{error:details}});
        var sent=navigator.sendBeacon&&navigator.sendBeacon(sentryUrl,new Blob([body],{type:"application/json"}));
        if(!sent)fetch(sentryUrl,{method:"POST",headers:{"Content-Type":"application/json"},body:body,keepalive:true}).catch(function(){});
      }finally{
        location.replace(fallback+(fallback.indexOf("?")>=0?"&":"?")+query);
      }
    }
    function report(value,resource){
      if(done)return;
      done=true;
      if(resource&&isNextUrl(resource)){
        try{
          inspectResource(resource).then(function(request){var details=normalize(value,resource);details.requestInspection=request;finish(details);}).catch(function(error){var details=normalize(value,resource);details.inspectionError=safe(error,0,[]);finish(details);});
        }catch(error){
          var details=normalize(value,resource);details.inspectionError=safe(error,0,[]);finish(details);
        }
      }else{
        finish(normalize(value,resource));
      }
    }
    function attach(element){
      if(!element||element.__nextLoadGuard||!isNextUrl(element.href))return;
      element.__nextLoadGuard=true;
      element.addEventListener("error",function(){report({name:"ResourceLoadError",message:"Failed to load "+element.href},element.href);});
    }
    Array.prototype.forEach.call(document.querySelectorAll("link[href]"),attach);
    new MutationObserver(function(records){records.forEach(function(record){Array.prototype.forEach.call(record.addedNodes,function(node){if(node.nodeType!==1)return;attach(node);if(node.querySelectorAll)Array.prototype.forEach.call(node.querySelectorAll("link[href]"),attach);});});}).observe(document.documentElement,{childList:true,subtree:true});
    window.__reportLoadError=report;
    window.addEventListener("error",function(event){var target=event.target;var resource=(target&&(target.src||target.href))||event.filename||"";if(isNextUrl(resource)||isChunk(event.error))report(event.error||{name:"ResourceLoadError",message:"Failed to load "+resource},resource);},true);
    window.addEventListener("unhandledrejection",function(event){if(isChunk(event.reason))report(event.reason);});
  })();`;
}

/** Inline listener for _document, executed before NextScript. */
export function getNextLoadGuardInlineScript(fallbackPath = LOAD_ERROR_PATH) {
  return createNextLoadGuardInlineScript(fallbackPath, true);
}

/** Early guard for _document, before the error-reporting SDK is available. */
export function getNextLoadGuardWarningInlineScript(fallbackPath = LOAD_ERROR_PATH) {
  return createNextLoadGuardInlineScript(fallbackPath, true);
}
