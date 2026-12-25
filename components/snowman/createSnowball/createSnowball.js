import * as PIXI from "pixi.js";
import React, {useState} from "react";

export function createSnowball({snowArea, app}) {
  if (!app || !snowArea) return;
  let currentBall = null;
  let pressState = null;
  let lastBallPos = null;

  const snowballs = [];

  const minRadius = 12;
  const growth = 0.01;

  const isInsideSnow = ({x, y}) =>
    x >= snowArea.x && x <= snowArea.x + snowArea.width && y >= snowArea.y && y <= snowArea.y + snowArea.height;

  const getBallAtPosition = ({x, y}) =>
    snowballs.find(({pos, radius}) => {
      const dx = x - pos.x;
      const dy = y - pos.y;
      return Math.hypot(dx, dy) <= radius;
    });

  const redrawBall = target => {
    target.ball.clear();
    target.ball.circle(0, 0, target.radius).fill(0xffffff);
  };

  const createBall = position => {
    const ball = new PIXI.Graphics();

    ball.radius = minRadius;
    ball.position.copyFrom(position);
    ball.circle(0, 0, ball.radius).fill(0xffffff);

    const snowball = {ball: ball, pos: position.clone(), radius: minRadius};
    snowballs.push(snowball);
    app.stage.addChild(ball);

    return snowball;
  };

  const onPress = event => {
    const targetBall = getBallAtPosition(event.global);

    if (event.button === 2) {
      // right
      if (!isInsideSnow(event.global)) return;

      currentBall = targetBall || createBall(event.global);
      lastBallPos = event.global.clone();
      pressState = "create";
    } else {
      // left
      if (!targetBall) return;

      currentBall = targetBall;
      pressState = "move";
    }
  };

  const onMove = event => {
    if (!currentBall) return;

    currentBall.pos.copyFrom(event.global);
    currentBall.ball.position.copyFrom(event.global);
    if (pressState === "create") {
      // right
      const distance = isInsideSnow(event.global)
        ? Math.hypot(event.global.x - lastBallPos.x, event.global.y - lastBallPos.y)
        : 1;

      currentBall.radius += distance * growth;
      redrawBall(currentBall);
      lastBallPos.copyFrom(event.global);
    } else {
      // left
    }
  };

  const stopDragging = () => {
    currentBall = null;
    pressState = null;
    lastBallPos = null;
  };

  const onContextMenu = event => event.preventDefault();

  app.stage.eventMode = "static";
  app.stage.hitArea = app.screen;

  app?.stage?.on("pointerdown", onPress);
  app?.stage?.on("globalpointermove", onMove);
  app?.stage?.on("pointerup", stopDragging);
  app.stage.on("pointerupoutside", stopDragging);

  app?.canvas?.addEventListener("contextmenu", onContextMenu);

  return () => {
    app?.stage?.off("pointerdown", onPress);
    app?.stage?.off("globalpointermove", onMove);
    app?.stage?.off("pointerup", stopDragging);
    app.stage.off("pointerupoutside", stopDragging);

    app?.canvas?.removeEventListener("contextmenu", onContextMenu);

    snowballs.forEach(ball => ball.destroy());
  };
}
