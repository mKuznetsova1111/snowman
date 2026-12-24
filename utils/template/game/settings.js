/**
 * Шаблон игры.
 *
 * npm run add-game
 *   name | engine: threejs|pixi | architecture: ecs|controllers
 *
 * → controllers/games/{engine}/{className}/
 * → pages/games/{className}.js
 */

module.exports = {
  outputs: {
    controller: "controllers/games/<%= engine %>/<%= className %>",
    page: "pages/games",
    component: "components/<%= className %>Wrapper",
  },

  files: [
    {from: "controller/index.js", to: "controller/index.js"},
    {from: "controller/README.md", to: "controller/README.md"},

    {from: "controller/ui/{ClassName}View.js", to: "controller/ui/{ClassName}View.js"},
    {from: "controller/ui/{ClassName}View.module.scss", to: "controller/ui/{ClassName}View.module.scss"},
    {from: "controller/ui/debug/GameDebugHud.js", to: "controller/ui/debug/GameDebugHud.js"},

    {from: "controller/preload/index.js", to: "controller/preload/index.js"},
    {from: "controller/preload/src/preloadConfig.js", to: "controller/preload/src/preloadConfig.js"},
    {from: "controller/preload/ui/GamePreloader.js", to: "controller/preload/ui/GamePreloader.js"},
    {from: "controller/preload/ui/GamePreloader.module.scss", to: "controller/preload/ui/GamePreloader.module.scss"},

    {from: "controller/constants/events.js", to: "controller/constants/events.js"},
    {from: "controller/src/data/GameStats.js", to: "controller/src/data/GameStats.js"},
    {from: "controller/constants/settings.js", to: "controller/constants/settings.js", when: {engine: "threejs"}},
    {from: "controller/constants/states/index.js", to: "controller/constants/states/index.js"},
    {from: "controller/constants/states/src/states.js", to: "controller/constants/states/src/states.js"},
    {from: "controller/constants/types.js", to: "controller/constants/types.js", when: {architecture: "ecs"}},

    {from: "controller/src/Wrapper.js", to: "controller/src/Wrapper.js"},
    {from: "controller/src/data/Data.js", to: "controller/src/data/Data.js"},
    {from: "controller/src/CustomFactory.js", to: "controller/src/CustomFactory.js", when: {architecture: "ecs"}},

    {from: "controller/src/utils/.gitkeep", to: "controller/src/utils/.gitkeep"},
    {from: "controller/src/tweens/animateExample.js", to: "controller/src/tweens/animateExample.js"},
    {from: "controller/src/tweens/tweensContext.js", to: "controller/src/tweens/tweensContext.js"},

    // ECS
    {from: "controller/src/Controller.ecs.js", to: "controller/src/Controller.js", when: {architecture: "ecs"}},
    {from: "controller/src/Hub.js", to: "controller/src/Hub.js", when: {architecture: "ecs"}},
    {from: "controller/src/systems/.gitkeep", to: "controller/src/systems/.gitkeep", when: {architecture: "ecs"}},
    {from: "controller/src/components/.gitkeep", to: "controller/src/components/.gitkeep", when: {architecture: "ecs"}},
    {from: "controller/src/components/View.js", to: "controller/src/components/View.js", when: {architecture: "ecs"}},
    {from: "controller/src/assets/Example.js", to: "controller/src/assets/Example.js", when: {engine: "pixi", architecture: "ecs"}},
    {from: "controller/src/assets/Example.three.js", to: "controller/src/assets/Example.js", when: {engine: "threejs", architecture: "ecs"}},
    {from: "controller/src/assets/config.js", to: "controller/src/assets/config.js", when: {architecture: "ecs"}},
    {from: "controller/src/systems/SpawnSystem.js", to: "controller/src/systems/SpawnSystem.js", when: {engine: "pixi", architecture: "ecs"}},
    {from: "controller/src/systems/SpawnSystem.js", to: "controller/src/systems/SpawnSystem.js", when: {engine: "threejs", architecture: "ecs"}},

    // Controllers
    {
      from: "controller/src/Controller.controllers.js",
      to: "controller/src/Controller.js",
      when: {architecture: "controllers"},
    },
    {
      from: "controller/src/controllers/GameController.js",
      to: "controller/src/controllers/GameController.js",
      when: {engine: "threejs", architecture: "controllers"},
    },
    {
      from: "controller/src/controllers/base/BaseController.js",
      to: "controller/src/controllers/base/BaseController.js",
      when: {architecture: "controllers"},
    },
    {
      from: "controller/src/constants/events.js",
      to: "controller/src/constants/events.js",
      when: {architecture: "controllers"},
    },
    {
      from: "controller/src/controllers/SpawnController.js",
      to: "controller/src/controllers/SpawnController.js",
      when: {architecture: "controllers"},
    },
    {from: "controller/src/assets/Example.js", to: "controller/src/assets/Example.js", when: {engine: "pixi", architecture: "controllers"}},
    {from: "controller/src/assets/Example.three.js", to: "controller/src/assets/Example.js", when: {engine: "threejs", architecture: "controllers"}},
    {from: "controller/src/assets/config.js", to: "controller/src/assets/config.js", when: {architecture: "controllers"}},

    {from: "controller/constants/json/mainSceneSettings.js", to: "controller/constants/json/mainSceneSettings.js"},
    {from: "controller/constants/json/baseSceneSettings.js", to: "controller/constants/json/baseSceneSettings.js"},
    {from: "controller/constants/json/preload.js", to: "controller/constants/json/preload.js"},

    {from: "page/{className}.js", to: "page/{className}/index.js"},
    {from: "components/{ClassName}Wrapper/{ClassName}Wrapper.js", to: "component/{ClassName}Wrapper.js"},
    {from: "components/{ClassName}Wrapper/{ClassName}Wrapper.module.scss", to: "component/{ClassName}Wrapper.module.scss"},
  ],
};
