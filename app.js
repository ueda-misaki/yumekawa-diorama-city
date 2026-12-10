import {
  buildingBands, buildingHeightOffset, cameraTour, catalogUrl, fallbackTileset, initialCameraViews,
  groundHeightOffset, groundTilesets, loadTimeouts, minatoMiraiTilesets, minatoMiraiWardCodes,
  resolutionScale, sceneLooks, screenSpaceError, yokohamaCityCode,
} from "./config.js?v=9";
import { configureSceneEffects, createCameraTour, createFerrisWheel, createLandmarkLabels } from "./scene-effects.js?v=9";
import { createTerrainProvider } from "./terrain.js?v=9";

const status = document.querySelector("#status");
const reload = document.querySelector("#reload");
const tour = document.querySelector("#tour");
const light = document.querySelector("#light");
const fps = document.querySelector("#fps");
const labels = document.querySelector("#labels");
const day = document.querySelector("#day");
const evening = document.querySelector("#evening");
const sceneElement = document.querySelector("#scene");

reload.addEventListener("click", () => location.reload());

function showFailure(error, ready = false) {
  const message = ready ? "3D描画が停止しました。" : "3D表示を開始できませんでした。";
  status.textContent = `${message} ${error.message ?? error}`;
  reload.hidden = false;
  console.error(error);
}

async function findYokohamaTilesets(signal) {
  const response = await fetch(catalogUrl, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(loadTimeouts.catalogMs)]),
  });
  if (!response.ok) throw new Error(`PLATEAU カタログ HTTP ${response.status}`);

  const { datasets } = await response.json();
  const buildings = datasets.filter((entry) =>
    entry.city_code === yokohamaCityCode && entry.type_en === "bldg" &&
    entry.format === "3D Tiles" && Number(entry.lod) === 2 &&
    entry.texture === true && !entry.interior && typeof entry.url === "string" && entry.url.startsWith("https://")
  ).sort((a, b) => b.year - a.year);

  const wards = minatoMiraiWardCodes.map((code) => buildings.find((entry) => entry.ward_code === code));
  const city = buildings.find((entry) => !entry.ward_code);
  if (city && !wards.every(Boolean)) return [city.url];
  return wards.filter(Boolean).map((entry) => entry.url);
}

function heightOffsetMatrix(C, tileset, meters) {
  const ellipsoid = C.Ellipsoid.WGS84;
  const center = ellipsoid.cartesianToCartographic(tileset.boundingSphere.center);
  const up = ellipsoid.geodeticSurfaceNormalCartographic(center);
  const translation = C.Cartesian3.multiplyByScalar(up, meters, new C.Cartesian3());
  return C.Matrix4.fromTranslation(translation);
}

