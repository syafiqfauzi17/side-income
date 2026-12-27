// Service worker: simpan salinan fail app supaya ia boleh dibuka tanpa internet.
// Rekod job TIADA di sini. Rekod kekal dalam localStorage.
const NAMA_CACHE = "side-income-v5";
const FAIL_APP = [
  "./",
  "index.html",
  "style.css",
  "app.js",
  "analitik.js",
  "kalendar.js",
  "manifest.webmanifest",
  "ikon/ikon-192.png",
  "ikon/ikon-512.png",
  "ikon/ikon-bulat-512.png",
  "ikon/ikon-apple.png",
];
const HOS_FONT = ["fonts.googleapis.com", "fonts.gstatic.com"];

// 1. PASANG: simpan semua fail app.
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(NAMA_CACHE).then((cache) => cache.addAll(FAIL_APP)));
  self.skipWaiting();
});

// 2. AKTIF: buang cache versi lama app ini.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((semua) =>
      Promise.all(
        semua
          .filter((nama) => nama.startsWith("side-income-") && nama !== NAMA_CACHE)
          .map((nama) => caches.delete(nama)),
      ),
    ),
  );
  self.clients.claim();
});

// 3. AMBIL FAIL: cuba internet dulu, guna salinan bila tiada internet.
async function internetDulu(request) {
  const cache = await caches.open(NAMA_CACHE);
  try {
    const jawapan = await fetch(request);
    if (jawapan.ok) await cache.put(request, jawapan.clone());
    return jawapan;
  } catch (ralat) {
    const salinan = await cache.match(request, { ignoreSearch: true });
    if (salinan) return salinan;
    throw ralat;
  }
}

// Font jarang berubah, jadi guna salinan dulu.
async function salinanDulu(request) {
  const cache = await caches.open(NAMA_CACHE);
  const salinan = await cache.match(request);
  if (salinan) return salinan;

  const jawapan = await fetch(request);
  // Jawapan "opaque" ialah fail dari laman lain yang tak boleh dibaca kod, tapi boleh disimpan.
  if (jawapan.ok || jawapan.type === "opaque") await cache.put(request, jawapan.clone());
  return jawapan;
}

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);

  if (HOS_FONT.includes(url.hostname)) {
    event.respondWith(salinanDulu(event.request));
  } else if (url.origin === self.location.origin) {
    event.respondWith(internetDulu(event.request));
  }
});
