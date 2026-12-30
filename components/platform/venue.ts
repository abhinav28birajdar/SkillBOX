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
