import {AnimationContext} from "@PS/animations";
import {GameMachine} from "../../constants/states";

export const tweensContext = new AnimationContext({namespace: GameMachine.name});
