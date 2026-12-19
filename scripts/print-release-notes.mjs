import { readFile } from "node:fs/promises";

const releaseHeading = /^#{2,3} \[?\d+\.\d+\.\d+/m;
const changelog = await readFile("CHANGELOG.md", "utf8");
const latestRelease = changelog
  .split(/^(?=#{2,3} \[?\d+\.\d+\.\d+)/m)
  .find((section) => releaseHeading.test(section));

if (!latestRelease) {
  console.error("No release section found in CHANGELOG.md");
  process.exit(1);
}

process.stdout.write(`${latestRelease.replace(/^.*\n/, "").trim()}\n`);
