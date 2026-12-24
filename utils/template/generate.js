const _ = require("lodash");
const path = require("path");
const fs = require("fs").promises;
const {glob} = require("glob");

/** Без ES `${}` — иначе lodash съедает template literals в исходниках */
const templateOptions = {
  interpolate: /<%=([\s\S]+?)%>/g,
  evaluate: /<%([\s\S]+?)%>/g,
  escape: /<%-([\s\S]+?)%>/g,
};

function render(source, data) {
  return _.template(source, templateOptions)(data);
}

module.exports = async function templates(options) {
  const {name: componentName, componentType, type = "component"} = options;

  if (type === "game") {
    return generateGame(options);
  }

  const name = path.basename(componentName);
  const dirName = path.resolve(__dirname, type);
  const dir = await getDirList(dirName);

  const ClassName = _.upperFirst(_.camelCase(name));
  const className = ClassName.substr(0, 1).toLowerCase() + ClassName.substr(1);
  const class_name = className.replace(/[A-Z]/g, $0 => `-${$0.toLowerCase()}`);

  const info = {type: componentType, ClassName, className, class_name, "class-name": class_name};

  return Promise.all(
    dir
      .filter(fileName => !fileName.includes(".css"))
      .map(async fileName => {
        try {
          const content = await fs.readFile(path.resolve(dirName, fileName), "utf8");
          const newFileName = fileName.replace(/\{(.+?)\}/g, ($0, $1) => info[$1]);

          return {
            name: path.join(path.dirname(componentName), newFileName),
            content: render(content, info),
          };
        } catch (err) {
          console.error(err);
        }
        return false;
      })
  );
};

async function generateGame({name, engine = "threejs", architecture = "ecs", isGameTemplateProject = false}) {
  const settings = require("./game/settings");
  const templateRoot = path.resolve(__dirname, "game");

  const ClassName = _.upperFirst(_.camelCase(name));
  const className = ClassName.substr(0, 1).toLowerCase() + ClassName.substr(1);
  const class_name = className.replace(/[A-Z]/g, $0 => `-${$0.toLowerCase()}`);

  const info = {
    ClassName,
    className,
    class_name,
    "class-name": class_name,
    engine,
    architecture,
    isGameTemplateProject,
  };

  const resolvePlaceholders = str => str.replace(/\{(.+?)\}/g, ($0, $1) => info[$1] ?? $0);

  const matchWhen = when => {
    if (!when) return true;
    return Object.entries(when).every(([key, value]) => info[key] === value);
  };

  const results = [];

  for (const file of settings.files) {
    if (!matchWhen(file.when)) continue;

    const fromPath = path.resolve(templateRoot, file.from);
    const [outputKey, ...rest] = file.to.split("/");
    const outputBase = render(settings.outputs[outputKey], info);
    const relativeOut = resolvePlaceholders(rest.join("/"));
    const outName = path.join(outputBase, relativeOut);

    try {
      const raw = await fs.readFile(fromPath, "utf8");
      results.push({
        name: outName,
        content: render(raw, info),
      });
    } catch (err) {
      console.error(`Template file missing or unreadable: ${file.from}`, err.message);
    }
  }

  return results;
}

function getDirList(dirName) {
  return glob(`**/*`, {cwd: dirName, nodir: true});
}
