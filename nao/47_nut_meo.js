// ===== Nút mèo nổi: kéo được, có số việc gấp. Báo việc mới một lần rồi thôi, và giữ lại trong danh sách tin. =====
const MEO_SVG = `<svg viewBox="0 0 48 48" width="100%" height="100%" aria-hidden="true"><path d="M9 19 8 6.5l9 6.2a19 19 0 0 1 14 0l9-6.2L39 19c2 3 2.6 6 2.2 9C40.300 36.500 33 42 24 42S7.700 36.500 6.800 28c-.400-3 .200-6 2.200-9Z" fill="#2b2622"/><path d="m11.500 11.500 4 2.800-3.600 3.200Zm25 0-4 2.800 3.600 3.200Z" fill="#c8553d"/><path d="M24 14.500c1.600 0 2.600 1.200 2.600 2.600 0 2-2.600 3.800-2.600 3.800s-2.600-1.800-2.600-3.800c0-1.400 1-2.600 2.600-2.600Z" fill="#d9a441"/><ellipse cx="16" cy="26.500" rx="4.200" ry="4.800" fill="#e9d9a6"/><ellipse cx="32" cy="26.500" rx="4.200" ry="4.800" fill="#e9d9a6"/><ellipse cx="16.500" cy="26.500" rx="1.500" ry="4" fill="#1d1815"/><ellipse cx="31.500" cy="26.500" rx="1.500" ry="4" fill="#1d1815"/><path d="m22.300 32 1.700 1.700 1.700-1.700Z" fill="#c8553d"/><path d="M24 33.700c-.400 2.200-3 2.600-4.400 1.200M24 33.700c.400 2.200 3 2.600 4.400 1.200" fill="none" stroke="#e9d9a6" stroke-width="1.200" stroke-linecap="round"/><path d="M3.500 29.500 10 30.800M4.500 35l6-1.400M44.500 29.500 38 30.800M43.500 35l-6-1.400" stroke="#8d7f6c" stroke-width="1" stroke-linecap="round"/></svg>`;
function moMeo(dich) {                                           // 'tab:<id>', 'mon:<id>', 'hoi:<câu>' hoặc id bài
  const m = document.querySelector('.mbt-goc'); if (m?.offsetParent && m._mo) { if (dich) m._mo(dich); return; }
  MO_TOI = dich ?? null; MOD.ui.openPanel('hoi');
}
const khoaViec = v => v.khoa ?? v.viec.replace(/[\d.,]+/g, '#');
let VIEC = [];                                                   // kết quả soi gần nhất
function soiViec() {
  const c = taoC(); if (!c.nv || c.run.ketThuc) { VIEC = []; return VIEC; }
  VIEC = bayGio(c); return VIEC;
}
const tinTuc = { doc: () => kho.doc('tin', []).filter(x => x.k === khoaKiep()), them: a => { const cu = kho.doc('tin', []); kho.ghi('tin', [...a.map(v => ({ k: khoaKiep(), id: khoaViec(v), m: v.muc, t: v.viec, n: im(() => TT.state().run.nam, 0) })), ...cu].slice(0, 60)); } };
KHOI_DONG.push({ ten: 'Nút mèo nổi', chay(tt) {
  document.getElementById('mbt-nut-meo')?.remove();
  const n = document.createElement('button'); n.id = 'mbt-nut-meo'; n.type = 'button'; n.title = 'Mèo Bổ Túc (phím Y)'; n.setAttribute('aria-label', 'Mở Mèo Bổ Túc');
  n.style.cssText = 'position:fixed;z-index:40;width:52px;height:52px;padding:5px;border-radius:50%;border:2px solid var(--chu-do,#a3321f);background:var(--giay,#f3ead6);box-shadow:0 2px 8px rgba(40,25,10,.35);cursor:grab;touch-action:none;display:none';
  n.innerHTML = MEO_SVG; const so1 = document.createElement('span'); so1.style.cssText = 'position:absolute;right:-5px;top:-5px;min-width:20px;height:20px;padding:0 5px;border-radius:10px;background:var(--chu-do,#a3321f);color:#fff;font:700 12px/20px sans-serif;text-align:center;display:none'; n.append(so1); document.body.append(n);
  const dat = (x, y) => { const X = Math.max(4, Math.min(innerWidth - 56, x)), Y = Math.max(4, Math.min(innerHeight - 56, y)); n.style.left = X + 'px'; n.style.top = Y + 'px'; return [X / innerWidth, Y / innerHeight]; };
  const veCho = () => { const v = kho.doc('cho_nut', null); v ? dat(v[0] * innerWidth, v[1] * innerHeight) : dat(innerWidth - 64, innerHeight - 142); }; veCho(); addEventListener('resize', veCho);
  let keo = null; n.addEventListener('pointerdown', e => { const r = n.getBoundingClientRect(); keo = { x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, xa: false }; n.setPointerCapture(e.pointerId); });
  n.addEventListener('pointermove', e => { if (!keo) return; if (!keo.xa && Math.hypot(e.clientX - keo.x, e.clientY - keo.y) < 7) return; keo.xa = true; keo.cho = dat(e.clientX - keo.dx, e.clientY - keo.dy); });
  n.addEventListener('pointerup', () => { const k = keo; keo = null; if (k?.xa) { kho.ghi('cho_nut', k.cho); n.dataset.keo = '1'; setTimeout(() => delete n.dataset.keo, 50); } });
  n.addEventListener('pointercancel', () => { keo = null; });
  n.addEventListener('click', () => { if (n.dataset.keo) return; const m = document.querySelector('.mbt-goc'); if (m?.offsetParent && m._dong) { m._dong(); return; } moMeo(VIEC.some(v => v.muc === 1) ? 'tab:gio' : undefined); });
  const hien = () => im(() => { const s = tt.state(), an = !s.run?.nhanVat || s.run.ketThuc || s.run.tran || !kho.doc('nut_meo', true) || !!document.querySelector('.mbt-goc')?.offsetParent; n.style.display = an ? 'none' : 'block'; });
  let da = new Map(), dau = '', hen = 0, lan = '';
  const soi = () => { hen = 0; hien(); const r = im(() => tt.state().run); if (!r?.nhanVat || r.tran) return;
    const k = khoaKiep(); if (k !== dau) { dau = k; da = new Map(tinTuc.doc().reverse().map(x => [x.id, x.m ?? 1])); }
    const v = thu('Soi việc gấp', soiViec, []), gap = v.filter(x => x.muc === 1).length; so1.textContent = gap; so1.style.display = gap ? 'block' : 'none';
    const moi = v.filter(x => { const k = khoaViec(x); return x.muc <= 2 && (!da.has(k) || x.muc < da.get(k)); }); const con = new Set(v.map(khoaViec)); for (const x of [...da.keys()]) if (!con.has(x)) da.delete(x); for (const x of v) { const k = khoaViec(x); if (da.has(k) && x.muc > da.get(k)) da.set(k, x.muc); }   // việc cũ mà nặng lên thì báo lại
    if (!moi.length) return; for (const x of moi) da.set(khoaViec(x), x.muc); tinTuc.them(moi); const g = moi.find(x => x.muc === 1 || x.khoa); if (g && kho.doc('bao', true) && lan) im(() => MOD.ui.toast(g.viec)); };
  const goiSoi = () => { hien(); const r = im(() => tt.state().run), nv = r?.nhanVat, m = r ? [Math.floor(r.nam * 4), r.viTri, nv?.canhGioi, nv?.tieuCanhGioi, nv?.thuongThe, r.active?.id, !!r.tran, !!r.realmTrip, Object.keys(nv?.tuiDo ?? {}).length].join() : ''; if (m === lan || hen) return; hen = setTimeout(() => { soi(); lan = m; }, 900); };
  tt.subscribe(goiSoi); goiSoi(); setInterval(hien, 400);
} });
// ----- Đầu trang "Bây giờ": mục tiêu và con số -----
function veMucTieu(h, c, V, mo) {
  const nv = c.nv, can = goi('kernel/realms', 'tuViCan', nv.canhGioi, nv.tieuCanhGioi), dinh = nv.tieuCanhGioi >= 3, b = c.beQuan(), n = b?.tuViNam > 0 && can ? Math.max(0, can - nv.tuVi) / b.tuViNam : null, max = goi('character/character', 'thoNguyenToiDa', nv);
  const kh = el('section', 'mbt-khoi'); h.append(kh);
  kh.append(el('div', 'mbt-ten', `Mục tiêu: lên ${dinh ? tenCG(nv.canhGioi + 1) : tenCG(nv.canhGioi, nv.tieuCanhGioi + 1)}`));
  const thanh = (t, v, m, mau) => { const o = el('div', 'mbt-tt', el('div', 'mbt-dau', el('span', '', t), el('b', '', `${so(v, v < 10 ? 1 : 0)} / ${so(m, 0)}`))), g = el('div', 'mbt-ray'), i = el('i'); i.style.cssText = `width:${Math.max(1, Math.min(100, v / m * 100))}%;background:${mau}`; g.append(i); o.append(g); return o; };
  if (can) kh.append(thanh('Tu vi', nv.tuVi, can, 'var(--ngoc-luc,#3d7a5a)')); if (max) kh.append(thanh('Tuổi', nv.tuoi, max, nv.tuoi / max > .85 ? 'var(--chu-do,#a3321f)' : 'var(--vang-kim,#b98a2f)'));
  const con = max ? max - nv.tuoi : 0, d = dinh && can && nv.tuVi >= can * .999 ? c.dotPha() : null;
  kh.append(V.chu(d ? (d.chan ? `Tu vi đã đầy. Còn vướng: ${d.chan}.` : `Tu vi đã đầy, tỉ lệ đột phá lúc này ${pt(d.tiLe)}.`) : n === null ? 'Chỗ này chưa bế quan được.' : n <= 0 ? 'Tu vi đã đầy tầng này.' : `Bế quan ở ${b.ten} khoảng ${nam(n)} nữa thì đầy.${con && n > con * .8 ? ' Thọ của ngươi có thể không đủ, cần tu nhanh hơn.' : ''}`));
  if (KT.some(e => e.id === 'dot_pha')) kh.append(el('div', 'mbt-nut', V.nut('Chuẩn bị đột phá', () => mo('dot_pha'), 'flat', 'xs'), V.nut('Cách tu nhanh hơn', () => mo('tu_vi'), 'flat', 'xs')));
}
const SO_AN = [['toc_do', 'Tốc độ tu luyện từ đồ', '%'], ['dot_pha', 'Cộng tỉ lệ đột phá từ đồ', '%'], ['khang_tam_ma', 'Kháng tâm ma', '%'], ['ho_the', 'Hộ thể (đỡ sát thương)', ''], ['phap_luc', 'Cộng pháp lực', '%'], ['khi_huyet', 'Cộng khí huyết', '%'], ['an_tuc', 'Giấu khí tức', '']];
function veSoAn(h, c) {
  const k = c.kinhMach(), t = goi('combat/sheet', 'playerSheet', c.nv, TT.content), b = k?.biDong ?? {}, r = [['Tốc độ tu luyện chung', '×' + so(goi('character/character', 'tocDoTuLuyen', c.nv, TT.content))]];
  if (t) r.push(['Khí huyết', so(t.maxHp, 0)], ['Pháp lực', so(t.spellPower, 0)], ['Linh lực mỗi lượt / tối đa', t.spiritPerTurn > 1e4 ? 'dùng không hết' : `${so(t.spiritPerTurn, 1)} / ${so(t.spiritMax, 0)}`], ['Thân pháp (ra tay trước)', so(t.speed, 0)], ['Thần thức khi đánh', so(t.sense, 0)]);
  for (const [x, n, d] of SO_AN) if (b[x]) r.push([n, d ? '+' + pt(b[x]) : so(b[x])]);
  const y = tocDi(c); if (y) r.push(['Tốc độ đi đường', '×' + so(y.toc)]); const ll = goi('progress/lich_luyen', 'namLichLuyenCon', c.nv); if (ll !== undefined) r.push(['Lịch luyện còn đủ bế quan', nam(ll)]); h.append(bang([['Con số', 'Của ngươi'], ...r]));
}
function veTin(h) { const a = tinTuc.doc(); h.append(a.length ? el('ul', '', a.slice(0, 25).map(x => el('li', '', `Năm ${so(Math.floor(x.n), 0)}: ${x.t}`))) : el('p', 'mbt-mo', 'Chưa có tin nào trong kiếp này.')); }
// ----- Dòng mách nước trong ô thông tin món đồ của game -----
KHOI_DONG.push({ ten: 'Mách nước trong ô món đồ', chay(tt, mod) {
  mod.ui.addSlot('itemTooltip', { id: 'mach', mount(e, _, id0) {
    if (!kho.doc('mach', true)) return; const id = gon(id0) ?? String(id0), c = taoC(); if (!c.nv || !TT.content.items.has(id)) return; const co = conTrongTui(c, id) > 0, x = im(() => xetMon(c, id), null); if (x && (c.nv.lockedItems ?? []).includes(id)) { x.nhom = 'giu'; x.vi = 'Ngươi đã khóa món này.'; }
    const d = el('div', 'hud-phu'); d.style.cssText = 'margin-top:4px;border-top:1px dashed var(--vien-trong,#dccfb3);padding-top:4px'; const N = { dung: 'nên dùng', ban: 'bán được', giu: 'nên giữ', xem: 'nên xem lại', nl: 'nguyên liệu, giữ nếu định học nghề' };
    if (x && co) d.append(el('div', '', `Mèo: ${N[x.nhom] ?? 'nên xem lại'}. ${x.vi}`)); else if (!co) { const s = goi('world/lookup', 'shopLine', c.ctx, id); d.append(el('div', '', s?.place && heLo() ? `Mèo: ${s.place.name} đang bày món này.` : s?.place ? 'Mèo: năm nay có tiệm đang bày món này.' : 'Mèo: bấm để hỏi cách lấy món này.')); } else return;
    const b = el('button', 'nut-nho', 'Hỏi mèo món này'); b.type = 'button'; b.style.marginTop = '3px'; b.onclick = ev => { ev.stopPropagation(); moMeo('mon:' + id); }; d.append(b); e.append(d);
  } });
} });
