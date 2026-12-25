/* ================= 기록 제출 =================
   Sends the group's record to the teacher's own Google script, which writes it into a Google document.
   The address and the key live only on this device (put there once by connect.html); nothing about them, and no student name, is in this public code.
   A record that could not be sent waits on the device and goes out later under the same number, so it never becomes two documents. */
(() => {
'use strict';
const LINK = 'xrlab.send.link', QUEUE = 'xrlab.send.queue', GROUPS = 'xrlab.send.groups';
const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
const write = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
const URL_OK = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]{10,200}\/exec$/;

function parseLink(code) { // the part of the connect address after '#'
  try {
    const b = atob(String(code).replace(/-/g, '+').replace(/_/g, '/')), o = JSON.parse(b);
    return URL_OK.test(o.u) && /^\w{20,80}$/.test(o.k) ? { u: o.u, k: o.k } : null;
  } catch (e) { return null; }
}
const link = () => { const l = read(LINK, null); return l && URL_OK.test(l.u) ? l : null; };
const connect = l => { write(GROUPS, null); return write(LINK, l) && !!link(); };
const disconnect = () => { write(LINK, null); write(GROUPS, null); };

async function post(body, ms) {
  const l = link(); if (!l) return { ok: false, code: 'link', msg: '이 기기는 아직 선생님의 기록함에 연결되지 않았어요.' };
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms);
  try { // text/plain keeps it a simple request: Google's script cannot answer a preflight
    const r = await fetch(l.u, { method: 'POST', body: JSON.stringify({ ...body, key: l.k }), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, credentials: 'omit', signal: ac.signal });
    const o = JSON.parse(await r.text()); return o && typeof o === 'object' ? o : { ok: false, code: 'net' };
  } catch (e) { return { ok: false, code: 'net', ...(await why(ac.signal.aborted)) }; } finally { clearTimeout(t); }
}
/* A login page, a missing doPost and a dead network all look the same to fetch (it may not read an answer without CORS headers).
   Reaching another Google address tells them apart: then the network is fine and the web app itself does not answer strangers. */
async function why(late) {
  if (late) return { why: 'late', msg: '기록함의 답이 너무 늦어요. 잠시 뒤 다시 해 주세요.' };
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), 8000);
  try { await fetch('https://www.gstatic.com/generate_204', { mode: 'no-cors', cache: 'no-store', credentials: 'omit', signal: ac.signal }); return { why: 'closed', msg: '인터넷은 되지만 기록함이 열려 있지 않아요. 선생님께 알려 주세요.' }; }
  catch (e) { return { why: 'offline', msg: '인터넷에 연결되지 않았어요. 와이파이를 확인해 주세요.' }; } finally { clearTimeout(t); }
}
/** class and group names of the teacher's list; the last known list when offline */
async function groups() {
  const r = await post({ act: 'groups' }, 25000);
  if (r.ok && Array.isArray(r.groups)) { write(GROUPS, r.groups); return { ok: true, groups: r.groups }; }
  return { ...r, groups: read(GROUPS, []) };
}
const newId = () => { const a = new Uint8Array(16); crypto.getRandomValues(a); return [...a].map(x => x.toString(16).padStart(2, '0')).join(''); };
const waiting = () => read(QUEUE, []);
const pause = ms => new Promise(r => setTimeout(r, ms));
const FINAL = ['bad', 'group', 'key', 'full']; // asking again with the same content cannot help

function hold(it) {
  const q = waiting().filter(x => x.id !== it.id); q.push(it);
  if (write(QUEUE, q)) return true;
  // the device is out of room: the photos go first, the measurements stay
  return write(QUEUE, q.map(x => ({ ...x, rec: { ...x.rec, photos: [] } })));
}
const drop = id => { const q = waiting().filter(x => x.id !== id); write(QUEUE, q.length ? q : null); };

async function push(it) {
  let r; for (let i = 0; i < 4; i++) { r = await post({ act: 'submit', id: it.id, cls: it.cls, grp: it.grp, rec: it.rec }, 90000); if (r.code !== 'wait') break; await pause(6000); }
  if (r.ok) drop(it.id);
  return r;
}
/** @returns {{ok:boolean, held?:boolean, msg?:string}} held: kept on this device, goes out later */
async function submit(cls, grp, rec, id) { // id: the number of an earlier try that is still waiting, so that pressing again does not make a second document
  const it = { id: id || newId(), cls, grp, rec, at: Date.now() }, held = hold(it), r = await push(it);
  if (r.ok) return { ok: true };
  if (r.code === 'bad' || r.code === 'group') { drop(it.id); return { ...r, held: false }; }
  return { ...r, held, id: it.id };
}
let busy = false;
async function flush() { // records left over from earlier
  if (busy || !link() || !waiting().length) return 0; busy = true; let n = 0;
  try { for (const it of waiting()) { const r = await push(it); if (r.ok) n++; else if (r.code === 'bad') drop(it.id); else if (r.code === 'net' || FINAL.includes(r.code)) break; } } finally { busy = false; }
  return n;
}

