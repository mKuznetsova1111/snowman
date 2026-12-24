export const imgToPicture = img => {
  return typeof img === "string" ? {imgAttr: {src: img}} : img;
};
