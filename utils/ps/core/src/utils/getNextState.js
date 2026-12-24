function getNextState(states, currentState) {
  const node = states[currentState];
  if (!node) return null;
  return node.nextState ?? null;
}

function changeState(states, prevState, newState) {
  const {availableStates} = states[prevState];
  return availableStates.includes(newState) ? newState : prevState;
}

function getDefaultState(stateMachine) {
  return Object.entries(stateMachine)?.find(([, {isDefault}]) => isDefault)?.[0];
}

function reducer(state, action) {
  switch (action.type) {
    case "set-wrapper":
      return {...state, wrapper: action.payload};
    case "next-state":
      return {...state, state: getNextState(state.states, state.state)};
    case "change-state":
      return {...state, state: action.payload};
  }
}

export {getNextState, getDefaultState, changeState, reducer};
