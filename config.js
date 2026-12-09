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
  openingFallbackMinTiles: 2,
  maximumStepSeconds: 0.1,
  minimumAspectRatio: 0.65,
  // Each duration is the travel time from this pose to the next.
  keyframes: [
    { longitude: 139.63465, latitude: 35.45525, height: 115, heading: 315, pitch: -23, range: 1010, seconds: 9 },
    { longitude: 139.63805, latitude: 35.45770, height: 36, heading: 245, pitch: -10, range: 580, seconds: 10 },
    { longitude: 139.63155, latitude: 35.45495, height: 180, heading: 270, pitch: -13, range: 545, seconds: 10 },
    { longitude: 139.63690, latitude: 35.45530, height: 66, heading: 340, pitch: -18, range: 440, seconds: 14 },
    { longitude: 139.63690, latitude: 35.45530, height: 66, heading: 520, pitch: -24, range: 475, seconds: 9 },
    { longitude: 139.64250, latitude: 35.45200, height: 34, heading: 575, pitch: -20, range: 365, seconds: 8 },
  ],
};

export const ferrisWheel = {
  longitude: 139.6369,
  latitude: 35.4553,
  baseHeight: 8,
  hubHeight: 58,
  radius: 50,
  faceBearingDegrees: 135,
  gondolas: 24,
  periodSeconds: 100,
};

export const sceneLooks = {
  day: {
    light: { east: -0.18, north: 0.22, up: -1, intensity: 3.0, color: "#ffffff" },
    backgroundColor: "#e5e5f4",
    hazeColor: "#f2dce9",
    wheel: { rim: "#ff8fbd", glowPower: 0.23, cabins: ["#fff0bb", "#ffd5e7"], outline: "#f391bd" },
  },
  evening: {
    light: { east: 0.85, north: 0.24, up: -0.60, intensity: 1.6, color: "#ffbf91" },
    backgroundColor: "#ffd1ac",
    hazeColor: "#ffb596",
    hazeOpacity: 0.60,
    wheel: {
      rim: "#ff65a6", glowPower: 0.36, cabins: ["#ffbb63", "#ff95cd"], outline: "#fff0c9",
      bulbs: ["#ff89c4", "#ffed88"],
    },
  },
};
export const haze = { near: 2050, far: 4500, opacity: 0.48, density: 0.00008 };
export const colorGrade = { enabled: true, lift: 0.26, saturation: 0.9, contrast: 0.94, strength: 0.9 };

export const landmarks = [
  {
    name: "ランドマークタワー", longitude: 139.63167, latitude: 35.45472, height: 320,
    fontSize: 17, distanceScale: [450, 1, 3000, 0.85],
  },
  {
    name: "コスモクロック21",
    longitude: ferrisWheel.longitude,
    latitude: ferrisWheel.latitude,
    height: ferrisWheel.baseHeight + ferrisWheel.hubHeight + ferrisWheel.radius + 14,
  },
  { name: "パシフィコ横浜", longitude: 139.63639, latitude: 35.45833, height: 60 },
  { name: "インターコンチネンタルホテル", longitude: 139.63720, latitude: 35.45760, height: 160 },
  { name: "横浜赤レンガ倉庫", longitude: 139.64250, latitude: 35.45200, height: 34, displayDistance: 500 },
  { name: "日本丸メモリアルパーク", longitude: 139.63345, latitude: 35.45448, height: 55, displayDistance: 1200 },
];
export const loadTimeouts = { catalogMs: 8000, visibilityMs: 25000, initialTilesMs: 25000 };
export const screenSpaceError = { light: 32, detail: 12 };
export const resolutionScale = { light: 0.8, detail: 1.0 };
export const buildingBands = [
  { minimum: 140, color: "#fdf3d5" },
  { minimum: 60, color: "#c9ecde" },
  { minimum: 20, color: "#ded3f8" },
  { minimum: 0, color: "#f6d2e0" },
];
