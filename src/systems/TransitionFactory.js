import SceneTransitionManager from "./SceneTransitionManager.js";

import { TRANSITION_CONFIG } from "../config/transitionConfig.js";

export default class TransitionFactory {
  static create(scene, options = {}) {
    const enabled = TRANSITION_CONFIG.ENABLED;

    return new SceneTransitionManager(
      scene,

      {
        fadeInDuration: enabled
          ? TRANSITION_CONFIG.DURATIONS.DEFAULT_FADE_IN
          : 0,

        fadeOutDuration: enabled
          ? TRANSITION_CONFIG.DURATIONS.DEFAULT_FADE_OUT
          : 0,

        ...options,

        color: {
          ...TRANSITION_CONFIG.COLOR,

          ...(options.color ?? {}),
        },
      },
    );
  }
}
