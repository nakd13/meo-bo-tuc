// ===== Chọn món cho đúng nhân vật đang chơi: nêu tên, nêu lý do, chia món lấy được ngay và món để về sau =====
// Khối 'tu_van': { ten, kl, viec: [{ ten, xong: true|false|null, ghi }], nhom: [{ ten, mon: [{ id, ten, ghi }] }], bang, b, ghi: [..], lien: [mã chủ đề], hoi: [câu nên hỏi tiếp] }
const tuVan = (ten, kl, x = {}) => ({ loai: 'tu_van', ten, kl: [].concat(kl).filter(Boolean).join(' '), viec: [], nhom: [], b: [], hoi: [], ...x, ghi: (x.ghi ?? []).filter(Boolean), nhom: (x.nhom ?? []).filter(n => n?.mon?.length), lien: (x.lien ?? []).map(i => KT.find(e => e.id === i)).filter(Boolean).map(e => ({ id: e.id, ten: e.ten })) });
const monId = id => im(() => TT.content.items.get(id));
const monTui = c => Object.entries(c.nv?.tuiDo ?? {}).filter(([, n]) => n > 0).map(([id, n]) => ({ id, n, i: monId(id) })).filter(x => x.i);
const heTa = c => c.nv?.linhCan?.he ?? [];
const cungHe = (c, i) => (i.he ?? []).some(h => heTa(c).includes(h));
const theoTa = c => !!c.nv?.path && c.nv.path !== 'chinh';
const quaCG = (c, i) => (i.canh_gioi ?? 0) > c.nv.canhGioi;
const tenHeTa = c => lietKe(heTa(c).map(tenHe));
const manhLuoi = c => (c.kinhMach()?.manh ?? []).map((m, vt) => ({ m, vt, i: m?.item })).filter(x => x.i);
const dangLap = c => new Set(manhLuoi(c).map(x => x.i.id));
const dangDung1 = (c, id) => dangLap(c).has(id) || Object.values(c.nv.trangBi ?? {}).includes(id) || c.nv.fire?.id === id || c.nv.natal?.item === id;
// Kiếm món này dễ tới đâu. 0: có rồi, 1: tự chế được, 2: tiệm có bán, 3: đấu giá hoặc tông mình, 5: khó. Không hỏi "tiệm nào gần đây" vì tính chậm.
const NHO_LAY = { n: '', m: new Map() };
// Món Tiên phẩm trở lên chỉ có ở Phân hội Vạn Bảo: kệ đổi theo năm, một món đích danh chừng 200 năm mới gặp, và bán đắt hơn giá gốc
const chiVanBao = (shop, i) => i.pham_cap >= 6 && !!shop?.shops?.length && shop.shops.every(s => /Vạn Bảo/.test(s)), giaVanBao = i => (i.gia ?? 0) * hang('economy.HIGH_GRADE_MARKUP', 1.8);
function deLay(c, i) {
  const khoa = [c.run.id ?? '', c.run.nam, c.run.viTri, c.nv.linhThach, TT.content.items.size].join('|'); if (NHO_LAY.n !== khoa) { NHO_LAY.n = khoa; NHO_LAY.m.clear(); }
  if (NHO_LAY.m.has(i.id)) return NHO_LAY.m.get(i.id);
  const nv = c.nv, co = nv.tuiDo?.[i.id] ?? 0, gia = i.gia ?? 0, thieu = gia > (nv.linhThach ?? 0) ? `, còn thiếu ${so(gia - nv.linhThach, 0)}` : ''; let r;
  const dp = [...TT.content.donPhuong.values()].filter(x => x.ra === i.id), biet = dp.find(d => nv.donPhuong?.includes(d.id)), shop = goi('world/lookup', 'generalShops', c.ctx, i), tong = goi('world/lookup', 'sectLine', c.ctx, i);
  if (dangDung1(c, i.id)) r = { muc: 0, cau: 'ngươi đang dùng' };
  else if (co > 0) r = { muc: 0, cau: `có sẵn ${so(co, 0)} trong túi` };
  else if (biet) r = { muc: 1, cau: `tự chế được bằng nghề ${tenNghe(biet.nghe)}` };
  else if (chiVanBao(shop, i)) { const g = giaVanBao(i); r = { muc: 4, cau: `chỉ ${shop.shops[0]} thỉnh thoảng có, một món đích danh thì rất lâu mới gặp, giá chừng ${so(g, 0)} linh thạch${g > (nv.linhThach ?? 0) ? `, còn thiếu ${so(g - nv.linhThach, 0)}` : ''}`, dat: g > (nv.linhThach ?? 0) }; }
  else if (shop?.shops?.length) r = { muc: 2, cau: `${lietKe(shop.shops.slice(0, 2), 'hoặc')} có lúc bán, giá gốc ${so(gia)} linh thạch${thieu}`, dat: !!thieu };
  else if (shop?.auctions?.length) r = { muc: 3, cau: `có lúc lên đấu giá ở ${shop.auctions[0]}, giá gốc ${so(gia)} linh thạch${thieu}`, dat: !!thieu };
  else if (tong?.text) r = { muc: 3, cau: 'đổi bằng cống hiến ở tông có món này' };
  else if (dp.length) r = { muc: 4, cau: `chế bằng nghề ${tenNghe(dp[0].nghe)}, ngươi chưa học bí phương` };
  else r = { muc: 5, cau: 'không bán, chỉ gặp do săn hoặc cơ duyên' };
  NHO_LAY.m.set(i.id, r); return r;
}
const dong1 = (i, ghi) => ({ id: i.id, ten: i.ten, ghi: [].concat(ghi).filter(Boolean).join(' · ') });
// --- Lưới kinh mạch: đặt thử món vào lưới bằng chính luật của game, trên bản sao ---
const sucLuoi = (k, nv) => {                                     // tu, đánh, chịu đòn của một lưới
  if (!k) return null; const b = k.biDong ?? {}; let ll = k.linhLuc ?? 0, danh = 0;   // mỗi lượt tung được nhiều chiêu, chỉ vướng linh lực và hồi chiêu
  for (const s of [...(k.chieu ?? [])].filter(s => s.dang !== 'thu' && s.dang !== 'hoi_phuc').sort((x, y) => y.uyLuc / Math.max(.5, y.phi) - x.uyLuc / Math.max(.5, x.phi))) { const f = Math.min(1 / ((s.hoi ?? 0) + 1), s.phi > 0 ? ll / s.phi : 1); if (f <= 0) continue; ll -= f * (s.phi ?? 0); danh += f * s.uyLuc; }
  const thu = Math.max(0, ...(k.chieu ?? []).filter(s => s.dang === 'thu' || s.dang === 'hoi_phuc').map(s => s.uyLuc / ((s.hoi ?? 0) + 1)));
  const giu = Math.min(1, (k.chieu ?? []).reduce((a, s) => a + (s.dang === 'khong_che' ? (s.controlChance ?? .5) / ((s.hoi ?? 0) + 1) : 0), 0));
  const p = goi('balance/combat', 'spellPower', nv.canhGioi, nv.tieuCanhGioi) ?? 100;
  return { tu: 1 + (b.toc_do ?? 0), danh: (danh + p * .4) * (1 + (b.phap_luc ?? 0)), song: (1 + (b.khi_huyet ?? 0) + (k.bodyHp ?? 0)) * (1 + (b.ho_the ?? 0)) + thu / p * 2.2 + giu * .4, ll: k.linhLuc ?? 0, hong: (k.manh ?? []).filter(m => m?.item && !m.thong).length };
};
const hieuLuoi = (a, b) => a && b ? .7 * (b.tu / a.tu - 1) + (b.danh / a.danh - 1) + .7 * (b.song / a.song - 1) + .25 * (b.ll / Math.max(1, a.ll) - 1) - .4 * (b.hong - a.hong) : 0;
const tinhLuoi = nv => goi('character/kinh_mach', 'tinhKinhMach', nv, TT.content);
function datThu(c, id, bo = -1, het = Infinity, toiDa = 24) {   // { nv, s: sức lưới, d: hơn kém } chỗ đặt tốt nhất, bỏ món ở vị trí bo (một số hoặc một mảng)
  const K = L('character/kinh_mach'), g = c.nv, i = monId(id); if (!K?.validPlacements || !i?.hinh) return null;
  const manh = g.kinhMach.manh.filter((_, j) => ![].concat(bo).includes(j)), nv = { ...g, tuiDo: { ...g.tuiDo, [id]: Math.max(1, g.tuiDo?.[id] ?? 0) }, kinhMach: { ...g.kinhMach, manh } }, cho = im(() => K.validPlacements(nv, TT.content, id, [0, 1, 2, 3]), []), cu = sucLuoi(c.kinhMach(), g);
  let tot = null; const buoc = Math.max(1, Math.ceil(cho.length / toiDa));
  for (let j = 0; j < cho.length; j += buoc) { if (performance.now() > het && tot) break; const n2 = { ...nv, kinhMach: { ...nv.kinhMach, manh: [...manh, cho[j]] } }, s = sucLuoi(tinhLuoi(n2), g); if (!s) continue; const d = hieuLuoi(cu, s); if (!tot || d > tot.d) tot = { nv: n2, s, d, cu }; }
  return tot;
}
const noiHon = t => {                                             // "đánh mạnh hơn 12%, tu chậm đi 3%"
  if (!t) return ''; const a = [['đánh', t.s.danh / t.cu.danh - 1, 'mạnh hơn', 'yếu đi'], ['tu', t.s.tu / t.cu.tu - 1, 'nhanh hơn', 'chậm đi'], ['chịu đòn', t.s.song / t.cu.song - 1, 'khỏe hơn', 'kém đi'], ['linh lực mỗi lượt', t.s.ll / Math.max(.1, t.cu.ll) - 1, 'nhiều hơn', 'ít đi']].filter(x => Math.abs(x[1]) >= .015).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1])).slice(0, 3);
  return a.length ? a.map(([n, v, h, k]) => `${n} ${v > 0 ? h : k} ${so(Math.abs(v) * 100, 0)}%`).join(', ') : 'gần như không đổi gì';
};
// Món yếu nhất trên lưới: bỏ thử từng món, món nào bỏ đi mà mất ít nhất là món nên thay trước
function monYeu(c) {
  const cu = sucLuoi(c.kinhMach(), c.nv), g = c.nv; if (!cu) return [];
  return (g.kinhMach?.manh ?? []).map((m, vt) => { const i = monId(m.item); if (!i) return null; const nv = { ...g, kinhMach: { ...g.kinhMach, manh: g.kinhMach.manh.filter((_, j) => j !== vt) } }, mat = -hieuLuoi(cu, { ...(sucLuoi(tinhLuoi(nv), g) ?? cu), hong: cu.hong }); return { i, vt, mat: mat + .025 * (i.pham_cap - 3) }; }).filter(Boolean).sort((a, b) => a.mat - b.mat);
}
const viYeu = (c, x) => { const chay = manhLuoi(c).find(m => m.i.id === x.i.id)?.m?.thong !== false; return [!chay ? 'đang không có tác dụng vì không nối về đan điền' : '', `${tenPham(x.i.pham_cap)}, bậc ${tenCG(x.i.canh_gioi ?? 0)}`, (x.i.canh_gioi ?? 0) < c.nv.canhGioi ? 'thấp hơn cảnh giới của ngươi' : '', heTa(c).length && !heVo(x.i) && !cungHe(c, x.i) ? `khác hệ linh căn ${tenHeTa(c)}` : ''].filter(Boolean).join(', '); };
// Món đáng lắp, xếp theo sức đơn lẻ; đồ tà chỉ tính khi đang theo đường đó
function diemMon(c, i) { const p = heSoPham(i, c.nv.canhGioi), b = i.bi_dong ?? {}; return (i.chieu ? uyLuc(i, c.nv.canhGioi, c.nv.tieuCanhGioi) / ((i.chieu.hoi ?? 0) * .5 + 1) : 0) + ((b.toc_do ?? 0) * 2 + (b.phap_luc ?? 0) * 2.5 + (b.khi_huyet ?? 0) * 2 + (b.ho_the ?? 0) * 2.5) * p + (i.linh_luc ?? 0) * p * .06 + (cungHe(c, i) ? .35 : 0) + i.pham_cap * .04 - (laTa(i) && !theoTa(c) ? 9 : 0); }
const ungVien = (c, loc = () => true) => [...TT.content.items.values()].filter(i => (i.loai === 'cong_phap' || i.loai === 'phap_khi') && i.hinh && !quaCG(c, i) && (!laTa(i) || theoTa(c)) && loc(i));
// Vài con cùng cảnh giới mà ngươi đánh không quá dễ cũng không quá khó, để đánh thử
function conThu(c) {
  const ds = [...TT.content.enemies.values()].filter(e => e.canh_gioi === c.nv.canhGioi && e.muc !== 'boss' && e.loai !== 'tu_si' && (e.toc || e.dia_hinh?.length)), b = Math.max(1, Math.floor(ds.length / 10)), ra = [], het = performance.now() + 250;
  for (let i = 0; i < ds.length && ra.length < 10 && performance.now() < het; i += b) { const r = danhThu(c, ds[i].id, 1); if (r?.n) ra.push({ id: ds[i].id, v: r.thang ? 1 - r.mat : -.3 }); }
  const d = ra.sort((x, y) => Math.abs(x.v - .15) - Math.abs(y.v - .15)), an = d.filter(x => x.v > 0).slice(0, 2), thua = d.filter(x => x.v <= 0).slice(0, 2); return [...an, ...thua, ...d.filter(x => !an.includes(x) && !thua.includes(x))].slice(0, 4).map(x => x.id);
}
function tranThu(c, nv, doi, moi = 2) { const m = doi.map(id => danhThu(c, id, moi, nv)).filter(r => r?.n); return { m, thang: m.reduce((a, r) => a + r.thang, 0), n: m.reduce((a, r) => a + r.n, 0) }; }
const honTran = (r, g) => r.m.length !== g.m.length || !g.m.length ? 0 : r.m.reduce((a, x, j) => { const y = g.m[j]; return a + (x.thang - y.thang) / x.n + (y.mat - x.mat) + (x.thang + y.thang ? 0 : .5 * Math.max(-.5, Math.min(.5, x.gay / Math.max(1, y.gay) - 1))); }, 0) / g.m.length;
const noiTran = r => r.tran?.n ? `đánh thử ${r.tran.n} trận thắng ${r.tran.thang}, bộ đang lắp thắng ${r.goc.thang}` : '';
const NHO_THAY = { k: '', v: null };
function thayMon(c) {                                             // món nào nên thay trước, thay bằng gì
  const khoa = [c.run.id ?? '', c.run.nam, c.nv.canhGioi, JSON.stringify(c.nv.kinhMach?.manh), Object.keys(c.nv.tuiDo ?? {}).length].join('|'); if (NHO_THAY.k === khoa) return NHO_THAY.v;
  const yeu = monYeu(c), het = performance.now() + 600, co = dangLap(c); if (!yeu.length) return null;
  const da = (a, n) => { const K = { tu: a.filter(i => !i.chieu), danh: a.filter(i => i.chieu && i.chieu.dang !== 'thu'), thu: a.filter(i => i.chieu?.dang === 'thu') }; return [...K.danh.slice(0, n), ...K.tu.slice(0, n - 1), ...K.thu.slice(0, n - 1)]; }, xep = a => a.sort((x, y) => diemMon(c, y) - diemMon(c, x));   // đủ cả món tu, món đánh, món thủ
  const tui = da(xep(monTui(c).filter(x => x.i.hinh && !co.has(x.id) && !quaCG(c, x.i) && (!laTa(x.i) || theoTa(c))).map(x => x.i)), 4);
  const mua = da(xep(ungVien(c, i => !co.has(i.id) && !(c.nv.tuiDo?.[i.id] > 0) && i.pham_cap >= Math.max(2, c.nv.canhGioi))).slice(0, 140).filter(i => deLay(c, i).muc <= 3), 4);
  const ra = []; for (const y of yeu.slice(0, 4)) for (const [nguon, ds] of [['tui', tui], ['mua', mua]]) for (const i of ds) { if (performance.now() > het) break; const t = datThu(c, i.id, y.vt, het); if (t && t.d > .02 && t.s.hong <= t.cu.hong) ra.push({ y, i, t, nguon }); }
  // món to hơn thì thường phải bỏ hai món yếu mới đủ chỗ
  const doi2 = []; for (let a = 0; a < Math.min(5, yeu.length); a++) for (let b = a + 1; b < Math.min(5, yeu.length); b++) doi2.push([yeu[a], yeu[b]]);
  for (const [a, b] of doi2) for (const i of [...tui.slice(0, 4), ...mua]) { if (performance.now() > het) break; const t = datThu(c, i.id, [a.vt, b.vt], het, 6); if (t && t.d > .05 && t.s.hong <= t.cu.hong) ra.push({ y: a, y2: b, i, t, nguon: tui.includes(i) ? 'tui' : 'mua' }); }
  const them = tui.map(i => ({ i, t: datThu(c, i.id, -1, het + 200) })).filter(x => x.t && x.t.d > .02 && x.t.s.hong <= x.t.cu.hong).sort((a, b) => b.t.d - a.t.d).slice(0, 2);
  // ước lượng trên chỉ để lọc; trọng tài là bộ mô phỏng trận của game, đánh thử với vài con cùng sức
  ra.sort((a, b) => b.t.d - a.t.d); const doi = conThu(c), goc = doi.length ? tranThu(c, c.nv, doi) : null, qua = [], han2 = performance.now() + 900, dem = new Map();
  for (const r of ra) { const n = dem.get(r.i.id) ?? 0; if (n >= 3 || qua.length >= 22 || performance.now() > han2) continue; dem.set(r.i.id, n + 1); if (goc) { r.tran = tranThu(c, r.t.nv, doi); r.goc = goc; } qua.push(r); }
  for (const r of them) if (goc) { r.tran = tranThu(c, r.t.nv, doi); r.goc = goc; }
  const dT = r => r.tran ? honTran(r.tran, r.goc) : r.t.d * .5, tu = r => r.t.s.tu / r.t.cu.tu - 1, loc = qua.filter(r => dT(r) > .04 && tu(r) > -.12).sort((a, b) => dT(b) + .4 * tu(b) - dT(a) - .4 * tu(a)), nhanh = qua.filter(r => tu(r) > .1 && !loc.includes(r)).sort((a, b) => tu(b) + dT(b) - tu(a) - dT(a));
  NHO_THAY.k = khoa; return NHO_THAY.v = { yeu, qua, ra: loc, nhanh, them: them.filter(r => dT(r) > -.03), goc };
}
function traThayMon(c) {
  const x = thu('Thay món trên kinh mạch', () => thayMon(c)); if (!x) return tuVan('Nên thay món nào trước', manhLuoi(c).length ? 'Chưa đọc được lưới kinh mạch trong bản game này.' : 'Lưới kinh mạch của ngươi đang trống, nên chưa có gì để thay. Lắp một tâm pháp trước.', { lien: ['kinh_mach', 'chon_do'] });
  const { yeu, ra, them, nhanh } = x, y0 = yeu[0], lay = (k, n) => { const b = new Set(); return ra.filter(r => r.nguon === k && !b.has(r.i.id) && b.add(r.i.id)).slice(0, n); }, tui = lay('tui', 3), mua = lay('mua', 4), nhat = tui[0] ?? mua[0];
  const ca = r => r.y2 ? `${r.y.i.ten} và ${r.y2.i.ten}` : r.y.i.ten, d = r => dong1(r.i, [`thay cho ${ca(r)}: ${noiHon(r.t)}`, noiTran(r), r.nguon === 'mua' ? deLay(c, r.i).cau : '']);
  return tuVan('Nên thay món nào trước', [`Nên thay ${nhat ? ca(nhat) : y0.i.ten} trước: ${viYeu(c, nhat?.y ?? y0)}${!nhat || nhat.y === y0 ? ', bỏ đi thì mất ít nhất' : ''}.`, them[0] ? `Lưới còn chỗ trống: lắp thêm ${them[0].i.ten} có sẵn trong túi thì ${noiHon(them[0].t)}.` : '', nhat ? `Thay bằng ${nhat.i.ten}${nhat.nguon === 'tui' ? ' có sẵn trong túi' : ''} thì ${noiHon(nhat.t)}${noiTran(nhat) ? `; ${noiTran(nhat)}` : ''}.` : 'Lúc này chưa thấy món nào dễ kiếm mà lắp vừa chỗ đó và tốt hơn.'], {
    nhom: [{ ten: 'Lắp thêm được ngay, không phải bỏ gì', mon: them.map(t => dong1(t.i, [noiHon(t.t), noiTran(t)])) }, { ten: 'Có sẵn trong túi', mon: tui.map(d) }, { ten: 'Mua hoặc đổi được', mon: mua.map(d) }, { ten: 'Tu nhanh hơn nhưng đánh kém đi, chỉ lắp khi bế quan', mon: (nhanh ?? []).filter((r, j, a) => a.findIndex(z => z.i.id === r.i.id) === j).slice(0, 2).map(d) }, { ten: 'Các món yếu nhất trên lưới, thay dần theo thứ tự này', mon: yeu.slice(0, 4).map(y => dong1(y.i, viYeu(c, y))) }],
    ghi: ['Mèo đặt thử từng món vào bản sao lưới của ngươi, rồi cho đánh thử vài con cùng cảnh giới bằng bộ mô phỏng của game. Kết quả là ước tính.'], lien: ['kinh_mach', 'chon_do'], hoi: ['nên lấy pháp khí nào', 'sao ta thua hoài'] });
}
// --- "Nên dùng <nhóm> nào": y lấy từ bộ xếp hạng, ở đây chọn lại theo người chơi ---
function chonTheo(c, y, { gon = false } = {}) {
  const r = xepHang(y, c), T = r.T, laDan = ['dot_pha', 'tu_dan', 'binh_canh'].includes(y.tc), lap = ['cong_phap', 'phap_khi'], deo = i => lap.includes(i.loai), coHe = heTa(c).length && !y.he;
  const he = i => deo(i) && coHe ? cungHe(c, i) ? 1.35 : heVo(i) ? 1 : .8 : 1, ta = i => laTa(i) && !theoTa(c) ? .4 : 1, khongThu = i => !(y.tc === 'uy' && i.chieu?.dang === 'thu'), xep = a => a.filter(x => khongThu(x.i)).map(x => ({ ...x, d: T.giam ? 1 / x.v : x.v * he(x.i) * ta(x.i) / (y.tc === 'uy' ? 1 + .12 * (x.i.chieu?.hoi ?? 0) : 1) })).sort((a, b) => b.d - a.d);
  const dung = xep(r.ta.filter(x => !['re', 'gia'].includes(y.tc) || true)).slice(0, 70).map(x => ({ ...x, l: deLay(c, x.i) })), sau = xep(r.ca.filter(x => (x.i.canh_gioi ?? 0) > r.cg && (x.i.canh_gioi ?? 0) <= r.cg + 1 && !(laTa(x.i) && !theoTa(c)))).slice(0, 3).map(x => ({ ...x, l: deLay(c, x.i) }));
  const co = dung.filter(x => x.l.muc === 0).slice(0, 3), gan = dung.filter(x => x.l.muc >= 1 && x.l.muc <= 3 && !(co[0] && x.d <= co[0].d * .8)).slice(0, 4), kho = dung.filter(x => x.l.muc > 3 && x.d > (gan[0]?.d ?? co[0]?.d ?? 0)).slice(0, 3);
  const hop = i => deo(i) ? cungHe(c, i) ? `cùng hệ ${tenHeTa(c)} với linh căn` : heVo(i) ? 'hệ vô sắc, linh căn nào cũng dùng được' : `hệ ${lietKe(i.he.map(tenHe))}` : '';
  const noiSo = x => { const v = T.viet(x.v, x.i); return /^\p{Ll}/u.test(v) ? v : `${T.ten.toLowerCase()} ${v}`; }, d = x => dong1(x.i, [noiSo(x), tenPham(x.i.pham_cap), hop(x.i), laTa(x.i) && !theoTa(c) ? 'đồ tà, dùng dễ bị lộ' : '', x.l.cau]);
  return { r, T, co, gan, kho, sau: laDan ? [] : sau, d, hop, noiSo, nhom: [{ ten: gon ? `${gon}: có sẵn` : 'Ngươi có sẵn', mon: co.map(d) }, { ten: gon ? `${gon}: kiếm được lúc này` : 'Kiếm được lúc này', mon: gan.map(d) }, { ten: gon ? `${gon}: mạnh hơn nhưng khó lấy` : 'Mạnh hơn nhưng khó lấy', mon: kho.map(d) }, { ten: `${gon ? gon + ': đ' : 'Đ'}ể về sau, cần ${tenCG(r.cg + 1)}`, mon: (laDan ? [] : sau).map(x => dong1(x.i, [noiSo(x), hop(x.i), x.l.cau])) }] };
}
const noiHonCu = (x, cu, T) => cu && cu.v > 0 && !T.giam ? x.v > cu.v ? `, hơn ${so((x.v / cu.v - 1) * 100, 0)}% so với ${cu.i.ten} đang có` : '' : '';
const VIEC_TC = { tu_dan: 'để bế quan nhanh hơn', chua: 'để chữa thương', hoi_mau: 'để hồi máu giữa trận', linh_luc_dan: 'để hồi linh lực giữa trận', tho: 'để tăng thọ', tam_ma: 'để giảm tâm ma', binh_canh: 'để phá bình cảnh', khi_huyet: 'để thêm máu', ho_the: 'để bớt đòn', di_lai: 'để đi nhanh', tru_vat: 'để chứa nhiều đồ' };
function traChon(c, y) {
  if (y.nhom === 'di_hoa') return traDiHoa(c); if (y.nhom === 'trung') return traNuoi(c);
  if (y.nhom === 'dan' && y.tc === 'dot_pha' || y.nhom === 'thuoc' && y.tc === 'dot_pha') return traDanDotPha(c, y.len ? y.cg : (y.cg ?? c.nv.canhGioi) + 1);
  if (y.nhom === 'dan' && y.tc === 'pham') return traTui(c, i => i.loai === 'dan_duoc', 'Nên dùng đan nào');
  const heN = y.he ? ` hệ ${tenHe(y.he)}` : '', hai = y.nhom === 'cong_phap' && y.tc === 'toc_do', A = chonTheo(c, hai ? { ...y, nhom: 'tam_phap' } : y, hai ? { gon: 'Để tu luyện' } : {}), B = hai ? chonTheo(c, { ...y, nhom: 'dau_phap', tc: 'uy' }, { gon: 'Để đánh' }) : null;
  const chon = z => z.gan[0] && (!z.co[0] || z.gan[0].d > z.co[0].d * 1.05) ? z.gan[0] : z.co[0] ?? z.kho[0], cau = (z, viec) => { const x = chon(z), cu = z.co.find(k => k.l.cau === 'ngươi đang dùng') ?? z.co[0]; if (!x) return `Chưa có món nào ${viec} hợp với ngươi${heN}.`; return `${viec ? hoaDau(viec) + ' n' : 'N'}ên dùng ${x.i.ten}: ${z.noiSo(x)}${z.hop(x.i) && !hai ? ', ' + z.hop(x.i) : ''}${x === cu ? '' : noiHonCu(x, cu, z.T)}${x === cu || !hai && x.l.muc === 0 ? ', ' + x.l.cau : ''}.${!hai && x.l.muc > 0 ? ` ${hoaDau(x.l.cau)}.` : ''}`; };
  const nhom = [...A.nhom, ...(B?.nhom ?? [])]; if (!nhom.some(n => n.mon.length)) return null;
  return tuVan(`Nên dùng ${y.tenNhom}${heN} nào${VIEC_TC[y.tc] ? ' ' + VIEC_TC[y.tc] : ''}`, hai ? [cau(A, 'để tu luyện'), cau(B, 'để đánh')] : cau(A, ''), { nhom, ghi: [heTa(c).length && ['cong_phap', 'phap_khi'].some(l => nhom[0].mon.concat(nhom[1].mon).some(m => monId(m.id)?.loai === l)) ? 'Món cùng hệ linh căn được cộng thêm khi xếp vì ăn khớp với lưới hơn. Xem có đủ chỗ trống trên lưới rồi hãy mua, và giữ lại ít nhất một món có chiêu đỡ đòn.' : ''], lien: ['chon_do'], hoi: ['nên thay món nào trước'] });
}
function traDanDotPha(c, toi) {
  const max = c.canhGioi().length - 1; toi = Math.min(toi, max); const y = { nhom: 'dan', tenNhom: 'đan dược', tc: 'dot_pha', cg: toi, len: true, ta: true }, z = chonTheo(c, y), dp = toi === c.nv.canhGioi + 1 ? c.dotPha() : null, moc = z.r.ta;
  const phai = moc.filter(x => x.i.dot_pha?.canh_gioi === toi), tot = z.co[0] && !(z.gan[0]?.v > z.co[0].v * 1.5) ? z.co[0] : z.gan[0] ?? z.kho[0]; if (!moc.length) return tuVan(`Đan nào giúp lên ${tenCG(toi)}`, `Trong game không có viên nào dùng được cho lần lên ${tenCG(toi)}.`, { lien: ['dot_pha'] });
  const hieu = new Map((dp?.pillOptions ?? []).map(p => [p.id, p]));
  for (const n of z.nhom) for (const m of n.mon) { const p = hieu.get(m.id), i = monId(m.id); if (i?.dot_pha?.tam_ma) m.ghi += ` · đỡ ${so(Math.abs(i.dot_pha.tam_ma))} tâm ma khi đột phá`; if (p?.reason) m.ghi += ` · ${p.reason}`; }
  return tuVan(`Đan nào giúp lên ${tenCG(toi)}`, [`Viên giúp nhiều nhất cho lần lên ${tenCG(toi)} là ${moc[0].i.ten} (${z.T.viet(moc[0].v, moc[0].i)}), ${deLay(c, moc[0].i).cau}.`, tot && tot.i.id !== moc[0].i.id ? `Dễ có hơn là ${tot.i.ten} (${z.T.viet(tot.v, tot.i)}), ${tot.l.cau}.` : '', dp ? `Lúc này tỉ lệ của ngươi là ${pt(dp.tiLe)}, chưa tính đan.` : ''], { nhom: [...z.nhom, { ten: `Riêng cho ${tenCG(toi)}`, mon: phai.slice(0, 4).filter(x => !z.nhom.some(n => n.mon.some(m => m.id === x.i.id))).map(x => z.d({ ...x, l: deLay(c, x.i) })) }], ghi: ['Để đan trong túi, tới màn Đột phá thì chọn viên rồi mới bấm. Đừng uống trước.'], lien: ['dot_pha', 'tam_ma'], hoi: [`lên ${tenCG(toi)} cần gì`, `mua ${moc[0].i.ten} ở đâu`] });
}
function traDiHoa(c) {
  const F = x => goi('character/fire', 'fireFitOf', c.nv, goi('character/fire', 'fireItemElements', x) ?? x.he ?? ['hoa']), all = [...TT.content.items.values()].filter(i => i.loai === 'di_hoa').map(i => ({ i, f: F(i), l: deLay(c, i) })).filter(x => x.f).sort((a, b) => b.f.factor - a.f.factor || (a.i.canh_gioi ?? 0) - (b.i.canh_gioi ?? 0)); if (!all.length) return null;
  const dang = all.find(x => x.i.id === c.nv.fire?.id), nhat = all.filter(x => x.f.factor === all[0].f.factor), dung = nhat.find(x => !quaCG(c, x.i)) ?? nhat[0], d = x => dong1(x.i, [`hệ ${lietKe((x.i.he ?? []).map(tenHe))}`, `sức tăng nhân ${so(x.f.factor)}`, quaCG(c, x.i) ? `cần ${tenCG(x.i.canh_gioi)}` : 'đủ cảnh giới', x.l.cau]);
  return tuVan('Ngọn lửa nào hợp ta nhất', [`${dung.i.ten} hợp ngươi nhất: lửa hệ ${lietKe((dung.i.he ?? []).map(tenHe))}, sức tăng nhân ${so(dung.f.factor)} vì linh căn của ngươi hệ ${tenHeTa(c)}.`, dang ? dang.i.id === dung.i.id ? 'Ngươi đang có đúng ngọn này.' : `Ngươi đang có ${dang.i.ten}, chỉ nhân ${so(dang.f.factor)}.` : 'Ngươi chưa có dị hỏa nào.', dung.l.muc > 0 ? 'Ngọn này không có bán, bấm vào tên để xem cách lấy từng bước.' : ''], { nhom: [{ ten: 'Hợp nhất', mon: nhat.slice(0, 4).map(d) }, { ten: 'Dùng tạm được', mon: all.filter(x => x.f.factor < all[0].f.factor && !quaCG(c, x.i)).slice(0, 3).map(d) }], lien: ['di_hoa'], hoi: [`kiếm ${dung.i.ten} ở đâu`] });
}
function traNuoi(c) {
  const con = [...TT.content.items.values()].filter(i => i.loai === 'trung_thu').map(i => ({ i, e: TT.content.enemies.get(i.khuon), l: deLay(c, i) })).filter(x => x.e && (x.e.canh_gioi ?? 0) <= c.nv.canhGioi).map(x => ({ ...x, d: (x.e.canh_gioi ?? 0) * .5 + ((x.e.he ?? []).some(h => heTa(c).includes(h)) ? 2 : 0) + Math.min(2, Math.log10((x.i.gia ?? 10) / 20)) + (x.l.muc <= 2 ? 1 : x.l.muc >= 5 ? -1 : 0) })).sort((a, b) => b.d - a.d); if (!con.length) return null;
  const nuoi = (c.nv.familiars ?? []).length, g = x => dong1(x.i, [`nở ra ${x.e.ten}, hệ ${lietKe((x.e.he ?? []).map(tenHe))}, gốc ${tenCG(x.e.canh_gioi ?? 0)}`, x.l.cau]), de = con.filter(x => x.l.muc <= 3), n = de[0] ?? con[0];
  return tuVan('Nên nuôi con gì', [`Nên nuôi ${n.e.ten}: ấp từ ${n.i.ten}${(n.e.he ?? []).some(h => heTa(c).includes(h)) ? `, cùng hệ ${tenHeTa(c)} với linh căn của ngươi` : ''}, ${n.l.cau}.`, nuoi ? `Ngươi đang nuôi ${nuoi} con.` : 'Ngươi chưa nuôi con nào.'], { nhom: [{ ten: 'Dễ kiếm', mon: de.slice(0, 4).map(g) }, { ten: 'Quý hơn, phải tìm hoặc bắt', mon: con.filter(x => x.l.muc > 3).slice(0, 4).map(g) }], b: ['Mua hoặc tìm trứng, mở màn Ngự linh rồi ấp.', 'Con ngoài hoang ghi "thu phục được" thì bắt được: đánh gần hết máu rồi dùng món ngự linh hợp loài.', 'Cho ăn đúng loại, đeo vào ô ra trận.'], lien: ['ngu_linh'] });
}
// --- Phân loại túi: món nào dùng, món nào lắp, món nào giữ, món nào bán ---
const cdDotPha = i => [i.dot_pha?.ti_le && `thêm ${pt(i.dot_pha.ti_le)} tỉ lệ`, i.dot_pha?.tam_ma && `đỡ ${so(Math.abs(i.dot_pha.tam_ma))} tâm ma`, i.dot_pha?.pham && 'phẩm đột phá tốt hơn một bậc'].filter(Boolean);
const cachPhu = i => i.tran?.bo_chay ? 'dùng để chạy trốn giữa trận' : i.tran?.thuan ? 'dựng thuẫn đỡ đòn' : i.tran?.khong_che || i.tran?.chieu?.dang === 'khong_che' ? 'giữ chân địch' : chuTen(i.mo_ta).split(/(?<=[.!?]) /)[0];
function phanTui(c) {
  const nv = c.nv, biet = [...TT.content.donPhuong.values()].filter(d => nv.donPhuong?.includes(d.id)), can = new Set(biet.flatMap(d => (d.chu ?? []).map(x => x.id))), dat = new Set((c.run.tongMon?.order?.id ? [c.run.tongMon.order.id] : [])), co = dangLap(c), lapDuoc = new Set((thu('Thay món trên kinh mạch', () => thayMon(c))?.ra ?? []).filter(r => r.nguon === 'tui').map(r => r.i.id).concat((NHO_THAY.v?.them ?? []).map(r => r.i.id)));
  const ph = [...co].map(monId).filter(Boolean).map(i => i.pham_cap).sort((a, b) => a - b), phamLuoi = ph.length ? Math.max(ph[ph.length >> 1], nv.canhGioi + 1) : 0, phuLieu = i => biet.find(d => (d.phu ?? []).some(p => p.loai === i.loai && i.pham_cap >= (p.pham ?? 1) && i.pham_cap <= (p.pham ?? 1) + 1));
  return monTui(c).map(x => {
    const { i, id, n } = x, k = (viec, vi, uu = 0) => ({ ...x, viec, vi, uu });
    if (dangDung1(c, id)) return k('dang', 'ngươi đang dùng', 0);
    if (dat.has(id)) return k('giu', 'tông môn đang cần món này', 9);
    if (i.loai === 'don_phuong') return nv.donPhuong?.includes(i.day) ? k('ban', 'đã học rồi', 3) : k('dung', `học để chế ${ten(im(() => TT.content.donPhuong.get(i.day).ra))}`, 6);
    if (i.loai === 'dan_duoc' || i.loai === 'linh_duoc' && (i.dung ?? []).length && !can.has(id)) {
      const cd = congDung(i);
      if (i.dot_pha) return hopCG(i, { tc: 'dot_pha' }, nv.canhGioi) ? k('giu', `để dành lúc đột phá lên ${tenCG(nv.canhGioi + 1)}${lietKe(cdDotPha(i)) ? ': ' + lietKe(cdDotPha(i)) : ''}`, 8) : (i.dot_pha.canh_gioi ?? 9) <= nv.canhGioi || i.dot_pha.canh_gioi_toi_da !== undefined && i.dot_pha.canh_gioi_toi_da <= nv.canhGioi ? k('ban', 'đã qua cảnh giới dùng viên này', 4) : k('giu', 'để dành cho lần đột phá sau', 3);
      if (i.tu_luyen) return i.tu_luyen.canh_gioi === undefined || i.tu_luyen.canh_gioi === nv.canhGioi ? k('dung', `uống ngay trước khi bế quan: ${lietKe(cd)}`, 7) : k('ban', `chỉ có tác dụng ở ${tenCG(i.tu_luyen.canh_gioi)}`, 4);
      if ((i.dung ?? []).some(d => d.heal)) return nv.thuongThe > 0 ? k('dung', `ngươi đang bị thương: ${lietKe(cd)}`, 9) : k('giu', `phòng khi bị thương: ${lietKe(cd)}`, 5);
      if (i.tran) return k('tran', `dùng giữa trận: ${lietKe(cd) || 'hỗ trợ trong trận'}`, 5);
      if ((i.dung ?? []).some(d => typeof d.tam_ma === 'number' && d.tam_ma < 0) && !(nv.chiSo?.tam_ma > 0) && (i.dung ?? []).length === 1) return k('giu', `ngươi chưa có tâm ma, để dành: ${lietKe(cd)}`, 4);
      return cd.length ? k('dung', `dùng được: ${lietKe(cd)}`, (i.dung ?? []).some(d => d.tho_nguyen || d.stat) ? 7 : 4) : k('giu', 'xem lời tả trong túi trước khi dùng', 1);
    }
    if (i.loai === 'phu_luc') return k(i.tran ? 'tran' : 'giu', i.tran?.chieu?.uy ? `ném trong trận, sức ${so(uyLuc(i, nv.canhGioi, nv.tieuCanhGioi) * 100, 0)}%` : cachPhu(i), 3);
    if (i.loai === 'tran_ban') return k('tran', 'bày trước trận khó', 4);
    if (i.hinh) return quaCG(c, i) ? k('giu', `đợi lên ${tenCG(i.canh_gioi)}`, 3) : lapDuoc.has(id) ? k('lap', 'lắp vào kinh mạch thì ngươi mạnh hơn', 8) : laTa(i) && !theoTa(c) ? k('ban', 'đồ tà, ngươi theo chính đạo', 4) : cungHe(c, i) && i.pham_cap >= nv.canhGioi + 1 ? k('giu', `cùng hệ ${tenHeTa(c)}, có thể cần khi xếp lại lưới`, 3) : i.pham_cap > phamLuoi ? k('giu', 'phẩm cao hơn phần lớn đồ đang lắp nhưng chưa thấy chỗ vừa, thử xếp lại lưới rồi hãy tính bán', 5) : k('ban', 'không hơn đồ đang lắp', 2 + (i.gia ?? 0) / 2000);
    if (['phuong_tien', 'tru_vat', 'dung_cu', 'di_hoa'].includes(i.loai)) { const o = { phuong_tien: 'di_lai', tru_vat: 'tru_vat', dung_cu: i.dung_cu, di_hoa: 'di_hoa' }[i.loai], t = trangBi(c, o); return !t ? k('lap', 'ô trang bị này đang trống, đeo vào được', 7) : i.pham_cap > t.pham_cap && !quaCG(c, i) ? k('lap', `tốt hơn ${t.ten} đang đeo`, 7) : k('ban', `không hơn ${t.ten} đang đeo`, 3); }
    if (can.has(id)) return k('giu', `nguyên liệu của ${lietKe([...new Set(biet.filter(d => d.chu?.some(y => y.id === id)).map(d => ten(d.ra)))].slice(0, 2))} ngươi biết chế`, 4);
    if (i.loai === 'trung_thu') return k('dung', 'ấp ở màn Ngự linh', 5); if (i.loai === 'dac_san') return k('ban', 'đem sang nước khác bán mới có lời', 3);
    if (['yeu_tai', 'nguyen_lieu', 'linh_duoc'].includes(i.loai)) return i.cho_an && (nv.familiars ?? []).length ? k('giu', 'cho linh thú ăn được', 1) : k('ban', phuLieu(i) ? `không phải nguyên liệu chính của món nào ngươi biết, chỉ làm phụ liệu cho ${ten(phuLieu(i).ra)} được` : 'ngươi chưa biết công thức nào dùng nó', 2 + (i.gia ?? 0) / 2000);
    return k('giu', 'giữ lại, bấm vào tên để xem dùng làm gì', 0);
  });
}
const giaBan = i => (i?.gia ?? 0) * hang('economy.TY_LE_BAN', .6);
function traTui(c, loc = () => true, ten1 = 'Trong túi có gì dùng được') {
  const a = phanTui(c).filter(x => loc(x.i)), N = (v, n = 6) => a.filter(x => x.viec === v).sort((x, y) => y.uu - x.uu).slice(0, n), d = x => dong1(x.i, [x.n > 1 ? `có ${so(x.n, 0)}` : '', x.vi]), dung = N('dung'), lap = N('lap'), tran = N('tran', 5), giu = N('giu', 5); if (!a.length) return tuVan(ten1, 'Túi của ngươi không có món nào loại này.');
  return tuVan(ten1, [dung.length ? `Dùng ngay được: ${lietKe(dung.slice(0, 3).map(x => x.i.ten))}.` : 'Không có món nào cần dùng ngay.', lap.length ? `Lắp hoặc đeo vào là mạnh hơn: ${lietKe(lap.slice(0, 3).map(x => x.i.ten))}.` : '', tran.length ? `Mang vào trận: ${lietKe(tran.slice(0, 3).map(x => x.i.ten))}.` : ''], { nhom: [{ ten: 'Dùng ngay có ích', mon: dung.map(d) }, { ten: 'Lắp hoặc đeo vào', mon: lap.map(d) }, { ten: 'Để dùng trong trận', mon: tran.map(d) }, { ten: 'Nên giữ', mon: giu.map(d) }], hoi: ['nên bán món nào trong túi'] });
}
function traBan(c) {
  const a = phanTui(c).filter(x => x.viec === 'ban').sort((x, y) => giaBan(y.i) * y.n - giaBan(x.i) * x.n), tong = a.reduce((s, x) => s + giaBan(x.i) * x.n, 0), giu = phanTui(c).filter(x => x.viec === 'giu' && x.uu >= 4).sort((x, y) => y.uu - x.uu);
  if (!a.length) return tuVan('Nên bán món nào trong túi', 'Túi của ngươi không có món nào thừa đáng bán lấy linh thạch.', { lien: ['ban_do'] });
  return tuVan('Nên bán món nào trong túi', [`Nên bán ${lietKe(a.slice(0, 3).map(x => x.i.ten))} trước.`, `Bán hết các món thừa được chừng ${so(tong, 0)} linh thạch.`], { nhom: [{ ten: 'Bán được, ngươi không cần tới', mon: a.slice(0, 10).map(x => dong1(x.i, [x.n > 1 ? `có ${so(x.n, 0)}` : '', `bán chừng ${so(giaBan(x.i), 0)} linh thạch mỗi cái`, x.vi])) }, { ten: 'Đừng bán', mon: giu.slice(0, 5).map(x => dong1(x.i, x.vi)) }], ghi: [`Giá bán ước tính bằng ${pt(hang('economy.TY_LE_BAN', .6))} giá gốc, bán đúng loại tiệm. Tiệm không chuyên trả ít hơn, bán nhiều món giống nhau một chỗ thì giá tụt.`], lien: ['ban_do'] });
}
function traMua(c) {                                              // tiêu số tiền đang có vào đâu
  const tien = Math.floor(c.nv.linhThach ?? 0), vua = i => (i.gia ?? 1e9) <= tien, ra = [], D = (tc, nhom, viec) => { const z = chonTheo(c, { nhom, tenNhom: 'đan dược', tc, cg: tc === 'dot_pha' ? c.nv.canhGioi + 1 : undefined, len: tc === 'dot_pha' }); const x = z.gan.find(k => k.l.muc === 2 && vua(k.i)); if (x) ra.push({ i: x.i, ghi: [viec + ': ' + z.T.viet(x.v, x.i), x.l.cau] }); };
  const t = thu('Thay món trên kinh mạch', () => thayMon(c)); for (const r of t?.ra.filter(r => r.nguon === 'mua' && vua(r.i)).slice(0, 3) ?? []) if (!ra.some(x => x.i.id === r.i.id)) ra.push({ i: r.i, ghi: [`thay ${r.y.i.ten}: ${noiHon(r.t)}`, deLay(c, r.i).cau] });
  D('dot_pha', 'dan', `giúp lên ${tenCG(c.nv.canhGioi + 1)}`); D('tu_dan', 'dan', 'bế quan nhanh hơn'); D('hoi_mau', 'dan', 'giữ mạng trong trận'); D('chua', 'dan', 'chữa thương');
  const mon = ra.map(x => dong1(x.i, x.ghi)); return tuVan(`Có ${so(tien, 0)} linh thạch thì mua gì`, mon.length ? [`Đáng mua nhất là ${mon[0].ten}: ${ra[0].ghi[0]}.`, 'Mua đồ giúp đánh hoặc tu trước, đan dự phòng sau.'] : 'Số tiền này chưa đủ mua món nào đáng kể. Để dành, hoặc bán bớt đồ thừa trước.', { nhom: [{ ten: 'Đáng mua, vừa túi tiền', mon }], lien: ['linh_thach'], hoi: ['nên bán món nào trong túi'] });
}
function traPhu(c) {
  const a = [...TT.content.items.values()].filter(i => i.loai === 'phu_luc' && !quaCG(c, i) && i.tran && !(laTa(i) && !theoTa(c))).map(i => ({ i, l: deLay(c, i), v: uyLuc(i, c.nv.canhGioi, c.nv.tieuCanhGioi) })), d = x => dong1(x.i, [x.v ? `sức ${so(x.v * 100, 0)}%` : lietKe(congDung(x.i)) || (x.i.tran.bo_chay ? 'giúp chạy trốn' : x.i.tran.thuan ? 'dựng thuẫn đỡ đòn' : chuTen(x.i.mo_ta).slice(0, 70)), x.l.cau]), N = f => a.filter(f).sort((x, y) => (x.l.muc > 3) - (y.l.muc > 3) || y.i.pham_cap - x.i.pham_cap || y.v - x.v).slice(0, 3);
  const danh = N(x => x.v > 0 && (x.i.tran.chieu?.dang ?? 'cong') === 'cong'), thuan = N(x => x.i.tran.thuan), chay = N(x => x.i.tran.bo_chay), giu = N(x => x.i.tran.chieu?.dang === 'khong_che' || x.i.tran.khong_che), n = [danh[0], thuan[0], chay[0]].filter(Boolean);
  return n.length ? tuVan('Nên mang phù gì theo', `Nên mang ${lietKe([danh[0] && `${danh[0].i.ten} để đánh`, thuan[0] && `${thuan[0].i.ten} để đỡ đòn`, chay[0] && `${chay[0].i.ten} để chạy khi sắp thua`].filter(Boolean))}.`, { nhom: [{ ten: 'Đang có trong túi', mon: a.filter(x => x.l.muc === 0).slice(0, 5).map(d) }, { ten: 'Phù đánh', mon: danh.map(d) }, { ten: 'Phù đỡ đòn', mon: thuan.map(d) }, { ten: 'Phù chạy trốn', mon: chay.map(d) }, { ten: 'Phù khống chế', mon: giu.map(d) }], ghi: ['Phù dùng một lần rồi mất. Càng lên cảnh giới, phù phẩm thấp càng yếu.'], lien: ['nghe_phu'] }) : null;
}
// --- Tông môn, nghề ---
const NGHE_PHAI = { dan: 'luyen_dan', phu: 'che_phu', khi: 'luyen_bao', tran: 'tran_phap' }, TEN_TANG = { dai_tong_mon: 'đại tông môn', tong_mon: 'tông môn hạng vừa', mon_phai: 'môn phái nhỏ' };
const dsTong = c => im(() => c.ctx.world.slots.map(s => ({ id: s.id, d: c.ctx.world.info(s.id)?.diaDanh })).filter(x => x.d?.loai === 'tong_mon'), []);
const tenPhai = p => im(() => TT.content.schools.get('school.' + p).ten) ?? p;
function traTong(c) {
  const nv = c.nv, nay = c.run.tongMon?.slot, a = dsTong(c).filter(x => !x.d.an).map(x => { const d = x.d, vi = []; let s = 0; const cung = (d.he ?? []).filter(h => heTa(c).includes(h)); if (cung.length) { s += 4; vi.push(`cùng hệ ${lietKe(cung.map(tenHe))} với linh căn`); }
    const n = NGHE_PHAI[d.phai]; if (d.phai === 'loi_phap' && heTa(c).includes('loi') || d.phai === 'bang_phap' && heTa(c).includes('bang') || d.phai === 'hoa_phap' && heTa(c).includes('hoa')) s += 2; if (n && nv.nghe?.[n]) { s += 2 + (nv.nghe[n].bac ?? 0) * .5; vi.push(`chuyên nghề ${tenNghe(n)} ngươi đang theo`); }
    const ta = ['ma', 'ta'].includes(d.chinh_ma); if (ta !== theoTa(c)) { s -= 6; vi.push(ta ? 'nhưng là tông tà, ngươi theo chính đạo' : 'nhưng là tông chính đạo'); } s += { dai_tong_mon: 2, tong_mon: 1 }[d.tang] ?? 0; if (d.quan_he === 'doi_dich') s -= 1;
    const n2 = noiDi(c, x.id, d.ten); s -= Math.min(2, (n2?.nam ?? 3) * .4); return { ...x, s, vi, n: n2, ta }; }).sort((x, y) => y.s - x.s); if (!a.length) return null;
  const cu = a.find(x => x.id === nay), khac = a.filter(x => x.id !== nay && !(x.ta !== theoTa(c))).slice(0, 5), noi = x => ({ ten: x.d.ten, ghi: [TEN_TANG[x.d.tang], `phái ${tenPhai(x.d.phai)}`, x.d.he?.length ? `hệ ${lietKe(x.d.he.map(tenHe))}` : '', x.vi.join(', '), x.n ? `đi mất ${namDi(+x.n.nam.toFixed(1))}` : ''].filter(Boolean).join(' · ') }), n = khac[0], bac = c.run.tongMon?.capBac ?? 0;
  return tuVan('Vào tông nào hợp với ngươi', cu ? [`Ngươi đang là ${im(() => L('balance/sect').CAP_BAC[bac]) ?? 'đệ tử'} của ${cu.d.ten}${cu.vi.length ? ` (${cu.vi.join(', ')})` : ''}.`, bac >= 2 ? 'Nên ở lại: đổi tông là mất bậc và công tích đã có.' : n && n.s > cu.s + 2 ? `Bậc còn thấp nên đổi cũng được, hợp hơn là ${n.d.ten}.` : 'Tông này đã hợp, chưa cần đổi.', n ? `Nếu vẫn muốn đổi thì ${n.d.ten} hợp nhất: ${noi(n).ghi}.` : ''] : n ? [`Hợp nhất là ${n.d.ten}: ${noi(n).ghi}.`, n.d.tang === 'dai_tong_mon' && c.nv.canhGioi < 5 ? 'Đại tông không nhận ở cổng: phải chờ Tuyển đồ đại hội hoặc có Thư mời nhập tông.' : '', im(() => { const g = tongVaoDuoc(c)[0]; return g && g.id !== n.id ? `Muốn vào ngay thì ${g.d.ten} gần nhất, đi ${namDi(g.n.nam)}: ${g.v.ghi}.` : ''; }, '')] : 'Kiếp này chưa thấy tông nào hợp đường của ngươi.', { nhom: [{ ten: 'Các tông hợp với ngươi, xếp từ hợp nhất', mon: khac.map(noi) }], b: ['Tới sơn môn, chọn xin vào và qua khảo nghiệm. Đang ở tông khác thì phải rời tông trước.'], lien: ['vao_tong', 'mon_quy'] });
}
function diemNghe(c, n) {                                          // điểm hợp và lý do
  const df = dfNghe(n), cs = df?.chiSo ?? [], s = c.nv.chiSo ?? {}, v = cs.map((k, j) => (s[k] ?? 0) * (j ? .5 : 1)).reduce((a, b) => a + b, 0), vi = [`cần ${lietKe(cs.map(k => `${tenCS(k)} (ngươi có ${so(s[k] ?? 0, 0)})`))}`.replace(/ và /, ', ')], he = heTa(c); let d = v;
  if (n === 'che_phu') { d += he.length ? 3 : 0; if (he.length) vi.push(`vẽ phù hệ ${tenHeTa(c)} ít hỏng vì cùng linh căn`); } if (n === 'luyen_dan' && he.some(h => ['hoa', 'moc'].includes(h))) { d += 4; vi.push(`linh căn ${tenHeTa(c)} hợp luyện đan`); } if (n === 'luyen_bao' && he.some(h => ['hoa', 'kim'].includes(h))) { d += 4; vi.push(`linh căn ${tenHeTa(c)} hợp luyện bảo`); }
  const tb = trangBi(c, n); if (tb) { d += 3; vi.push(`đang có ${tb.ten}`); } const st = c.nv.nghe?.[n]; if (st) { d += 5 + (st.bac ?? 0) * 6; vi.push(`đang là ${tenBac(n, st.bac)}`); } if (n === 'luyen_dan') d += 2;
  return { n, d, vi, st };
}
const LOI_NGHE = { luyen_dan: 'tự có đan đột phá và đan tu luyện, bán chạy', che_phu: 'vốn ít, không cần lửa, có phù mang vào trận', luyen_bao: 'tự rèn pháp khí và dụng cụ, vốn cao', tran_phap: 'có trận bàn lật thế trận, khó học và ít nơi thi' };
function traNghe(c, hai) {
  const a = (hai ?? dsNghe()).map(n => diemNghe(c, n)).sort((x, y) => y.d - x.d), n = a[0], co = a.filter(x => x.st), ghi = x => ({ ten: tenNghe(x.n), ghi: [...x.vi, LOI_NGHE[x.n]].filter(Boolean).join(' · ') });
  return tuVan(hai ? `${tenNghe(hai[0])} hay ${tenNghe(hai[1])}` : 'Học nghề nào hợp ngươi', [`${tenNghe(n.n)} hợp ngươi hơn cả, vì ${lietKe(n.vi)}.`, LOI_NGHE[n.n] ? `Lợi của nghề này: ${LOI_NGHE[n.n]}.` : '', !hai && co.length && a.find(x => !x.st) ? `Muốn thêm nghề phụ thì học ${tenNghe(a.find(x => !x.st).n)}.` : ''], { nhom: [{ ten: 'Xếp từ hợp nhất', mon: a.map(ghi) }], ghi: ['Theo một nghề chính cho sâu thì hơn học đều cả bốn.'], lien: ['chon_nghe', 'vao_nghe'], hoi: [n.st ? 'luyện món nào lời nhất' : `học ${tenNghe(n.n)} thế nào`, 'nên học công thức nào tiếp theo'] });
}
function traCongThuc(c) {
  const ng = dsNghe().filter(n => c.nv.nghe?.[n]), ds = ng.length ? ng : [diemNghe(c, 'luyen_dan').n], a = ds.map(n => ({ n, h: hocNghe(c, n) })).filter(x => x.h?.goiY.length); if (!a.length) return null;
  const lai = m => m.gia * hang('economy.TY_LE_BAN', .6) - m.von; for (const x of a) x.m = [...x.h.goiY].sort((p, q) => (q.pham === x.h.tran) - (p.pham === x.h.tran) || lai(q) - lai(p)); const chinh = a.sort((x, y) => (y.h.bac ?? 0) - (x.h.bac ?? 0))[0], m0 = chinh.m[0];
  return tuVan('Nên học công thức nào tiếp theo', [`Nên học ${m0.ten} của nghề ${tenNghe(chinh.n)}: ${tenPham(m0.pham)}, ${m0.pham === chinh.h.tran ? 'đúng tay nghề nên lên kinh nghiệm nhanh' : 'vừa sức'}, nguyên liệu là ${lietKe(m0.chu.map(y => `${y.so} ${y.ten}`))}.`], { nhom: a.map(x => ({ ten: `Nghề ${tenNghe(x.n)}`, mon: x.m.map(m => ({ id: m.ra, ten: m.ten, ghi: [tenPham(m.pham), `cần ${m.chu.map(y => `${y.so} ${y.ten}`).join(', ')}`, `vốn ${so(m.von, 0)}, bán chừng ${so(m.gia * hang('economy.TY_LE_BAN', .6), 0)} linh thạch`].join(' · ') })) })), b: ['Học ở nơi dạy nghề, ở tông môn, hoặc tìm bí phương của món đó.'], lien: ['bi_phuong', 'nghe_phu'] });
}
// --- So sánh hai món ---
const COT_SO = ['di_lai', 'toc_do', 'tu_dan', 'linh_luc', 'linh_luc_dan', 'uy', 'khi_huyet', 'hoi_mau', 'chua', 'ho_the', 'phap_luc', 'tho', 'dot_pha', 'binh_canh', 'tam_ma', 'khang_tam_ma', 'an_tuc', 'tru_vat'];
function soSanh(c, a, b, doi = false) {                           // doi: người chơi hỏi đổi a lấy b
  if (doi) { const lap = c.nv.kinhMach?.manh ?? [], co = i => lap.some(m => m.item === i.id) || Object.values(c.nv.trangBi ?? {}).includes(i.id); if (co(b) && !co(a)) [a, b] = [b, a]; }   // món đang lắp luôn là món bị thay, dù gõ trước hay sau
  const nv = c.nv, cg = Math.max(nv.canhGioi, 0), B = [['', a.ten, b.ten]], hang1 = (t, f) => { const x = f(a), y = f(b); if (x || y) B.push([t, x || 'không có', y || 'không có']); };
  const loai = i => (L('kernel/labels')?.TEN_LOAI_ITEM?.[i.loai] ?? LOAI_CAU[i.loai] ?? i.loai).toLowerCase();
  hang1('Loại', loai); hang1('Phẩm', i => tenPham(i.pham_cap)); hang1('Cảnh giới cần', i => tenCG(i.canh_gioi ?? 0)); hang1('Hệ', i => (i.he ?? []).map(tenHe).join(', '));
  const diem = [0, 0], khac = []; for (const k of COT_SO) { const T = TIEU[k], f = i => (k === 'linh_luc' && !['cong_phap', 'phap_khi'].includes(i.loai)) ? 0 : im(() => T.tinh(i, Math.max(cg, i.canh_gioi ?? 0), nv.tieuCanhGioi), 0) ?? 0, x = f(a), y = f(b); if (!(x > 0 || y > 0)) continue; hang1(T.ten, i => { const v = f(i); return v > 0 ? T.viet(v, i) : ''; }); if (Math.abs(x - y) > 1e-6) { diem[x > y ? 0 : 1] += k === 'uy' || k === 'toc_do' || k === 'tru_vat' || k === 'di_lai' ? 2 : 1; khac.push([T, x, y]); } }
  if (a.chieu || b.chieu) hang1('Chiêu', i => i.chieu ? `tốn ${so(i.chieu.phi)} linh lực, hồi ${so(i.chieu.hoi)} lượt` : '');
  const ta = [], F = i => i.loai === 'di_hoa' ? goi('character/fire', 'fireFitOf', nv, goi('character/fire', 'fireItemElements', i) ?? i.he ?? ['hoa'])?.factor : null, dau = khac[0]; if (F(a) && F(b)) { hang1('Hợp với ngươi', i => `nhân ${so(F(i))}`); diem[F(a) >= F(b) ? 0 : 1] += F(a) === F(b) ? 0 : 5; }
  else if (a.hinh && b.hinh) for (const [j, i] of [a, b].entries()) if (cungHe(c, i)) diem[j] += 1.5;
  hang1('Giá gốc', i => i.gia ? so(i.gia) : ''); hang1('Kiếm', i => deLay(c, i).cau);
  // đặt thử lên lưới: món đang lắp đổi thành món kia
  const lap = c.nv.kinhMach?.manh ?? [], va = lap.findIndex(m => m.item === a.id), vb = lap.findIndex(m => m.item === b.id); let thuL = null, luoi = '';
  if (a.hinh && b.hinh && (va >= 0) !== (vb >= 0)) { const [cu, moi, vt] = va >= 0 ? [a, b, va] : [b, a, vb]; if (quaCG(c, moi)) luoi = `${moi.ten} cần ${tenCG(moi.canh_gioi)}, ngươi chưa lắp được.`; else { thuL = datThu(c, moi.id, vt); luoi = thuL ? `Bỏ ${cu.ten}, lắp ${moi.ten} vào lưới của ngươi thì ${noiHon(thuL)}${thuL.s.hong > thuL.cu.hong ? ', và có món bị mất nối' : ''}.` : `Bỏ ${cu.ten} ra thì chỗ trống vẫn không vừa hình của ${moi.ten}, phải xếp lại lưới mới lắp được.`; if (thuL) diem[(thuL.d > 0) === (moi === a) ? 0 : 1] += 4; } }
  const hon = diem[0] === diem[1] ? null : diem[0] > diem[1] ? a : b, kem = hon === a ? b : a, chuaDung = hon && quaCG(c, hon) && !quaCG(c, kem), cungLoai = a.loai === b.loai || a.hinh && b.hinh;
  const viHon = hon ? [F(hon) && F(kem) && F(hon) !== F(kem) ? `hợp linh căn ${tenHeTa(c)} hơn (nhân ${so(F(hon))} so với ${so(F(kem))})` : '', ...khac.filter(([, x, y]) => (hon === a) === (x > y)).slice(0, 2).map(([T, x, y]) => `${T.ten.toLowerCase()} ${T.viet(hon === a ? x : y, hon)}${(hon === a ? y : x) > 0 ? ` so với ${T.viet(hon === a ? y : x, kem)}` : ''}`), hon.hinh && cungHe(c, hon) && !cungHe(c, kem) ? `cùng hệ ${tenHeTa(c)} với linh căn` : ''].filter(Boolean) : [];
  let kl, T3 = null; if (doi) { if (thuL && va >= 0) T3 = im(() => { const ds = conThu(c); return ds.length ? { tran: tranThu(c, thuL.nv, ds), goc: tranThu(c, c.nv, ds) } : null; }, null); const h3 = T3 ? honTran(T3.tran, T3.goc) : 0, nen = thuL ? (T3 ? h3 > .04 || thuL.d > .05 && h3 > -.04 : thuL.d > .02) && thuL.s.hong <= thuL.cu.hong : hon === b && !quaCG(c, b); const vuong = nen && !thuL && a.hinh && va >= 0; if (vuong) luoi = `Chỗ của ${a.ten} không vừa hình của ${b.ten}, nên phải xếp lại lưới mới lắp được.`; kl = [`${nen ? 'Nên đổi' : thuL && Math.abs(thuL.d) <= .04 ? 'Không nên đổi, vì gần như chẳng hơn:' : 'Không nên đổi'} ${a.ten} lấy ${b.ten}${quaCG(c, b) ? ` lúc này, vì món mới cần ${tenCG(b.canh_gioi)}` : ''}.`, luoi, T3 && noiTran(T3) ? hoaDau(noiTran(T3)) + '.' : '']; if (!luoi && viHon.length) kl.push(`${hon.ten} hơn vì ${lietKe(viHon)}.`); }
  else kl = [!cungLoai ? `Hai món này khác việc: ${a.ten} là ${loai(a)}, ${b.ten} là ${loai(b)}.` : '', hon ? `${hon.ten} hơn với ngươi${viHon.length ? `, vì ${lietKe(viHon)}` : ''}.${chuaDung ? ` Nhưng món này cần ${tenCG(hon.canh_gioi)}, lúc này vẫn dùng ${kem.ten}.` : ''}` : 'Hai món ngang nhau, có món nào dùng món đó.', luoi];
  return tuVan(doi ? `Đổi ${a.ten} lấy ${b.ten}` : `${a.ten} và ${b.ten}`, kl, { bang: B, nhom: [{ ten: 'Xem kỹ từng món', mon: [a, b].map(i => dong1(i, deLay(c, i).cau)) }], ghi: [thuL ? 'So bằng cách đặt thử lên lưới của ngươi. Con số là ước tính.' : dau ? 'Số tính ở cảnh giới của ngươi, món cần cao hơn thì tính ở cảnh giới của món.' : ''], lien: a.hinh ? ['chon_do'] : [] });
}
