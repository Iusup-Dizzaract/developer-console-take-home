import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// One code base, one build per brand. The brand is the Vite mode:
// `vite --mode brickyard`. Anything else (tests, plain `vite`) is Polarfox.
const BRAND_PORTS = { polarfox: 5173, brickyard: 5174 } as const;
type BrandId = keyof typeof BRAND_PORTS;

export default defineConfig(({ mode }) => {
  const brand: BrandId = mode in BRAND_PORTS ? (mode as BrandId) : "polarfox";
  const server = {
    port: BRAND_PORTS[brand],
    strictPort: true,
    proxy: {
      // In production the backend resolves the provider from the host name.
      "/api": {
        target: `http://localhost:${process.env.MOCK_API_PORT ?? 4000}`,
        headers: { "x-provider": brand },
      },
    },
  };

  return {
    plugins: [react(), tailwindcss()],
    define: { "import.meta.env.VITE_BRAND": JSON.stringify(brand) },
    resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
    server,
    preview: server,
    build: { outDir: `dist/${brand}` },
    test: { include: ["src/**/*.test.ts"], environment: "node" },
  };
});
