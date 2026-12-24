import React, {useEffect, useRef} from "react";
import * as PIXI from "pixi.js";
import classNames from "classnames";

export function createStage({appRef}) {
  useEffect(() => {
    if (!appRef) return;
    let app;

    const init = async () => {
      app = new PIXI.Application();

      await app.init({
        resizeTo: appRef.current,
        background: "#b9e5ff",
        antialias: true,
      });

      appRef.current.appendChild(app.canvas);

      const appwidth = app.screen.width;
      const appheight = app.screen.height;

      const snowTop = appheight / 3;
      const snowHeight = (appheight / 3) * 2;

      //snow
      const snow = new PIXI.Graphics();
      snow
        .moveTo(0, snowTop + 40)
        .bezierCurveTo(appwidth * 0.2, snowTop - 30, appwidth * 0.3, snowTop + 70, appwidth * 0.5, snowTop + 20)
        .bezierCurveTo(appwidth * 0.7, snowTop - 40, appwidth * 0.8, snowTop + 60, appwidth, snowTop + 10)
        .lineTo(appwidth, appheight)
        .lineTo(0, appheight)
        .closePath()
        .fill(0xe0eaf9);

      app.stage.addChild(snow);

      // atlas
      const atlas = await PIXI.Assets.load("/assets/snowman-atlas.png");

      // snowdrifts
      const snowdriftTexture = new PIXI.Texture({
        source: atlas.source,
        frame: new PIXI.Rectangle(0, 0, 1174, 279),
      });

      const snowdrifts = [
        {x: 0, y: -0.2, width: 1},
        {x: -0.4, y: 0.1, width: 1.4},
      ];

      snowdrifts.forEach(({x, y, width}) => {
        const drift = new PIXI.Sprite(snowdriftTexture);

        drift.anchor.set(0);

        const scale = (appwidth * width) / snowdriftTexture.width;
        drift.scale.set(scale);

        drift.position.set(appwidth * x, snowTop + snowHeight * y);

        app.stage.addChild(drift);
      });

      // sun
      const sunTexture = new PIXI.Texture({
        source: atlas.source,
        frame: new PIXI.Rectangle(1410, 295, 338, 338),
      });

      const sun = new PIXI.Sprite(sunTexture);

      sun.anchor.set(0);
      sun.scale.set(0.5);
      sun.position.set(1650, 50);

      app.stage.addChild(sun);

      //hand
      const handTexture = new PIXI.Texture({
        source: atlas.source,
        frame: new PIXI.Rectangle(1497, 789, 230, 240),
      });

      const hand = new PIXI.Sprite(handTexture);

      hand.anchor.set(0.1, 0.1);
      hand.scale.set(0.5);
      hand.position.set(0, 0);

      app.stage.addChild(hand);

      // mouse position
      app.stage.eventMode = "static";
      app.stage.hitArea = app.screen;

      app.stage.on("pointermove", event => {
        hand.position.copyFrom(event.global);
      });
    };

    init();

    return () => {
      app?.destroy(true, {children: true});
    };
  }, [appRef]);
}
