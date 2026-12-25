// 展廳、對話、道具、進度。謎題本身在 puzzles.js，內容在 data.js。
const ICON = {
 bell: '<svg viewBox="0 0 40 40"><circle cx="20" cy="22" r="14" fill="#e9b53c" stroke="#5b3a10" stroke-width="2"/><path d="M7 20h26M20 27v8" stroke="#5b3a10" stroke-width="2.4" fill="none"/><circle cx="20" cy="26" r="3" fill="#5b3a10"/><path d="M15 9a5 5 0 0 1 10 0" fill="none" stroke="#c23a24" stroke-width="3.4"/></svg>',
 ball: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="15" fill="#d8452e"/><circle cx="14.5" cy="14" r="4" fill="#ffb7a3"/></svg>',
 fish: FISH, score: '<svg viewBox="0 0 40 40"><path d="M5 12h30M5 18h30M5 24h30M5 30h30" stroke="#17233d" stroke-width="1"/><circle cx="11" cy="28" r="4" fill="#2456b8"/><circle cx="20" cy="22" r="4" fill="#c22a3a"/><circle cx="30" cy="16" r="4" fill="#e39a1c"/><path d="M15 28V12M24 22V7M34 16V4" stroke="#17233d" stroke-width="2"/></svg>',
 light: '<svg viewBox="0 0 40 40"><circle cx="13" cy="14" r="8" fill="#fff3a8" opacity=".6"/><circle cx="13" cy="14" r="3.4" fill="#ffd84a"/><circle cx="28" cy="12" r="6" fill="#fff3a8" opacity=".6"/><circle cx="28" cy="12" r="2.6" fill="#ffd84a"/><circle cx="21" cy="27" r="9" fill="#fff3a8" opacity=".6"/><circle cx="21" cy="27" r="3.8" fill="#ffd84a"/></svg>',
 back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>', card: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M12.500 5v14M15 13h4M15 16h4"/></svg>',
 on: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11"/></svg>', off: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6"/></svg>'
};
const PEEK = '<svg viewBox="0 0 90 60" aria-hidden="true"><path d="M12 60C8 38 14 26 16 4c10 5 15 11 18 15 7-2 15-2 22 0 3-4 8-10 18-15 2 22 8 34 4 56Z" fill="#fbf5e6" stroke="#2b2320" stroke-width="2.400" stroke-linejoin="round"/><path d="M20 12c5 3 7 6 9 9l-8 6Z M70 12c-5 3-7 6-9 9l8 6Z" fill="#efaaa5"/><ellipse cx="32" cy="38" rx="4" ry="5.500" fill="#2b2320"/><ellipse cx="58" cy="38" rx="4" ry="5.500" fill="#2b2320"/><circle cx="33.500" cy="36" r="1.400" fill="#fff"/><circle cx="59.500" cy="36" r="1.400" fill="#fff"/><path d="M42 47h6l-3 3.500Z" fill="#d8452e"/><path d="M4 42l14 2M4 50l14-1M86 42l-14 2M86 50l-14-1" stroke="#2b2320" stroke-width="1.500" fill="none"/></svg>';

const app = document.getElementById('app'), KEY = 'cat-out-of-painting', ALL = HALLS.flatMap(h => h.art), REST = ALL.filter(i => i !== 'cat');
const fresh = () => ({ v: 1, done: {}, items: [], used: [], met: {}, paws: [], hall: 0, sound: true, view: '', ended: false, ms: 0 });
let S; try { S = { ...fresh(), ...JSON.parse(localStorage.getItem(KEY)) } } catch { S = fresh() }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch { } };
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
const itemPic = id => ICON[id] ? `<span class="pic">${ICON[id]}</span>` : `<span class="pic"><img src="img/i_${id}.webp" alt=""></span>`;
const hallOpen = h => h === 0 || HALLS[h - 1].art.every(a => S.done[a]);
const allDone = () => REST.every(a => S.done[a]);
const has = id => S.items.includes(id);
let screen = 0; // 每換一個畫面就加一，讓上一個畫面的動畫和計時停下來
const clock = () => { const n = Object.keys(S.done).length, m = S.ended ? 360 : Math.round(n / ALL.length * 330); return `${m < 60 ? '午夜 12' : '清晨 ' + Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}` };

