// 每種玩法一個函式：(c, 設定) => ({ auto })。
// c.stage 是和畫同比例的畫面，c.ui 是下方的操作區，c.img 是完成後的畫，c.look 是一開始的畫。
// c.done() 過關，c.tip(文字) 換提示列，c.say(文字) 冒出小紙條。auto() 是「幫我一步」，回傳 false 表示幫不上忙。
const el = (tag, cls = '', html = '', parent) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; parent?.append(e); return e };
const css = (e, o) => { for (const k in o) k.startsWith('--') ? e.style.setProperty(k, o[k]) : e.style[k] = o[k]; return e };
const at = (e, x, y) => css(e, { left: x + '%', top: y + '%' });
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]] } return a };
const pct = (e, box) => { const r = box.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100] };
// 從畫裡裁一小塊當頭像或小圖：r 是畫的寬高比，z 是放大倍數，x、y 是中心
const crop = (r, z, x, y) => { const w = r >= 1 ? z * r : z, h = r >= 1 ? z : z / r, p = (c, s) => Math.max(0, Math.min(100, (c / 100 * s - .5) / (s - 1) * 100)); return { backgroundSize: `${w * 100}% ${h * 100}%`, backgroundPosition: `${p(x, w)}% ${p(y, h)}%` } };
const wait = ms => new Promise(r => setTimeout(r, ms));
// 目標半徑 r 以畫面寬度的百分比計算；手機上至少有 22px，手指才點得到
const near = (p, x, y, r, box) => { const b = box.getBoundingClientRect(); return Math.hypot((p[0] - x) * b.width / 100, (p[1] - y) * b.height / 100) <= Math.max(r * b.width / 100, 22) };
const ring = (c, x, y, r, cls = '') => { const e = el('i', 'ring ' + cls, '', c.stage); css(e, { width: r * 2 + '%' }); at(e, x, y); return e };
const button = (text, parent, fn, cls = '') => { const b = el('button', 'btn ' + cls, text, parent); b.onclick = fn; return b };
const PAW = '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="27" rx="9.5" ry="7.5"/><ellipse cx="7.5" cy="18" rx="4" ry="5"/><ellipse cx="15" cy="10" rx="4" ry="5.4"/><ellipse cx="25" cy="10" rx="4" ry="5.4"/><ellipse cx="32.5" cy="18" rx="4" ry="5"/></svg>';

