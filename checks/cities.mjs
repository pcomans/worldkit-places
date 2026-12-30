// Checks cities.txt, and writes its links into the website's vercel.json when one is named.
//   node checks/cities.mjs [vercel.json]
import { readFileSync, writeFileSync } from "node:fs";

const cities = readFileSync(new URL("../cities.txt", import.meta.url), "utf8").split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#")).map((line) => {
  const [, city, at] = /^([a-z0-9]+(?:-[a-z0-9]+)*):\s*(\S+)$/u.exec(line) ?? [];
  const [lat, lon, height, heading, pitch, ...more] = at?.split(",") ?? [];
  const numbers = [lat, lon, heading, pitch, ...(height === "ground" ? [] : [height])];
  if (!city || more.length || !numbers.every((n) => /^-?\d+(\.\d+)?$/u.test(n)) || Math.abs(lat) > 84 || Math.abs(lon) > 180) {
    throw Error(`cities.txt: ${JSON.stringify(line)} is not <city>: <lat>,<lon>,<height|ground>,<heading>,<pitch>`);
  }
  return { city, at };
});
const names = cities.map((c) => c.city);
const twice = names.find((name, i) => names.indexOf(name) !== i);
if (twice) throw Error(`cities.txt: ${twice} is listed twice`);

const [site] = process.argv.slice(2);
if (site) {
  const config = JSON.parse(readFileSync(site, "utf8"));
  // Every link right below /play is a city's, so one that left the list goes.
  const others = (config.redirects ?? []).filter((r) => !/^\/play\/[^/]+\/?$/u.test(r.source));
  // Not permanent: a browser would keep the old spot for good.
  const links = cities.flatMap(({ city, at }) => ["", "/"].map((end) => ({ source: `/play/${city}${end}`, destination: `/play/?at=${at}`, permanent: false })));
  writeFileSync(site, `${JSON.stringify({ ...config, redirects: [...others, ...links] }, null, 1)}\n`);
}
console.log(`${site ? `Wrote links into ${site}` : "The list is right"}: ${names.join(", ")}`);
