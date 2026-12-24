export function createSoundEvent(value, isPlay = true) {
  return {
    topic: "callbacks",
    type: "call",
    data: {
      name: isPlay ? "playSound" : "setMuted",
      payload: value,
    },
  };
}