// ── 對話 ──
const face = id => { const [n, art, x, y, z] = FACES[id]; return `<span class="face" style="--u:url(img/${art}.webp);--z:${z};--x:${x};--y:${y}" data-a="${art}"></span>` };
const ratioOf = {}; // 每幅畫的寬高比，載入後記住，裁頭像時要用
const loadImg = src => new Promise((ok, no) => { const i = new Image; i.onload = () => ok(i); i.onerror = no; i.src = src });
const fitFaces = root => root.querySelectorAll('.face').forEach(async f => { const a = f.dataset.a; try { ratioOf[a] ??= await loadImg(`img/t_${a}.webp`).then(i => i.naturalWidth / i.naturalHeight) } catch { return } const r = ratioOf[a], z = +f.style.getPropertyValue('--z'), x = +f.style.getPropertyValue('--x'), y = +f.style.getPropertyValue('--y'), w = r >= 1 ? z * r : z, h = r >= 1 ? z : z / r, p = (c, s) => Math.max(0, Math.min(100, (c / 100 * s - .5) / (s - 1) * 100)); css(f, { backgroundImage: f.style.getPropertyValue('--u'), backgroundSize: `${w * 100}% ${h * 100}%`, backgroundPosition: `${p(x, w)}% ${p(y, h)}%` }) });
const talk = lines => new Promise(ok => { const id = screen, box = el('div', 'talk', '', document.body); box.setAttribute('role', 'dialog'); let i = -1;
 const next = () => { if (id !== screen || ++i >= lines.length) { box.remove(); removeEventListener('keydown', k); return ok() } const [who, text] = lines[i]; Sound.tap(); if (who === 'cat' && text.startsWith('喵')) Sound.meow(); box.innerHTML = `<button class="sheet">${face(who)}<span class="words"><b>${FACES[who][0]}</b><span>${text}</span></span><i>${i < lines.length - 1 ? '點一下繼續' : '知道了'}</i></button>`; fitFaces(box); box.firstChild.focus({ preventScroll: true }) };
 const k = e => { if (e.key === 'Escape') next() }; addEventListener('keydown', k); box.onclick = next; next() });
const modal = (html, cls = '') => { const m = el('div', 'modal ' + cls, `<div class="paper">${html}</div>`, document.body); m.setAttribute('role', 'dialog'); const close = () => { m.remove(); m.onclosed?.() }; m.onclick = e => { if (e.target === m || e.target.closest('[data-close]')) close() }; m.close = close; return m };
const cards = () => { Sound.tap(); const got = REST.filter(a => S.done[a]); modal(`<h2>貓的明信片</h2>${got.length ? `<div class="cards">${got.map(a => `<figure><img src="img/t_${a}.webp" alt=""><figcaption>${LEVELS[a].card.replace(/\n/g, '<br>')}<small>《${LEVELS[a].t}》</small></figcaption></figure>`).join('')}</div>` : '<p>還沒有收到。貓每離開一幅畫，就會留下一張。</p>'}<button class="btn main" data-close>關起來</button>`, 'wide') };

const soundButton = () => { const b = app.querySelector('#snd'), draw = () => { b.innerHTML = S.sound ? ICON.on : ICON.off; b.setAttribute('aria-pressed', S.sound) }; draw(); b.onclick = () => { S.sound = !S.sound; Sound.set(S.sound); save(); draw(); Sound.tap(); Sound.music() } };

