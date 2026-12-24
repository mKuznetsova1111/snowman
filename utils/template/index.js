const inquirer = require("inquirer").default || require("inquirer");
const fs = require("fs").promises;
const path = require("path");
const generate = require("./generate");
const _ = require("lodash");

/** inquirer v8-: list; v9+/v13: select */
const CHOICE_PROMPT_TYPE = (() => {
  try {
    const prompts = inquirer.createPromptModule?.().prompts || inquirer.prompts || {};
    if (prompts.select) return "select";
    if (prompts.list) return "list";
  } catch {
    /* ignore */
  }
  return "list";
})();

function normalizeInquirers(questions) {
  return questions.map(q => {
    if (q.type === "select" || q.type === "list") {
      return {...q, type: CHOICE_PROMPT_TYPE};
    }
    return q;
  });
}

const getArgv = () => {
  const [cmd, cwd, ...props] = process.argv;
  return {
    cmd,
    cwd,
    ...props.reduce((res, itm) => {
      const [key, ...value] = itm.split("=");
      const k = key.replace(/^-+/g, "");
      const v = value.join("=");
      res[k] = v;
      res[_.upperFirst(_.camelCase(k))] = v;
      return res;
    }, {}),
  };
};
const argv = getArgv();
const type = argv.type || "component";

const DATA = {
  page: {
    inquirers: [
      {
        type: "input",
        name: "name",
        message: "Название страницы",
        default: "",
      },
    ],
    dir: "pages",
  },
  component: {
    dir: "components",
    inquirers: [
      {
        type: "input",
        name: "name",
        message: "Название компонента",
        default: "",
      },
      {
        type: "select",
        name: "componentType",
        message: "Тип компонента",
        choices: [
          {
            name: "Класс",
            value: "class",
          },
          {
            name: "Функция",
            value: "function",
          },
        ],
        default: res => (/^[A-Z]/.test(res.name) ? "class" : "function"),
      },
    ],
  },
  provider: {
    dir: "providers",
    inquirers: [
      {
        type: "input",
        name: "name",
        message: "Название проводника",
        default: "",
      },
    ],
  },
  game: {
    dir: null,
    inquirers: [
      {
        type: "input",
        name: "name",
        message: "Название игры",
        default: "",
        validate: value => {
          if (!value || !value.trim()) return "Укажите имя, например: pinball";
          return true;
        },
      },
      {
        type: "select",
        name: "engine",
        message: "Движок",
        choices: [
          {name: "Three.js", value: "threejs"},
          {name: "PixiJS", value: "pixi"},
        ],
        default: "threejs",
      },
      {
        type: "select",
        name: "architecture",
        message: "Архитектура",
        choices: [
          {name: "ECS (systems + components)", value: "ecs"},
          {name: "Controllers (без ECS)", value: "controllers"},
        ],
        default: "ecs",
      },
    ],
  },
}[type];

async function main() {
  if (!DATA) {
    console.error(`Unknown type: ${type}`);
    process.exit(1);
  }

  const answers = await doInquirer();
  const data = {...pickKnownArgv(), ...answers, type};
  if (type === "game") validateGameOptions(data);
  const info = await generate(data);

  if (type === "game") {
    await prepareGameOutput(data);
    await Promise.all(info.filter(Boolean).map(({name, content}) => write(path.resolve(process.cwd(), name), content)));
    await compileJson();
    const className = _.camelCase(data.name);
    console.log(`\nGame created (${data.engine}, ${data.architecture}):`);
    console.log(`  controllers/games/${data.engine}/${className}/`);
    console.log(`  pages/games/${className}/index.js`);
    console.log(`\nJson: controllers/games/${className}/constants/json/`);
    return;
  }

  const saveTo = path.resolve(process.cwd(), DATA.dir);
  info.map(({name, content}) => write(path.resolve(saveTo, name), content));
}

function compileJson() {
  const file = path.resolve(process.cwd(), "constants/json/settings.js");
  delete require.cache[require.resolve(file)];
  require(file);
}

function pickKnownArgv() {
  const out = {};
  if (argv.name) out.name = argv.name;
  if (argv.engine) out.engine = argv.engine;
  if (argv.pixi !== undefined) out.engine = "pixi";
  if (argv.threejs !== undefined) out.engine = "threejs";
  if (argv.architecture) out.architecture = argv.architecture;
  if (argv.ecs !== undefined) out.architecture = "ecs";
  if (argv.controllers !== undefined) out.architecture = "controllers";
  if (argv.isGameTemplateProject !== undefined)
    out.isGameTemplateProject = String(argv.isGameTemplateProject) === "true";
  if (argv.force !== undefined && argv.force !== "false") out.force = true;
  if (argv.componentType) out.componentType = argv.componentType;
  return out;
}

function validateGameOptions({name, engine, architecture}) {
  if (!name?.trim()) throw new Error("Game name is required.");
  if (!["pixi", "threejs"].includes(engine)) throw new Error(`Unknown game engine: ${engine}`);
  if (!["ecs", "controllers"].includes(architecture)) throw new Error(`Unknown game architecture: ${architecture}`);
}

async function prepareGameOutput({name, engine, force}) {
  const className = _.camelCase(name);
  const outputs = [
    path.resolve(process.cwd(), "controllers/games", engine, className),
    path.resolve(process.cwd(), "pages/games", className),
    path.resolve(process.cwd(), "components", `${className}Wrapper`),
  ];
  const exists = await Promise.all(
    outputs.map(path =>
      fs
        .access(path)
        .then(() => true)
        .catch(() => false),
    ),
  );

  if (!exists.some(Boolean)) return;
  if (!force) {
    const {confirm} = await inquirer.prompt(
      normalizeInquirers([
        {
          type: "confirm",
          name: "confirm",
          message: `Game \"${className}\" already exists. Overwrite generated files?`,
          default: false,
        },
      ]),
    );
    if (!confirm) {
      console.log("Aborted.");
      process.exit(0);
    }
  }

  const variants = [
    {engine: "pixi", architecture: "ecs"},
    {engine: "pixi", architecture: "controllers"},
    {engine: "threejs", architecture: "ecs"},
    {engine: "threejs", architecture: "controllers"},
  ];
  const files = await Promise.all(variants.map(variant => generate({type: "game", name, ...variant})));
  await Promise.all(
    files.flat().map(({name}) =>
      fs.unlink(path.resolve(process.cwd(), name)).catch(error => {
        if (error.code !== "ENOENT") throw error;
      }),
    ),
  );
}

function doInquirer() {
  const fromArgv = pickKnownArgv();
  const remaining = DATA.inquirers.filter(q => fromArgv[q.name] == null);
  if (!remaining.length) return Promise.resolve(fromArgv);
  return inquirer.prompt(normalizeInquirers(remaining)).then(answers => ({...fromArgv, ...answers}));
}

async function write(name, content) {
  await fs.mkdir(path.dirname(name), {recursive: true});
  await fs.writeFile(name, content);
  console.log("  +", path.relative(process.cwd(), name));
}

main();
