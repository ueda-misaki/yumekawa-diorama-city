export const catalogUrl = "https://api.plateauview.mlit.go.jp/datacatalog/plateau-datasets";
export const fallbackTileset = "https://api.plateauview.mlit.go.jp/datacatalog/3dtiles/all-bldg-lod2-latest/tileset.json";
export const yokohamaCityCode = "14100";
export const minatoMiraiWardCodes = ["14103", "14104"];
export const minatoMiraiTilesets = [
  "https://assets.cms.plateau.reearth.io/assets/72/f0f73f-48ab-4661-a6b6-38290e2e05fb/14100_yokohama-shi_city_2024_citygml_2_op_bldg_3dtiles_14103_nishi-ku_lod2_no_texture/tileset.json",
  "https://assets.cms.plateau.reearth.io/assets/db/a01618-1d97-4212-ba0f-4bee03df7a43/14100_yokohama-shi_city_2024_citygml_2_op_bldg_3dtiles_14104_naka-ku_lod2_no_texture/tileset.json",
];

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