// ── 展廳 ──
function hub(peek) {
 screen++; const me = screen; app.className = 'hub'; const n = Object.keys(S.done).length;
 app.innerHTML = `<header><div><h1>貓從畫裡跑掉了</h1><p>${clock()}　修好 ${n}／${ALL.length} 幅</p></div><button class="icon" id="cards" aria-label="貓的明信片">${ICON.card}</button><button class="icon" id="snd" aria-label="聲音開關"></button></header>
 <div class="halls" id="halls">${HALLS.map((h, i) => { const open = hallOpen(i); return `<section class="hall ${open ? '' : 'shut'}" style="--wall:${h.wall}" aria-label="${h.t}"><div class="sign"><h2>${h.t}</h2><p>${open ? h.sub : '修好前一間的畫，這裡的燈才會亮'}</p></div><div class="hang n${h.art.length}">${h.art.map(a => frame(a, open)).join('')}</div><div class="floor"></div></section>` }).join('')}</div>
 <nav class="tabs" aria-label="展間">${HALLS.map((h, i) => `<button data-h="${i}" aria-label="${h.t}">${i ? '一二三四'[i - 1] : '入口'}</button>`).join('')}</nav>
 <footer class="bag"><b>道具</b><div>${S.items.length ? S.items.map(i => `<button class="item" data-i="${i}" aria-label="${ITEMS[i].t}">${itemPic(i)}</button>`).join('') : '<p>畫裡找到的東西會放在這裡</p>'}</div></footer>`;
 const halls = app.querySelector('#halls'), tabs = [...app.querySelectorAll('.tabs button')], goto = (i, smooth = true) => halls.scrollTo({ left: i * halls.clientWidth, behavior: smooth && !reduced ? 'smooth' : 'instant' });
 const mark = () => { const i = Math.round(halls.scrollLeft / (halls.clientWidth || 1)); if (me !== screen) return; S.hall = i; tabs.forEach((t, j) => { t.toggleAttribute('aria-current', j === i); t.classList.toggle('shut', !hallOpen(j)) }) };
 halls.onscroll = mark; tabs.forEach((t, i) => t.onclick = () => { Sound.tap(); goto(i) }); goto(S.hall, false); mark();
 soundButton();
 app.querySelector('#cards').onclick = cards;
 app.querySelectorAll('.item').forEach(b => b.onclick = () => { const i = b.dataset.i; Sound.tap(); modal(`<div class="big">${itemPic(i)}</div><h2>${ITEMS[i].t}</h2><p>${ITEMS[i].d}</p><button class="btn main" data-close>收好</button>`) });
 app.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { const a = b.dataset.a; Sound.tap(); if (b.closest('.shut')) return modal('<h2>這裡還沒開燈</h2><p>把前一個展間的四幅畫都修好，貓的掌印就會帶你過來。</p><button class="btn main" data-close>好</button>'); a === 'cat' && S.done.cat ? (allDone() && !S.ended ? finale() : view(a)) : S.done[a] ? view(a) : level(a) });
 // 貓偶爾從畫框後面探頭，點牠會叫一聲跑掉
 const spots = [...app.querySelectorAll('.hall:not(.shut) .frame:not(.solo)')]; if (S.done.cat && !allDone() && spots.length) (async () => { await wait(peek ? 1300 : 4000); while (me === screen) { const f = spots.filter(f => f.closest('.hall') === halls.children[S.hall]); if (f.length) { const p = el('button', 'peek', PEEK, f[Math.floor(Math.random() * f.length)].parentElement); p.setAttribute('aria-label', '貓'); p.onclick = () => { Sound.meow(); p.classList.add('bye') }; await wait(5200); p.remove() } await wait(9000) } })();
 Sound.quiet(false); Sound.music(); save();
}
const frame = (a, open) => { const l = LEVELS[a], d = S.done[a], want = !d && (l.need || []).some(n => !has(n)); let badge = d ? `<span class="paws" aria-label="${d} 枚掌印">${[1, 2, 3].map(i => `<i class="${i <= d ? 'on' : ''}">${PAW}</i>`).join('')}</span>` : open ? `<span class="todo">${want ? '缺東西' : '待修復'}</span>` : ''; if (a === 'cat' && d) badge = S.ended ? `<span class="todo ok">貓在家</span>` : allDone() ? '<span class="todo go">貓回來了？</span>' : '<span class="todo">等貓回家</span>';
 const img = a === 'cat' && !S.ended ? 'cat_empty' : 't_' + a; return `<div class="spot"><button class="frame ${d ? 'done' : ''} ${a === 'cat' ? 'solo' : ''}" data-a="${a}" aria-label="《${l.t}》"><img src="img/${img}.webp" alt=""></button><p>${l.t}</p>${badge}</div>` };

