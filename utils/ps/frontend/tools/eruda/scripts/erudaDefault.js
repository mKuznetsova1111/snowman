export default async function () {
  document.addEventListener("DOMContentLoaded", initEruda);

  function initEruda() {
    if (!window.eruda) return setTimeout(initEruda);
    eruda.init({
      tool: ["console", "elements", "network", "resources", "sources", "info", "snippets"],
      console: {
        level: "log",
      },
    });
  }
}
