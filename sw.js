// 離線快取。改動程式或樣式後，把 V 加一；換掉同名的圖片時，把 ART 加一。
const V = 'cat-1', ART = 'cat-art-1', FONT = 'cat-font', KEEP = [V, ART, FONT];
const CORE = ['./', 'index.html', 'style.css', 'masks.js', 'data.js', 'meows.js', 'sound.js', 'puzzles.js', 'game.js', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png'];
const IMGS = `apples ball ball_none bedroom bedroom_cat cat cat_empty fireflies
 fireworks goldfish goldfish_none i_apple i_bowl i_cat i_chair i_leaf
 i_monkey i_moon i_umbrella jatte lilies music nightlane rainy
 red starry starry_nomoon t_apples t_ball t_bedroom t_cat t_fireflies
 t_fireworks t_goldfish t_jatte t_lilies t_music t_nightlane t_rainy t_red
 t_starry t_tiger t_troika t_wave tiger troika wave`.split(/\s+/).map(i => `img/${i}.webp`);

// 圖片一次全部存好，沒有網路也能玩到最後。少數幾張失敗沒關係，玩到時會再抓
const saveArt = async () => { const c = await caches.open(ART); await Promise.allSettled(IMGS.map(async u => { if (!await c.match(u)) await c.add(u) })) };
const saveCore = async () => { const c = await caches.open(V); await c.addAll(CORE.map(u => new Request(u, { cache: 'reload' }))) };
self.addEventListener('install', e => e.waitUntil(Promise.all([saveCore(), saveArt()]).then(() => self.skipWaiting())));

// 同一個網址底下還有別的作品（例如 after:impression），只清掉這個遊戲自己的舊快取
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('cat-') && !KEEP.includes(x)).map(x => caches.delete(x)))).then(() => self.clients.claim())));

// 先用存好的，沒有才上網抓並存起來。after:impression 更新時會清掉同網址的所有快取，這樣能自己補回來
const keep = async (e, name) => {
 const c = await caches.open(name), hit = await c.match(e.request, { ignoreSearch: name === V }); if (hit) return hit;
 const r = await fetch(e.request); if (r.ok || r.type === 'opaque') e.waitUntil(c.put(e.request, r.clone())); return r;
};
self.addEventListener('fetch', e => {
 const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
 if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return e.respondWith(keep(e, FONT));
 if (u.origin !== location.origin) return;
 if (u.pathname.includes('/img/')) return e.respondWith(keep(e, ART));
 e.respondWith(keep(e, V));
});
