// 每種玩法一個函式：(c, 設定) => ({ auto })。
// c.stage 是和畫同比例的畫面，c.ui 是下方的操作區，c.img 是完成後的畫，c.look 是一開始的畫。
// c.done() 過關，c.tip(文字) 換提示列，c.say(文字) 冒出小紙條。auto() 是「幫我一步」，回傳 false 表示幫不上忙。
const el = (tag, cls = '', html = '', parent) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; parent?.append(e); return e };
const css = (e, o) => { for (const k in o) k.startsWith('--') ? e.style.setProperty(k, o[k]) : e.style[k] = o[k]; return e };
const at = (e, x, y) => css(e, { left: x + '%', top: y + '%' });
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]] } return a };
const pct = (e, box) => { const r = box.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100] };
const wait = ms => new Promise(r => setTimeout(r, ms));
// 目標半徑 r 以畫面寬度的百分比計算；手機上至少有 22px，手指才點得到
const near = (p, x, y, r, box) => { const b = box.getBoundingClientRect(); return Math.hypot((p[0] - x) * b.width / 100, (p[1] - y) * b.height / 100) <= Math.max(r * b.width / 100, 22) };
const ring = (c, x, y, r, cls = '') => { const e = el('i', 'ring ' + cls, '', c.stage); css(e, { width: r * 2 + '%' }); at(e, x, y); return e };
const button = (text, parent, fn, cls = '') => { const b = el('button', 'btn ' + cls, text, parent); b.onclick = fn; return b };
const PAW = '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="27" rx="9.5" ry="7.5"/><ellipse cx="7.5" cy="18" rx="4" ry="5"/><ellipse cx="15" cy="10" rx="4" ry="5.4"/><ellipse cx="25" cy="10" rx="4" ry="5.4"/><ellipse cx="32.5" cy="18" rx="4" ry="5"/></svg>';
const FISH = '<svg viewBox="0 0 60 32" aria-hidden="true"><path d="M42 16C50 6 57 5 58 6c-3 6-3 14 0 20-1 1-8 0-16-10Z" fill="#d9572c"/><path d="M2 17C10 3 32 1 44 16 32 31 10 30 2 17Z" fill="#ee7a35"/><path d="M8 13C16 6 28 6 36 12c-9 0-20 0-28 1Z" fill="#ffc46b"/><circle cx="11" cy="15" r="2.2" fill="#2a1a14"/></svg>';
const LAMP = '<svg viewBox="0 0 30 40" aria-hidden="true"><path d="M9 5h12v4H9zM10 33h10v4H10z" fill="#2a1a14"/><ellipse cx="15" cy="21" rx="12" ry="13" class="glow"/><path d="M4 16h22M3 21h24M4 26h22" stroke="#2a1a14" stroke-width=".8" fill="none"/></svg>';