// ── 一關 ──
function stageScreen(a, title) {
 screen++; const me = screen; Sound.quiet(a === 'troika'); Sound.music(); app.className = 'level';
 app.innerHTML = `<header><button class="icon" id="back" aria-label="回展廳">${ICON.back}</button><h1>${title}</h1><button class="icon" id="snd" aria-label="聲音開關"></button><button class="btn small" id="hint" hidden>提示</button></header><p class="tip" id="tip" aria-live="polite"></p><div class="area" id="area"><div class="stage" id="stage"></div></div><div class="ui" id="ui"></div>`;
 const $ = s => app.querySelector(s), area = $('#area'), stage = $('#stage'), ui = $('#ui'), sizers = []; let ratio = 1, zoom = 1, mode = '', sayEl;
 const fit = () => { if (me !== screen) return ro.disconnect(); const W = area.clientWidth - 14, H = area.clientHeight - 14; if (W < 1 || H < 1) return; let w, h; stage.classList.remove('pair', 'side');
  if (mode === 'pair') { const col = Math.min(W, (H - 8) / 2 * ratio), row = Math.min((W - 8) / 2, H * ratio), side = row > col; stage.classList.add('pair'); stage.classList.toggle('side', side); css(stage, { '--hw': Math.max(row, col) + 'px', '--hh': Math.max(row, col) / ratio + 'px', width: 'auto', height: 'auto' }); return }
  w = Math.min(W, H * ratio); if (zoom > 1) { w = Math.max(w, Math.min(W * zoom, H * ratio)) } h = w / ratio; css(stage, { width: Math.round(w) + 'px', height: Math.round(h) + 'px' }); area.classList.toggle('pan', w > W + 1); sizers.forEach(f => f()) };
 soundButton(); const ro = new ResizeObserver(fit); ro.observe(area); $('#back').onclick = () => { Sound.tap(); hub() };
 return { $, stage, ui, area, fit, live: () => me === screen,
  ratio(r, m = '') { ratio = r; mode = m; fit() }, zoom(z) { zoom = z; fit(); area.scrollLeft = (area.scrollWidth - area.clientWidth) / 2 }, onsize(f) { sizers.push(f); f() },
  scrollTo(x) { area.scrollTo({ left: stage.offsetWidth * x / 100 - area.clientWidth / 2, behavior: 'smooth' }) },
  tip(t) { $('#tip').innerHTML = t }, say(t) { sayEl?.remove(); const e = sayEl = el('p', 'note', t, app); e.setAttribute('role', 'status'); setTimeout(() => e.remove(), 2600 + t.length * 60) },
  bg(src, cls = '') { const i = el('img', 'art ' + cls, '', stage); i.src = src; i.alt = ''; i.draggable = false; return i },
  loop(f) { let last = performance.now(); const t = now => { if (me !== screen) return; f(Math.min(60, now - last)); last = now; requestAnimationFrame(t) }; requestAnimationFrame(t) }, cards };
}
// 從道具欄挑東西來用。挑錯會有回應，挑對才往下
const useItem = (c, needs, wrong) => new Promise(ok => { const left = new Set(needs), box = el('div', 'use', '', c.ui); const draw = () => { box.innerHTML = `<p>要用哪一個道具？</p><div>${S.items.map(i => `<button class="item" data-i="${i}">${itemPic(i)}<span>${ITEMS[i].t}</span></button>`).join('')}</div>`; box.querySelectorAll('.item').forEach(b => b.onclick = async () => { const i = b.dataset.i; if (!left.has(i)) { Sound.no(); b.classList.add('shake'); setTimeout(() => b.classList.remove('shake'), 400); return c.say(wrong) } left.delete(i); S.items = S.items.filter(x => x !== i); S.used.push(i); save(); Sound.item(); const e = el('i', 'given', itemPic(i), c.stage); setTimeout(() => e.remove(), 1500); if (left.size) { draw(); c.tip(`還要一樣東西`) } else { box.remove(); await wait(1400); ok() } }) }; draw() });

