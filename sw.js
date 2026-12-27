// Service worker: simpan salinan fail app supaya ia boleh dibuka tanpa internet.
// Rekod job TIADA di sini. Rekod kekal dalam localStorage.
const NAMA_CACHE = "side-income-v8";
const FAIL_APP = [
  "./",
  "index.html",
  "style.css?v=8",
  "app.js?v=8",
  "analitik.js?v=8",
  "kalendar.js?v=8",
  "manifest.webmanifest",
  "ikon/logo-e1-192.png",
  "ikon/logo-e1-512.png",
  "ikon/logo-e1-apple.png",
];
const HOS_FONT = ["fonts.googleapis.com", "fonts.gstatic.com"];

// 1. PASANG: simpan semua fail app.
self.addEventListener("install", (event) => {
  // "reload" ambil fail terus dari internet, bukan salinan lama dalam simpanan browser.
  const permintaan = FAIL_APP.map((fail) => new Request(fail, { cache: "reload" }));
  event.waitUntil(caches.open(NAMA_CACHE).then((cache) => cache.addAll(permintaan)));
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
    // "no-cache" tanya laman dulu sama ada fail berubah, supaya semua fail datang dari versi yang sama.
    const jawapan = await fetch(request.url, { cache: "no-cache" });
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
