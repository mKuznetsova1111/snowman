import React, {useEffect, useRef} from "react";
import * as PIXI from "pixi.js";

export function createStage({appRef, onSnowArea, setApp}) {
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
      setApp?.(app);

      const appwidth = app.screen.width;
      const appheight = app.screen.height;

      const snowTop = appheight / 3;
      const snowHeight = (appheight / 3) * 2;

      //snow
      const snowBounds = {
        x: 0,
        y: appheight / 3,
        width: appwidth,
        height: (appheight / 3) * 2,
      };

      onSnowArea?.(snowBounds);

      // atlas
      const atlas = await PIXI.Assets.load("/assets/snowman-atlas.png");

      // snowdrifts
      const snowdriftTexture = new PIXI.Texture({
        source: atlas.source,
        frame: new PIXI.Rectangle(0, 0, 1174, 279),
      });

      const snowdrifts = [
        {x: 0, y: -0.1, width: 1},
        {x: -0.4, y: 0.2, width: 1.4},
      ];

      snowdrifts.forEach(({x, y, width}) => {
        const drift = new PIXI.Sprite(snowdriftTexture);

        drift.anchor.set(0);

        drift.position.set(snowBounds.x + snowBounds.width * x, snowBounds.y + snowBounds.height * y);

        const scale = (snowBounds.width * width) / snowdriftTexture.width;
        drift.scale.set(scale);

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
      hand.zIndex = 999;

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
