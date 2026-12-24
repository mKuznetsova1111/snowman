import React, {useState, useRef, useEffect} from "react";
import * as PIXI from "pixi.js";
import classNames from "classnames";
import styles from "./Snowman.module.scss";
import {createStage} from "./stage/createStage";
import {createSnowball} from "./createSnowball/createSnowball";

export default function Snowman({className}) {
  const blockRef = useRef(null);
  const [snowArea, setSnowArea] = useState(null);
  const [app, setApp] = useState(null);

  createStage({appRef: blockRef, onSnowArea: setSnowArea, setApp: setApp});

  useEffect(() => {
    if (!app || !snowArea) return;
    return createSnowball({app, snowArea});
  }, [app, snowArea]);

  return <div className={classNames(styles.snowman, className)} ref={blockRef} />;
}