async function start() {
  const params = new URLSearchParams(location.search);
  const initialLook = params.get("mode") === "dusk" ? "evening" : "day";
  const view = params.get("view");
  const initialView = Object.hasOwn(initialCameraViews, view) ? initialCameraViews[view] : undefined;
  const autoplay = params.get("tour") !== "off";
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
    terrainProvider: createTerrainProvider(C),
    terrainShadows: C.ShadowMode.DISABLED,
    useBrowserRecommendedResolution: true,
    msaaSamples: 1,
    skyBox: false,
    requestRenderMode: true,
    maximumRenderTimeChange: Infinity,
  });
  const scene = viewer.scene;
  const lifetime = new AbortController();
  const { signal } = lifetime;
  let ready = false;

  function fail(error) {
    if (signal.aborted) return;
    lifetime.abort();
    showFailure(error, ready);
    fps.textContent = "待機";
    tour.disabled = true;
    light.disabled = true;
    labels.disabled = true;
    day.disabled = true;
    evening.disabled = true;
    // A renderError listener runs inside Cesium's render loop.
    queueMicrotask(() => viewer.destroy());
  }

  try {
    scene.renderError.addEventListener((_scene, error) => fail(error));
    scene.globe.baseColor = C.Color.fromCssColorString("#dce8ea");
    scene.globe.depthTestAgainstTerrain = false;
    scene.screenSpaceCameraController.enableInputs = false;
    viewer.imageryLayers.addImageryProvider(new C.UrlTemplateImageryProvider({
      url: "https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg",
      maximumLevel: 18,
      rectangle: C.Rectangle.fromDegrees(139.58, 35.40, 139.70, 35.51),
    }));

    const applySceneLook = configureSceneEffects(C, scene);
    const wheel = createFerrisWheel(C, scene);
    function selectSceneLook(mode) {
      sceneElement.dataset.look = mode;
      wheel.setLook(sceneLooks[mode].wheel);
      applySceneLook(mode);
      day.setAttribute("aria-pressed", String(mode === "day"));
      evening.setAttribute("aria-pressed", String(mode === "evening"));
    }
    selectSceneLook(initialLook);
    day.disabled = false;
    evening.disabled = false;
    day.addEventListener("click", () => selectSceneLook("day"), { signal });
    evening.addEventListener("click", () => selectSceneLook("evening"), { signal });

    const showLabels = createLandmarkLabels(C, viewer);
    showLabels(labels.checked);
    labels.disabled = false;
    labels.addEventListener("change", () => showLabels(labels.checked), { signal });

    const moveCamera = createCameraTour(C, viewer, initialView);
    moveCamera(0);

    const clock = viewer.clock;
    clock.clockStep = C.ClockStep.SYSTEM_CLOCK;
    let playing = autoplay && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    let seconds = 0;
    let previousTime;
    const clockSample = new C.JulianDate();
    let sampleStart = 0;
    let frames = 0;

    function resetTiming() {
      previousTime = undefined;
      frames = 0;
      sampleStart = performance.now();
      fps.textContent = "待機";
    }

    function updatePlayback() {
      tour.textContent = playing ? "ツアーを一時停止" : "ツアーを再生";
      scene.requestRenderMode = !ready || !playing || document.hidden;
      resetTiming();
      scene.requestRender();
    }

    updatePlayback();
    tour.disabled = false;
    tour.addEventListener("click", () => {
      playing = !playing;
      updatePlayback();
    }, { signal });
    document.addEventListener("visibilitychange", updatePlayback, { signal });
    const resize = new ResizeObserver(() => {
      if (signal.aborted) return;
      moveCamera(seconds);
      scene.requestRender();
    });
    resize.observe(sceneElement);
    signal.addEventListener("abort", () => resize.disconnect(), { once: true });

    scene.preUpdate.addEventListener((_scene, time) => {
      if (!ready || !playing || document.hidden || signal.aborted) return;
      const dt = previousTime ? C.JulianDate.secondsDifference(time, previousTime) : 0;
      previousTime = C.JulianDate.clone(time, clockSample);
      const step = Math.min(cameraTour.maximumStepSeconds, Math.max(0, dt));
      if (step === 0) return;
      seconds += step;
      moveCamera(seconds);
      wheel.rotate(seconds);
    });
    scene.postRender.addEventListener(() => {
      if (!ready || !playing || document.hidden || signal.aborted) return;
      const now = performance.now();
      frames++;
      if (now - sampleStart >= 1000) {
        fps.textContent = `${Math.round(frames * 1000 / (now - sampleStart))} fps`;
        frames = 0;
        sampleStart = now;
      }
    });

    const loading = createTilesetLoader(C, viewer, signal, fail);
    loading.loadGround();
    const source = await loading.load();
    if (signal.aborted) return;

    await loading.waitForOpening();
    if (signal.aborted) return;

    status.textContent = source;
    ready = true;
    updatePlayback();
  } catch (error) {
    fail(error);
  }
}

