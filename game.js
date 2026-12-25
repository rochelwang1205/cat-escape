// 展廳、對話、道具、進度。謎題本身在 puzzles.js，內容在 data.js。
const ICON = {
 bell: '<svg viewBox="0 0 40 40"><circle cx="20" cy="22" r="14" fill="#e9b53c" stroke="#5b3a10" stroke-width="2"/><path d="M7 20h26M20 27v8" stroke="#5b3a10" stroke-width="2.4" fill="none"/><circle cx="20" cy="26" r="3" fill="#5b3a10"/><path d="M15 9a5 5 0 0 1 10 0" fill="none" stroke="#c23a24" stroke-width="3.4"/></svg>',
 ball: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="15" fill="#d8452e"/><circle cx="14.5" cy="14" r="4" fill="#ffb7a3"/></svg>',
 umbrella: '<svg viewBox="0 0 40 40"><path d="M21 9l-3 26" stroke="#5b3a10" stroke-width="2.2" stroke-linecap="round"/><path d="M3 20C6 9 14 5 22 6c9 1 15 8 15 17-4-3-8-3-11 0-3-4-8-5-12-1-3-3-7-4-11-2Z" fill="#d8602f" stroke="#8c3417" stroke-width="1.500" stroke-linejoin="round"/><path d="M22 6c-5 4-8 9-8 16M22 6c4 5 5 11 4 17" stroke="#8c3417" fill="none"/></svg>',
 how: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.700.300-1 .800-1 1.700M12 16.800v.100"/></svg>',
 back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>', card: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M12.500 5v14M15 13h4M15 16h4"/></svg>',
 on: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11"/></svg>', off: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6"/></svg>'
};
const PEEK = '<svg viewBox="0 0 90 60" aria-hidden="true"><path d="M12 60C8 38 14 26 16 4c10 5 15 11 18 15 7-2 15-2 22 0 3-4 8-10 18-15 2 22 8 34 4 56Z" fill="#fbf5e6" stroke="#2b2320" stroke-width="2.400" stroke-linejoin="round"/><path d="M20 12c5 3 7 6 9 9l-8 6Z M70 12c-5 3-7 6-9 9l8 6Z" fill="#efaaa5"/><ellipse cx="32" cy="38" rx="4" ry="5.500" fill="#2b2320"/><ellipse cx="58" cy="38" rx="4" ry="5.500" fill="#2b2320"/><circle cx="33.500" cy="36" r="1.400" fill="#fff"/><circle cx="59.500" cy="36" r="1.400" fill="#fff"/><path d="M42 47h6l-3 3.500Z" fill="#d8452e"/><path d="M4 42l14 2M4 50l14-1M86 42l-14 2M86 50l-14-1" stroke="#2b2320" stroke-width="1.500" fill="none"/></svg>';

const app = document.getElementById('app'), KEY = 'cat-out-of-painting', ALL = TRAIL, REST = ALL.filter(i => i !== 'cat');
const fresh = () => ({ v: 2, done: {}, used: [], paws: [], sound: true, view: '', ended: false });
let S; try { S = { ...fresh(), ...JSON.parse(localStorage.getItem(KEY)) } } catch { S = fresh() }
// 第一版有十七關，換成八關後，把舊進度整理成現在的樣子
if (S.v < 2) { const o = S; S = { ...fresh(), sound: o.sound, ended: o.ended, view: VIEWS.some(v => v[0] === o.view) ? o.view : '', paws: o.paws.filter(a => ALL.includes(a)) }; for (const a of ALL) if (o.done[a] || o.ended) S.done[a] = 1; else break; S.used = [...ALL.filter(a => S.done[a]).flatMap(a => LEVELS[a].need || []), ...(o.ended ? ['bell', 'ball'] : [])] }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch { } };
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
const itemPic = id => ICON[id] ? `<span class="pic">${ICON[id]}</span>` : `<span class="pic"><img src="img/i_${id}.webp" alt=""></span>`;
const nextUp = () => ALL.find(a => !S.done[a]), allDone = () => !nextUp();
const bag = () => ALL.filter(a => S.done[a] && LEVELS[a].gain).map(a => LEVELS[a].gain).filter(i => !S.used.includes(i));
let screen = 0; // 每換一個畫面就加一，讓上一個畫面的動畫和計時停下來
const clock = () => { const n = Object.keys(S.done).length, m = S.ended ? 360 : Math.round(n / ALL.length * 330); return `${m < 60 ? '午夜 12' : '清晨 ' + Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}` };

