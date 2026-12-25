// 除了貓叫聲（meows.js），聲音都用 Web Audio 即時算出來。
const Sound = (() => {
 let ac, out, on = true, timer, soft = 1, cats, turn = 0;
 const ready = () => { try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = .5; out.connect(ac.destination) } if (ac.state !== 'running') ac.resume(); return true } catch { return false } };
 // 撥弦：三角波加一點泛音，快速起音、慢慢消失
 const pluck = (midi, at = 0, vol = .3, len = 1.1, type = 'triangle') => {
  if (!on || !ready()) return; const t = ac.currentTime + at, f = 440 * 2 ** ((midi - 69) / 12);
  for (const [m, v] of [[1, 1], [2, .28], [3, .1]]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len / m); o.connect(g).connect(out); o.start(t); o.stop(t + len) }
 };
 const slide = (f0, f1, len, vol, type = 'sine', at = 0) => { if (!on || !ready()) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + len * .2); g.gain.linearRampToValueAtTime(0, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len) };
 const hiss = (len, vol, freq) => { if (!on || !ready()) return; const n = ac.sampleRate * len, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++)d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol; s.connect(f).connect(g).connect(out); s.start() };
 const scale = [50, 53, 55, 57, 60, 62, 65, 67, 69, 72, 74];
 return {
  get on() { return on }, set(v) { on = v; if (!v) clearInterval(timer), timer = 0 }, note: pluck,
  tap: () => pluck(74, 0, .12, .25), pick: () => slide(320, 520, .09, .16), place: () => { pluck(62, 0, .3, .5); pluck(69, .05, .2, .5) },
  no: () => slide(210, 150, .22, .16, 'triangle'), good: () => [62, 67, 69].forEach((n, i) => pluck(n, i * .09, .26)),
  win: () => [62, 65, 67, 69, 74, 77].forEach((n, i) => pluck(n, i * .13, .3, 1.6)), item: () => [69, 74, 81].forEach((n, i) => pluck(n, i * .1, .24, 1.2)),
  // 四聲輪流，才不會每次都一樣
  meow: async () => { if (!on || !ready()) return; try { cats ??= Promise.all(MEOWS.map(m => ac.decodeAudioData(Uint8Array.from(atob(m), c => c.charCodeAt(0)).buffer))); const list = await cats, s = ac.createBufferSource(), g = ac.createGain(); s.buffer = list[turn++ % list.length]; g.gain.value = .55; s.connect(g).connect(out); s.start() } catch { cats = null } },
  bell: () => [93, 98].forEach((n, i) => pluck(n, i * .12, .12, 1.4, 'sine')),
  boom: () => { hiss(1.2, .8, 500); hiss(.8, .25, 4000) }, splash: () => hiss(.6, .4, 1600),
  // 背景音樂：很慢、很小聲的五聲音階，換畫面也不會中斷
  music() { if (timer || !on) return; let at = 4; timer = setInterval(() => { if (document.hidden || Math.random() < .3) return; at = Math.max(0, Math.min(scale.length - 1, at + Math.floor(Math.random() * 5) - 2)); pluck(scale[at], 0, .07 * soft, 2.6); if (Math.random() < .25) pluck(scale[Math.max(0, at - 4)], .02, .05 * soft, 3) }, 1100) },
  // 要聽旋律的關卡把背景音樂調小
  quiet(q) { soft = q ? .3 : 1 }
 };
})();
