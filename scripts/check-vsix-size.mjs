import { stat } from "node:fs/promises";

const limitKilobytes = 150;
const [file] = process.argv.slice(2);

if (!file) {
  console.error("Usage: check-vsix-size.mjs <file.vsix>");
  process.exit(1);
}

const { size } = await stat(file);
const kilobytes = (size / 1024).toFixed(1);

if (size > limitKilobytes * 1024) {
  console.error(`${file}: ${kilobytes} KB exceeds ${limitKilobytes} KB`);
  process.exit(1);
}

process.stdout.write(`${file}: ${kilobytes} KB of ${limitKilobytes} KB\n`);
