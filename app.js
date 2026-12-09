import {
  buildingBands, catalogUrl, fallbackTileset, minatoMiraiTilesets, minatoMiraiWardCodes, orbit,
  screenSpaceError, yokohamaCityCode,
} from "./config.js";

const status = document.querySelector("#status");
const tour = document.querySelector("#tour");
const light = document.querySelector("#light");
const fps = document.querySelector("#fps");

async function findYokohamaTilesets() {
  const response = await fetch(catalogUrl, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error(`PLATEAU カタログ HTTP ${response.status}`);

  const { datasets } = await response.json();
  const buildings = datasets.filter((entry) =>
    entry.city_code === yokohamaCityCode && entry.type_en === "bldg" &&
    entry.format === "3D Tiles" && Number(entry.lod) === 2 &&
    !entry.interior && typeof entry.url === "string" && entry.url.startsWith("https://")
  ).sort((a, b) => b.year - a.year || Number(a.texture === true) - Number(b.texture === true));

  const wards = minatoMiraiWardCodes.map((code) => buildings.find((entry) => entry.ward_code === code));
  const city = buildings.find((entry) => !entry.ward_code);
  if (wards.every(Boolean)) return wards.map((entry) => entry.url);
  return city ? [city.url] : [];
}

async function start() {
  const C = window.Cesium;
  if (!C) throw new Error("CesiumJS を取得できませんでした。");
  C.Ion.defaultAccessToken = undefined;
  const viewer = new C.Viewer("scene", {
    baseLayer: false,
    baseLayerPicker: false,
    geocoder: false,
    animation: false,
    timeline: false,
    homeButton: false,
    infoBox: false,
    sceneModePicker: false,
    selectionIndicator: false,
    navigationHelpButton: false,
    fullscreenButton: false,
    shadows: false,
    terrainShadows: C.ShadowMode.DISABLED,
    useBrowserRecommendedResolution: true,
    msaaSamples: 1,
    skyBox: false,
  });
  viewer.resolutionScale = 1;
  viewer.scene.renderError.addEventListener((_scene, error) => {
    status.textContent = "3D描画が停止しました。";
    fps.textContent = "— fps";
    console.error(error);
  });
  viewer.scene.backgroundColor = C.Color.fromCssColorString("#e5e5f4");
  viewer.scene.globe.baseColor = C.Color.fromCssColorString("#dce8ea");
  viewer.scene.screenSpaceCameraController.enableInputs = false;
  viewer.imageryLayers.addImageryProvider(new C.UrlTemplateImageryProvider({
    url: "https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png",
    maximumLevel: 16,
    rectangle: C.Rectangle.fromDegrees(139.58, 35.40, 139.70, 35.51),
  }));

  const target = C.Cartesian3.fromDegrees(orbit.longitude, orbit.latitude, orbit.targetHeight);
  const offset = new C.HeadingPitchRange(Math.PI, C.Math.toRadians(orbit.pitchDegrees), orbit.range);
  const moveCamera = (seconds) => {
    offset.heading = Math.PI + seconds * C.Math.TWO_PI / orbit.periodSeconds;
    viewer.camera.lookAt(target, offset);
  };
  moveCamera(0);

  let playing = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  let seconds = 0;
  function updateTourButton() {
    tour.textContent = playing ? "ツアーを一時停止" : "ツアーを再生";
  }
  updateTourButton();
  tour.disabled = false;
  tour.addEventListener("click", () => {
    playing = !playing;
    updateTourButton();
  });

  let lastFrame = performance.now();
  let sampleStart = lastFrame;
  let frames = 0;
  viewer.scene.postRender.addEventListener(() => {
    const now = performance.now();
    if (playing) {
      seconds = (seconds + Math.min(now - lastFrame, 100) / 1000) % orbit.periodSeconds;
      moveCamera(seconds);
    }
    lastFrame = now;
    frames++;
    if (now - sampleStart >= 1000) {
      fps.textContent = `${Math.round(frames * 1000 / (now - sampleStart))} fps`;
      frames = 0;
      sampleStart = now;
    }
  });

  const MH = "Number(${feature['bldg:measuredHeight']})";
  const H2 = "Number(${feature['measuredHeight']})";
  const H = `((${MH} > 0) ? ${MH} : ${H2})`;
  const style = new C.Cesium3DTileStyle({
    color: {
      conditions: [
        ...buildingBands.map(({ minimum, color }) => [
          `${H} ${minimum === 0 ? ">" : ">="} ${minimum}`, `color('${color}')`,
        ]),
        ["true", "color('#eadde8')"],
      ],
    },
  });
  const currentSse = () => light.checked ? screenSpaceError.light : screenSpaceError.detail;

  async function loadTilesets(urls) {
    const results = await Promise.allSettled(urls.map((url) => C.Cesium3DTileset.fromUrl(url, {
      maximumScreenSpaceError: currentSse(),
      shadows: C.ShadowMode.DISABLED,
      colorBlendMode: C.Cesium3DTileColorBlendMode.REPLACE,
    })));
    const loaded = results.flatMap((result) => result.status === "fulfilled" ? [result.value] : []);
    if (loaded.length !== urls.length) {
      loaded.forEach((tileset) => tileset.destroy());
      throw results.find((result) => result.status === "rejected").reason;
    }
    return loaded;
  }

  let tilesets;
  let source = "PLATEAU 横浜市 LOD2";
  status.textContent = `${source} 西区・中区のTilesetを読み込み中`;
  try {
    tilesets = await loadTilesets(minatoMiraiTilesets);
  } catch (error) {
    console.warn("西区・中区の直接配信Tilesetを読み込めませんでした", error);
    status.textContent = "横浜市の建物データを照会中";
    try {
      const urls = await findYokohamaTilesets();
      if (urls.length) tilesets = await loadTilesets(urls);
    } catch (catalogError) {
      console.warn("カタログ経由で横浜市のTilesetを読み込めませんでした", catalogError);
    }
  }
  if (!tilesets) {
    source = "PLATEAU 全国LOD2（代替配信）";
    status.textContent = `${source}を読み込み中`;
    tilesets = await loadTilesets([fallbackTileset]);
  }

  let failed = false;
  for (const tileset of tilesets) {
    tileset.style = style;
    tileset.tileFailed.addEventListener((error) => {
      failed = true;
      status.textContent = `${source} · 一部のタイルを取得できません`;
      console.warn(error.message, error.url);
    });
    viewer.scene.primitives.add(tileset);
  }

  // Report actual visible content rather than only a successful tileset.json fetch.
  status.textContent = `${source} · 建物タイルを読み込み中`;
  for (const tileset of tilesets) {
    const removeListener = tileset.tileVisible.addEventListener((tile) => {
      if (tile.content.featuresLength === 0 && tile.content.trianglesLength === 0) return;
      removeListener();
      if (!failed) status.textContent = source;
    });
  }
  light.disabled = false;
  light.addEventListener("change", () => {
    for (const tileset of tilesets) tileset.maximumScreenSpaceError = currentSse();
  });
}

start().catch((error) => {
  status.textContent = `3D表示を開始できませんでした。 ${error.message ?? error}`;
  console.error(error);
});
