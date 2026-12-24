import {Factory} from "@PS/scene";

export default class CustomFactory extends Factory {
  getItemByType(type, data) {
    const method = "get" + type;
    if (typeof this[method] === "function") {
      return this[method](data);
    }
  }
}

export const factory = new CustomFactory();
