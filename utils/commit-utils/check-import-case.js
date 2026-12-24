/**
 * Проверяет импорты перед commit и завершает работу с ошибкой при проблеме.
 *
 * Для каждого относительного пути и алиасов @/, @PS/, @styles/ находит файл без учёта регистра,
 * затем сравнивает фактический путь из файловой системы с путём, указанным в import.
 * Также запрещает не-ASCII символы в неразрешённых локальных путях, например кириллическую С.
 *
 * Разрешено: @/components/customButton/CustomButton.
 * Запрещено: @/components/CustomButton/CustomButton, @/components/СustomButton/CustomButton.
 */
const {execFileSync} = require("child_process");
const {existsSync, readdirSync, readFileSync, statSync} = require("fs");
const {dirname, extname, join, relative, resolve, sep} = require("path");

const root = resolve(__dirname, "..", "..");
const extensions = [".js", ".jsx", ".ts", ".tsx", ".json"];
const aliases = {
  "@/": root,
  "@PS/": join(root, "utils", "ps"),
  "@styles/": join(root, "styles"),
};
const importPattern =
  /\b(?:import|export)\s+(?:[^"']*?\s+from\s+)?["']([^"']+)["']|\brequire\(\s*["']([^"']+)['"]\s*\)/g;

function getFiles() {
  return execFileSync("git", ["ls-files"], {cwd: root, encoding: "utf8"})
    .split(/\r?\n/)
    .filter(file => extensions.includes(extname(file)));
}

function resolveCaseInsensitive(path) {
  const parts = relative(root, path).split(sep);
  let current = root;

  for (const part of parts) {
    if (!part || part === ".") continue;
    if (!existsSync(current)) return null;

    const actual = readdirSync(current).find(entry => entry.toLowerCase() === part.toLowerCase());
    if (!actual) return null;
    current = join(current, actual);
  }

  return current;
}

function resolveImport(file, source) {
  let target;

  if (source.startsWith(".")) {
    target = resolve(dirname(file), source);
  } else if (source === "@PS") {
    target = join(root, "utils", "ps", "index.js");
  } else {
    const alias = Object.keys(aliases).find(prefix => source.startsWith(prefix));
    if (!alias) return null;
    target = resolve(aliases[alias], source.slice(alias.length));
  }

  const candidates = [target];
  if (!extname(target)) {
    extensions.forEach(extension => candidates.push(`${target}${extension}`));
    extensions.forEach(extension => candidates.push(join(target, `index${extension}`)));
  }

  for (const candidate of candidates) {
    const actual = resolveCaseInsensitive(candidate);
    if (actual && statSync(actual).isFile()) return {actual, expected: candidate};
  }

  return null;
}

function isLocalSource(source) {
  return source.startsWith(".") || source === "@PS" || Object.keys(aliases).some(alias => source.startsWith(alias));
}

const errors = [];

for (const relativeFile of getFiles()) {
  const file = join(root, relativeFile);
  const content = readFileSync(file, "utf8");

  for (const match of content.matchAll(importPattern)) {
    const source = match[1] ?? match[2];
    const result = resolveImport(file, source);
    if (!result) {
      if (isLocalSource(source) && /[^\x00-\x7F]/.test(source)) {
        errors.push(`${relativeFile}: import path contains non-ASCII characters: ${source}`);
      }
      continue;
    }
    if (result.actual === result.expected) continue;

    errors.push(`${relativeFile}: ${source} (actual: ${relative(root, result.actual)})`);
  }
}

if (errors.length) {
  console.error("Import path case mismatch:\n" + errors.join("\n"));
  process.exit(1);
}
