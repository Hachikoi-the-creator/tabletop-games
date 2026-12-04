import type { Server } from "node:http";
import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";
import { attachMultiplayer } from "./server/attach.ts";

/** Runs the multiplayer rooms inside the dev and preview servers, so no second process is needed. */
function multiplayer(): Plugin {
  const attach = (httpServer: unknown) => {
    if (!httpServer) return;
    const server = httpServer as Server;
    const dispose = attachMultiplayer(server);
    server.once("close", dispose);
  };
  return {
    name: "tabletop-multiplayer",
    configureServer(server) {
      attach(server.httpServer);
    },
    configurePreviewServer(server) {
      attach(server.httpServer);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), multiplayer()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: "./src/test/setup.ts",
  },
});