async function run(c, name, conf, l, art) { // 跑一個謎題，回傳用了幾次提示
 const ctx = { ...c, img: `img/${art}.webp`, look: `img/${l.look || art}.webp`, image: await loadImg(`img/${art}.webp`) }; if (!c.live()) return new Promise(() => { }); ctx.stage.innerHTML = ''; ctx.ui.innerHTML = ''; ctx.ratio(ctx.image.naturalWidth / ctx.image.naturalHeight); if (l.tip) ctx.tip(l.tip);
 let used = 0, k = 0; const btn = c.$('#hint'); btn.hidden = false;
 return new Promise(ok => { let ended = false; ctx.done = () => { if (ended || !c.live()) return; ended = true; btn.hidden = true; ok(used) }; const p = PLAY[name](ctx, conf);
  btn.onclick = () => { Sound.tap(); const h = l.hints?.[k] ?? 'auto'; if (h !== 'auto') { k++; used++; return c.say(h) } if (p.auto() === false) return c.say('先等一下，馬上就輪到你。'); k++; used++ } });
}
async function level(a, again) {
 const l = LEVELS[a], c = stageScreen(a, `《${l.t}》`), look = `img/${l.look || a}.webp`; let im; try { im = await loadImg(look) } catch { c.tip('圖片沒有載入成功。請檢查網路，再回展廳重新打開。'); return } if (!c.live()) return;
 c.ratio(im.naturalWidth / im.naturalHeight); c.bg(look, 'arrive'); c.tip(`${l.a}，${l.y}`);
 if (!again) {
  await talk(l.intro); if (!c.live()) return; S.met[a] = 1; save();
  if (l.need && !l.need.every(n => S.used.includes(n))) { const need = l.need.filter(n => !S.used.includes(n)), lack = need.filter(n => !has(n));
   if (lack.length) { c.tip('手邊還沒有合適的東西'); el('p', 'lack', `先去修別的畫，也許會找到。${lack.length === 1 && !S.done[ITEMS[lack[0]].from] ? `<br>線索：去《${LEVELS[ITEMS[lack[0]].from].t}》看看。` : ''}`, c.ui); button('回展廳', c.ui, () => hub(), 'main'); return }
   c.tip(l.wrong && need.length > 1 ? '挑出需要的兩樣東西' : '挑一樣東西給對方'); await useItem(c, need, l.wrong); if (!c.live()) return; await talk(l.ready); if (!c.live()) return } }
 const hints = await run(c, ...l.play, l, a); if (!c.live()) return; win(a, c, hints, again);
}
async function win(a, c, hints, again) {
 const l = LEVELS[a], stars = Math.max(1, 3 - hints), first = !S.done[a]; Sound.win(); c.ui.innerHTML = ''; c.stage.innerHTML = ''; c.stage.className = 'stage'; c.zoom(1); c.bg(`img/${l.look && a === 'cat' ? l.look : a}.webp`, 'bloom'); c.ratio(c.stage.firstChild.naturalWidth / c.stage.firstChild.naturalHeight || await loadImg(`img/${a}.webp`).then(i => i.naturalWidth / i.naturalHeight)); c.tip('修好了');
 S.done[a] = Math.max(S.done[a] || 0, stars); if (first && l.gain) S.items.push(l.gain); save(); await wait(1500); if (!c.live()) return; if (again) return view(a);
 await talk(l.win); if (!c.live()) return;
 const next = HALLS.findIndex(h => h.art.includes(a)), opened = first && next < HALLS.length - 1 && hallOpen(next + 1), last = first && allDone();
 const m = modal(`${l.gain ? `<div class="big">${itemPic(l.gain)}</div><h2>拿到了${ITEMS[l.gain].t}</h2><p>${ITEMS[l.gain].d}</p>` : a === 'cat' ? `<h2>追蹤開始</h2><p>貓的掌印往第一展間去了。</p>` : ''}${l.card ? `<div class="post"><img src="img/t_${a}.webp" alt=""><p>${l.card.replace(/\n/g, '<br>')}</p></div>` : ''}<p class="paws lg">${[1, 2, 3].map(i => `<i class="${i <= stars ? 'on' : ''}">${PAW}</i>`).join('')}</p>${a !== 'cat' && opened ? `<p><b>${HALLS[next + 1].t}的燈亮了。</b></p>` : ''}<button class="btn main" data-close>${last ? '回入口找貓' : '回展廳'}</button>${a === 'cat' ? '' : '<button class="btn" id="see">看看這幅畫</button>'}`); if (l.gain) Sound.item();
 m.querySelector('#see')?.addEventListener('click', () => { m.onclosed = null; m.remove(); view(a, opened ? next + 1 : null) }); m.onclosed = () => { if (opened) S.hall = next + 1; if (last) S.hall = 0; hub(true) };
}
// 修好的畫：說明、藏起來的掌印、再玩一次
async function view(a) {
 const l = LEVELS[a], c = stageScreen(a, `《${l.t}》`), im = await loadImg(`img/${a}.webp`); if (!c.live()) return; c.ratio(im.naturalWidth / im.naturalHeight); if (a === 'cat') windowView(c, S.ended ? S.view : '', S.ended); else c.bg(`img/${a}.webp`); c.tip(`${l.a}，${l.y}，${l.museum}`);
 if (l.paw && !S.paws.includes(a)) { const p = el('button', 'hidden-paw', PAW, c.stage); p.setAttribute('aria-label', '藏起來的掌印'); at(p, ...l.paw); p.onclick = () => { S.paws.push(a); save(); Sound.good(); p.classList.add('got'); c.say(`找到藏起來的掌印了！已經有 ${S.paws.length}／${REST.length} 枚。`); setTimeout(() => p.remove(), 900); q.textContent = '藏起來的掌印：找到了' } }
 el('p', 'about', l.note, c.ui); const q = l.paw ? el('p', 'about', S.paws.includes(a) ? '藏起來的掌印：找到了' : '這幅畫裡還藏著一枚淡淡的掌印，找找看。', c.ui) : null; const r = el('div', 'row', '', c.ui); if (a === 'cat' && S.ended) button('換一個窗景', r, () => chooseView(c), 'main'); else if (a !== 'cat') button('再玩一次', r, () => level(a, true)); r.insertAdjacentHTML('beforeend', `<a class="btn" href="${l.src}" target="_blank" rel="noopener">作品資料</a>`); if (a === 'cat' && S.ended) button('從頭開始', r, () => { const m = modal('<h2>從頭開始？</h2><p>道具、明信片和掌印都會清掉。</p><button class="btn main" id="yes">清掉，從頭開始</button><button class="btn" data-close>不要</button>'); m.querySelector('#yes').onclick = () => { m.remove(); const s = S.sound; S = fresh(); S.sound = s; save(); title() } }); c.fit();
}
// 貓的窗戶：窗景換成別的畫，窗框和貓留在前面
function windowView(c, v, cat) { c.stage.innerHTML = ''; c.bg('img/cat_empty.webp'); if (v) { const V = VIEWS.find(x => x[0] === v), w = css(el('div', 'fill paint', '', c.stage), { '--m': `url(${MASKS.cat_view})` }), i = el('img', 'outside', '', w); i.src = `img/${v}.webp`; i.alt = V[1]; i.style.objectPosition = V[2] } if (cat) { const i = el('img', 'homecat', '', c.stage); i.src = 'img/i_cat.webp'; i.alt = '白貓'; i.onclick = Sound.meow } }
function chooseView(c, ok) { c.ui.innerHTML = ''; c.tip('選一個窗景給貓'); const r = el('div', 'views', '', c.ui), set = v => { S.view = v; save(); windowView(c, v, true); [...r.children].forEach(b => b.toggleAttribute('aria-current', b.dataset.v === v)) }; VIEWS.forEach(([v, t]) => { const b = el('button', '', `<img src="img/t_${v || 'cat'}.webp" alt=""><span>${t}</span>`, r); b.dataset.v = v; b.onclick = () => { Sound.pick(); set(v) } }); button(ok ? '就選這個' : '選好了', c.ui, () => ok ? ok() : view('cat'), 'main'); set(S.view); c.fit() }

