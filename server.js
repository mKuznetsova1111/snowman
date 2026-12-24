/* eslint-disable no-console */
const http = require("http");
const express = require("express");
const next = require("next");
const {project_id: projectId} = require("./package");

const devProxy = [
  {
    pathFilter: "/{api,uploads,storage}/**/*",
    target: `https://${projectId}.dev.page-view.ru/`,
    // pathRewrite: { "^/api": "/" },
    changeOrigin: true,
  },
];

const port = parseInt(process.env.PORT, 10) || 3000;
const nextHostname = process.env.NEXT_HOSTNAME || "localhost";
const bindHost = process.env.BIND_HOST || "0.0.0.0";
const env = process.env.NODE_ENV;
const dev = env !== "production";
const app = next({
  dir: ".",
  dev,
  hostname: nextHostname,
  port,
});

const handle = app.getRequestHandler();

app
  .prepare()
  .then(() => {
    const expressApp = express();

    if (dev && devProxy) {
      const {createProxyMiddleware} = require("http-proxy-middleware");
      devProxy.forEach(function (context) {
        expressApp.use(createProxyMiddleware(context));
      });
    }

    expressApp.all("*path", (req, res) => {
      if (process.env.ENABLE_CACHE) {
        res.setHeader("Cache-Control", "public, max-age=3600");
      }
      return handle(req, res);
    });

    const server = http.createServer(expressApp);

    // Next dev HMR: ws://host:port/_next/webpack-hmr
    // Без upgrade Express глотает только HTTP → WS fail → full reload (desktop и iOS)
    if (typeof app.getUpgradeHandler === "function") {
      const upgradeHandler = app.getUpgradeHandler();
      server.on("upgrade", (req, socket, head) => {
        upgradeHandler(req, socket, head).catch(err => {
          console.warn("[dev] upgrade handler error", err);
          socket.destroy();
        });
      });
    }

    server.listen(port, bindHost, err => {
      if (err) {
        throw err;
      }
      console.info(`> Ready on http://localhost:${port} [${env}] (bind ${bindHost})`);
      console.info(`> LAN: http://<your-ip>:${port}`);
    });
  })
  .catch(err => {
    console.log("An error occurred, unable to start the server");
    console.log(err);
  });
