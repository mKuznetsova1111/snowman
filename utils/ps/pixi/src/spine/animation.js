function playAnimationOnce({spine, name, onComplete, settings = {}, signal, owner}) {
  const {timeScale = 1, mixDuration = 0.3, trackIndex = 0, loop = false} = settings;

  const state = spine?.state;

  if (signal?.aborted || !state || !spine || spine.destroyed || !checkForAnimation(spine, name)) return;

  return new Promise(resolve => {
    let done = false;
    let entry;

    const cleanup = () => {
      state.removeListener?.(listener);
      spine.off?.("removed", cancel);
      spine.off?.("destroyed", cancel);
      owner?.off?.("removed", cancel);
      owner?.off?.("destroyed", cancel);
      signal?.removeEventListener("abort", cancel);
    };

    const finish = () => {
      if (done) return;
      done = true;
      cleanup();
      if (!signal?.aborted) onComplete?.();
      resolve();
    };

    const cancel = () => {
      finish();
    };

    const cancelEntry = trackEntry => {
      if (trackEntry === entry) cancel();
    };

    const listener = {
      complete: trackEntry => {
        if (trackEntry === entry) {
          finish();
        }
      },
      interrupt: cancelEntry,
      end: cancelEntry,
      dispose: cancelEntry,
    };

    try {
      entry = state.setAnimation(trackIndex, name, loop);

      entry.timeScale = timeScale;
      entry.mixDuration = mixDuration;

      state.addListener(listener);

      spine.once?.("removed", cancel);
      spine.once?.("destroyed", cancel);
      owner?.once?.("removed", cancel);
      owner?.once?.("destroyed", cancel);
      signal?.addEventListener("abort", cancel, {once: true});
      if (signal?.aborted) cancel();
    } catch (e) {
      cancel();
    }
  });
}

function setToStartFrame(spine, name, trackIndex = 0, loop = false) {
  if (!checkForAnimation(spine, name)) return;

  const entry = spine.state.setAnimation(0, name, loop);
  entry.trackTime = 0;
  entry.timeScale = 0;
  spine.state.apply(spine.skeleton);
  spine.update(0);
}

function setToLastFrame(spine, name, trackIndex = 0, loop = false) {
  if (!checkForAnimation(spine, name)) return;

  const entry = spine.state.setAnimation(0, name, loop);
  const animation = spine.state.data.skeletonData.findAnimation(name);
  if (!animation) return;

  entry.trackTime = animation.duration;
  entry.timeScale = 0;
  spine.state.apply(spine.skeleton);
  spine.update(0);
}

function playLoopAnimation(spine, name, trackIndex = 0, onLoop) {
  const entry = spine.state.setAnimation(trackIndex, name, true);
  spine.update(0);

  if (onLoop) {
    const handler = trackEntry => {
      if (trackEntry === entry) {
        onLoop(trackEntry);
      }
    };

    spine.state.addListener({complete: handler});
  }

  return entry;
}

// дождаться окончания ближайшего цикла
function waitForCycleEnd(spine, entry) {
  return new Promise(resolve => {
    const handler = trackEntry => {
      if (trackEntry === entry) {
        spine.state.removeListener({complete: handler});
        resolve(trackEntry);
      }
    };

    spine.state.addListener({complete: handler});
  });
}

function checkForAnimation(spine, animationName) {
  if (!spine?.skeleton?.data) {
    _logError(`checkForAnimation[skeleton]: object '${spine?._storageType}', animationName '${animationName}'`, spine);
    return false;
  }

  const hasAnimation = spine.skeleton.data.animations.some(a => a.name === animationName);

  if (!hasAnimation)
    _logError(
      `checkForAnimation[hasAnimation]: object '${spine?._storageType}', animationName '${animationName}'`,
      spine,
    );

  return hasAnimation;
}

function isAnimationExists(spine, animationName) {
  return spine?.skeleton?.data?.animations.some(a => a.name === animationName);
}

function resetSpine(spine) {
  spine.state.clearTracks();
  spine.state.clearListeners();
  spine.skeleton.setupPose();
}

function _logError() {
  return;
  console.log(...arguments);
}

export {
  resetSpine,
  checkForAnimation,
  waitForCycleEnd,
  playLoopAnimation,
  setToLastFrame,
  setToStartFrame,
  playAnimationOnce,
  isAnimationExists,
};