const PLAY = {
 // 自由調查
 explore(c, { spots }) {
  c.bg(c.look);
  const left = new Set(spots.keys()), G = spots.map(([x, y]) => { const e = el('i', 'glint', '', c.stage); at(e, x, y); return e }); c.tip('點一點畫裡發亮的地方（0／3）');
  const show = i => { const [x, y, r, text] = spots[i]; left.delete(i); G[i].remove(); Sound.good(); ring(c, x, y, r); c.say(text); c.tip(left.size ? `點一點畫裡發亮的地方（${3 - left.size}／3）` : '線索都找到了'); if (!left.size) setTimeout(c.done, 2600) };
  c.stage.onclick = e => { const p = pct(e, c.stage), i = [...left].find(i => near(p, spots[i][0], spots[i][1], spots[i][2], c.stage)); i === undefined ? miss(c, p) : show(i) };
  return { auto: () => left.size ? show([...left][0]) : false };
 },

 // 拼圖：碎片畫在 canvas 上，凹凸由相鄰的邊決定
 jigsaw(c, { cols, rows, fixed }) {
  c.bg(c.img, 'ghost');
  const im = c.image, W = im.naturalWidth / cols, H = im.naturalHeight / rows, M = .24, pad = Math.max(W, H) * M;
  const v = [...Array(rows)].map((_, r) => [...Array(cols + 1)].map((_, k) => k % cols ? ((r + k) % 2 ? 1 : -1) : 0)), h = [...Array(rows + 1)].map((_, r) => [...Array(cols)].map((_, k) => r % rows ? ((r + k) % 2 ? -1 : 1) : 0));
  const edge = (g, x0, y0, x1, y1, s) => { if (!s) return g.lineTo(x1, y1); const dx = x1 - x0, dy = y1 - y0, n = Math.min(W, H) * .2 * s, L = Math.hypot(dx, dy), nx = dy / L * n, ny = -dx / L * n, P = (t, k) => [x0 + dx * t + nx * k, y0 + dy * t + ny * k];
   g.lineTo(...P(.38, 0)); g.bezierCurveTo(...P(.44, .25), ...P(.27, .95), ...P(.5, 1)); g.bezierCurveTo(...P(.73, .95), ...P(.56, .25), ...P(.62, 0)); g.lineTo(x1, y1) };
  const S = Math.min(1, 460 / W);
  const make = i => { const r = Math.floor(i / cols), k = i % cols, cv = el('canvas', 'piece'), g = cv.getContext('2d'); cv.width = (W + pad * 2) * S; cv.height = (H + pad * 2) * S; g.scale(S, S); g.translate(pad, pad); g.beginPath(); g.moveTo(0, 0);
   edge(g, 0, 0, W, 0, h[r][k]); edge(g, W, 0, W, H, v[r][k + 1]); edge(g, W, H, 0, H, -h[r + 1][k]); edge(g, 0, H, 0, 0, -v[r][k]); g.closePath(); g.save(); g.clip(); g.drawImage(im, -k * W, -r * H); g.restore(); g.lineWidth = 3; g.strokeStyle = 'rgba(255,248,225,.75)'; g.stroke(); return cv };
  const spot = i => ({ left: ((i % cols) * W - pad) / im.naturalWidth * 100 + '%', top: (Math.floor(i / cols) * H - pad) / im.naturalHeight * 100 + '%', width: (W + pad * 2) / im.naturalWidth * 100 + '%' });
  const tray = el('div', 'tray', '', c.ui), left = new Map();
  const count = () => c.tip(left.size ? `把碎片拖回畫裡（還有 ${left.size} 片）` : '拼好了');
  const set = (i, cv, first) => { cv.remove(); left.delete(i); cv.classList.remove('drag'); cv.removeAttribute('style'); css(cv, spot(i)); cv.classList.add('set'); c.stage.append(cv); if (!first) count(); if (!first && !left.size) setTimeout(c.done, 500) };
  [...Array(cols * rows).keys()].filter(i => fixed.includes(i)).forEach(i => set(i, make(i), true));
  shuffle([...Array(cols * rows).keys()].filter(i => !fixed.includes(i))).forEach(i => { const cv = make(i), slot = el('div', 'slot', '', tray); left.set(i, cv); slot.append(cv);
   cv.onpointerdown = e => { if (!left.has(i)) return; e.preventDefault(); Sound.pick(); try { cv.setPointerCapture(e.pointerId) } catch { }
    const b = c.stage.getBoundingClientRect(), w = b.width * (W + pad * 2) / im.naturalWidth, hh = w * cv.height / cv.width, lift = e.pointerType === 'mouse' ? 0 : 46;
    cv.classList.add('drag'); const move = q => css(cv, { width: w + 'px', left: q.clientX - w / 2 + 'px', top: q.clientY - hh / 2 - lift + 'px' }); move(e); cv.onpointermove = move;
    cv.onpointerup = cv.onpointercancel = q => { cv.onpointermove = cv.onpointerup = cv.onpointercancel = null; const x = (q.clientX - b.left) / b.width * cols, y = (q.clientY - lift - b.top) / b.height * rows;
     if (Math.abs(x - (i % cols + .5)) < .5 && Math.abs(y - (Math.floor(i / cols) + .5)) < .5) { slot.remove(); Sound.place(); set(i, cv) } else { cv.classList.remove('drag'); cv.removeAttribute('style'); if (y > 0 && y < rows) Sound.no() } } } });
  count();
  return { auto() { const e = [...left][0]; if (!e) return false; e[1].parentElement.remove(); Sound.place(); set(...e) } };
 },

 // 大家來找碴
 diff(c, { a, b, spots }) {
  const im = c.image; c.ratio(im.naturalWidth / im.naturalHeight, 'pair');
  const A = el('div', 'half', '<b>原本的照片</b>', c.stage), B = el('div', 'half', '<b>現在的房間</b>', c.stage), left = new Set(spots.keys());
  css(A, { backgroundImage: `url(img/${a}.webp)` }); css(B, { backgroundImage: `url(img/${b}.webp)` });
  const count = () => c.tip(left.size ? `點出兩張圖不一樣的地方（${spots.length - left.size}／${spots.length}）` : '全部找到了'); count();
  const mark = i => { left.delete(i); Sound.good(); for (const box of [A, B]) { const e = el('i', 'ring', '', box); css(e, { width: spots[i][2] * 2.2 + '%' }); at(e, spots[i][0], spots[i][1]) } count(); if (!left.size) setTimeout(c.done, 900) };
  for (const box of [A, B]) box.onclick = e => { const p = pct(e, box), i = [...left].find(i => near(p, spots[i][0], spots[i][1], spots[i][2] * 1.25, box)); i === undefined ? miss({ stage: box, missed: c.missed }, p) : mark(i) };
  return { auto: () => left.size ? mark([...left][0]) : false };
 },

 // 在大畫裡找東西，一次找一個
 riddle(c, { zoom, list }) {
  c.zoom(zoom); c.bg(c.img); let k = 0;
  const ask = () => c.tip(`<b>${k + 1}／${list.length}</b>　找出：${list[k][0]}`);
  const hit = () => { const [, x, y, r] = list[k]; Sound.good(); ring(c, x, y, r); k++; if (k === list.length) { c.tip('全部找到了'); setTimeout(c.done, 900) } else setTimeout(ask, 500) };
  c.stage.onclick = e => { if (k >= list.length) return; const p = pct(e, c.stage); near(p, ...list[k].slice(1), c.stage) ? hit() : miss(c, p) }; ask();
  return { auto() { if (k >= list.length) return false; const [, x, y, r] = list[k], h = ring(c, x, y, r * 1.7, 'hint'); c.scrollTo(x); setTimeout(() => h.remove(), 4000) } };
 },

 // 三個波疊在一起，把每個都調到零
 waves(c, { t }) {
  const cv = el('canvas', 'fill', '', c.stage), g = cv.getContext('2d'), s = [t[0] > 50 ? 5 : 92, t[1] > 50 ? 12 : 90, t[2] > 50 ? 6 : 95], im = c.image, F = [[2.2, .16], [5.5, .075], [13, .035]]; let ph = 0, over = false;
  const draw = () => { const w = cv.width, h = cv.height, N = Math.ceil(w / 2), iw = im.naturalWidth, ih = im.naturalHeight; for (let i = 0; i < N; i++) { const u = i / N; let d = 0; F.forEach(([f, a], k) => d += (s[k] - t[k]) / 50 * a * Math.sin(u * f * Math.PI + ph * (1 + k * .5) + k)); const y = d * h; if (y > 0) g.drawImage(im, u * iw, 0, 2, 2, i * 2, 0, 3, y + 1); else if (y < 0) g.drawImage(im, u * iw, ih - 3, 2, 2, i * 2, h + y - 1, 3, -y + 2); g.drawImage(im, u * iw, 0, iw / N + .5, ih, i * 2, y, 2.6, h) } };
  c.onsize(() => { const k = Math.min(devicePixelRatio || 1, 1.5); cv.width = Math.round(c.stage.clientWidth * k); cv.height = Math.round(c.stage.clientHeight * k); draw() });
  c.loop(dt => { ph += dt * .0009; draw() });
  const I = ['大浪', '中浪', '小浪'].map((name, k) => { const l = el('label', 'slide', `<span>${name}<small></small></span>`, c.ui), r = el('input', '', '', l); r.type = 'range'; r.min = 0; r.max = 100; r.value = s[k]; r.oninput = () => { if (!r.disabled) { s[k] = +r.value; word() } }; r.onchange = check; return r });
  const word = () => { I.forEach((r, k) => { const d = Math.abs(s[k] - t[k]); r.previousSibling.lastChild.textContent = r.disabled || d < 6 ? '平了' : d < 20 ? '快平了' : '很晃'; r.parentElement.classList.toggle('near', d < 20) }); c.tip(`拖動下面三條，讓海面停下來（${I.filter(r => r.disabled).length}／3）`) }; word();
  function check() { I.forEach((r, k) => { if (!r.disabled && Math.abs(s[k] - t[k]) < 6) { s[k] = t[k]; r.value = t[k]; r.disabled = true; Sound.good(); c.say(['大浪平靜了', '中浪平靜了', '小浪平靜了'][k]) } }); word(); if (!over && I.every(r => r.disabled)) { over = true; setTimeout(c.done, 900) } }
  return { auto() { const k = I.findIndex(r => !r.disabled); if (k < 0) return false; s[k] = t[k]; check() } };
 },

 // 把雨擦掉找東西，擦乾淨就算找到；雨會慢慢下回來
 scratch(c, { list }) {
  c.bg(c.img); const cv = el('canvas', 'fill rain', '', c.stage), g = cv.getContext('2d'), G = 24, grid = new Float32Array(G * G), left = new Set(list.keys()); let acc = 0;
  const wants = el('div', 'wants', '', c.ui), W = list.map(([name, x, y, , z]) => { const e = el('div', 'want', `<i></i><span>${name}</span>`, wants); css(e.firstChild, { backgroundImage: `url(${c.img})`, ...crop(c.image.naturalWidth / c.image.naturalHeight, z, x, y) }); return e });
  const count = () => c.tip(left.size ? `用手指擦掉雨水，找出下面的東西（${list.length - left.size}／${list.length}）` : '雨停了'); count();
  const rain = (al, n) => { const w = cv.width, h = cv.height; g.globalCompositeOperation = 'source-over'; g.fillStyle = `rgba(88,100,98,${al})`; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(222,232,226,.5)'; g.lineWidth = Math.max(1, w / 500); g.beginPath(); for (let i = 0; i < n; i++) { const x = Math.random() * w * 1.1, y = Math.random() * h, l = h * (.05 + Math.random() * .1); g.moveTo(x, y); g.lineTo(x - l * .28, y + l) } g.stroke() };
  c.onsize(() => { cv.width = c.stage.clientWidth; cv.height = c.stage.clientHeight; grid.fill(0); rain(1, 420) });
  const seen = (x, y) => grid[Math.max(0, Math.min(G - 1, Math.floor(y / 100 * G))) * G + Math.max(0, Math.min(G - 1, Math.floor(x / 100 * G)))] > .35;
  const hit = i => { const [name, x, y, r] = list[i]; left.delete(i); W[i].classList.add('ok'); Sound.good(); ring(c, x, y, r); c.say(`找到${name}了！`); count(); if (!left.size) { cv.classList.add('gone'); setTimeout(c.done, 1300) } };
  const wipe = p => { const w = cv.width, x = p[0] * w / 100, y = p[1] * cv.height / 100, r = Math.max(w * .085, 30), a = g.createRadialGradient(x, y, r * .4, x, y, r); a.addColorStop(0, 'rgba(0,0,0,.9)'); a.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = a; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
   for (let i = 0; i < G * G; i++) { const gx = (i % G + .5) / G * w, gy = (Math.floor(i / G) + .5) / G * cv.height; if (Math.hypot(gx - x, gy - y) < r * .8) grid[i] = 1 }
   for (const i of [...left]) { const [, x, y] = list[i]; if ([[0, 0], [5, 0], [-5, 0], [0, 4], [0, -4]].every(([a, b]) => seen(x + a, y + b))) hit(i) } };
  let last; cv.onpointerdown = e => { try { cv.setPointerCapture(e.pointerId) } catch { } last = pct(e, cv); wipe(last);
   cv.onpointermove = q => { const p = pct(q, cv), n = Math.ceil(Math.hypot(p[0] - last[0], p[1] - last[1]) / 3), from = last; for (let i = 1; i <= n; i++) wipe([from[0] + (p[0] - from[0]) * i / n, from[1] + (p[1] - from[1]) * i / n]); last = p };
   cv.onpointerup = cv.onpointercancel = () => { cv.onpointermove = null } };
  c.loop(dt => { if (!left.size) return; acc += dt; if (acc < 160) return; acc = 0; rain(.011, 6); for (let i = 0; i < G * G; i++) grid[i] = Math.max(0, grid[i] - .009) });
  return { auto() { if (!left.size) return false; const [, x, y, r] = list[[...left][0]], h = ring(c, x, y, r * 1.3, 'hint'); c.say('擦擦看圈起來的地方。'); setTimeout(() => h.remove(), 4000) } };
 },

 // 一筆畫
 stroke(c, { nodes, rounds }) {
  c.bg(c.img, 'dim'); const svg = el('div', 'fill lines', '<svg viewBox="0 0 100 100" preserveAspectRatio="none"></svg>', c.stage).firstChild, B = {}; let k = 0, used, cur, path;
  const key = (a, b) => rounds[k].find(e => e === a + b || e === b + a);
  const draw = () => { svg.innerHTML = rounds[k].map(e => { const [a, b] = [nodes[e[0]], nodes[e[1]]]; return `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" class="${used.has(e) ? 'on' : ''}"/>` }).join(''); for (const n in B) { B[n].hidden = !rounds[k].some(e => e.includes(n)); B[n].classList.toggle('sel', n === cur); B[n].classList.toggle('start', !cur && rounds[k].filter(e => e.includes(n)).length % 2 === 1) }
   c.tip(`<b>${k + 1}／${rounds.length}</b>　${cur ? `順著虛線連下去，還有 ${rounds[k].length - used.size} 條` : '從閃爍的星星開始，一筆連完虛線'}`) };
  const start = () => { used = new Set; cur = null; path = []; draw() };
  const go = n => { if (used.size === rounds[k].length) return; if (!cur) { if (!B[n].classList.contains('start')) return c.say('從閃爍的星星開始，才連得完。'); cur = n; Sound.tap() } else if (n !== cur) { const e = key(cur, n); if (!e) return c.say('這兩顆星之間沒有線。'); if (used.has(e)) return c.say('這條線已經走過了。'); used.add(e); path.push(cur); cur = n; Sound.note(60 + [0, 2, 4, 7, 9][used.size % 5] + (used.size > 5 ? 12 : 0), 0, .25) } draw();
   if (used.size === rounds[k].length) { Sound.good(); c.tip('連起來了'); setTimeout(() => { if (++k === rounds.length) { k--; c.done() } else start() }, 1100) } else if (!rounds[k].some(e => e.includes(cur) && !used.has(e))) c.say('走不下去了。退一步，或重新開始。') };
  for (const n in nodes) { const b = B[n] = el('button', 'star', '<i></i>', c.stage); at(b, ...nodes[n]); b.setAttribute('aria-label', '星星'); b.onpointerdown = e => { if (e.pointerType !== 'mouse') try { b.releasePointerCapture(e.pointerId) } catch { } b.skip = cur !== n; go(n) }; b.onclick = e => { if (e.detail === 0) go(n) } }
  // 按著拖過去也可以連
  c.stage.onpointermove = e => { if (!e.buttons || !cur) return; const p = pct(e, c.stage), n = Object.keys(nodes).find(n => n !== cur && !B[n].hidden && near(p, ...nodes[n], 2.4, c.stage)); if (n && key(cur, n) && !used.has(key(cur, n))) go(n) };
  const row = el('div', 'row', '', c.ui); button('退一步', row, () => { if (!path.length) { cur = null; return draw() } const a = path.pop(); used.delete(key(a, cur)); cur = a; Sound.tap(); draw() }); button('重新開始', row, () => { Sound.tap(); start() }); start();
  return { auto() { // 從目前的位置找一條走得完的路，走下一步；走不完就重來
    const left = () => rounds[k].filter(e => !used.has(e)); if (!left().length) return false;
    const solve = (n, es) => { if (!es.length) return []; for (const e of es) if (e.includes(n)) { const m = e[0] === n ? e[1] : e[0], r = solve(m, es.filter(x => x !== e)); if (r) return [m, ...r] } return null };
    let r = cur && solve(cur, left()); if (!r) { start(); const n = Object.keys(nodes).find(n => rounds[k].filter(e => e.includes(n)).length % 2); go(n); r = solve(n, left()) } r.slice(0, 4).forEach(n => go(n)) } };
 },

 // 滾球：往後拉再放開
 roll(c, { goals }) {
  c.bg(c.look); const kid = [66, 73, 6], ball = el('i', 'ball', '', c.stage), paw = el('i', 'goal', PAW, c.stage), aim = el('div', 'fill lines aim', '<svg viewBox="0 0 100 100" preserveAspectRatio="none"><line/></svg>', c.stage).querySelector('line'); let k = 0, x = 47, y = 88, vx = 0, vy = 0, over = false;
  // 沙地的上緣：左邊是草地，右上是樹
  const E = [[0, 97], [8, 88], [20, 75], [30, 66], [40, 58], [50, 52.5], [62, 49], [75, 47], [88, 43], [100, 42]], top = u => { for (let i = 1; i < E.length; i++) if (u <= E[i][0]) { const [a, b] = [E[i - 1], E[i]]; return a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]) } return 42 };
  const put = () => { at(ball, x, y); at(paw, ...goals[Math.min(k, goals.length - 1)]) }, asp = () => c.stage.clientHeight / c.stage.clientWidth; put();
  const hit = () => { Sound.good(); c.say(['接到了！', '又接到了！', '全部接到了！'][k]); vx = vy = 0; k++; paw.classList.remove('pop'); void paw.offsetWidth; paw.classList.add('pop'); if (k === goals.length) { over = true; c.tip('貓玩得好滿足'); setTimeout(c.done, 1100) } else { put(); c.tip(`<b>${k + 1}／${goals.length}</b>　往反方向拉，把球滾到掌印上`) } };
  c.loop(dt => { if (!vx && !vy || over) return; const a = asp(), n = Math.ceil(dt / 4); for (let i = 0; i < n; i++) { const h = dt / n; x += vx * h; y += vy * h / a; const shade = x < 50 && y > 62 && (x + (y - 60) * .35 < 52) ? .0011 : .00062, f = Math.exp(-shade * h); vx *= f; vy *= f;
    if (x < 2 || x > 98) { x = Math.max(2, Math.min(98, x)); vx *= -.75; Sound.tap() } if (y > 97) { y = 97; vy *= -.75; Sound.tap() }
    if (y < top(x) + 2) { const s = (top(x + 1) - top(x - 1)) / 2 * a, l = Math.hypot(s, 1), nx = -s / l, ny = 1 / l, d = vx * nx + vy * ny; if (d < 0) { vx -= 1.75 * d * nx; vy -= 1.75 * d * ny; Sound.tap() } y = top(x) + 2 }
    const kx = x - kid[0], ky = (y - kid[1]) * a, kd = Math.hypot(kx, ky); if (kd < kid[2]) { const nx = kx / kd, ny = ky / kd, d = vx * nx + vy * ny; if (d < 0) { vx -= 1.8 * d * nx; vy -= 1.8 * d * ny; Sound.tap() } x = kid[0] + nx * kid[2]; y = kid[1] + ny * kid[2] / a }
    const [gx, gy] = goals[k]; if (Math.hypot(x - gx, (y - gy) * a) < 5) { put(); hit(); return } } if (Math.hypot(vx, vy) < .0025) vx = vy = 0; put() });
  c.stage.onpointerdown = e => { if (over || vx || vy) return; const s = pct(e, c.stage); try { c.stage.setPointerCapture(e.pointerId) } catch { } let d = [0, 0];
   c.stage.onpointermove = q => { const p = pct(q, c.stage); d = [s[0] - p[0], (s[1] - p[1]) * asp()]; const l = Math.hypot(...d), m = Math.min(l, 32) / (l || 1); d = [d[0] * m, d[1] * m]; const o = { x1: x, y1: y, x2: x + d[0] * 1.5, y2: y + d[1] * 1.5 / asp() }; for (const a in o) aim.setAttribute(a, o[a]) };
   c.stage.onpointerup = c.stage.onpointercancel = () => { c.stage.onpointermove = c.stage.onpointerup = null; for (const a of ['x1', 'y1', 'x2', 'y2']) aim.setAttribute(a, 0); if (Math.hypot(...d) > 2) { vx = d[0] * .0022; vy = d[1] * .0022; Sound.pick() } } };
  c.tip(`<b>1／${goals.length}</b>　往反方向拉，把球滾到掌印上`);
  return { auto() { if (over) return false; [x, y] = goals[k]; put(); hit() } };
 },

 // 結局：看好貓躲在哪個畫框後面
 hide(c, { rounds }) {
  c.ratio(1.15); c.stage.classList.add('wallstage'); let k = 0, F = [], who, busy = true, swaps;
  const pos = (i, n) => { const cols = n > 3 ? 3 : n; return [(i % cols + .5) * 100 / cols + (n === 5 && i > 2 ? 16.6 : 0), n > 3 ? 27 + Math.floor(i / cols) * 48 : 50] };
  const round = async () => { const [n, times, speed] = rounds[k]; busy = true; c.stage.innerHTML = ''; F = [...Array(n).keys()].map(i => { const b = el('button', 'backing', '<i></i><span></span>', c.stage); b.p = i; b.setAttribute('aria-label', `第 ${i + 1} 個畫框`); at(b, ...pos(i, n)); css(b, { width: n > 3 ? '25%' : '27%', transitionDuration: speed + 'ms' }); b.onclick = () => pick(b); return b }); who = F[Math.floor(Math.random() * n)]; c.tip(`<b>${k + 1}／${rounds.length}</b>　看好，貓躲進去了`); who.classList.add('show'); await wait(1700); who.classList.remove('show'); await wait(700);
   for (let s = 0; s < times; s++) { if (!c.live()) return; const [a, b] = shuffle(F); if (s % 2 === 0 && a !== who && b !== who) { [a.p, who.p] = [who.p, a.p] } else [a.p, b.p] = [b.p, a.p]; F.forEach(f => at(f, ...pos(f.p, n))); Sound.pick(); await wait(speed + 260) } busy = false; c.tip(`<b>${k + 1}／${rounds.length}</b>　貓在哪一個後面？`) };
  const pick = async b => { if (busy) return; busy = true; b.classList.add('show'); if (b === who) { Sound.meow(); c.say('找到了！'); await wait(1500); if (++k === rounds.length) { k--; c.done() } else round() } else { b.classList.add('none'); Sound.no(); await wait(500); who.classList.add('show'); c.say('在這裡啦。再來一次，這次慢一點。'); rounds[k] = [rounds[k][0], Math.max(2, rounds[k][1] - 1), rounds[k][2] + 200]; await wait(1900); round() } };
  round(); return { auto() { if (busy) return false; who.classList.add('wiggle'); setTimeout(() => who.classList.remove('wiggle'), 1500) } };
 }
};
const miss = (c, p) => { Sound.tap(); c.missed?.(); const e = el('i', 'miss', '', c.stage); at(e, ...p); setTimeout(() => e.remove(), 600) };
