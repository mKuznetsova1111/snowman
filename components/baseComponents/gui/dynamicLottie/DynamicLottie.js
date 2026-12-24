import React, {useEffect, useRef} from "react";
import Lottie from "lottie-react";
import {animationsMap} from "./lottie-animations.js";

const DynamicLottie = ({animationName, loop = false, speed = 1, direction = 1, ...rest}) => {
  const lottieRef = useRef(null);
  const animationData = animationsMap[animationName] ?? null;
  const {showStartFrame = false, showLastFrame = false} = rest || {};

  if (!animationData) return null;

  useEffect(() => {
    const totalFrames = lottieRef?.current?.animationItem?.totalFrames || animationData?.op || 0;
    lottieRef.current.setSpeed(speed);
    lottieRef.current.setDirection(direction);

    const startFrame = Number(direction) !== 1 ? totalFrames : 0;
    lottieRef.current.goToAndPlay(startFrame, true);

    if (showStartFrame) lottieRef.current.goToAndStop(0, true);
    else if (showLastFrame) lottieRef.current.goToAndStop(totalFrames, true);
  }, [direction, speed, showStartFrame, showLastFrame, animationName]);

  return <Lottie animationData={animationData} loop={loop} {...rest} lottieRef={lottieRef} />;
};

export default DynamicLottie;