// ── 對話 ──
const face = id => { const [n, art, x, y, z] = FACES[id]; return `<span class="face" style="--u:url(img/${art}.webp);--z:${z};--x:${x};--y:${y}" data-a="${art}"></span>` };
const ratioOf = {}; // 每幅畫的寬高比，載入後記住，裁頭像時要用
const loadImg = src => new Promise((ok, no) => { const i = new Image; i.onload = () => ok(i); i.onerror = no; i.src = src });
const fitFaces = root => root.querySelectorAll('.face').forEach(async f => { const a = f.dataset.a, n = v => +f.style.getPropertyValue(v); try { ratioOf[a] ??= await loadImg(`img/t_${a}.webp`).then(i => i.naturalWidth / i.naturalHeight) } catch { return } css(f, { backgroundImage: f.style.getPropertyValue('--u'), ...crop(ratioOf[a], n('--z'), n('--x'), n('--y')) }) });
const talk = lines => new Promise(ok => { const id = screen, box = el('div', 'talk', '', document.body); box.setAttribute('role', 'dialog'); let i = -1;
 const next = () => { if (id !== screen || ++i >= lines.length) { box.remove(); removeEventListener('keydown', k); return ok() } const [who, text] = lines[i]; Sound.tap(); if (who === 'cat' && text.startsWith('喵')) Sound.meow(); box.innerHTML = `<button class="sheet">${face(who)}<span class="words"><b>${FACES[who][0]}</b><span>${text}</span></span><i>${i < lines.length - 1 ? '點一下繼續' : '知道了'}</i></button>`; fitFaces(box); box.firstChild.focus({ preventScroll: true }) };
 const k = e => { if (e.key === 'Escape') next() }; addEventListener('keydown', k); box.onclick = next; next() });
const modal = (html, cls = '') => { const m = el('div', 'modal ' + cls, `<div class="paper">${html}</div>`, document.body); m.setAttribute('role', 'dialog'); const close = () => { m.remove(); m.onclosed?.() }; m.onclick = e => { if (e.target === m || e.target.closest('[data-close]')) close() }; m.close = close; return m };
// 開始前的玩法說明：示範動畫、目標、步驟
const howTo = ([demo, goal, steps]) => new Promise(ok => { const m = modal(`<p class="kicker">這一關要做什麼</p><h2>${goal}</h2>${DEMO(demo)}<ol>${steps.map(s => `<li>${s}</li>`).join('')}</ol><button class="btn main" data-close>知道了，開始</button>`, 'how'); m.onclosed = () => { Sound.tap(); ok() }; m.querySelector('.main').focus({ preventScroll: true }) });
const cards = () => { Sound.tap(); const got = REST.filter(a => S.done[a]); modal(`<h2>貓的明信片</h2>${got.length ? `<div class="cards">${got.map(a => `<figure><img src="img/t_${a}.webp" alt=""><figcaption>${LEVELS[a].card.replace(/\n/g, '<br>')}<small>《${LEVELS[a].t}》</small></figcaption></figure>`).join('')}</div>` : '<p>還沒有收到。貓每離開一幅畫，就會留下一張。</p>'}<button class="btn main" data-close>關起來</button>`, 'wide') };

const soundButton = () => { const b = app.querySelector('#snd'), draw = () => { b.innerHTML = S.sound ? ICON.on : ICON.off; b.setAttribute('aria-pressed', S.sound) }; draw(); b.onclick = () => { S.sound = !S.sound; Sound.set(S.sound); save(); draw(); Sound.tap(); Sound.music() } };

