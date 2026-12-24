# <%= ClassName %>

Минимальный ECS / controllers каркас.

## Structure

```
constants/
  events.js
  types.js                # ECS
  json/
  states/                 # GameMachine
preload/                  # gameLoadingQuery + GamePreloader
src/
  Controller.js
  Wrapper.js
  …
ui/
  <%= ClassName %>View.js
```

## Scene lifecycle

```
QueryLoader(gameLoadingQuery)
  scenesManager.add(name, machine)
  load() → … → preloadState (gate, auto-next stop)

View loaded
  useBaseGame → resumeFromPreload() → nextState (showing → … → playing)
  setState → bus → enqueueState → controller *Select

Unmount
  RESET

Remount
  resumeFromPreload: RESET → preloadState → next
  (load-цепочку не повторяем — load() один раз)
```

## ECS

- Systems: `Assets`, `PixiRenderSystem`/`ThreeRenderSystem`, `MainGame`, `Collector`
- `hub.createEntity(type, {item})`
