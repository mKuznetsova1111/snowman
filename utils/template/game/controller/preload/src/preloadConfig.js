import PS from "@PS";
import {scenesManager} from "@PS/scene";
import {GameMachine} from "../../constants/states";

async function getLibsPromise() {
<% if (engine === "pixi") { %>  await PS.load("pixi", () => import("@/utils/ps/pixi"));
  await PS.load("gsap", () => import("@/utils/ps/gsap"));
<% } else { %>  await PS.load("three", () => import("@/utils/ps/threejs"));
<% } %>  if (process.env.DEV_HUD) {
    await PS.load("performance", () => import("@/utils/ps/performance"));
  }
}

async function getWrapperPromise() {
  return PS.load(`${GameMachine.name}Wrapper`, () => import("../../src/Wrapper"));
}

/** Конфиг Scene (без name — он передаётся в add первым аргументом). */
export function getLoadData(props = {}) {
  const {name, ...machine} = GameMachine;
  return {
    ...machine,
    getLibsPromise,
    getWrapperPromise,
    ...props,
  };
}

export const gameLoadingQuery = [
  {
    action() {
      scenesManager.add(GameMachine.name, getLoadData({needsLoad: false}));
    },
    weight: 0,
  },
  {action: getLibsPromise, weight: 0.3},
  {action: getWrapperPromise, weight: 0.2},
  {
    async action({onProgress}) {
      scenesManager.updateScene(GameMachine.name, {
        onProgress: event => onProgress(event.data.progress),
      });

      // load-цепочка → stop на preloadState; UI mount потом сделает resumeFromPreload
      const ready = scenesManager.addStatePromise(GameMachine.name, GameMachine.preloadState);
      await scenesManager.load(GameMachine.name);
      await ready;
    },
    weight: 0.5,
  },
];