// ── 路線圖：貓走過的畫排成一條路，永遠只有一個下一步 ──
function hub() {
 screen++; const me = screen, n = ALL.filter(a => S.done[a]).length, now = nextUp(), items = bag(), [label, act] = now ? [n ? '去下一幅畫' : '開始找線索', () => travel(now)] : S.ended ? ['陪貓看窗外', () => view('cat')] : ['回窗邊找貓', finale];
 app.className = 'hub'; app.innerHTML = `<header><div><h1>貓走過的路</h1><p>${clock()}　修好 ${n}／${ALL.length} 幅</p></div><button class="icon" id="cards" aria-label="貓的明信片">${ICON.card}</button><button class="icon" id="snd" aria-label="聲音開關"></button></header>
 <div class="trail"><ol>${ALL.map(a => stop(a, now)).join('')}${now ? '' : stop('home')}</ol></div>
 <footer class="bag">${items.length ? `<div aria-label="道具">${items.map(i => `<button class="item" data-i="${i}" aria-label="${ITEMS[i].t}">${itemPic(i)}</button>`).join('')}</div>` : ''}<button class="btn main" id="next">${label}</button></footer>`;
 soundButton(); app.querySelector('#cards').onclick = cards; app.querySelector('#next').onclick = () => { Sound.good(); act() };
 app.querySelectorAll('.item').forEach(b => b.onclick = () => { const i = b.dataset.i; Sound.tap(); modal(`<div class="big">${itemPic(i)}</div><h2>${ITEMS[i].t}</h2><p>${ITEMS[i].d}</p><button class="btn main" data-close>收好</button>`) });
 app.querySelectorAll('.frame').forEach(b => b.onclick = () => { const a = b.dataset.a; Sound.tap(); a === 'home' || a === now ? act() : S.done[a] ? view(a) : modal('<h2>還不知道是哪一幅</h2><p>先修好前面的畫，畫裡的人會告訴你貓往哪裡去。</p><button class="btn main" data-close>好</button>') });
 const here = app.querySelector('.now'), center = () => { if (me === screen) here.scrollIntoView({ block: 'center' }) }; center(); Promise.all([...app.querySelectorAll('.trail img')].map(i => i.decode().catch(() => { }))).then(center);
 // 貓偶爾從下一幅畫後面探頭，點牠會叫一聲跑掉
 if (now && n) (async () => { await wait(1300); while (me === screen) { const p = el('button', 'peek', PEEK, here.querySelector('.hang')); p.setAttribute('aria-label', '貓'); p.onclick = () => { Sound.meow(); p.classList.add('bye') }; await wait(5200); p.remove(); await wait(7000) } })();
 Sound.music(); save();
}
const stop = (a, now) => { if (a === 'home') return `<li class="now home"><div class="hang"><button class="frame" data-a="home" aria-label="貓的窗邊"><img src="img/${S.ended ? 't_cat' : 'cat_empty'}.webp" alt=""></button></div><div class="label"><b>${S.ended ? '貓在家' : '下一步'}</b><h2>貓的窗邊</h2><p>${S.ended ? '窗景隨時可以換' : '有一條白影子跑進去了'}</p></div></li>`;
 const l = LEVELS[a], d = S.done[a], go = a === now, img = a === 'cat' ? 'cat_empty' : 't_' + a; return `<li class="${d ? 'done' : go ? 'now' : 'later'}"><div class="hang"><button class="frame" data-a="${a}" aria-label="${d || go ? `《${l.t}》` : '還沒到的畫'}"><img src="img/${img}.webp" alt=""></button></div><div class="label">${go ? '<b>下一幅</b>' : ''}<h2>${d || go ? l.t : '？'}</h2>${go && l.go ? `<p>${l.go}</p>` : d ? '<p>修好了</p>' : ''}</div></li>` };
// 兩幅畫之間：跟著掌印走一小段，點一下可以跳過
async function travel(a) {
 const l = LEVELS[a]; if (!l.go) return level(a); screen++; const me = screen; app.className = 'travel'; app.innerHTML = `<p>${l.go.replace('，', '，<br>')}</p><div class="steps">${[0, 1, 2, 3, 4, 5].map(i => `<i style="--i:${i}">${PAW}</i>`).join('')}</div>`; Sound.music();
 let skip; const tapped = new Promise(ok => skip = ok); app.onclick = skip; [0, 1, 2, 3, 4, 5].forEach(i => setTimeout(() => { if (me === screen) Sound.tap() }, 200 + i * 280)); await Promise.race([wait(2700), tapped]); app.onclick = null; if (me === screen) level(a);
}

