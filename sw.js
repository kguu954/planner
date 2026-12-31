// 인터넷이 없어도 열리도록 앱 파일을 보관한다. 연결되면 항상 새 파일을 먼저 받는다.
const C = 'planner-1';
const FONT = 'https://cdn.jsdelivr.net/npm/@noonnu/roka-bold@0.1.0/fonts/rokabold-normal.woff';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(C);
  await c.addAll(FILES);
  await c.add(FONT).catch(() => {});
  self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  // 같은 주소를 쓰는 다른 앱의 보관함은 건드리지 않는다
  for (const k of await caches.keys()) if (k.startsWith('planner-') && k !== C) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const mine = r.url.startsWith(self.registration.scope);
  if (!mine && r.url !== FONT) return;
  e.respondWith((async () => {
    const c = await caches.open(C);
    if (!mine) {
      const hit = await c.match(r.url);
      if (hit) return hit;
    }
    try {
      const res = await fetch(r.url, mine ? { cache: 'no-cache' } : { mode: 'cors' });
      if (res.ok) c.put(r.url, res.clone());
      return res;
    } catch (err) {
      return (await c.match(r.url)) || (r.mode === 'navigate' && await c.match('./')) || Response.error();
    }
  })());
});
