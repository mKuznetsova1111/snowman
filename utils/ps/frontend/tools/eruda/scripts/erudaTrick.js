export default async function () {
  function logger() {
    return;
    console.log("erudaTrickScript", ...arguments);
  }

  function __erudaToDisplayListenElement(htmlElement) {
    htmlElement.style.pointerEvents = "auto";
    htmlElement.style.zIndex = 1000;

    let holdingDone = false,
      holdingStart,
      pointerId = null,
      timeoutID;
    let clickCount = 0;

    const requiredHoldTime = 3000;
    const requiredClickCount = 20;
    const requiredClickDelay = 1000;

    logger(`__erudaToDisplayListenElement`, htmlElement);

    function reset() {
      clearTimeout(timeoutID);
      holdingDone = false;
      holdingStart = undefined;
      clickCount = 0;
      const capturedPointer = pointerId;
      pointerId = null;
      if (capturedPointer !== null && htmlElement.hasPointerCapture(capturedPointer)) {
        htmlElement.releasePointerCapture(capturedPointer);
      }
    }

    function startHold(event) {
      if (!event.isPrimary || event.button !== 0 || pointerId !== null) return;
      event.stopPropagation();
      event.preventDefault();
      pointerId = event.pointerId;
      htmlElement.setPointerCapture(pointerId);
      holdingStart = performance.now();

      clearTimeout(timeoutID);
      if (holdingDone) return;
      timeoutID = setTimeout(() => {
        if ("vibrate" in navigator) navigator.vibrate(1000);
        logger("hold end");
      }, requiredHoldTime);
    }

    function endHold(event) {
      if (event.pointerId !== pointerId) return;
      clearTimeout(timeoutID);
      event.stopPropagation();
      event.preventDefault();
      pointerId = null;

      if (holdingDone) {
        handleClick();
        return;
      }
      if (performance.now() - holdingStart >= requiredHoldTime) {
        holdingDone = true;
        timeoutID = setTimeout(reset, requiredClickDelay);
      } else {
        reset();
      }
    }

    function cancelHold(event) {
      if (event.pointerId === pointerId) reset();
    }

    function preventClick(event) {
      event.stopPropagation();
      event.preventDefault();
    }

    function removeListeners() {
      reset();
      htmlElement.style.touchAction = previousTouchAction;
      htmlElement.removeEventListener("pointerdown", startHold, true);
      htmlElement.removeEventListener("pointerup", endHold, true);
      htmlElement.removeEventListener("pointercancel", cancelHold, true);
      htmlElement.removeEventListener("lostpointercapture", cancelHold, true);
      htmlElement.removeEventListener("click", preventClick, true);
    }

    function handleClick() {
      clickCount++;

      logger("clicks", clickCount);

      if (clickCount >= requiredClickCount) {
        const erudaBtn = document.querySelector("#eruda");
        if (!erudaBtn) {
          reset();
          return console.warn(`Can't find #eruda button`);
        }
        erudaBtn.style.display = "block";
        removeListeners();
      } else {
        timeoutID = setTimeout(reset, requiredClickDelay);
      }
    }

    const previousTouchAction = htmlElement.style.touchAction;
    htmlElement.style.touchAction = "none";
    htmlElement.addEventListener("pointerdown", startHold, true);
    htmlElement.addEventListener("pointerup", endHold, true);
    htmlElement.addEventListener("pointercancel", cancelHold, true);
    htmlElement.addEventListener("lostpointercapture", cancelHold, true);
    htmlElement.addEventListener("click", preventClick, true);
    removeListeners.reset = reset;

    return removeListeners;
  }

  window.__erudaToDisplayListenElement = __erudaToDisplayListenElement;

  function initEruda() {
    eruda.init({
      tool: ["console", "elements", "network", "resources", "sources", "info", "snippets"],
      console: {
        level: "log",
      },
    });
    const erudaBtn = document.querySelector("#eruda");
    if (!erudaBtn) return console.warn(`Can't find #eruda button`);
    erudaBtn.style.display = "none";
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initEruda, {once: true});
  } else {
    initEruda();
  }
}
