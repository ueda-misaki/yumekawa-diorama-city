export const catalogUrl = "https://api.plateauview.mlit.go.jp/datacatalog/plateau-datasets";
export const fallbackTileset = "https://api.plateauview.mlit.go.jp/datacatalog/3dtiles/all-bldg-lod2-latest/tileset.json";
export const yokohamaCityCode = "14100";
export const minatoMiraiWardCodes = ["14103", "14104"];

export const orbit = {
  longitude: 139.63675,
  latitude: 35.45537,
  targetHeight: 85,
  range: 520,
  pitchDegrees: -19,
  periodSeconds: 36,
};

export const screenSpaceError = { light: 32, detail: 12 };
export const buildingBands = [
  { minimum: 140, color: "#fff0bb" },
  { minimum: 60, color: "#aee9d4" },
  { minimum: 20, color: "#d3b9f5" },
  { minimum: 0, color: "#f8b8d1" },
];
