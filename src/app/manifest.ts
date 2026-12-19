import type { MetadataRoute } from "next";

// A minimal web manifest (P6), so "Add to Home Screen" shows Pip and the
// app's colors. No service worker: the app does not work offline before its
// first load (D2 is about the network failing after load).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Oops, Pip!",
    short_name: "Oops, Pip!",
    description: "Pip is learning math. Can you check Pip's answers?",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#fffbeb",   // --color-cream
    theme_color: "#a78bfa",        // --color-primary
    icons: [
      // app/icon.svg is the favicon; its URL carries a hash, so the manifest
      // uses the same drawing at a fixed path in public/icons/.
      { src: "/icons/pip.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icons/pip-maskable.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
      { src: "/icons/pip-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/pip-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
