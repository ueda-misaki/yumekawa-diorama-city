export const catalogUrl = "https://api.plateauview.mlit.go.jp/datacatalog/plateau-datasets";
export const fallbackTileset = "https://api.plateauview.mlit.go.jp/datacatalog/3dtiles/all-bldg-lod2-latest/tileset.json";
export const yokohamaCityCode = "14100";
export const minatoMiraiWardCodes = ["14103", "14104"];
export const minatoMiraiTilesets = [
  "https://assets.cms.plateau.reearth.io/assets/72/f0f73f-48ab-4661-a6b6-38290e2e05fb/14100_yokohama-shi_city_2024_citygml_2_op_bldg_3dtiles_14103_nishi-ku_lod2_no_texture/tileset.json",
  "https://assets.cms.plateau.reearth.io/assets/db/a01618-1d97-4212-ba0f-4bee03df7a43/14100_yokohama-shi_city_2024_citygml_2_op_bldg_3dtiles_14104_naka-ku_lod2_no_texture/tileset.json",
];

export const cameraTour = {
  openingHoldSeconds: 4,
  minimumAspectRatio: 0.65,
  // Each duration is the travel time from this pose to the next.
  keyframes: [
    { longitude: 139.63475, latitude: 35.45565, height: 55, heading: 295, pitch: -34, range: 1230, seconds: 9 },
    { longitude: 139.63805, latitude: 35.45770, height: 36, heading: 245, pitch: -10, range: 580, seconds: 10 },
    { longitude: 139.63155, latitude: 35.45495, height: 135, heading: 270, pitch: -13, range: 545, seconds: 10 },
    { longitude: 139.63690, latitude: 35.45530, height: 66, heading: 340, pitch: -18, range: 440, seconds: 14 },
    { longitude: 139.63690, latitude: 35.45530, height: 66, heading: 520, pitch: -24, range: 475, seconds: 9 },
  ],
};

export const ferrisWheel = {
  longitude: 139.6369,
  latitude: 35.4553,
  baseHeight: 8,
  hubHeight: 58,
  radius: 50,
  rimBearingDegrees: 135,
  gondolas: 24,
  periodSeconds: 100,
};

export const lighting = { east: -0.45, north: 0.5, up: -1, intensity: 2.0 };
export const haze = { near: 2050, far: 4500, color: "#f2dce9", opacity: 0.48, density: 0.00008 };
export const loadTimeouts = { catalogMs: 8000, tilesetMs: 12000, visibilityMs: 18000 };
export const screenSpaceError = { light: 32, detail: 12 };
export const resolutionScale = { light: 0.8, detail: 1.0 };
export const buildingBands = [
  { minimum: 140, color: "#fff0bb" },
  { minimum: 60, color: "#aee9d4" },
  { minimum: 20, color: "#d3b9f5" },
  { minimum: 0, color: "#f8b8d1" },
];