const PLAY = {
 // 自由調查
 explore(c, { spots }) {
  c.bg(c.look);
  const left = new Set(spots.keys());
  const show = i => { const [x, y, r, text] = spots[i]; left.delete(i); Sound.good(); ring(c, x, y, r); c.say(text); c.tip(left.size ? `還有 ${left.size} 個線索` : '線索都找到了'); if (!left.size) setTimeout(c.done, 2600) };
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
  const set = (i, cv, first) => { cv.remove(); left.delete(i); cv.classList.remove('drag'); cv.removeAttribute('style'); css(cv, spot(i)); cv.classList.add('set'); c.stage.append(cv); if (!first && !left.size) setTimeout(c.done, 500) };
  [...Array(cols * rows).keys()].filter(i => fixed.includes(i)).forEach(i => set(i, make(i), true));
  shuffle([...Array(cols * rows).keys()].filter(i => !fixed.includes(i))).forEach(i => { const cv = make(i), slot = el('div', 'slot', '', tray); left.set(i, cv); slot.append(cv);
   cv.onpointerdown = e => { if (!left.has(i)) return; e.preventDefault(); Sound.pick(); try { cv.setPointerCapture(e.pointerId) } catch { }
    const b = c.stage.getBoundingClientRect(), w = b.width * (W + pad * 2) / im.naturalWidth, hh = w * cv.height / cv.width, lift = e.pointerType === 'mouse' ? 0 : 46;
    cv.classList.add('drag'); const move = q => css(cv, { width: w + 'px', left: q.clientX - w / 2 + 'px', top: q.clientY - hh / 2 - lift + 'px' }); move(e); cv.onpointermove = move;
    cv.onpointerup = cv.onpointercancel = q => { cv.onpointermove = cv.onpointerup = cv.onpointercancel = null; const x = (q.clientX - b.left) / b.width * cols, y = (q.clientY - lift - b.top) / b.height * rows;
     if (Math.abs(x - (i % cols + .5)) < .5 && Math.abs(y - (Math.floor(i / cols) + .5)) < .5) { slot.remove(); Sound.place(); set(i, cv) } else { cv.classList.remove('drag'); cv.removeAttribute('style'); if (y > 0 && y < rows) Sound.no() } } } });
  return { auto() { const e = [...left][0]; if (!e) return false; e[1].parentElement.remove(); Sound.place(); set(...e) } };
 },

 // 大家來找碴
 diff(c, { a, b, spots }) {
  const im = c.image; c.ratio(im.naturalWidth / im.naturalHeight, 'pair');
  const A = el('div', 'half', '<b>原本的照片</b>', c.stage), B = el('div', 'half', '<b>現在的房間</b>', c.stage), left = new Set(spots.keys());
  css(A, { backgroundImage: `url(img/${a}.webp)` }); css(B, { backgroundImage: `url(img/${b}.webp)` });
  const mark = i => { left.delete(i); Sound.good(); for (const box of [A, B]) { const e = el('i', 'ring', '', box); css(e, { width: spots[i][2] * 2.2 + '%' }); at(e, spots[i][0], spots[i][1]) } c.tip(left.size ? `還有 ${left.size} 個不同` : '全部找到了'); if (!left.size) setTimeout(c.done, 900) };
  for (const box of [A, B]) box.onclick = e => { const p = pct(e, box), i = [...left].find(i => near(p, spots[i][0], spots[i][1], spots[i][2] * 1.25, box)); i === undefined ? miss({ stage: box }, p) : mark(i) };
  return { auto: () => left.size ? mark([...left][0]) : false };
 },

 // 直條交換與翻轉
 strips(c, { n, flips }) {
  let order = shuffle([...Array(n).keys()]); while (order.some((v, i) => v === i)) order = shuffle(order);
  const flip = order.map(v => flips.includes(v)), S = []; let sel = -1;
  const place = () => order.forEach((v, i) => { css(S[v], { left: i * 100 / n + '%', '--f': flip[v] ? -1 : 1 }); S[v].classList.toggle('sel', i === sel); S[v].setAttribute('aria-label', `第 ${i + 1} 條`) });
  for (let v = 0; v < n; v++) { flip[v] = flips.includes(v); const b = S[v] = el('button', 'strip', '<span></span>', c.stage); css(b, { width: 100 / n + '%' }); css(b.firstChild, { backgroundImage: `url(${c.img})`, backgroundSize: n * 100 + '% 100%', backgroundPosition: v * 100 / (n - 1) + '% 0' });
   b.onclick = () => { const i = order.indexOf(v); if (sel < 0) { sel = i; Sound.pick() } else if (sel === i) { flip[v] = !flip[v]; sel = -1; Sound.place() } else { [order[sel], order[i]] = [order[i], order[sel]]; sel = -1; Sound.place() } place(); check() } }
  const check = () => { if (order.every((v, i) => v === i && !flip[v])) { c.stage.classList.add('still'); setTimeout(c.done, 700); return true } };
  place();
  return { auto() { const i = order.findIndex((v, i) => v !== i || flip[v]); if (i < 0) return false; const j = order.indexOf(i);[order[i], order[j]] = [order[j], order[i]]; flip[i] = false; sel = -1; Sound.place(); place(); check() } };
 },

 // 畫裡的謎語，一題一題來
 riddle(c, { zoom, list }) {
  c.zoom(zoom); c.bg(c.img); let k = 0;
  const ask = () => c.tip(`<b>${k + 1}／${list.length}</b>　${list[k][0]}`);
  const hit = () => { const [, x, y, r] = list[k]; Sound.good(); ring(c, x, y, r); k++; if (k === list.length) { c.tip('全部找到了'); setTimeout(c.done, 900) } else setTimeout(ask, 500) };
  c.stage.onclick = e => { if (k >= list.length) return; const p = pct(e, c.stage); near(p, ...list[k].slice(1), c.stage) ? hit() : miss(c, p) }; ask();
  return { auto() { if (k >= list.length) return false; const [, x, y, r] = list[k], h = ring(c, x, y, r * 1.7, 'hint'); c.scrollTo(x); setTimeout(() => h.remove(), 4000) } };
 },

 // 同心圓水面，轉一圈會帶動外面那圈往反方向
 rings(c, { turns }) {
  c.bg(c.img); const n = turns.length, ang = [...turns], D = [], size = i => (i + 1) / n * .96;
  const drawn = () => { const w = c.stage.clientWidth, h = c.stage.clientHeight, m = Math.min(w, h); D.forEach((d, i) => { const s = m * size(i); css(d, { width: s + 'px', height: s + 'px', backgroundSize: `${w}px ${h}px`, backgroundPosition: `${-(w - s) / 2}px ${-(h - s) / 2}px`, transform: `translate(-50%,-50%) rotate(${ang[i]}deg)` }) }) };
  for (let i = n - 1; i >= 0; i--) D[i] = css(el('div', 'pool', '', c.stage), { backgroundImage: `url(${c.img})` });
  c.onsize(drawn); const norm = a => ((a + 180) % 360 + 360) % 360 - 180, turn = (i, d) => { ang[i] += d; if (i < n - 1) ang[i + 1] -= d; drawn() };
  let over = false; const check = () => { for (let i = 0; i < n; i++) if (Math.abs(norm(ang[i])) < 7) ang[i] = 0; drawn(); D.forEach((d, i) => d.classList.toggle('ok', ang[i] === 0)); if (!over && ang.every(a => a === 0)) { over = true; Sound.good(); setTimeout(fish, 700) } };
  c.stage.onpointerdown = e => { if (over) return; const b = c.stage.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2, m = Math.min(b.width, b.height), r = Math.hypot(e.clientX - cx, e.clientY - cy) * 2 / m, i = [...Array(n).keys()].find(i => r <= size(i)); if (i === undefined) return;
   try { c.stage.setPointerCapture(e.pointerId) } catch { } let a = Math.atan2(e.clientY - cy, e.clientX - cx); D.forEach((d, j) => d.classList.toggle('on', j === i)); Sound.pick();
   c.stage.onpointermove = q => { const t = Math.atan2(q.clientY - cy, q.clientX - cx); turn(i, norm((t - a) * 180 / Math.PI)); a = t };
   c.stage.onpointerup = c.stage.onpointercancel = () => { c.stage.onpointermove = c.stage.onpointerup = c.stage.onpointercancel = null; D[i].classList.remove('on'); check() } };
  // 第二段：把三條金魚撈起來
  const fishes = []; const fish = () => { D.forEach(d => d.remove()); c.stage.onpointerdown = null; c.tip('水靜了，把三條金魚點起來'); for (let i = 0; i < 3; i++) { const f = el('button', 'fish', FISH, c.stage); f.setAttribute('aria-label', '金魚'); f.t = i * 2.1; fishes.push(f); f.onclick = () => { if (f.got) return; f.got = 1; f.classList.add('got'); Sound.splash(); const k = fishes.filter(x => !x.got).length; c.tip(k ? `還有 ${k} 條` : '三條都撈到了'); if (!k) setTimeout(c.done, 900) } }
   c.loop(dt => fishes.forEach((f, i) => { if (f.got) return; f.t += dt * .00028 * (1 + i * .25); const x = 50 + 34 * Math.cos(f.t + i), y = 58 + 24 * Math.sin(f.t * 1.3 + i * 2), vx = -Math.sin(f.t + i); at(f, x, y); f.firstChild.style.transform = `scaleX(${vx > 0 ? -1 : 1})` })) };
  check();
  return { auto() { if (over) { const f = fishes.find(f => !f.got); if (!f) return false; f.click(); return } const i = ang.findIndex(a => Math.abs(norm(a)) > .5); if (i < 0) return false; turn(i, -norm(ang[i])); Sound.place(); check() } };
 },

 // 方塊旋轉
 tiles(c, { cols, rows }) {
  const R = [], T = [];
  for (let i = 0; i < cols * rows; i++) { R[i] = Math.floor(Math.random() * 4); const b = T[i] = el('button', 'tile', '', c.stage), x = i % cols, y = Math.floor(i / cols); css(b, { left: x * 100 / cols + '%', top: y * 100 / rows + '%', width: 100 / cols + '%', height: 100 / rows + '%', backgroundImage: `url(${c.img})`, backgroundSize: `${cols * 100}% ${rows * 100}%`, backgroundPosition: `${x * 100 / (cols - 1)}% ${y * 100 / (rows - 1)}%`, transform: `rotate(${R[i] * 90}deg)` }); b.setAttribute('aria-label', `第 ${i + 1} 塊`); b.onclick = () => { R[i]++; b.style.transform = `rotate(${R[i] * 90}deg)`; Sound.tap(); check() } }
  if (R.every(r => r % 4 === 0)) T[7].click();
  const check = () => { if (R.every(r => r % 4 === 0)) { c.stage.classList.add('still'); setTimeout(c.done, 700) } };
  return { auto() { const l = shuffle([...R.keys()].filter(i => R[i] % 4)).slice(0, 4); if (!l.length) return false; l.forEach(i => { R[i] = Math.ceil(R[i] / 4) * 4; T[i].style.transform = `rotate(${R[i] * 90}deg)` }); Sound.place(); check() } };
 },

 // 三個波疊在一起，把每個都調到零
 waves(c, { t }) {
  const cv = el('canvas', 'fill', '', c.stage), g = cv.getContext('2d'), s = [t[0] > 50 ? 5 : 92, t[1] > 50 ? 12 : 90, t[2] > 50 ? 6 : 95], im = c.image, F = [[2.2, .16], [5.5, .075], [13, .035]]; let ph = 0, over = false;
  const draw = () => { const w = cv.width, h = cv.height, N = Math.ceil(w / 2), iw = im.naturalWidth, ih = im.naturalHeight; for (let i = 0; i < N; i++) { const u = i / N; let d = 0; F.forEach(([f, a], k) => d += (s[k] - t[k]) / 50 * a * Math.sin(u * f * Math.PI + ph * (1 + k * .5) + k)); const y = d * h; if (y > 0) g.drawImage(im, u * iw, 0, 2, 2, i * 2, 0, 3, y + 1); else if (y < 0) g.drawImage(im, u * iw, ih - 3, 2, 2, i * 2, h + y - 1, 3, -y + 2); g.drawImage(im, u * iw, 0, iw / N + .5, ih, i * 2, y, 2.6, h) } };
  c.onsize(() => { const k = Math.min(devicePixelRatio || 1, 1.5); cv.width = Math.round(c.stage.clientWidth * k); cv.height = Math.round(c.stage.clientHeight * k); draw() });
  c.loop(dt => { ph += dt * .0009; draw() });
  const I = ['大浪', '中浪', '小浪'].map((name, k) => { const l = el('label', 'slide', `<span>${name}</span>`, c.ui), r = el('input', '', '', l); r.type = 'range'; r.min = 0; r.max = 100; r.value = s[k]; r.oninput = () => { if (!r.disabled) s[k] = +r.value }; r.onchange = check; return r });
  function check() { I.forEach((r, k) => { if (!r.disabled && Math.abs(s[k] - t[k]) < 5) { s[k] = t[k]; r.value = t[k]; r.disabled = true; Sound.good(); c.say(['大浪平靜了', '中浪平靜了', '小浪平靜了'][k]) } }); if (!over && I.every(r => r.disabled)) { over = true; setTimeout(c.done, 900) } }
  return { auto() { const k = I.findIndex(r => !r.disabled); if (k < 0) return false; s[k] = t[k]; check() } };
 },

 // 把雨擦掉找東西；雨會慢慢下回來
 scratch(c, { list }) {
  c.bg(c.img); const cv = el('canvas', 'fill rain', '', c.stage), g = cv.getContext('2d'), G = 24, grid = new Float32Array(G * G); let k = 0, acc = 0;
  const rain = (al, n) => { const w = cv.width, h = cv.height; g.globalCompositeOperation = 'source-over'; g.fillStyle = `rgba(88,100,98,${al})`; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(222,232,226,.5)'; g.lineWidth = Math.max(1, w / 500); g.beginPath(); for (let i = 0; i < n; i++) { const x = Math.random() * w * 1.1, y = Math.random() * h, l = h * (.05 + Math.random() * .1); g.moveTo(x, y); g.lineTo(x - l * .28, y + l) } g.stroke() };
  c.onsize(() => { cv.width = c.stage.clientWidth; cv.height = c.stage.clientHeight; grid.fill(0); rain(1, 420) });
  const ask = () => c.tip(`<b>${k + 1}／${list.length}</b>　擦掉雨水，${list[k][0]}，再點一下`);
  const wipe = p => { const w = cv.width, x = p[0] * w / 100, y = p[1] * cv.height / 100, r = Math.max(w * .085, 30), a = g.createRadialGradient(x, y, r * .4, x, y, r); a.addColorStop(0, 'rgba(0,0,0,.9)'); a.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = a; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
   for (let i = 0; i < G * G; i++) { const gx = (i % G + .5) / G * w, gy = (Math.floor(i / G) + .5) / G * cv.height; if (Math.hypot(gx - x, gy - y) < r * .8) grid[i] = 1 } };
  const seen = (x, y) => grid[Math.min(G - 1, Math.floor(y / 100 * G)) * G + Math.min(G - 1, Math.floor(x / 100 * G))] > .35;
  const hit = () => { const [, x, y, r] = list[k]; Sound.good(); ring(c, x, y, r); k++; if (k === list.length) { cv.classList.add('gone'); c.tip('雨停了'); setTimeout(c.done, 1300) } else ask() };
  let last; cv.onpointerdown = e => { try { cv.setPointerCapture(e.pointerId) } catch { } last = pct(e, cv); const from = last; let far = 0; const was = k < list.length && seen(list[k][1], list[k][2]); wipe(last);
   cv.onpointermove = q => { const p = pct(q, cv), d = Math.hypot(p[0] - last[0], p[1] - last[1]); far += d; for (let i = 1; i <= Math.ceil(d / 3); i++) wipe([last[0] + (p[0] - last[0]) * i / Math.ceil(d / 3), last[1] + (p[1] - last[1]) * i / Math.ceil(d / 3)]); last = p };
   cv.onpointerup = cv.onpointercancel = () => { cv.onpointermove = cv.onpointerup = null; if (far < 3 && k < list.length && near(from, ...list[k].slice(1), c.stage)) { if (was || seen(list[k][1], list[k][2])) hit() } } };
  c.loop(dt => { if (k >= list.length) return; acc += dt; if (acc < 160) return; acc = 0; rain(.022, 10); for (let i = 0; i < G * G; i++) grid[i] = Math.max(0, grid[i] - .02) });
  ask(); return { auto() { if (k >= list.length) return false; const [, x, y, r] = list[k]; for (let i = 0; i < 14; i++) wipe([x + r * .8 * Math.cos(i * .9), y + r * .8 * Math.sin(i * .9)]); wipe([x, y]); const h = ring(c, x, y, r * 1.3, 'hint'); setTimeout(() => h.remove(), 3500) } };
 },

 // 看閃爍次數配對
 blink(c, { at: A, beat }) {
  c.bg(c.img); const F = [], left = new Set(A.keys()); let sel = -1, t = 0;
  A.forEach(([x, y], i) => { const b = F[i] = el('button', 'fly', '<i></i>', c.stage); at(b, x, y); b.setAttribute('aria-label', '螢火蟲'); b.onclick = () => { if (!left.has(i)) return; Sound.note(60 + beat[i] * 3, 0, .2, .5); if (sel === i) { sel = -1; b.classList.remove('sel'); return } if (sel < 0) { sel = i; b.classList.add('sel'); return } const j = sel; sel = -1; F[j].classList.remove('sel'); beat[i] === beat[j] ? pair(i, j) : (Sound.no(), c.say(`一隻閃 ${beat[j]} 下，一隻閃 ${beat[i]} 下，不是同伴。`)) } });
  const pair = (i, j) => { for (const k of [i, j]) { left.delete(k); F[k].classList.add('got') } Sound.good(); c.tip(left.size ? `還有 ${left.size / 2} 對` : '全部找到同伴了'); if (!left.size) setTimeout(c.done, 1000) };
  // 每 4.2 秒一輪：亮 .3 秒、暗 .3 秒，閃完休息
  c.loop(dt => { t += dt; F.forEach((b, i) => { if (!left.has(i)) return; const u = (t + i * 530) % 4200 / 600, on = u < beat[i] && u % 1 < .5; if (b.lit !== on) { b.lit = on; b.classList.toggle('lit', on) } }) });
  return { auto() { if (!left.size) return false; const i = [...left][0], j = [...left].find(k => k !== i && beat[k] === beat[i]); if (sel >= 0) F[sel].classList.remove('sel'), sel = -1; pair(i, j) } };
 },

 // 用光照著找
 torch(c, { list }) {
  c.bg(c.img, 'dark'); const L = css(el('div', 'fill beam', '', c.stage), { backgroundImage: `url(${c.img})` }); let k = 0, p = [50, 40];
  const paws = [1, 2].map(i => { const e = el('i', 'inkpaw', PAW, L); at(e, list[i][1], list[i][2]); return e }), bell = el('i', 'inkbell', ICON.bell, L); at(bell, list[3][1], list[3][2]);
  const move = q => { p = q; css(L, { '--x': p[0] + '%', '--y': p[1] + '%' }) }; move(p);
  const ask = () => c.tip(`<b>${k + 1}／${list.length}</b>　${list[k][0]}，點一下`);
  const hit = () => { const [, x, y, r] = list[k]; Sound.good(); ring(c, x, y, r); if (k === 3) bell.remove(); k++; if (k === list.length) { L.classList.add('all'); c.tip('都找到了'); setTimeout(c.done, 1300) } else ask() };
  c.stage.onpointerdown = e => { const q = pct(e, c.stage); move(q); let far = 0, l = q; try { c.stage.setPointerCapture(e.pointerId) } catch { } c.stage.onpointermove = z => { const n = pct(z, c.stage); far += Math.hypot(n[0] - l[0], n[1] - l[1]); l = n; move(n) }; c.stage.onpointerup = c.stage.onpointercancel = () => { c.stage.onpointermove = c.stage.onpointerup = null; if (far < 4 && k < list.length) near(q, ...list[k].slice(1), c.stage) ? hit() : 0 } };
  c.stage.addEventListener('mousemove', e => move(pct(e, c.stage)));
  ask(); return { auto() { if (k >= list.length) return false; const [, x, y, r] = list[k]; move([x, y]); const h = ring(c, x, y, r * 1.3, 'hint'); setTimeout(() => h.remove(), 3500) } };
 },

 // 一筆畫
 stroke(c, { nodes, rounds }) {
  c.bg(c.img, 'dim'); const svg = el('div', 'fill lines', '<svg viewBox="0 0 100 100" preserveAspectRatio="none"></svg>', c.stage).firstChild, B = {}; let k = 0, used, cur, path;
  const key = (a, b) => rounds[k].find(e => e === a + b || e === b + a);
  const draw = () => { svg.innerHTML = rounds[k].map(e => { const [a, b] = [nodes[e[0]], nodes[e[1]]]; return `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" class="${used.has(e) ? 'on' : ''}"/>` }).join(''); for (const n in B) { B[n].hidden = !rounds[k].some(e => e.includes(n)); B[n].classList.toggle('sel', n === cur) } };
  const start = () => { used = new Set; cur = null; path = []; draw(); c.tip(`<b>${k + 1}／${rounds.length}</b>　一筆畫完所有的線，每條線只能走一次`) };
  const go = n => { if (!cur) { cur = n; Sound.tap() } else if (n !== cur) { const e = key(cur, n); if (!e) return c.say('這兩顆星之間沒有線。'); if (used.has(e)) return c.say('這條線已經走過了。'); used.add(e); path.push(cur); cur = n; Sound.note(60 + [0, 2, 4, 7, 9][used.size % 5] + (used.size > 5 ? 12 : 0), 0, .25) } draw();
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

 // 點燈
 lights(c, { boats, ropes, press }) {
  c.bg(c.img, 'dim'); const on = boats.map(() => true), nb = i => [i, ...ropes.filter(r => r.includes(i)).map(r => r[0] === i ? r[1] : r[0])], todo = new Set, B = []; let over = false;
  el('div', 'fill lines rope', `<svg viewBox="0 0 100 100" preserveAspectRatio="none">${ropes.map(([a, b]) => `<line x1="${boats[a][0]}" y1="${boats[a][1]}" x2="${boats[b][0]}" y2="${boats[b][1]}"/>`).join('')}</svg>`, c.stage);
  const flip = i => { nb(i).forEach(j => on[j] = !on[j]); todo.has(i) ? todo.delete(i) : todo.add(i) }; press.forEach(flip);
  const draw = () => B.forEach((b, i) => { b.classList.toggle('lit', on[i]); b.setAttribute('aria-label', `第 ${i + 1} 艘船，${on[i] ? '亮' : '暗'}`) });
  const tap = i => { if (over) return; flip(i); Sound.place(); draw(); c.tip(`已經亮了 ${on.filter(Boolean).length} 盞，要六盞都亮`); if (on.every(Boolean)) { over = true; c.tip('放煙火了'); show() } };
  boats.forEach(([x, y], i) => { const b = B[i] = el('button', 'lamp', LAMP, c.stage); at(b, x, y); b.onclick = () => tap(i) }); draw();
  const show = async () => { const cv = el('canvas', 'fill', '', c.stage), g = cv.getContext('2d'), P = []; cv.style.pointerEvents = 'none'; cv.width = c.stage.clientWidth * 2; cv.height = c.stage.clientHeight * 2; const w = cv.width, h = cv.height;
   c.loop(dt => { g.clearRect(0, 0, w, h); for (const p of P) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += h * 6e-8 * dt; p.vx *= .985; p.vy *= .985; const a = Math.max(0, 1 - p.t / p.l); g.globalAlpha = a; g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, w * .011 * (.35 + a), 0, 7); g.fill() } g.globalAlpha = 1 });
   for (const [x, y, col] of [[45, 22, '#ffd27a'], [25, 32, '#ff8d6b'], [70, 18, '#f6f0c8'], [48, 28, '#ffb14e'], [62, 36, '#ff7d86']]) { Sound.boom(); for (let i = 0; i < 90; i++) { const a = i / 90 * 6.283 * 3, v = w * (i % 3 + 1.2) * 1.6e-4; P.push({ x: x * w / 100, y: y * h / 100, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, l: 1900 + Math.random() * 900, c: col }) } await wait(900) } await wait(1500); c.done() };
  return { auto() { if (over || !todo.size) return false; tap([...todo][0]) } };
 },

 // 調色：每一滴顏料都像濾光片，吃掉一部分的光
 mix(c, { rounds }) {
  const POT = { red: ['紅', [205, 22, 52]], yellow: ['黃', [250, 200, 40]], blue: ['藍', [30, 72, 160]], white: ['白', [255, 252, 244]], black: ['黑', [30, 28, 32]] };
  const blend = m => { const n = Object.values(m).reduce((a, b) => a + b, 0); if (!n) return null; return [0, 1, 2].map(i => Math.round(255 * Math.exp(Object.entries(m).reduce((s, [k, v]) => s + Math.log(Math.max(POT[k][1][i], 8) / 255) * v / n, 0)))) }, rgb = a => a ? `rgb(${a})` : 'transparent';
  c.bg(c.img, 'grey'); let k = 0, m = {}, over = false, layer, real; const fill = () => { layer = css(el('div', 'fill paint', '', c.stage), { '--m': `url(${MASKS[rounds[k][1]]})` }) };
  const box = el('div', 'mixer', '<div class="sw"><i id="want"></i><span>目標</span></div><div class="sw"><i id="have"></i><span>你調的</span></div><div class="meter"><b></b><p></p></div>', c.ui), pots = el('div', 'row pots', '', c.ui), row = el('div', 'row', '', c.ui), $ = s => box.querySelector(s);
  const total = () => Object.values(m).reduce((a, b) => a + b, 0), score = () => { const a = blend(m), b = blend(rounds[k][2]); return a ? Math.max(0, Math.round(100 - Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 2.2)) : 0 };
  const draw = () => { const n = total(), s = score(); $('#want').style.background = rgb(blend(rounds[k][2])); $('#have').style.background = rgb(blend(m)); layer.style.background = rgb(blend(m)); $('.meter b').textContent = n ? `像了 ${s}%` : '還沒有滴顏料'; $('.meter p').textContent = Object.entries(m).filter(e => e[1]).map(([p, v]) => `${POT[p][0]} ${v} 滴`).join('、') || '最多八滴'; c.tip(`<b>${k + 1}／${rounds.length}</b>　調出${rounds[k][0]}`) };
  const check = () => { if (over || score() < 95) return; over = true; Sound.good(); c.say('就是這個顏色！'); real = css(el('div', 'fill paint real', '', c.stage), { '--m': `url(${MASKS[rounds[k][1]]})`, backgroundImage: `url(${c.img})` }); setTimeout(() => { layer.remove(); if (++k === rounds.length) { k--; c.done(); return } over = false; m = {}; hist.length = 0; fill(); draw() }, 1500) };
  for (const p in POT) { const b = el('button', 'pot', `<i style="background:${rgb(POT[p][1])}"></i>${POT[p][0]}`, pots); b.onclick = () => { if (over) return; if (total() >= 8) return c.say('盤子滿了，先洗掉重來。'); m[p] = (m[p] || 0) + 1; hist.push(p); Sound.splash(); draw(); check() } }
  const hist = []; button('少一滴', row, () => { const p = hist.pop(); if (over || !p || !m[p]) return; m[p]--; Sound.tap(); draw(); check() }); button('洗掉重來', row, () => { if (over) return; m = {}; hist.length = 0; Sound.tap(); draw() }); fill(); draw();
  return { auto() { if (over) return false; const w = rounds[k][2]; c.say('配方是：' + Object.entries(w).map(([p, v]) => `${POT[p][0]} ${v} 滴`).join('、')) } };
 },

 // 顏色的旋律
 melody(c, { zones, songs }) {
  c.bg(c.img); let k = 0, i = 0, busy = true, Z = [], run = 0;
  const flash = z => { const b = Z[z]; b.classList.add('lit'); Sound.note(zones[z][4], 0, .4, 1.4); setTimeout(() => b.classList.remove('lit'), 480) };
  const play = async (first = 700) => { const id = ++run; busy = true; i = 0; dots(); c.tip(`<b>${k + 1}／${songs.length}</b>　先聽，等一下換你`); await wait(first); for (const z of songs[k]) { if (id !== run || !c.live()) return; flash(z); await wait(820) } if (id !== run) return; busy = false; c.tip(`<b>${k + 1}／${songs.length}</b>　換你了，照順序點顏色`) };
  zones.forEach(([x, y, rx, ry], z) => { const b = Z[z] = el('button', 'zone', '', c.stage); at(b, x, y); css(b, { width: rx * 2 + '%', height: ry * 2 + '%' }); b.setAttribute('aria-label', `顏色 ${z + 1}`); b.onclick = () => { if (busy) return; flash(z); if (z === songs[k][i]) { i++; dots(); if (i === songs[k].length) { busy = true; setTimeout(() => { Sound.good(); if (++k === songs.length) { k--; c.tip('整首歌都記得'); setTimeout(c.done, 900) } else play(1300) }, 500) } } else { busy = true; Sound.no(); c.say('差一點，再聽一次。'); play(1500) } } });
  const D = el('div', 'dots', '', c.ui), dots = () => D.innerHTML = songs[k].map((_, j) => `<i class="${j < i ? 'on' : ''}"></i>`).join(''), row = el('div', 'row', '', c.ui); button('再聽一次', row, () => play(200)); play(1000);
  return { auto() { if (busy) return false; const h = songs[k][i]; Z[h].classList.add('point'); setTimeout(() => Z[h].classList.remove('point'), 2500) } };
 },

 // 滾球：往後拉再放開
 roll(c, { goals }) {
  c.bg(c.look); const kid = [66, 73, 6], ball = el('i', 'ball', '', c.stage), paw = el('i', 'goal', PAW, c.stage), aim = el('div', 'fill lines aim', '<svg viewBox="0 0 100 100" preserveAspectRatio="none"><line/></svg>', c.stage).querySelector('line'); let k = 0, x = 47, y = 88, vx = 0, vy = 0, over = false;
  // 沙地的上緣：左邊是草地，右上是樹
  const E = [[0, 97], [8, 88], [20, 75], [30, 66], [40, 58], [50, 52.5], [62, 49], [75, 47], [88, 43], [100, 42]], top = u => { for (let i = 1; i < E.length; i++) if (u <= E[i][0]) { const [a, b] = [E[i - 1], E[i]]; return a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]) } return 42 };
  const put = () => { at(ball, x, y); at(paw, ...goals[Math.min(k, goals.length - 1)]) }, asp = () => c.stage.clientHeight / c.stage.clientWidth; put();
  const hit = () => { Sound.good(); c.say(['接到了！', '又接到了！', '好準！', '全部接到了！'][k]); vx = vy = 0; k++; paw.classList.remove('pop'); void paw.offsetWidth; paw.classList.add('pop'); if (k === goals.length) { over = true; c.tip('貓玩得好滿足'); setTimeout(c.done, 1100) } else { put(); c.tip(`<b>${k + 1}／${goals.length}</b>　把球往後拉再放開，滾到掌印上`) } };
  c.loop(dt => { if (!vx && !vy || over) return; const a = asp(), n = Math.ceil(dt / 4); for (let i = 0; i < n; i++) { const h = dt / n; x += vx * h; y += vy * h / a; const shade = x < 50 && y > 62 && (x + (y - 60) * .35 < 52) ? .0011 : .00062, f = Math.exp(-shade * h); vx *= f; vy *= f;
    if (x < 2 || x > 98) { x = Math.max(2, Math.min(98, x)); vx *= -.75; Sound.tap() } if (y > 97) { y = 97; vy *= -.75; Sound.tap() }
    if (y < top(x) + 2) { const s = (top(x + 1) - top(x - 1)) / 2 * a, l = Math.hypot(s, 1), nx = -s / l, ny = 1 / l, d = vx * nx + vy * ny; if (d < 0) { vx -= 1.75 * d * nx; vy -= 1.75 * d * ny; Sound.tap() } y = top(x) + 2 }
    const kx = x - kid[0], ky = (y - kid[1]) * a, kd = Math.hypot(kx, ky); if (kd < kid[2]) { const nx = kx / kd, ny = ky / kd, d = vx * nx + vy * ny; if (d < 0) { vx -= 1.8 * d * nx; vy -= 1.8 * d * ny; Sound.tap() } x = kid[0] + nx * kid[2]; y = kid[1] + ny * kid[2] / a }
    const [gx, gy] = goals[k]; if (Math.hypot(x - gx, (y - gy) * a) < 5) { put(); hit(); return } } if (Math.hypot(vx, vy) < .0025) vx = vy = 0; put() });
  c.stage.onpointerdown = e => { if (over || vx || vy) return; const s = pct(e, c.stage); try { c.stage.setPointerCapture(e.pointerId) } catch { } let d = [0, 0];
   c.stage.onpointermove = q => { const p = pct(q, c.stage); d = [s[0] - p[0], (s[1] - p[1]) * asp()]; const l = Math.hypot(...d), m = Math.min(l, 32) / (l || 1); d = [d[0] * m, d[1] * m]; const o = { x1: x, y1: y, x2: x + d[0] * 1.5, y2: y + d[1] * 1.5 / asp() }; for (const a in o) aim.setAttribute(a, o[a]) };
   c.stage.onpointerup = c.stage.onpointercancel = () => { c.stage.onpointermove = c.stage.onpointerup = null; for (const a of ['x1', 'y1', 'x2', 'y2']) aim.setAttribute(a, 0); if (Math.hypot(...d) > 2) { vx = d[0] * .0022; vy = d[1] * .0022; Sound.pick() } } };
  c.tip(`<b>1／${goals.length}</b>　把球往後拉再放開，滾到掌印上`);
  return { auto() { if (over) return false; [x, y] = goals[k]; put(); hit() } };
 },

 // 四位數密碼
 code(c, { answer, from }) {
  c.bg(c.img); const v = [0, 0, 0, 0], row = el('div', 'dials', '', c.ui); let over = false;
  const D = from.map(([id, what], i) => { const d = el('div', 'dial', `<img src="img/t_${id}.webp" alt="《${LEVELS[id].t}》"><span>${what}</span>`, row), up = el('button', '', '▲', d), n = el('b', '', '0', d), dn = el('button', '', '▼', d); up.setAttribute('aria-label', what + '加一'); dn.setAttribute('aria-label', what + '減一'); up.onclick = () => turn(i, 1); dn.onclick = () => turn(i, 9); return n });
  const turn = (i, s) => { if (over) return; v[i] = (v[i] + s) % 10; D[i].textContent = v[i]; Sound.tap() };
  const r = el('div', 'row', '', c.ui); button('翻明信片', r, () => c.cards()); const open = button('打開琴蓋', r, () => { if (over) return; if (v.every((n, i) => n === answer[i])) { over = true; Sound.win(); c.say('喀嗒。'); setTimeout(c.done, 900) } else { Sound.no(); c.say(`還打不開。有 ${v.filter((n, i) => n === answer[i]).length} 個數字對了。`) } }, 'main');
  return { auto() { const i = v.findIndex((n, i) => n !== answer[i]); if (i < 0) return over ? false : open.click(); v[i] = answer[i]; D[i].textContent = v[i]; Sound.place() } };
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
const miss = (c, p) => { Sound.tap(); const e = el('i', 'miss', '', c.stage); at(e, ...p); setTimeout(() => e.remove(), 600) };
