import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize, resolve } from "node:path";
import { attachMultiplayer } from "./attach.ts";

const root = resolve(import.meta.dirname, "../dist");
const port = Number(process.env.PORT ?? 8787);

const types: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".json": "application/json",
  ".mp3": "audio/mpeg",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};

async function fileFor(url: string) {
  const path = decodeURIComponent(new URL(url, "http://localhost").pathname);
  const candidate = normalize(join(root, path));
  if (!candidate.startsWith(root)) return null;
  try {
    const info = await stat(candidate);
    if (info.isFile()) return candidate;
  } catch {
    // Unknown paths fall through to the app shell.
  }
  return join(root, "index.html");
}

const server = createServer(async (request, response) => {
  const file = await fileFor(request.url ?? "/");
  if (!file) {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, {
    "Content-Type": types[extname(file)] ?? "application/octet-stream",
  });
  createReadStream(file)
    .on("error", () => response.destroy())
    .pipe(response);
});

attachMultiplayer(server);

server.listen(port, () => {
  console.log(`Tabletop Clubhouse on http://localhost:${port}`);
});
