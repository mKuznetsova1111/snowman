# Шаблон игры

```bash
npm run add-game
# или
node utils/template --type=game --name=runner --engine=pixi --architecture=ecs
```

Ориентир: `controllers/games/templatePixiEcs`.

```bash
npm run check-game-template
```

## Параметры

| | |
|--|--|
| `name` | camelCase путь / PascalCase классы |
| `engine` | `pixi` \| `threejs` |
| `architecture` | `ecs` \| `controllers` |

## Результат

```
controllers/games/{className}/
  ui/{ClassName}View.js
  preload/src/preloadConfig.js
  constants/states/          # GameMachine
  src/Controller.js, Wrapper.js, …
pages/games/{className}/index.js
```

## Scene pipeline

```
1. QueryLoader
   scenesManager.add(GameMachine.name, getLoadData())
   load() → apply chain → stop на preloadState
   addStatePromise(preloadState) ✓

2. View mount (loaded)
   useBaseGame({name})
   resumeFromPreload() → nextState (showing → playing)
   setState → game:setState → enqueueState → *Select
   stateChanged → React mirror

3. Unmount
   RESET

4. Remount
   resumeFromPreload: RESET → preloadState → next
   load() не повторяется
```

### GameMachine

```js
export const GameMachine = {
  name,
  states,              // availableStates + nextState
  ignoreNextStates,    // playing, paused, lose, win, reset
  preloadState,        // INITIALIZATION_LEVEL — gate
};
```

- невалидный переход → no-op  
- очередь FIFO, один apply за раз  
- auto-next стоп на `preloadState` и на `ignoreNextStates`

### View

```js
const LOADING_KEY = `${GameMachine.name}:loading`;
// Scene только после loaded
useBaseGame({name: GameMachine.name});
```

Debug: Unmount/Mount, `setWin` / `setLose`.

### Events / stats

`Events.Game.*`, `Events.Stats.*` — prefix `GameMachine.name`.  
`storage.gameStats` на level / win / lose.

## Engine

| | pixi | threejs |
|--|------|---------|
| Wrapper | PixiWrapper | ThreeWrapper |
| Controller | PixiController | ThreeController |
| libs | pixi, gsap | three |
