// Ready templates for landing pages, stores and booking sites. Each is a complete,
// checked config that the user fills in with their own text. Loaded only when opened.
const FILES = {
  "site-software": () => import("./site-software.json"),
  "site-local": () => import("./site-local.json"),
  "store-coffee": () => import("./store-coffee.json"),
  "store-handmade": () => import("./store-handmade.json"),
  "booking-studio": () => import("./booking-studio.json"),
  "booking-clinic": () => import("./booking-clinic.json"),
};

export async function loadTemplate(id) {
  if (!FILES[id]) throw new Error("This template does not exist. Go back and choose another.");
  return (await FILES[id]()).default;
}
