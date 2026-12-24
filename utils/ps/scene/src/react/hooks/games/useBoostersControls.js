import {useEffect, useMemo, useReducer, useRef} from "react";
import {eventSubscription} from "@PS/core";

function useBoostersControls({eventBus, list = [], isAvailableClick = true} = {}) {
  const [state, dispatch] = useReducer(boostersReducer, list, initList => ({
    recorded: {},
    boosters: createBoosters(initList),
  }));

  const {boosters, recorded} = state;

  const boostersRef = useRef(boosters);
  boostersRef.current = boosters;
  const recordedRef = useRef(recorded);
  recordedRef.current = recorded;
  const eventBusRef = useRef(eventBus);
  eventBusRef.current = eventBus;

  const actions = useMemo(
    () => ({
      uninstall: () => dispatch({type: "uninstall"}),

      toggle: ({boosterName, eventBus: bus} = {}) => {
        if (!boosterName) return;
        const current = boostersRef.current[boosterName];
        if (!current) return;

        const nextActive = !current.isActive;
        dispatch({type: "toggle", boosterName});

        const target = bus ?? eventBusRef.current;
        target?.dispatchEvent({
          type: "booster:change",
          booster: nextActive ? boosterName : "reset",
        });
      },

      subtract: payload => {
        const boosterName = boosterNameFromEvent(payload);
        if (boosterName) dispatch({type: "subtract", boosterName});
      },

      increase: payload => {
        const boosterName = boosterNameFromEvent(payload);
        const value = payload?.value ?? payload?.data?.value ?? 1;
        if (boosterName) dispatch({type: "increase", boosterName, value});
      },

      updateByProfile: profile => dispatch({type: "updateByProfile", profile}),

      getRecorded: ({data} = {}) => {
        if (data) data.result = recordedRef.current;
      },
    }),
    []
  );

  const activeBooster = useMemo(() => Object.keys(boosters).find(name => boosters[name].isActive) ?? null, [boosters]);

  useEffect(() => {
    if (!eventBus) return;

    return eventSubscription({
      target: eventBus,
      callbacksBus: [
        {event: "boosters:uninstalled", callback: actions.uninstall},
        {event: "booster-complete", callback: actions.subtract},
        {event: "booster-complete", callback: actions.uninstall},
        {event: "booster:subtract", callback: actions.subtract},
        {event: "boosters:get-recorded", callback: actions.getRecorded},
        {event: "booster:increase", callback: actions.increase},
      ],
    });
  }, [eventBus, actions]);

  return {boosters, activeBooster, isAvailableClick, actions, recorded};
}

export {useBoostersControls};

function createBoosters(list = []) {
  return list.reduce((acc, {name, count = 0, ...rest}) => {
    acc[name] = {...rest, count, isActive: false};
    return acc;
  }, {});
}

function mapBoosters(boosters, mapFn) {
  const next = {};
  for (const [name, data] of Object.entries(boosters)) {
    next[name] = mapFn(name, data);
  }
  return next;
}

function boosterNameFromEvent(payload) {
  if (payload == null) return null;
  if (typeof payload === "string") return payload;
  return payload.boosterName ?? payload.data?.boosterName ?? payload.data?.data?.boosterName ?? null;
}

function boostersReducer(state, action) {
  switch (action.type) {
    case "uninstall":
      return {
        ...state,
        boosters: mapBoosters(state.boosters, (_, data) => ({...data, isActive: false})),
      };

    case "toggle": {
      const {boosterName} = action;
      if (!state.boosters[boosterName]) return state;
      return {
        ...state,
        boosters: mapBoosters(state.boosters, (name, data) => ({
          ...data,
          isActive: name === boosterName ? !data.isActive : false,
        })),
      };
    }

    case "subtract": {
      const {boosterName} = action;
      if (!boosterName || !state.boosters[boosterName]) return state;
      return {
        ...state,
        recorded: {
          ...state.recorded,
          [boosterName]: (state.recorded[boosterName] ?? 0) + 1,
        },
        boosters: mapBoosters(state.boosters, (name, data) =>
          name === boosterName ? {...data, count: Math.max(0, data.count - 1)} : data
        ),
      };
    }

    case "increase": {
      const {boosterName, value = 1} = action;
      if (!boosterName || !state.boosters[boosterName]) return state;
      return {
        ...state,
        boosters: mapBoosters(state.boosters, (name, data) =>
          name === boosterName ? {...data, count: data.count + value} : data
        ),
      };
    }

    case "updateByProfile": {
      const {profile} = action;
      return {
        ...state,
        boosters: mapBoosters(state.boosters, (name, data) => {
          const used = state.recorded[name] ?? 0;
          const fromProfile = profile?.boosters?.[data.apiCount];
          if (fromProfile == null) return data;
          return {...data, count: fromProfile - used};
        }),
      };
    }

    default:
      return state;
  }
}