async function finale() {
 const c = stageScreen('cat', '入口'), im = await loadImg('img/cat_empty.webp'), F = FINALE, base = () => { c.stage.innerHTML = ''; c.stage.className = 'stage'; c.ui.innerHTML = ''; c.ratio(im.naturalWidth / im.naturalHeight); windowView(c, '', false) }; base(); c.tip('貓就在附近');
 if (!S.used.includes('bell')) { await talk(F.intro); if (!c.live()) return; c.tip('讓貓聽見熟悉的聲音'); await useItem(c, F.need, F.wrong); Sound.bell(); await wait(500); if (!c.live()) return }
 if (!S.used.includes('ball')) { await talk(F.ready); if (!c.live()) return; await run(c, 'hide', { rounds: [[3, 5, 750], [4, 7, 700], [5, 9, 650]] }, { hints: ['auto', 'auto', 'auto'] }, 'cat'); if (!c.live()) return; base(); await talk(F.afterHide); if (!c.live()) return; c.tip('陪貓玩一下'); await useItem(c, F.need2, F.wrong2); if (!c.live()) return }
 base(); windowView(c, '', true); c.stage.lastChild.classList.add('jump'); Sound.meow(); await wait(1300); await talk(F.back); if (!c.live()) return;
 await new Promise(ok => chooseView(c, ok)); if (!c.live()) return; S.ended = true; save(); c.ui.innerHTML = ''; c.tip('早上 6:00'); c.fit(); Sound.win(); await wait(1800); if (!c.live()) return;
 const paws = Object.entries(S.done).reduce((s, [, v]) => s + v, 0), m = modal(`<h2>貓回家了</h2><p>${F.end.replace(/\n/g, '<br>')}</p><p class="total"><b>${paws}</b>／${ALL.length * 3} 枚掌印　<b>${S.paws.length}</b>／${REST.length} 枚藏起來的掌印</p><p>窗景隨時可以換，每幅畫也都能重玩。</p><button class="btn main" data-close>陪貓看一下窗外</button>`); m.onclosed = () => view('cat');
}
function title() {
 screen++; app.className = 'title'; const on = Object.keys(S.done).length || S.met.cat; app.innerHTML = `<div class="cover"><img src="img/cat_empty.webp" alt="廣重的版畫，窗台上沒有貓"></div><div class="lead"><h1>貓從畫裡<br>跑掉了</h1><p>美術館的夜班，十七幅名畫，一隻想看看外面的貓。</p><button class="btn main" id="go">${on ? '繼續找貓' : '開始找貓'}</button><p class="fine">有聲音會更好玩，進度會存在這台裝置上</p></div>`;
 app.querySelector('#go').onclick = () => { Sound.set(S.sound); Sound.good(); Sound.music(); S.done.cat ? hub(true) : level('cat') };
}
title();
