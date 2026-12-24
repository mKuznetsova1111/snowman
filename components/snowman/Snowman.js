import React, {useEffect, useRef} from "react";
import * as PIXI from "pixi.js";
import classNames from "classnames";
import styles from "./Snowman.module.scss";
import {createStage} from "./stage/createStage";

export default function Snowman({className}) {
  const blockRef = useRef(null);

  createStage({appRef: blockRef});

  return <div className={classNames(styles.snowman, className)} ref={blockRef} />;
}
