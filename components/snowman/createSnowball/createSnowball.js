import * as PIXI from "pixi.js";

export function createSnowball({snowArea, app}) {
  if (!app || !snowArea) return;

  const snowballs = [];

  let activeSnowball = null;
  let dragMode = null;
  let lastPosition = null;
  let dragOffset = null;

  const minRadius = 12;
  const growth = 0.08;

  const isInsideSnow = ({x, y}) =>
    x >= snowArea.x && x <= snowArea.x + snowArea.width && y >= snowArea.y && y <= snowArea.y + snowArea.height;

  const createBall = position => {
    const ball = new PIXI.Graphics();

    ball.radius = minRadius;
    ball.position.copyFrom(position);
    ball.circle(0, 0, ball.radius).fill(0xffffff);

    snowballs.push(ball);
    app.stage.addChild(ball);

    return ball;
  };

  const onPointerDown = event => {
    // right
    if (event.button === 2) {
      if (!isInsideSnow(event.global)) return;

      activeSnowball = createBall(event.global);
      dragMode = "create";
      lastPosition = event.global.clone();
    }

    // left
    if (event.button === 0) {
      activeSnowball = [...snowballs].reverse().find(ball => ball.containsPoint(event.global));

      if (!activeSnowball) return;

      dragMode = "move";

      dragOffset = {
        x: activeSnowball.x - event.global.x,
        y: activeSnowball.y - event.global.y,
      };
    }
  };

  const onPointerMove = event => {
    if (!activeSnowball || !dragMode) return;

    if (dragMode === "create") {
      const distance = Math.hypot(event.global.x - lastPosition.x, event.global.y - lastPosition.y);

      activeSnowball.radius += distance * growth;

      activeSnowball.clear();
      activeSnowball.circle(0, 0, activeSnowball.radius).fill(0xffffff);

      activeSnowball.position.copyFrom(event.global);
      lastPosition.copyFrom(event.global);
    }

    if (dragMode === "move") {
      activeSnowball.position.set(event.global.x + dragOffset.x, event.global.y + dragOffset.y);
    }
  };

  const stopDragging = () => {
    activeSnowball = null;
    dragMode = null;
    lastPosition = null;
    dragOffset = null;
  };

  const onContextMenu = event => event.preventDefault();

  app.stage.eventMode = "static";
  app.stage.hitArea = app.screen;

  app.stage.on("pointerdown", onPointerDown);
  app.stage.on("globalpointermove", onPointerMove);
  app.stage.on("pointerup", stopDragging);
  app.stage.on("pointerupoutside", stopDragging);

  app.canvas.addEventListener("contextmenu", onContextMenu);

  return () => {
    app.stage.off("pointerdown", onPointerDown);
    app.stage.off("globalpointermove", onPointerMove);
    app.stage.off("pointerup", stopDragging);
    app.stage.off("pointerupoutside", stopDragging);

    app.canvas.removeEventListener("contextmenu", onContextMenu);

    snowballs.forEach(ball => ball.destroy());
  };
}
