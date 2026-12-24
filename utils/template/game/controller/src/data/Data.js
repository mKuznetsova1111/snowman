import {CustomData} from "@PS/scene";
<% if (architecture === "ecs") { %>import {types as typesConfig} from "../../constants/types";
<% } %>
export default class Data extends CustomData {
  manifestLink = "/assets/games/<%= className %>/settings.json";
<% if (architecture === "ecs") { %>  types = typesConfig;
<% } %>}

export const data = new Data();
