/* © 2026 PrusArt Inc. All rights reserved. Proprietary software — see LICENSE. */
// Service worker: network-first, falls back to cache when offline.
// CACHE carries the release number (js/version.js), so old files are dropped on every release.
const CACHE = "tile-layout-1.99.0";
const SHELL = ["./", "./index.html", "./css/app.css", "./fonts/manrope.woff", "./js/version.js", "./js/00-store.js", "./js/01-i18n.js", "./js/02-core.js", "./js/03-engine.js", "./js/04-state.js", "./js/05-draw.js", "./js/06-interact.js", "./js/07-ui.js", "./js/08-actions.js", "./js/09-materials.js", "./js/10-pdf.js", "./js/11-edit.js", "./js/12-buildup.js", "./js/13-heating.js", "./js/15-niche.js", "./js/16-wizard.js", "./js/17-ux.js", "./js/18-texture.js", "./js/19-sync.js", "./js/20-kitchen.js", "./js/21-home.js", "./js/22-plan.js", "./js/23-nav.js", "./js/24-keypad.js", "./js/25-plan-view.js", "./js/26-plan-act.js", "./js/27-plan-build.js", "./js/28-piece.js", "./js/29-shower.js", "./js/30-photos.js", "./js/31-share.js", "./js/32-tips.js", "./js/33-guide.js", "./js/34-pony.js", "./js/35-window.js", "./js/36-bench.js", "./js/37-framing.js", "./js/38-ergo.js", "./js/39-motion.js", "./js/40-icons.js", "./js/41-measure.js", "./js/42-focus.js", "./js/43-sheet.js", "./js/44-press.js", "./js/45-layout.js", "./js/46-swipe-close.js", "./js/47-plan-draw.js", "./js/48-wall-state.js", "./js/49-newproj.js", "./js/50-tub-bow.js", "./js/51-defaults.js", "./js/52-variants.js", "./js/53-signoff.js", "./js/54-gcsheet.js", "./js/55-legal.js", "./js/56-underlay.js", "./js/57-pins.js", "./js/58-csv.js", "./js/59-voice.js", "./js/60-estimate.js", "./js/61-room3d.js", "./js/62-mudbed.js", "./js/63-outlets.js", "./js/64-journal.js", "./js/65-wide.js", "./js/66-tips2.js", "./js/67-panfit.js", "./js/68-panitems.js", "./js/69-planfloor.js", "./js/70-mep.js", "./js/71-anglefix.js", "./js/14-init.js", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  // sync data must always come from GitHub itself, never from an old saved copy
  if (e.request.url.startsWith("https://api.github.com/")) return;
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        const cp = r.clone();
        caches.open(CACHE).then((c) => c.put(e.request, cp));
        return r;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match("./index.html")))
  );
});
