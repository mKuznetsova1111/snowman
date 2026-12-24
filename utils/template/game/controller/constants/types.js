import {Collection, State} from "@PS/ecs";
import {states} from "./states";
import {EXAMPLE} from "../src/assets/config";
import View from "../src/components/View";

export const GAME = "game";

export const types = {
  [GAME]: {
    components: [
      {Class: State, props: {states}},
      {Class: Collection, props: {group: "side-effects"}},
    ],
  },
  [EXAMPLE]: {
    components: [
      {Class: View},
      {Class: Collection, props: {group: "side-effects"}},
    ],
  },
};

export const Types = types;
