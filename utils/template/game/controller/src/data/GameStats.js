/**
 * GameStats — счётчики, записи, ходы и таймеры.
 *
 * Предпочтительно через storage:
 *   storage.gameStats.set("score", 10)
 *   storage.gameStats.increment("score", 1)
 *   storage.gameStats.move()              // +1 ход
 *   storage.gameStats.move(2)             // +N ходов
 *   storage.gameStats.set("moves", 0)     // сброс ходов
 *   storage.gameStats.record("hits", {x: 1})
 *   storage.gameStats.startTimer("bonus")
 *   storage.gameStats.stopTimer("bonus")
 *   storage.gameStats.reset()
 *   storage.gameStats.startTimer("game")
 *   storage.gameStats.update(delta)
 *   storage.gameStats.snapshot()          // values.moves, values.score, ...
 *
 * Альтернатива (eventBus, для UI/внешних модулей):
 *   eventBus.dispatchEvent({type: Events.Stats.move, data: {value: 1}})
 *   eventBus.dispatchEvent({type: Events.Stats.increment, data: {name: "score", value: 1}})
 *
 * Events.Game.win / lose — stopTimer("game").
 * Events.Stats.change — snapshot {values, records, timers} (useStats).
 */
import {cloneMap, eventSubscription} from "@PS/core";
import {Events} from "../../constants/events";

const CHANGE_THROTTLE = 0.1;
const GAME_TIMER = "game";
const MOVES = "moves";

export default class GameStats {
  constructor({eventBus}) {
    this.eventBus = eventBus;
    this.changeElapsed = 0;
    this.resetState();

    this.unsubscribe = eventSubscription({
      target: eventBus,
      callbacksBus: [
        {event: Events.Stats.set, callback: ({data}) => this.set(data?.name, data?.value)},
        {event: Events.Stats.increment, callback: ({data}) => this.increment(data?.name, data?.value)},
        {event: Events.Stats.move, callback: ({data}) => this.move(data?.value)},
        {event: Events.Stats.record, callback: ({data}) => this.record(data?.name, data?.value)},
        {event: Events.Stats.startTimer, callback: ({data}) => this.startTimer(data?.name)},
        {event: Events.Stats.stopTimer, callback: ({data}) => this.stopTimer(data?.name)},
        {event: Events.Game.win, callback: () => this.stopTimer(GAME_TIMER)},
        {event: Events.Game.lose, callback: () => this.stopTimer(GAME_TIMER)},
      ],
    });
  }

  resetState() {
    this.values = {score: 0, moves: 0};
    this.records = {};
    this.timers = {};
    this.changeElapsed = 0;
  }

  reset() {
    this.resetState();
    this.emitChange();
  }

  update(deltaTime) {
    if (!Number.isFinite(deltaTime) || deltaTime <= 0) return;
    if (!this.tickTimers(deltaTime)) return;

    this.changeElapsed += deltaTime;
    if (this.changeElapsed < CHANGE_THROTTLE) return;
    this.changeElapsed = 0;
    this.emitChange();
  }

  tickTimers(deltaTime) {
    let running = false;
    for (const timer of Object.values(this.timers)) {
      if (!timer.running) continue;
      timer.elapsed += deltaTime;
      running = true;
    }
    return running;
  }

  set(name, value) {
    if (!name) return;
    this.values[name] = value;
    this.emitChange();
  }

  increment(name, value = 1) {
    if (!name || !Number.isFinite(value)) return;
    this.values[name] = (Number(this.values[name]) || 0) + value;
    this.emitChange();
  }

  move(value = 1) {
    this.increment(MOVES, value);
  }

  record(name, value) {
    if (!name) return;
    (this.records[name] ??= []).push(value);
    this.emitChange();
  }

  startTimer(name) {
    if (!name) return;
    const timer = (this.timers[name] ??= {elapsed: 0, running: false});
    timer.running = true;
    this.emitChange();
  }

  stopTimer(name) {
    const timer = this.timers[name];
    if (!timer?.running) return;
    timer.running = false;
    this.emitChange();
  }

  snapshot() {
    return {
      values: {...this.values},
      records: cloneMap(this.records, list => [...list]),
      timers: cloneMap(this.timers, timer => ({...timer})),
    };
  }

  destroy() {
    this.unsubscribe?.();
    this.unsubscribe = null;
  }

  emitChange() {
    this.eventBus?.dispatchEvent({type: Events.Stats.change, data: this.snapshot()});
  }
}
