module.exports = {
  layout: {
    mode: "contain",
    scene: {
      width: 360,
      height: 760,
      pivot: {x: 0.5, y: 0.5},
    },
    //todo: подумать, не реализовано
    game: {
      width: 360,
      height: 640,
      offset: {x: 0, y: 0},
    },
  },
  performance: {
    adaptiveResolution: {
      enabled: true,
      lowFpsThreshold: 30,
      highFpsThreshold: 55,
      sampleDuration: 5,
      resolutionStep: 0.25,
      minResolution: 1,
    },
  },
  transitions: {
    winDelay: 1000,
    loseDelay: 1000,
  },
};
