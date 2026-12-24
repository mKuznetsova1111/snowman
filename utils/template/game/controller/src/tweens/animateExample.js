import {GsapLabel} from "@PS/animations";
import {tweensContext} from "./tweensContext";

export function animateExample(view) {
  if (!view) return;
  const animation = tweensContext.add({id: "example"});
  <% if (engine === "pixi") { %>view.scale.set(1);
  <% } else { %>view.scale.set(1, 1, 1);
  <% } %>

  animation
    .register("scale", new GsapLabel())
    .to("scale", {
      target: view.scale,
      x: 1.2,
      y: 1.2,
      <% if (engine === "threejs") { %>z: 1.2,
      <% } %>
      duration: 1,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut",
    });

  animation.play();
}