// ── 一關 ──
function stageScreen(a, title) {
 screen++; const me = screen; Sound.music(); app.className = 'level';
 app.innerHTML = `<header><button class="icon" id="back" aria-label="回路線圖">${ICON.back}</button><h1>${title}</h1><button class="icon" id="snd" aria-label="聲音開關"></button><button class="icon" id="how" aria-label="玩法說明" hidden>${ICON.how}</button><button class="btn small" id="hint" hidden>提示</button></header><p class="tip" id="tip" aria-live="polite"></p><div class="area" id="area"><div class="stage" id="stage"></div></div><div class="ui" id="ui"></div>`;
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
const useItem = (c, needs, wrong) => new Promise(ok => { const left = new Set(needs), box = el('div', 'use', '', c.ui); const draw = () => { box.innerHTML = `<p>點一個道具來用</p><div>${bag().map(i => `<button class="item" data-i="${i}">${itemPic(i)}<span>${ITEMS[i].t}</span></button>`).join('')}</div>`; box.querySelectorAll('.item').forEach(b => b.onclick = async () => { const i = b.dataset.i; if (!left.has(i)) { Sound.no(); b.classList.add('shake'); setTimeout(() => b.classList.remove('shake'), 400); return c.say(wrong) } left.delete(i); S.used.push(i); save(); Sound.item(); const e = el('i', 'given', itemPic(i), c.stage); setTimeout(() => e.remove(), 1500); if (left.size) { draw(); c.tip('對了！還要一樣東西') } else { box.remove(); await wait(1400); ok() } }) }; draw() });

async function run(c, name, conf, l, art) { // 跑一個謎題。提示可以隨便用
 const ctx = { ...c, img: `img/${art}.webp`, look: `img/${l.look || art}.webp`, image: await loadImg(`img/${art}.webp`) }; if (!c.live()) return new Promise(() => { }); ctx.stage.innerHTML = ''; ctx.ui.innerHTML = ''; ctx.ratio(ctx.image.naturalWidth / ctx.image.naturalHeight);
 let k = 0, bad = 0, timer; const btn = c.$('#hint'), how = c.$('#how'); btn.hidden = how.hidden = false; how.onclick = () => { Sound.tap(); howTo(l.how) };
 // 試錯幾次，或半分鐘沒有進展，就讓提示按鈕亮起來
 const nudge = () => { if (!c.live() || btn.hidden || btn.classList.contains('nudge')) return; btn.classList.add('nudge'); c.say('卡住了嗎？右上角的「提示」可以一直按。') }, calm = () => { bad = 0; btn.classList.remove('nudge'); clearTimeout(timer); timer = setTimeout(nudge, 30000) };
 ctx.missed = () => { if (++bad === 4) nudge() }; ctx.tip = t => { if (t !== ctx.last) { ctx.last = t; calm() } c.tip(t) };
 return new Promise(ok => { let ended = false; ctx.done = () => { if (ended || !c.live()) return; ended = true; clearTimeout(timer); btn.hidden = how.hidden = true; ok() }; const p = PLAY[name](ctx, conf);
  btn.onclick = () => { Sound.tap(); calm(); const h = l.hints?.[k++] ?? 'auto'; if (h !== 'auto') return c.say(h); if (p.auto() === false) c.say('先等一下，馬上就輪到你。') } });
}
async function level(a, again) {
 const l = LEVELS[a], c = stageScreen(a, `《${l.t}》`), look = `img/${l.look || a}.webp`; let im; try { im = await loadImg(look) } catch { c.tip('圖片沒有載入成功。請檢查網路，再回展廳重新打開。'); return } if (!c.live()) return;
 c.ratio(im.naturalWidth / im.naturalHeight); c.bg(look, 'arrive'); c.tip(`${l.a}，${l.y}`);
 if (!again) {
  await talk(l.intro); if (!c.live()) return; const need = (l.need || []).filter(n => !S.used.includes(n));
  if (need.length) { c.tip(need.length < l.need.length ? '還要一樣東西' : l.ask); await useItem(c, need, l.wrong); if (!c.live()) return }
  if (l.ready) { await talk(l.ready); if (!c.live()) return }
 }
 await howTo(l.how); if (!c.live()) return; await run(c, ...l.play, l, a); if (!c.live()) return; win(a, c, again);
}
async function win(a, c, again) {
 const l = LEVELS[a]; Sound.win(); c.ui.innerHTML = ''; c.stage.innerHTML = ''; c.stage.className = 'stage'; c.zoom(1); const src = `img/${a === 'cat' ? l.look : a}.webp`; c.bg(src, 'bloom'); const im = await loadImg(src); c.ratio(im.naturalWidth / im.naturalHeight); c.tip(a === 'cat' ? '線索都找到了' : '修好了');
 S.done[a] = 1; save(); await wait(1500); if (!c.live()) return; if (again) return view(a);
 await talk(l.win); if (!c.live()) return; const now = nextUp();
 const m = modal(`${l.gain ? `<div class="big">${itemPic(l.gain)}</div><h2>拿到了${ITEMS[l.gain].t}</h2><p>${ITEMS[l.gain].d}</p>` : `<h2>${a === 'cat' ? '開始追貓' : '修好了'}</h2>`}${l.card ? `<div class="post"><img src="img/t_${a}.webp" alt=""><p>${l.card.replace(/\n/g, '<br>')}</p></div>` : '<p>跟著掌印，一幅一幅找過去。</p>'}<button class="btn main" id="on">${now ? '跟著掌印走' : '回窗邊找貓'}</button><div class="row">${a === 'cat' ? '' : '<button class="btn" id="see">看看這幅畫</button>'}<button class="btn" data-close>看路線圖</button></div>`); if (l.gain) Sound.item();
 const leave = f => () => { m.onclosed = null; m.remove(); f() }; m.querySelector('#on').onclick = leave(() => now ? travel(now) : finale()); m.querySelector('#see')?.addEventListener('click', leave(() => view(a))); m.onclosed = hub;
}
// 修好的畫：說明、藏起來的掌印、再玩一次
async function view(a) {
 const l = LEVELS[a], c = stageScreen(a, `《${l.t}》`), im = await loadImg(`img/${a}.webp`); if (!c.live()) return; c.ratio(im.naturalWidth / im.naturalHeight); if (a === 'cat') windowView(c, S.ended ? S.view : '', S.ended); else c.bg(`img/${a}.webp`); c.tip(`${l.a}，${l.y}，${l.museum}`);
 if (l.paw && !S.paws.includes(a)) { const p = el('button', 'hidden-paw', PAW, c.stage); p.setAttribute('aria-label', '藏起來的掌印'); at(p, ...l.paw); p.onclick = () => { S.paws.push(a); save(); Sound.good(); p.classList.add('got'); c.say(`找到藏起來的掌印了！已經有 ${S.paws.length}／${REST.length} 枚。`); setTimeout(() => p.remove(), 900); q.textContent = '藏起來的掌印：找到了' } }
 el('p', 'about', l.note, c.ui); const q = l.paw ? el('p', 'about', S.paws.includes(a) ? '藏起來的掌印：找到了' : '這幅畫裡還藏著一枚淡淡的掌印，找找看。', c.ui) : null; const r = el('div', 'row', '', c.ui); if (!S.ended) button('回路線圖', r, hub, 'main'); if (a === 'cat' && S.ended) button('換一個窗景', r, () => chooseView(c), 'main'); else if (a !== 'cat') button('再玩一次', r, () => level(a, true)); r.insertAdjacentHTML('beforeend', `<a class="btn" href="${l.src}" target="_blank" rel="noopener">作品資料</a>`); if (a === 'cat' && S.ended) button('從頭開始', r, () => { const m = modal('<h2>從頭開始？</h2><p>進度、道具和明信片都會清掉。</p><button class="btn main" id="yes">清掉，從頭開始</button><button class="btn" data-close>不要</button>'); m.querySelector('#yes').onclick = () => { m.remove(); const s = S.sound; S = fresh(); S.sound = s; save(); title() } }); c.fit();
}
// 貓的窗戶：窗景換成別的畫，窗框和貓留在前面
function windowView(c, v, cat) { c.stage.innerHTML = ''; c.bg('img/cat_empty.webp'); if (v) { const V = VIEWS.find(x => x[0] === v), w = css(el('div', 'fill paint', '', c.stage), { '--m': `url(${MASKS.cat_view})` }), i = el('img', 'outside', '', w); i.src = `img/${v}.webp`; i.alt = V[1]; i.style.objectPosition = V[2] } if (cat) { const i = el('img', 'homecat', '', c.stage); i.src = 'img/i_cat.webp'; i.alt = '白貓'; i.onclick = Sound.meow } }
function chooseView(c, ok) { c.ui.innerHTML = ''; c.tip('選一個窗景給貓'); const r = el('div', 'views', '', c.ui), set = v => { S.view = v; save(); windowView(c, v, true); [...r.children].forEach(b => b.toggleAttribute('aria-current', b.dataset.v === v)) }; VIEWS.forEach(([v, t]) => { const b = el('button', '', `<img src="img/t_${v || 'cat'}.webp" alt=""><span>${t}</span>`, r); b.dataset.v = v; b.onclick = () => { Sound.pick(); set(v) } }); button(ok ? '就選這個' : '選好了', c.ui, () => ok ? ok() : view('cat'), 'main'); set(S.view); c.fit() }

async function finale() {
 const c = stageScreen('cat', '入口'), im = await loadImg('img/cat_empty.webp'), F = FINALE, base = () => { c.stage.innerHTML = ''; c.stage.className = 'stage'; c.ui.innerHTML = ''; c.ratio(im.naturalWidth / im.naturalHeight); windowView(c, '', false) }; base(); c.tip('貓就在附近');
 if (!S.used.includes('bell')) { await talk(F.intro); if (!c.live()) return; c.tip('讓貓聽見熟悉的聲音'); await useItem(c, F.need, F.wrong); Sound.bell(); await wait(500); if (!c.live()) return }
 if (!S.used.includes('ball')) { await talk(F.ready); if (!c.live()) return; const how = ['peek', '看好貓躲在哪個畫框後面', ['貓會先露臉，再躲起來', '等畫框換完位置，點牠躲的那一個', '找到三次就成功']]; await howTo(how); if (!c.live()) return; await run(c, 'hide', { rounds: [[3, 3, 850], [3, 5, 750], [5, 6, 700]] }, { how, hints: ['auto'] }, 'cat'); if (!c.live()) return; base(); await talk(F.afterHide); if (!c.live()) return; c.tip('陪貓玩一下'); await useItem(c, F.need2, F.wrong2); if (!c.live()) return }
 base(); windowView(c, '', true); c.stage.lastChild.classList.add('jump'); Sound.meow(); await wait(1300); await talk(F.back); if (!c.live()) return;
 await new Promise(ok => chooseView(c, ok)); if (!c.live()) return; S.ended = true; save(); c.ui.innerHTML = ''; c.tip('早上 6:00'); c.fit(); Sound.win(); await wait(1800); if (!c.live()) return;
 const m = modal(`<h2>貓回家了</h2><p>${F.end.replace(/\n/g, '<br>')}</p><p>窗景隨時可以換，每幅畫也都能重玩。${S.paws.length < REST.length ? `修好的畫裡還藏著 ${REST.length - S.paws.length} 枚淡淡的掌印，有空再去找。` : ''}</p><button class="btn main" data-close>陪貓看一下窗外</button>`); m.onclosed = () => view('cat');
}
function title() {
 screen++; app.className = 'title'; const on = Object.keys(S.done).length; app.innerHTML = `<div class="cover"><img src="img/cat_empty.webp" alt="廣重的版畫，窗台上沒有貓"></div><div class="lead"><h1>貓從畫裡<br>跑掉了</h1><p>美術館的夜班，八幅名畫，一隻想看看外面的貓。</p><button class="btn main" id="go">${on ? '繼續找貓' : '開始找貓'}</button><p class="fine">有聲音會更好玩，進度會存在這台裝置上</p></div>`;
 app.querySelector('#go').onclick = () => { Sound.set(S.sound); Sound.good(); Sound.music(); S.done.cat ? hub() : level('cat') };
}
title();
