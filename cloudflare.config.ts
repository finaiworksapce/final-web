import { bindings, defineConfig, defineWorker } from "cf/config";
import { createWorkersCacheConfig } from "@vinext/cloudflare/cache/config";

const cache = await createWorkersCacheConfig();

export default defineConfig({
  worker: defineWorker({
    ...cache,
    name: "final-web",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-18",
    domains: ["finaiworkspace.com", "www.finaiworkspace.com"],
    workersDev: false,
    previewUrls: false,
    observability: {
      enabled: true,
      traces: { enabled: true },
    },
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: [
        "/*",
        "!/_next/static/*",
        "!/*/_next/static/*",
        "!/images/*",
        "!/data/*",
        "!/fonts/*",
        "!/logos/*",
        "!/social/*",
        "!/favicon.ico",
        "!/favicon.png",
        "!/apple-touch-icon.png",
        "!/icon*.png",
        "!/logo.*",
        "!/manifest.json",
        "!/sw.js",
        "!/llms.txt",
      ],
    },
    env: {
      ...cache.env,
      ASSETS: bindings.assets(),
    },
  }),
});
