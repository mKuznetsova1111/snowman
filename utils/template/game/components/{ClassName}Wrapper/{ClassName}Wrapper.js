import React from "react";
import * as PropTypes from "prop-types";
import classNames from "classnames";
import styles from "./<%= ClassName %>Wrapper.module.scss";
import {<%= ClassName %>View} from "@/controllers/games/<%= engine %>/<%= className %>/index";

/**
 * Компонент-обёртка для игры <%= ClassName %>. Отвечает за:
 * — всю бизнес-логику игры, например обработку смены игровых состояний;
 * — дополнительный игровой UI, например экран паузы, отображение текущего количества очков и тд;
 *
 * Пример обработки смены состояния игры:
 *
 * @example
 * const onStateChange = useCallback(state => {
 *   ({
 *     [LOSE]: () => baseConsumers.setGameState({name: GameMachine.name, state: PAUSE}),
 *   })[state]?.();
 * }, []);
 *
 * useGameStateChange(GameMachine.name, onStateChange);
 *
 * useGameEvent(GameMachine.name, Events.Boosters.success, () => setActiveBooster(null));
 */

export default function <%= ClassName %>Wrapper({className}) {
  return (
    <div className={classNames(styles.<%= className %>Wrapper, className)}>
      <<%= ClassName %>View/>
    </div>
  );
}

<%= ClassName %>Wrapper.propTypes = {
  className: PropTypes.string,
};
