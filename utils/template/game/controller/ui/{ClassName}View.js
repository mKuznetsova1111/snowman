import classNames from "classnames";
import {QueryLoader, useQueryLoaderProgress} from "@PS/frontend";
import {useEffect} from "react";
import {useBaseGame} from "@PS/scene";
import {GameDebugHud, useGameDebugApi} from "./debug/GameDebugHud";
import {gameLoadingQuery} from "../preload";
import GamePreloader from "../preload/ui/GamePreloader";
import {GameMachine} from "../constants/states";
import styles from "./<%= ClassName %>View.module.scss";

const LOADING_KEY = `${GameMachine.name}:loading`;

export function <%= ClassName %>View(props) {
  const progress = useQueryLoaderProgress(LOADING_KEY);
  const loaded = progress >= 1;

  useEffect(() => {
    QueryLoader.instance.load(LOADING_KEY, {query: gameLoadingQuery});
  }, []);

  return (
    <div className={styles.root}>
      {loaded && (
        <GameDebugHud>
          <Scene {...props} />
        </GameDebugHud>
      )}
      <GamePreloader progress={progress} isActive={!loaded} />
    </div>
  );
}

function Scene(props) {
  const {containerRef, setState, ...sceneData} = useBaseGame({name: GameMachine.name, ...props});
  useGameDebugApi({setState, ...sceneData});

  return (
    <div className={styles.view}>
      <div ref={containerRef} className={classNames(styles.view__container, styles.view__container_loaded)} />
    </div>
  );
}
