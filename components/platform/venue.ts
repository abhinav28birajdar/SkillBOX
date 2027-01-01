export function coordinates(lat: string, lon: string) {
  const parse = (v: string, max: number) => {
    if (
      !/^-?(?:\d{1,3})(?:\.\d+)?$/.test(v.trim()) ||
      Math.abs(Number(v)) > max
    )
      throw Error(
        "Use decimal latitude from −85 to 85 and longitude from −180 to 180.",
      );
    return Math.round(Number(v) * 1e4);
  };
  return { lat_e4: parse(lat, 85), lon_e4: parse(lon, 180) };
}
export function mapUrl(point?: { lat_e4: number; lon_e4: number }) {
  const host = "https://www.openstreetmap.org";
  if (!point)
    return {
      embed: host + "/export/embed.html?bbox=-170,-65,170,80&layer=mapnik",
      open: host,
    };
  const lat = point.lat_e4 / 10000,
    lon = point.lon_e4 / 10000;
  coordinates(String(lat), String(lon));
  const bbox = [
    Math.max(-180, lon - 0.012),
    Math.max(-85.05, lat - 0.01),
    Math.min(180, lon + 0.012),
    Math.min(85.05, lat + 0.01),
  ]
    .map((n) => n.toFixed(4))
    .join(",");
  return {
    embed:
      host +
      "/export/embed.html?bbox=" +
      bbox +
      "&layer=mapnik&marker=" +
      lat +
      "," +
      lon,
    open:
      host + "/?mlat=" + lat + "&mlon=" + lon + "#map=16/" + lat + "/" + lon,
    directions:
      "https://www.google.com/maps/dir/?api=1&destination=" +
      encodeURIComponent(lat + "," + lon),
  };
}
export type Origin = { latitude: number; longitude: number };
export function distanceKm(
  origin: Origin,
  venue: { lat_e4: number; lon_e4: number },
) {
  const { latitude: lat, longitude: lon } = origin;
  if (
    !Number.isFinite(lat) ||
    Math.abs(lat) > 90 ||
    !Number.isFinite(lon) ||
    Math.abs(lon) > 180
  )
    throw Error("Location unavailable");
  const r = Math.PI / 180,
    lat2 = venue.lat_e4 / 1e4,
    lon2 = venue.lon_e4 / 1e4;
  const h =
    Math.sin(((lat2 - lat) * r) / 2) ** 2 +
    Math.cos(lat * r) *
      Math.cos(lat2 * r) *
      Math.sin(((lon2 - lon) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, Math.max(0, h))));
}
export function orderedVenues<
  T extends { name: string; lat_e4: number; lon_e4: number; topics: string[] },
>(items: T[], query: string, origin?: Origin) {
  const term = query.trim().toLowerCase();
  const results = items
    .filter(
      (v) =>
        !term ||
        [v.name, ...v.topics].some((s) => s.toLowerCase().includes(term)),
    )
    .map((v) => ({ ...v, km: origin ? distanceKm(origin, v) : undefined }));
  if (origin)
    results.sort((a, b) => a.km! - b.km! || a.name.localeCompare(b.name));
  return results;
}
export function worldPoint(
  { lat_e4, lon_e4 }: { lat_e4: number; lon_e4: number },
  zoom: number,
) {
  const size = 256 * 2 ** zoom;
  return {
    x: ((lon_e4 / 1e4 + 180) / 360) * size,
    y:
      ((1 - Math.asinh(Math.tan((lat_e4 * Math.PI) / 1800000)) / Math.PI) *
        size) /
      2,
  };
}
export function tileLayout(
  x: number,
  y: number,
  width: number,
  height: number,
  zoom: number,
) {
  const count = 2 ** zoom,
    tiles = [];
  for (let i = Math.floor(x / 256); i < Math.ceil((x + width) / 256); i++)
    for (
      let j = Math.max(0, Math.floor(y / 256));
      j < Math.min(count, Math.ceil((y + height) / 256));
      j++
    ) {
      const col = ((i % count) + count) % count;
      tiles.push({
        uri:
          "https://tile.openstreetmap.org/" +
          zoom +
          "/" +
          col +
          "/" +
          j +
          ".png",
        left: i * 256 - x,
        top: j * 256 - y,
      });
    }
  return tiles;
}
