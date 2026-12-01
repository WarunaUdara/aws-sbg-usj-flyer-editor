import { createRoot } from "react-dom/client";
import App from "./App.tsx";

createRoot(document.getElementById("root")!).render(<App />);

const OFFLINE_CACHE = "builder-studio-pro-v2-2";

async function primeOfflineCache(): Promise<void> {
  if (!("caches" in window)) return;
  const urls = new Set<string>([
    "./",
    "./llms.txt",
    "./templates.json",
    "./schema/project.schema.json",
    "./examples/agent-starter.builder.json",
    "./manifest.webmanifest",
    "./icon.svg",
    "./assets/builtin-portrait.webp",
    "./assets/aws-logo-white.svg",
    "./assets/aws-logo-dark.svg",
    "./assets/aws-logo-white.webp",
    "./assets/aws-logo-dark.webp",
    ...Array.from({ length: 10 }, (_, index) => `./assets/ref-${index}.webp`),
  ]);
  for (const entry of performance.getEntriesByType("resource")) {
    const url = new URL(entry.name);
    if (url.origin === location.origin) urls.add(url.pathname + url.search);
  }
  const cache = await caches.open(OFFLINE_CACHE);
  await Promise.all(
    [...urls].map((url) =>
      cache.add(url).catch(() => {
        // A single missing optional asset must not abort the whole cache warm-up.
      }),
    ),
  );
}

if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`)
      .then(() => primeOfflineCache())
      .catch(() => {
        // Offline cache is a progressive enhancement; the editor still works without it.
      });
  });
}