function createTilesetLoader(C, viewer, signal, fail) {
  const scene = viewer.scene;
  const MH = "Number(${feature['bldg:measuredHeight']})";
  const H2 = "Number(${feature['measuredHeight']})";
  const H = `((${MH} > 0) ? ${MH} : ${H2})`;
  const style = new C.Cesium3DTileStyle({
    color: {
      conditions: [
        ...buildingBands.map(({ minimum, color }) => [
          `${H} ${minimum === 0 ? ">" : ">="} ${minimum}`, `color('${color}')`,
        ]),
        ["true", `color('#fff0f8')`],
      ],
    },
  });
  const tilesets = new Map();
  const ground = new Set();
  const mode = () => light.checked ? "light" : "detail";
  let source;
  let pendingRoots = 0;
  let slow = false;
  let visibilityTimer;
  let openingComplete = false;
  const rootErrors = [];
  signal.addEventListener("abort", () => clearTimeout(visibilityTimer), { once: true });
  const initialTilesLoaded = new Set();
  const visibleTiles = new Set();
  const removeOpeningListeners = [];
  const loadListeners = new Set();
  const notifyLoad = () => {
    for (const check of loadListeners) check();
  };

  function applyDetail() {
    viewer.resolutionScale = resolutionScale[mode()];
    for (const tileset of [...tilesets.values(), ...ground]) {
      tileset.maximumScreenSpaceError = screenSpaceError[mode()];
    }
    scene.requestRender();
  }

  light.disabled = false;
  light.addEventListener("change", applyDetail, { signal });
  applyDetail();

  function waitForLoad(predicate, milliseconds) {
    if (predicate() || signal.aborted) return Promise.resolve();
    return new Promise((resolve) => {
      function finish() {
        clearTimeout(timer);
        loadListeners.delete(check);
        signal.removeEventListener("abort", finish);
        resolve();
      }
      function check() {
        if (predicate()) finish();
      }
      const timer = milliseconds === undefined ? undefined : setTimeout(finish, milliseconds);
      loadListeners.add(check);
      signal.addEventListener("abort", finish, { once: true });
    });
  }

  function updateLoadingStatus() {
    if (signal.aborted || openingComplete) return;
    const message = visibleTiles.size === 0 && slow
      ? "建物タイルの読み込みに時間がかかっています"
      : "建物タイルを読み込み中";
    const progress = visibleTiles.size === 0 ? "" : `（可視タイル ${visibleTiles.size} 枚以上）`;
    status.textContent = `${source} · ${message}${progress}`;
  }

  async function addTileset(url) {
    let tileset;
    try {
      tileset = await C.Cesium3DTileset.fromUrl(url, {
        maximumScreenSpaceError: screenSpaceError[mode()],
        shadows: C.ShadowMode.DISABLED,
        colorBlendMode: C.Cesium3DTileColorBlendMode.HIGHLIGHT,
      });
    } catch (error) {
      if (!signal.aborted) {
        rootErrors.push(`${source} · ${error.message ?? error}`);
        console.warn("建物のTilesetを読み込めませんでした", url, error);
      }
      return;
    }

    if (signal.aborted) {
      tileset.destroy();
      return;
    }

    tileset.modelMatrix = heightOffsetMatrix(C, tileset, buildingHeightOffset);
    tileset.style = style;
    tileset.maximumScreenSpaceError = screenSpaceError[mode()];
    tileset.tileFailed.addEventListener((error) => console.warn(error.message, error.url));
    if (!openingComplete) {
      const removeInitialListener = tileset.initialTilesLoaded?.addEventListener(() => {
        initialTilesLoaded.add(tileset);
        notifyLoad();
      });
      const removeVisibleListener = tileset.tileVisible.addEventListener((tile) => {
        const { content } = tile;
        if (!(content.featuresLength > 0 || content.trianglesLength > 0)) return;
        if (signal.aborted || visibleTiles.size >= cameraTour.openingFallbackMinTiles || visibleTiles.has(tile)) return;
        visibleTiles.add(tile);
        updateLoadingStatus();
        notifyLoad();
      });
      if (removeInitialListener) removeOpeningListeners.push(removeInitialListener);
      removeOpeningListeners.push(removeVisibleListener);
    }
    scene.primitives.add(tileset);
    tilesets.set(url, tileset);
    scene.requestRender();
  }

  async function loadStage(urls, name) {
    source = name;
    slow = false;
    updateLoadingStatus();
    visibilityTimer = setTimeout(() => {
      slow = true;
      if (visibleTiles.size === 0) updateLoadingStatus();
    }, loadTimeouts.visibilityMs);

    const uniqueUrls = new Set(urls);
    pendingRoots = uniqueUrls.size;
    for (const url of uniqueUrls) {
      addTileset(url).catch(fail).finally(() => {
        pendingRoots--;
        notifyLoad();
      });
    }
    await waitForLoad(() => tilesets.size > 0 || pendingRoots === 0);
    if (signal.aborted || tilesets.size > 0) return !signal.aborted;

    clearTimeout(visibilityTimer);
    return false;
  }

  async function load() {
    if (await loadStage(minatoMiraiTilesets, "PLATEAU 横浜市 LOD2（西区・中区・テクスチャ付き）") || signal.aborted) {
      return source;
    }

    status.textContent = "横浜市の建物データを照会中";
    const catalogRequest = new AbortController();
    const catalog = findYokohamaTilesets(AbortSignal.any([signal, catalogRequest.signal])).catch((error) => {
      if (!signal.aborted && !catalogRequest.signal.aborted) {
        console.warn("カタログ経由で横浜市のTilesetを照会できませんでした", error);
      }
      return [];
    });
    const urls = await Promise.race([catalog, waitForLoad(() => catalogRequest.signal.aborted, loadTimeouts.catalogMs)]);
    catalogRequest.abort();
    notifyLoad();
    if (signal.aborted) return;
    if (urls?.length && await loadStage(urls, "PLATEAU 横浜市 LOD2")) return source;
    if (signal.aborted) return;
    if (await loadStage([fallbackTileset], "PLATEAU 全国LOD2（代替配信）")) return source;
    if (signal.aborted) return;

    throw new Error(`すべての配信元で建物のTilesetを初期化できませんでした。 ${rootErrors.join(" / ")}`);
  }

  async function waitForOpening() {
    await waitForLoad(() => visibleTiles.size > 0);
    const allInitialTilesLoaded = () =>
      pendingRoots === 0 && initialTilesLoaded.size === tilesets.size;
    await waitForLoad(allInitialTilesLoaded, loadTimeouts.initialTilesMs);
    if (!allInitialTilesLoaded()) {
      // Count distinct building tiles so repeated renders of one tile cannot start the tour.
      await waitForLoad(() => visibleTiles.size >= cameraTour.openingFallbackMinTiles);
    }
    openingComplete = true;
    clearTimeout(visibilityTimer);
    for (const remove of removeOpeningListeners) remove();
    visibleTiles.clear();
  }

  async function addGroundTileset({ type, url }) {
    const tileset = await C.Cesium3DTileset.fromUrl(url, { shadows: C.ShadowMode.DISABLED });
    if (signal.aborted) {
      tileset.destroy();
      return;
    }

    tileset.modelMatrix = heightOffsetMatrix(C, tileset, groundHeightOffset);
    tileset.maximumScreenSpaceError = screenSpaceError[mode()];
    tileset.tileFailed.addEventListener((error) => console.warn(type, error.message, error.url));
    scene.primitives.add(tileset);
    ground.add(tileset);
    scene.requestRender();
  }

  function loadGround() {
    for (const entry of groundTilesets) {
      addGroundTileset(entry).catch((error) => {
        if (!signal.aborted) console.warn("地面のTilesetを読み込めませんでした", entry.type, error);
      });
    }
  }

  return { load, loadGround, waitForOpening };
}

start().catch((error) => showFailure(error));
