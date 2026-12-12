// Tiny static server for local playtesting: `node serve.ts`, then
// open http://localhost:8080. Serves only the game/ folder.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "game");
const types: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
};

const server = createServer(async (request, response) => {
  const asked = decodeURIComponent(new URL(request.url || "/", "http://localhost").pathname);
  const relative = normalize(asked === "/" ? "index.html" : asked.slice(1));
  if (relative.startsWith("..")) {
    response.writeHead(403).end("outside the chart");
    return;
  }
  try {
    const body = await readFile(join(root, relative));
    response.writeHead(200, { "content-type": types[extname(relative)] || "application/octet-stream" });
    response.end(body);
  } catch {
    response.writeHead(404).end("uncharted");
  }
});

server.listen(8080, () => console.log("The Drowning Atlas at http://localhost:8080"));
