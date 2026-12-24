import {GameMachine} from "./states";

const prefix = GameMachine.name;

const Game = {
  win: `${prefix}:game:win`,
  lose: `${prefix}:game:lose`,
};
const GameControls = {};

const Spawn = {
  spawn: `${prefix}:spawn`,
};
const Stats = {
  change: `${prefix}:stats:change`,
  set: `${prefix}:stats:set`,
  increment: `${prefix}:stats:increment`,
  move: `${prefix}:stats:move`,
  record: `${prefix}:stats:record`,
  startTimer: `${prefix}:stats:start-timer`,
  stopTimer: `${prefix}:stats:stop-timer`,
};

export const Events = {
  Game,
  GameControls,
  Stats,
  Spawn,
};