/* ---- the graph as a picture, from the array N.data / report.html use ---- */
function graphPng(g) {
  if (!g || !g[5] || !g[5].length) return '';
  const W = 460, H = 236, K = 2.4, px = 52, py = 22, pw = W - 66, ph = H - 68, X = v => px + v / 500 * pw, Y = v => py + ph - v / 200 * ph;
  const c = document.createElement('canvas'); c.width = W * K; c.height = H * K; const x = c.getContext('2d'); x.scale(K, K);
  const F = (w, s) => { x.font = `${w} ${s}px 'Noto Sans KR',system-ui,sans-serif`; }, T = (t, a, b, al, col) => { x.textAlign = al; x.fillStyle = col; x.fillText(t, a, b); };
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); F(500, 11.5);
  g[4].forEach((t, i) => { const y = Y(i * 50); x.fillStyle = '#d5dedb'; x.fillRect(px, y, pw, 1); T(t, px - 6, y + 4, 'right', '#56635f'); });
  g[3].forEach((t, i) => T(t, X(i * 125), py + ph + 17, 'center', '#56635f'));
  if (g[7] >= 0) { x.fillStyle = '#7b8682'; x.fillRect(px, Y(g[7]), pw, 1.2); }
  let lx = px + 4;
  for (const [col, lab, dash, d] of g[5]) {
    let a = 0, b = 0; const P = []; for (let i = 0; i + 1 < d.length; i += 2) { a += +d[i]; b += +d[i + 1]; P.push([X(a), Y(b)]); }
    x.strokeStyle = x.fillStyle = col || '#0e7a66'; x.lineWidth = 2.4; x.lineJoin = 'round'; x.setLineDash(dash ? [6, 4] : []); x.beginPath(); P.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.stroke(); x.setLineDash([]);
    if (g[6] || P.length === 1) for (const p of P) { x.beginPath(); x.arc(p[0], p[1], 3.4, 0, 7); x.fill(); }
    if (lab) { F(700, 11.5); T(lab, lx, 13, 'left', col || '#0e7a66'); lx += x.measureText(lab).width + 14; }
  }
  F(500, 12); T(`${g[1]} · 세로: ${g[2]}`, px + pw / 2, H - 12, 'center', '#3b4a46');
  return c.toDataURL('image/png');
}

/* ---- Korean typing without a system keyboard ----
   The word being typed is kept as single letters (jamo) and put together from the start each time: erasing takes back one letter, like a real keyboard. */
const CHO = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'], JUNG = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'], JONG = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
const VV = { ㅗㅏ: 'ㅘ', ㅗㅐ: 'ㅙ', ㅗㅣ: 'ㅚ', ㅜㅓ: 'ㅝ', ㅜㅔ: 'ㅞ', ㅜㅣ: 'ㅟ', ㅡㅣ: 'ㅢ' }, CC = { ㄱㅅ: 'ㄳ', ㄴㅈ: 'ㄵ', ㄴㅎ: 'ㄶ', ㄹㄱ: 'ㄺ', ㄹㅁ: 'ㄻ', ㄹㅂ: 'ㄼ', ㄹㅅ: 'ㄽ', ㄹㅌ: 'ㄾ', ㄹㅍ: 'ㄿ', ㄹㅎ: 'ㅀ', ㅂㅅ: 'ㅄ' };
const isV = c => JUNG.includes(c), isC = c => CHO.includes(c);
function compose(k) {
  let s = '', i = 0;
  while (i < k.length) {
    const c = k[i];
    if (isV(c)) { const vv = VV[c + k[i + 1]]; s += vv || c; i += vv ? 2 : 1; continue; }
    if (!isV(k[i + 1])) { s += c; i++; continue; }
    let v = k[i + 1]; i += 2; if (VV[v + k[i]]) { v = VV[v + k[i]]; i++; }
    let f = ''; if (isC(k[i]) && !isV(k[i + 1]) && JONG.includes(k[i])) { f = k[i++]; if (isC(k[i]) && CC[f + k[i]] && !isV(k[i + 1])) f = CC[f + k[i++]]; }
    s += String.fromCharCode(0xAC00 + (CHO.indexOf(c) * 21 + JUNG.indexOf(v)) * 28 + JONG.indexOf(f));
  }
  return s;
}
class Typer {
  constructor(text = '', max = 400) { this.base = text; this.buf = []; this.max = max; }
  get text() { return this.base + compose(this.buf); }
  done() { this.base = this.text; this.buf = []; }
  key(c) { if (this.text.length >= this.max) return; if (isV(c) || isC(c)) this.buf.push(c); else { this.done(); this.base += c; } }
  word(w) { this.done(); const gap = this.base && !/\s$/.test(this.base) ? ' ' : ''; if (this.base.length + w.length < this.max) this.base += gap + w; }
  back() { if (this.buf.length) this.buf.pop(); else this.base = [...this.base].slice(0, -1).join(''); }
}
window.LABSEND = { cached: () => read(GROUPS, []), parseLink, link, connect, disconnect, groups, submit, flush, waiting, graphPng, compose, Typer };
addEventListener('online', () => flush()); setTimeout(flush, 4000);
})();
