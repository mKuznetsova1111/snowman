import SpawnSystem from "./systems/SpawnSystem";


const SYSTEMS = [
    {System: Assets},
    {System: MainGame, extraProps: {types}},
    {System: SpawnSystem},
    {System: Collector},
  ]
<% if (engine === "pixi") { %>
   import {Assets, Collector, Engine, MainGame} from "@PS/ecs";
   import {PixiController, PixiRenderSystem} from "@PS/pixi";
   import {performanceAnalysis} from "@PS/performance";
   import {Factory, PixiFixedLayout, PLAYING, StateTransitions} from "@PS/scene";
  import {Hub} from "./Hub";
  import {EXAMPLE, config} from "./assets/config";
  import {types} from "../constants/types";
   import {Events} from "../constants/events";
   import {animateExample} from "./tweens/animateExample";
   import {tweensContext} from "./tweens/tweensContext";

  export default class Controller extends PixiController {
     decorators = [PixiFixedLayout, StateTransitions];

    constructor(data) {
      super(data);
      this.update = this.update.bind(this);
    }

    initializationSelect() {
      const {eventBus, stage, storage, app, canvas} = this;
      const engine = (this.engine = new Engine({eventBus}));
      this.hub = new Hub(this);
      const common = {eventBus, stage, engine, storage, hub: this.hub, app, canvas};
      common.factory = new Factory({defaultProperties: common, config});
      [
        ...SYSTEMS,
        {System: PixiRenderSystem},
      ].forEach(({System, extraProps = {}}) => {
        engine.addSystem(new System({...common, ...extraProps}));
      });
    }

    addExample() {
      return performanceAnalysis.measure("game:add-example", () => {
        const data = {entityType: EXAMPLE, extraData: {color: 0x4caf50}};
        this.eventBus.dispatchEvent({type: Events.Spawn.spawn, data});
        animateExample(data.result);
      });
    }

    initializationLevelSelect() {
      this.reset();
      this.storage.gameStats.startTimer("game");
      this.addExample();
      this.app?.ticker?.add(this.update);
      this.updateEngine(0);
    }

    updateEngine(delta) {
      this.engine?.update({deltaTime: delta, totalTime: performance.now()});
    }

    update() {
      this.beforeUpdate();
      try {
        if (this.state !== PLAYING) return;
        const delta = (this.app?.ticker?.deltaMS ?? 0) / 1000;
        this.storage.gameStats.update(delta);
        this.updateEngine(delta);
      } finally {
        this.afterUpdate();
      }
    }

    reset() {
      tweensContext.reset();
      this.app?.ticker?.remove(this.update);
      this.engine?.reset();
      this.storage.gameStats?.reset();
    }

    destroy() {
      this.reset();
      super.destroy();
    }
  }
  <%
} else { %>
   import {Assets, Collector, Engine, MainGame} from "@PS/ecs";
   import {OrbitControlsDebug, ThreeController, ThreeRenderSystem} from "@PS/threejs";
   import {performanceAnalysis} from "@PS/performance";
   import {Factory, PLAYING, StateTransitions, ThreeFixedLayout} from "@PS/scene";
  import {Hub} from "./Hub";
  import {EXAMPLE, config} from "./assets/config";
  import {types} from "../constants/types";
   import {Events} from "../constants/events";
   import {animateExample} from "./tweens/animateExample";
   import {tweensContext} from "./tweens/tweensContext";

  export default class Controller extends ThreeController {
     decorators = [ThreeFixedLayout, StateTransitions, OrbitControlsDebug];

    constructor(data) {
      super(data);
      this.update = this.update.bind(this);
    }

    initCamera() {
      const camera = new THREE.PerspectiveCamera(75, 2, 0.1, 1000);
      camera.position.set(3, 2, 4);
      camera.lookAt(0, 0, 0);
      this.currentScene.add(camera);
      return camera;
    }

    initializationSelect() {
      const {eventBus, currentScene, storage, cameras} = this;

      const engine = (this.engine = new Engine({eventBus}));
      this.hub = new Hub(this);

      storage.cameras = cameras;
      storage.controller = this;
      storage.scene = currentScene;

      const common = {eventBus, scene: currentScene, engine, storage, hub: this.hub, cameras};
      common.factory = new Factory({defaultProperties: common, config});

      [
        ...SYSTEMS,
        {System: ThreeRenderSystem},

      ].forEach(({System, extraProps = {}}) => {
        engine.addSystem(new System({...common, ...extraProps}));
      });

      this.onResize();
    }

    addExample() {
      return performanceAnalysis.measure("game:add-example", () => {
        const data = {entityType: EXAMPLE, extraData: {color: 0x4caf50}};
        this.eventBus.dispatchEvent({type: Events.Spawn.spawn, data});
        animateExample(data.result);
      });
    }

    initializationLevelSelect() {
      this.reset();
      this.storage.gameStats.startTimer("game");
      this.addExample();
      this.startLoop();
      this.updateEngine(0);
    }

    updateEngine(delta) {
      this.engine?.update({deltaTime: delta, totalTime: performance.now()});
    }

    startLoop() {
      if (this.frameRequestId != null) return;
      this.frameRequestId = requestAnimationFrame(this.update);
    }

    stopLoop() {
      if (this.frameRequestId == null) return;
      cancelAnimationFrame(this.frameRequestId);
      this.frameRequestId = null;
    }

    update() {
      this.beforeUpdate();
      try {
        this.frameRequestId = null;
        const delta = super.update();
        if (this.state === PLAYING) {
          this.storage.gameStats.update(delta);
          this.updateEngine(delta);
        }
        this.startLoop();
      } finally {
        this.afterUpdate();
      }
    }

    reset() {
      tweensContext.reset();
      this.stopLoop();
      this.engine?.reset();
      this.storage.gameStats?.reset();
    }

    destroy() {
      this.reset();
      super.destroy();
    }
  }
  <%
}
%>
