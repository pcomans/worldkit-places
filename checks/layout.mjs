// Checks that this repository holds one place, `world`, and nothing beside it.
//   node checks/layout.mjs [folder]
import { execFileSync } from "node:child_process";

const TOP = new Set([".github", ".gitignore", "AGENTS.md", "CLAUDE.md", "LICENSE-MIT", "LICENSE-ODbL.txt", "LICENSE.md", "README.md", "assets.lock.json", "checks", "cities.txt", "hydrant-tops.json", "teleports.txt", "world"]);
const files = execFileSync("git", ["-C", process.argv[2] ?? ".", "ls-files", "-z"], { encoding: "utf8", maxBuffer: 256 << 20 }).split("\0").filter(Boolean);
if (files.length === 0) throw Error("No tracked files to check");

const problems = new Set();
for (const file of files) {
  const [top] = file.split("/");
  if (!TOP.has(top)) problems.add(`${top}: not part of this repository's layout. A new area goes into world/place.json (AGENTS.md)`);
  const selection = /^world\/world\/selections\/([^/]+)/u.exec(file)?.[1];
  if (selection && selection !== "world") problems.add(`world/world/selections/${selection}: a second selection. Measure in the world's own frame (AGENTS.md)`);
  if (/(^|\/)place\.json$/u.test(file) && file !== "world/place.json") problems.add(`${file}: a second place. world/place.json is the only one (AGENTS.md)`);
}
for (const problem of problems) console.error(problem);
if (problems.size) process.exitCode = 1;
else console.log(`One place, ${files.length} files`);
