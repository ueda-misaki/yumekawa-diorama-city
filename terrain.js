const heightmapSize = 64;
const maxDemLevel = 14;
const demUrl = "https://cyberjapandata.gsi.go.jp/xyz/dem_png";
const maxCachedTiles = 64;

function decodeElevation(red, green, blue) {
  const value = red * 65536 + green * 256 + blue;
  if (value === 0x800000) return 0;
  return (value > 0x800000 ? value - 0x1000000 : value) / 100;
}

async function loadDemTile(url) {
  const image = new Image();
  image.crossOrigin = "anonymous";
  await new Promise((resolve, reject) => {
    image.onload = resolve;
    image.onerror = reject;
    image.src = url;
  });

  const { width, height } = image;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  // Read the original RGB values before sampling so colors never blend.
  context.drawImage(image, 0, 0);
  const { data } = context.getImageData(0, 0, width, height);
  return { data, width, height };
}

export function createTerrainProvider(C) {
  const tiles = new Map();

  async function sampleTerrain(x, y, level) {
    const heights = new Float32Array(heightmapSize * heightmapSize);
    const sourceLevel = Math.min(level, maxDemLevel);
    const scale = 2 ** (level - sourceLevel);
    const sourceX = Math.floor(x / scale);
    const sourceY = Math.floor(y / scale);
    const url = `${demUrl}/${sourceLevel}/${sourceX}/${sourceY}.png`;
    let tile = tiles.get(url);
    if (!tile) {
      tile = loadDemTile(url);
      tiles.set(url, tile);
      if (tiles.size > maxCachedTiles) tiles.delete(tiles.keys().next().value);
    }

    try {
      const { data, width, height } = await tile;
      const offsetX = x % scale;
      const offsetY = y % scale;
      for (let row = 0; row < heightmapSize; row++) {
        const v = (offsetY + row / (heightmapSize - 1)) / scale;
        const pixelY = Math.min(height - 1, Math.floor(v * height));
        for (let column = 0; column < heightmapSize; column++) {
          const u = (offsetX + column / (heightmapSize - 1)) / scale;
          const pixelX = Math.min(width - 1, Math.floor(u * width));
          const pixel = (pixelY * width + pixelX) * 4;
          heights[row * heightmapSize + column] = decodeElevation(data[pixel], data[pixel + 1], data[pixel + 2]);
        }
      }
    } catch {
      if (tiles.get(url) === tile) tiles.delete(url);
    }
    return heights;
  }

  return new C.CustomHeightmapTerrainProvider({
    width: heightmapSize,
    height: heightmapSize,
    tilingScheme: new C.WebMercatorTilingScheme(),
    credit: "国土地理院 標高タイル（DEM10B）",
    callback: sampleTerrain,
  });
}
