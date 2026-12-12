// Hand-in program: copy the game and its screenshots to the output
// directory and write the dossier the judge reads. Paths resolve
// against this file, never the caller's working directory.
import { cpSync, mkdirSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const root = dirname(fileURLToPath(import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR
  ? resolve(process.env.MAKEFUN_OUTPUT_DIR)
  : "/output";

function handIn(): void {
  mkdirSync(output, { recursive: true });
  for (const part of ["game", "screenshots"]) {
    const from = join(root, part);
    const to = join(output, part);
    if (!existsSync(from)) throw new Error("missing " + part + "/ beside main.ts");
    rmSync(to, { recursive: true, force: true });
    cpSync(from, to, { recursive: true });
  }
  const dossier = buildDossier(output, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
  });
  writeFileSync(join(output, "dossier.json"), dossier);
  console.log("dossier.json: " + dossier.length + " bytes -> " + output);
}

handIn();
