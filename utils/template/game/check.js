const generate = require("../generate");
const path = require("path");
const fs = require("fs").promises;
const _ = require("lodash");

const variants = [
  {name: "templatePixiEcs", engine: "pixi", architecture: "ecs"},
  {name: "templatePixiController", engine: "pixi", architecture: "controllers"},
  {name: "templateThreeEcs", engine: "threejs", architecture: "ecs"},
  {name: "templateThreeController", engine: "threejs", architecture: "controllers"},
];

const sharedRelativePaths = [
  "preload/ui/GamePreloader.js",
  "preload/ui/GamePreloader.module.scss",
];

async function main() {
  const byVariant = [];

  for (const variant of variants) {
    const files = await generate({type: "game", isGameTemplateProject: true, ...variant});
    const find = rel => files.find(file => file.name.replace(/\\/g, "/").endsWith(rel));
    const view = find(`ui/${_.upperFirst(_.camelCase(variant.name))}View.js`);

    if (!view) throw new Error(`Missing view for ${variant.engine}/${variant.architecture}`);
    if (!find("preload/src/preloadConfig.js")) {
      throw new Error(`Missing preload config for ${variant.engine}/${variant.architecture}`);
    }
    if (!view.content.includes("useBaseGame")) {
      throw new Error(`View must use useBaseGame for ${variant.engine}/${variant.architecture}`);
    }
    if (!view.content.includes("GameMachine.name")) {
      throw new Error(`View must use GameMachine.name for ${variant.engine}/${variant.architecture}`);
    }
    if (!view.content.includes("LOADING_KEY") || !view.content.includes(":loading")) {
      throw new Error(`View must use LOADING_KEY = \`${GameMachine.name}:loading\` for ${variant.engine}/${variant.architecture}`);
    }
    if (!view.content.includes("{loaded &&")) {
      throw new Error(`View must mount Scene only after loaded for ${variant.engine}/${variant.architecture}`);
    }

    const preload = find("preload/src/preloadConfig.js");
    if (!preload?.content.includes("scenesManager.add(GameMachine.name")) {
      throw new Error(`preload must scenesManager.add(GameMachine.name, …) for ${variant.engine}/${variant.architecture}`);
    }
    if (!preload?.content.includes("addStatePromise")) {
      throw new Error(`preload must wait addStatePromise(preloadState) for ${variant.engine}/${variant.architecture}`);
    }
    if (!preload?.content.includes("preloadState")) {
      throw new Error(`preload must reference preloadState for ${variant.engine}/${variant.architecture}`);
    }

    validateExampleSpawn(files, variant);
    await removeObsoleteFiles(files);
    await writeFiles(files);
    byVariant.push({variant, files});
  }

  assertSharedFilesIdentical(byVariant);
  console.log("Шаблоны игр успешно сгенерированы. Все проверки пройдены.");
}

async function removeObsoleteFiles(files) {
  const controller = files.find(file => file.name.replace(/\\/g, "/").endsWith("src/Controller.js"));
  if (!controller) return;

  await fs.unlink(path.resolve(path.dirname(controller.name), "utils/animateExample.js")).catch(error => {
    if (error.code !== "ENOENT") throw error;
  });
}

function validateExampleSpawn(files, variant) {
  const find = rel => files.find(file => file.name.replace(/\\/g, "/").endsWith(rel));
  const controller = find("src/Controller.js");
  const spawnHandler = find(
    variant.architecture === "ecs" ? "src/systems/SpawnSystem.js" : "src/controllers/SpawnController.js"
  );
  const animation = find("src/tweens/animateExample.js");

  if (!controller?.content.includes("Events.Spawn.spawn") || !controller.content.includes("animateExample(data.result)")) {
    throw new Error(`Example must spawn and animate data.result for ${variant.engine}/${variant.architecture}`);
  }
  if (/addExample\(\)\s*\{[\s\S]*?new (?:PIXI\.Graphics|THREE\.)/.test(controller.content)) {
    throw new Error(`addExample must not create a view directly for ${variant.engine}/${variant.architecture}`);
  }
  if (!spawnHandler?.content.includes("data.result =")) {
    throw new Error(`Spawn handler must return view through data.result for ${variant.engine}/${variant.architecture}`);
  }
  if (variant.architecture === "ecs" && !spawnHandler.content.includes("this.factory.getItem")) {
    throw new Error(`ECS spawn handler must create the view synchronously for ${variant.engine}/${variant.architecture}`);
  }
  if (variant.architecture === "ecs") {
    const types = find("constants/types.js");
    if (!types?.content.includes("[EXAMPLE]") || !types.content.includes("{Class: View}")) {
      throw new Error(`ECS example must define View for ${variant.engine}/${variant.architecture}`);
    }
  }
  if (!animation?.content.includes("tweensContext.add") || !animation.content.includes("GsapLabel")) {
    throw new Error(`Missing example animation for ${variant.engine}/${variant.architecture}`);
  }
}

async function writeFiles(files) {
  await Promise.all(
    files.map(async ({name, content}) => {
      const outputPath = path.resolve(process.cwd(), name);
      await fs.mkdir(path.dirname(outputPath), {recursive: true});
      await fs.writeFile(outputPath, content);
    })
  );
}

function assertSharedFilesIdentical(byVariant) {
  const [base, ...rest] = byVariant;
  const baseMap = toContentMap(base.files);

  for (const {variant, files} of rest) {
    const map = toContentMap(files);
    for (const rel of sharedRelativePaths) {
      if (baseMap[rel] == null) throw new Error(`Base missing shared file ${rel}`);
      if (map[rel] == null) {
        throw new Error(`Missing shared file ${rel} for ${variant.engine}/${variant.architecture}`);
      }
      if (map[rel] !== baseMap[rel]) {
        throw new Error(
          `Shared file differs: ${rel} (${base.variant.engine}/${base.variant.architecture} vs ${variant.engine}/${variant.architecture})`,
        );
      }
    }
  }
}

function toContentMap(files) {
  const map = {};
  for (const file of files) {
    const normalized = file.name.replace(/\\/g, "/");
    const rel = sharedRelativePaths.find(path => normalized.endsWith(path));
    if (rel) map[rel] = file.content;
  }
  return map;
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
