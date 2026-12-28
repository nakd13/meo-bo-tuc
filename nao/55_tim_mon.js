// ===== Hỏi một món: trả lời bằng câu đầy đủ, tính từ dữ liệu và thế giới của kiếp đang chơi =====
const boNoi = (t, noi) => { const s = String(t ?? '').replace(/\.?\s*Gần nhất:.*$/, '.'); return noi && s.includes(noi) ? s.replaceAll(noi, 'một nơi trong kiếp này') : s; };   // bỏ tên nơi chính xác khỏi câu của game
let HE_LO = () => true;
const heLo = () => im(HE_LO, true) !== false;                    // theo công tắc Hé lộ trên đầu bảng
const gon = x => typeof x === 'string' ? x : x && typeof x === 'object' ? x.id : undefined;
const khongId = s => String(s ?? '').split(/, | hoặc /).filter(x => x && !/\w_\w|\{|\w\.\w/.test(x)).slice(0, 3).join(', ').replace(/≥ ([^,;]+)/g, 'từ $1 trở lên').replace(/≤ ([^,;]+)/g, 'từ $1 trở xuống').replace(/= (?=\p{L})/gu, 'đúng ');
const chuTen = s => String(s ?? '').replace(/\{[^}]*\}/g, '…').replace(/\s+/g, ' ').trim();
const lietKe = (a, noi = 'và') => a.length < 2 ? a[0] ?? '' : a.slice(0, -1).join(', ') + ` ${noi} ` + a[a.length - 1];
const namDi = y => y < 0.09 ? 'vài ngày' : y < .95 ? `khoảng ${Math.max(1, Math.round(y * 12))} tháng` : `khoảng ${so(y, y < 10 ? 2 : 0)} năm`;
const tyLe = p => p >= .995 ? 'chắc chắn' : p < .01 ? `khoảng ${so(p * 100, 1)}%` : `khoảng ${so(p * 100, 0)}%`;
const tenDiaHinh = a => { const t = goi('world/lookup', 'terrainText', a); return typeof t === 'string' ? t.replace(/ \/ /g, ', ') : Array.isArray(t) ? t.join(', ') : ''; };
const tenQuoc = (c, q) => im(() => c.ctx.world.tenQuocGia(q)) || 'một nước khác';
const tenNoiChon = a => lietKe([].concat(a ?? []).map(n => im(() => TT.content.noiChon.get('noi.' + n).ten.toLowerCase())).filter(Boolean), 'hoặc');

// --- Chỉ mục: món nào có ở sự kiện nào, kẻ địch nào đứng ở đâu, sự kiện nào do truyện nào dẫn tới ---
let CHI_LO = null;
function lapLo() {
  const E = TT.content.encounters; if (CHI_LO && CHI_LO.E === E && CHI_LO.n === E.size) return CHI_LO;
  const mon = new Map(), dich = new Map(), mo = new Map(), buoc = new Map(), cha = new Map(), boc = [];
  const them = (m, k, v) => { if (k) (m.get(k) ?? m.set(k, []).get(k)).push(v); };
  const doc = (f, e, goc, st) => {                               // đọc một danh sách hiệu ứng, nhớ trận đánh ngay trước nó
    if (Array.isArray(f)) { const m = { ...st }; for (const x of f) doc(x, e, goc, m); st.danh = m.danh; return; }
    if (!f || typeof f !== 'object') return;
    if (typeof f.flag === 'object' && f.flag?.ten && f.if) st.co = { ...st.co, [f.flag.ten]: f.if };
    if (typeof f.combat === 'string') { const v = f.combat.match(/^\{(\w+)\}$/)?.[1], s = v && e.vars?.[v]; st.danh = { id: v ? s?.ids?.length === 1 ? s.ids[0] : null : f.combat, muc: f.muc, ten: f.ten }; for (const i of v ? s?.ids ?? [] : [f.combat]) them(dich, i, e); }
    for (const k of ['add_item', 'roi_quy', 'mua', 'doi']) {
      const t = gon(f[k]); if (typeof t !== 'string') continue; const v = t.match(/^\{(\w+)\}$/)?.[1], s = v && e.vars?.[v];
      const x = { e, ...goc, kieu: k, dk: f.if, uu: f.uu_tien, gia: f[k]?.gia, danh: st.danh, co: st.co };
      if (!v) them(mon, t, x); else if (s?.ids) for (const i of s.ids) them(mon, i, { ...x, boc: s.ids.length }); else if (s?.from === 'item' && k !== 'mua' && k !== 'doi') boc.push({ e, s });
    }
    const sc = gon(f.start_chain); if (sc) them(mo, sc, e);
    for (const d of [].concat(f.goto_encounter ?? [])) if (typeof d === 'string') them(cha, d, e);
    for (const [k, v] of Object.entries(f)) if (v && typeof v === 'object' && !['if', 'vars', 'add_item', 'mua', 'doi'].includes(k)) { if (Array.isArray(v) || k === 'loi_choi' || k === 'ket') { const g = { ...st, dkNgoai: f.if }; if (Array.isArray(v)) doc(v, e, goc, g); else for (const y of Object.values(v)) if (y && typeof y === 'object') doc(y, e, { ...goc, choi: true }, g); } }
  };
  for (const e of E.values()) for (const [canh, ds] of [[null, e.choices], ...Object.entries(e.scenes ?? {}).map(([k, s]) => [k, s?.choices])]) (ds ?? []).forEach(ch => { const st = {}; for (const nhanh of ['effects', 'success', 'partial', 'failure']) if (ch[nhanh]) doc(ch[nhanh], e, { ch, canh, nhanh }, nhanh === 'effects' ? st : { ...st }); });
  im(() => { for (const c of TT.content.chains.values()) for (const [k, s] of Object.entries(c.steps ?? {})) them(buoc, s.encounter, { c, k, s }); });
  return CHI_LO = { E, n: E.size, mon, dich, mo, buoc, cha, boc };
}
// --- Nơi thật mà một sự kiện có thể ra ở kiếp này, gần trước xa sau ---
function noiRa(c, e, boCG) {
  const w = c.ctx.world, D = L('encounter/director'); if (!D?.eligible) return [];
  const r = []; for (const s of w.slots) { if (s.an) continue; if (im(() => D.eligible(c.ctx, e, s.id, undefined, !!boCG), false)) r.push(s.id); }
  return r.map(s => noiDi(c, s)).sort((a, b) => !!a.chan - !!b.chan || a.nam - b.nam);
}
function noiDi(c, slot, ten0) {
  const w = c.ctx.world, i = im(() => w.info(slot)) ?? {}, s = im(() => w.slot(slot));
  return { slot, ten: i.ten ?? ten0 ?? 'nơi đó', nuoc: i.quocGia ? tenQuoc(c, i.quocGia) : '', nen: i.capNen ?? 0, nam: goi('world/travel', 'travelYears', c.ctx, slot) ?? 0, chan: goi('world/bien', 'chanVuotBien', c.ctx, c.run, c.run.viTri, slot) || '', may: s ? goi('world/suong', 'slotDaMo', c.ctx, slot) === false : false, day: slot === c.run.viTri };
}
const cauNoi = n => n.day ? `${n.ten}, ngay chỗ ngươi đang đứng` : `${n.ten}${n.nuoc ? ` (${n.nuoc})` : ''}, đi mất ${namDi(n.nam)}`;
const canhBao = (c, n) => [n.chan ? n.chan.replace(/\.?$/, '.') : '', n.may ? 'Nơi này còn bị mây che trên bản đồ, phải đi mở đường tới gần trước.' : '', Math.floor(n.nen) >= c.nv.canhGioi + 1 ? `Linh áp ở đó ngang ${tenCG(Math.floor(n.nen))}, cao hơn ngươi, đi rất nguy hiểm.` : ''].filter(Boolean).join(' ');
// Mỗi lần nơi đó bốc sự kiện thì trúng sự kiện này bao nhiêu phần
function tyLeRa(c, e, slot) {
  return im(() => { const D = L('encounter/director'), w = D.weightFor(c.ctx, e, slot); let t = 0; for (const x of TT.content.encounters.values()) if (!x.tien_ich && im(() => D.eligible(c.ctx, x, slot), false)) t += D.weightFor(c.ctx, x, slot);
    const k = goi('world/noi', 'screenPlaceKind', c.ctx, c.run, slot), n = k?.so_su_kien ? (k.so_su_kien[0] + k.so_su_kien[1]) / 2 : 0; return t > 0 ? { p: Math.min(1, w / t * Math.max(1, n)), nhip: goi('kernel/time', 'nhipNam', c.ctx) ?? 5, hoang: !n } : null; }, null);
}
// --- Một lựa chọn trong sự kiện: làm gì, tỉ lệ bao nhiêu, hỏng thì sao ---
function xetDK(c, dk, x) {                                       // điều kiện kèm phần thưởng -> { p, thang, cg, la }
  const r = { p: 1, thang: false, thieu: '', la: false };
  const di = d => { if (!d) return; if (d === 'won' || d.node_flag === 'won') { r.thang = true; return; } const f = typeof d === 'string' ? d : typeof d.node_flag === 'string' ? d.node_flag : null; if (f) { if (x?.co?.[f]) di(x.co[f]); else r.la = true; return; }
    for (const [k, v] of Object.entries(d)) { if (k === 'all') v.forEach(di); else if (k === 'ngau_nhien') r.p *= v; else if (k === 'relic_chance') r.p *= v; else if (k === 'canh_gioi') { if (!im(() => L('kernel/conditions').compare(c.nv.canhGioi, v), true)) r.thieu = `chỉ rơi khi ngươi ở ${im(() => khongId(L('kernel/conditions').describeCompare(v, n => tenCG(+n))), 'cảnh giới khác')}`; } else if (!['node_flag', 'not_node_flag'].includes(k)) r.la = true; } };
  di(dk); return r;
}
function xetChon(c, x, noi) {
  const { ch, nhanh, danh } = x, ctx = { ...c.ctx, noi: noi?.slot ?? c.run.viTri, enc: undefined }, d = xetDK(c, x.dk, x), it = TT.content.items.get(x.id), dich = danh?.id ? TT.content.enemies.get(danh.id) : null;
  let p = d.p / (x.boc ?? 1); if (x.kieu === 'roi_quy') p *= goi('kernel/effects', 'rareDropChance', { ...ctx, dropRank: d.thang ? danh?.muc ?? dich?.muc ?? 'thuong' : undefined }, it, x.uu ?? 1) ?? .1;
  let t = null; if (ch.check && nhanh !== 'effects') { const q = im(() => L('kernel/checks').checkChance(ctx, ch.check)); if (typeof q === 'number') { t = nhanh === 'success' ? q : nhanh === 'partial' ? goi('kernel/checks', 'partialChance', q) ?? 0 : 1 - q - (goi('kernel/checks', 'partialChance', q) ?? 0); } }
  const thieu = ch.requires && !im(() => L('kernel/conditions').checkCondition(ch.requires, ctx), true) ? khongId(im(() => L('kernel/conditions').describeCondition(ch.requires, ctx), '')) || 'điều kiện riêng của lựa chọn này' : '';
  const hong = [...(ch.failure ?? [])].find(f => f.injury)?.injury, kem = ['success', 'effects'].map(k => (ch[k] ?? []).find(f => f.injury && (!f.if || f.if === 'won'))?.injury).find(Boolean), lau = (ch.success ?? ch.effects ?? []).find(f => typeof f.time === 'number' && f.time >= .5)?.time;
  const tt = n => 'bị ' + (im(() => L('kernel/labels').TEN_THUONG_THE[n]) ?? 'thương').toLowerCase();
  const chuoi = []; let hon = 0; const an = !!c.anTL, coMay = an ? 'có thể' : tyLe(p);
  if (d.thang && (dich || danh)) { hon = (dich?.canh_gioi ?? c.nv.canhGioi) - c.nv.canhGioi; chuoi.push(`đánh ${dich ? `${dich.ten} (${tenCG(dich.canh_gioi)}${hon > 0 ? `, hơn ngươi ${hon} cảnh giới` : hon < 0 ? ', thấp hơn ngươi' : ', ngang ngươi'})` : 'kẻ chặn đường'}, thắng thì ${p >= .995 ? 'chắc chắn có món này' : `${coMay} có món này`}`); }
  else if (t !== null) chuoi.push(an ? `thử ${tenCS(ch.check.chi_so)}, thành thì ${p >= .995 ? '' : 'có thể '}có món này` : `thử ${tenCS(ch.check.chi_so)}, ngươi có ${tyLe(t * p)} thành${typeof ch.check.ti_le_toi_da === 'number' ? ` (cao nhất chỉ ${pt(ch.check.ti_le_toi_da)})` : ''}`);
  else if (x.kieu === 'mua') chuoi.push(`mua${x.gia ? ` với giá gốc ${so(x.gia)} linh thạch` : ''}`); else if (x.kieu === 'doi') chuoi.push('đổi lấy món này');
  else if (x.choi) chuoi.push('phần thưởng tùy kết quả ngươi làm được ở đó'); else chuoi.push(p >= .995 ? 'chọn là có món này' : `${coMay} có món này`);
  const mat = {}; for (const f of [...(ch.effects ?? []), ...(ch.success ?? [])]) for (const k of ['cong_hien', 'linh_thach']) { const v = typeof f[k] === 'number' ? f[k] : 0; if (v < 0 && !f.if) mat[k] = (mat[k] ?? 0) - v; }
  if (mat.cong_hien) chuoi.push(`tốn ${so(mat.cong_hien)} cống hiến (ngươi có ${so(c.nv.congHien ?? 0, 0)})`); if (mat.linh_thach) chuoi.push(`tốn ${so(mat.linh_thach)} linh thạch`);
  if (kem) chuoi.push(`lấy được cũng ${tt(kem)}`); if (hong && t !== null) chuoi.push(`hỏng thì ${tt(hong)}`); if (lau) chuoi.push(`tốn ${namDi(lau)}`);
  return { ten: chuTen(ch.text), cau: chuoi.join('; '), p: (t ?? 1) * p, t, thieu: [thieu, d.thieu].filter(Boolean).join('; '), hon, thang: d.thang, la: d.la, truyen: x.canh, choi: x.choi, dich: dich?.ten };
}
// --- Đường tới một sự kiện: ở đâu, cần gì, có tự gặp không ---
const bcTen = e => lietKe([].concat(e.tags?.bi_canh ?? []).map(b => im(() => [...TT.content.realmTemplates.values()].find(t => t.id === b || t.id.endsWith('.' + b)).ten)).filter(Boolean), 'hoặc');
const cgSK = e => e.tags?.canh_gioi ? (e.tags.canh_gioi[0] === e.tags.canh_gioi[1] ? tenCG(e.tags.canh_gioi[0]) : `${tenCG(Math.max(0, e.tags.canh_gioi[0]))} tới ${tenCG(Math.min(e.tags.canh_gioi[1], c0() - 1))}`) : '';
const c0 = () => L('kernel/realms')?.CANH_GIOI?.length ?? 99;
const vungSK = e => [e.tags?.noi ? tenNoiChon(e.tags.noi) : '', e.tags?.dia_hinh ? tenDiaHinh(e.tags.dia_hinh).replace(/^(?!vùng)/, 'vùng ') : ''].filter(Boolean).join(', ');
function duongToi(c, e, sau = 0) {
  const kq = { e, noi: [], thieu: [], cau: '', b: [], tu: true, cg: e.tags?.canh_gioi }, cg = c.nv.canhGioi, t = e.tags ?? {}, tenE = `"${chuTen(e.ten)}"`, X = lapLo();
  const ngoai = t.canh_gioi && (cg < t.canh_gioi[0] || cg > t.canh_gioi[1]); if (ngoai) kq.thieu.push(cg < t.canh_gioi[0] ? `phải lên ${tenCG(t.canh_gioi[0])} (sự kiện dành cho ${cgSK(e)})` : `ngươi đã vượt cảnh giới của sự kiện này (chỉ dành cho ${cgSK(e)})`);
  if (t.bi_canh || t.khu_bi_canh || t.duong_bi_canh || t.tang_bi_canh || [].concat(t.noi ?? []).includes('bi_canh')) { const b = bcTen(e); kq.tu = false; kq.bc = true; kq.cau = `Sự kiện ${tenE} chỉ có bên trong bí cảnh${b ? ' ' + b : ''}.`; kq.b = [`Khi bản đồ hiện bí cảnh${b ? ' ' + b : ''} hợp cảnh giới, vào đó và đi qua nhiều khu; gặp sự kiện ${tenE} thì dừng lại.`]; return kq; }
  if ((e.weight ?? 1) > 0 && !e.bien_co && !e.qua_cua && !e.nhan_mach && !e.treo_thuong) {
    kq.noi = noiRa(c, e, ngoai); const ls = c.run.history?.[e.id], het = e.limits?.moi_run ?? e.limits?.per_life;
    if (!kq.noi.length) kq.thieu.push(ls && het && ls.lan >= het ? `kiếp này ngươi đã gặp sự kiện ${tenE} rồi, mỗi kiếp chỉ có ${het} lần` : lyDoSK(c, e) || 'lúc này chưa nơi nào trên bản đồ đủ điều kiện để nó xuất hiện');
    const g = kq.noi[0]; kq.ra = g && !e.tien_ich && !ngoai ? tyLeRa(c, e, g.slot) : null; kq.het = het;
    kq.cau = `Sự kiện ${tenE} ${e.tien_ich ? 'mở sẵn' : 'tự xuất hiện'} ở ${vungSK(e) || 'nhiều nơi'}${cgSK(e) ? `, dành cho ${cgSK(e)}` : ''}${het ? `, mỗi kiếp ${het === 1 ? 'một' : het} lần` : ''}.`; return kq;
  }
  kq.tu = false; if (sau > 3) { kq.cau = `Sự kiện ${tenE} do truyện khác dẫn tới, không tự gặp ngoài đường.`; return kq; }
  const b = X.buoc.get(e.id)?.[0], cha = b ? (X.mo.get(b.c.id) ?? []) : X.cha.get(e.id) ?? [], thu = [...new Set(cha)].filter(x => x !== e).sort((x, y) => ((y.weight ?? 1) > 0) - ((x.weight ?? 1) > 0)).slice(0, 3).map(x => duongToi(c, x, sau + 1)).sort((x, y) => x.thieu.length - y.thieu.length || y.noi.length - x.noi.length)[0];
  kq.mo = thu; kq.truyen = b ? chuTen(b.c.ten) : '';
  if (b) kq.cau = `Sự kiện ${tenE} không tự gặp ngoài đường. Nó là một chặng của chuyện "${kq.truyen}"${thu ? `, chuyện này mở đầu bằng sự kiện "${chuTen(thu.e.ten)}"${cgSK(thu.e) ? ` dành cho ${cgSK(thu.e)}` : ''}` : ''}.`;
  else if (thu) kq.cau = `Sự kiện ${tenE} không tự gặp ngoài đường, nó nối tiếp sự kiện "${chuTen(thu.e.ten)}"${cgSK(thu.e) ? ` dành cho ${cgSK(thu.e)}` : ''}.`;
  else kq.cau = `Sự kiện ${tenE} ${e.bien_co ? 'chỉ xảy ra khi thời cuộc trong kiếp có biến' : 'không tự gặp ngoài đường, phải có chuyện khác dẫn tới'}.`;
  if (thu) { kq.noi = thu.noi; kq.thieu.push(...thu.thieu); kq.ra = thu.ra; kq.cg ??= thu.cg; }
  return kq;
}
const lyDoSK = (c, e) => { const t = khongId(im(() => L('kernel/conditions').describeCondition(e.requires, { ...c.ctx, enc: undefined }), '')); return /nơi này|thế lực này|ở đây|tông này|nước này|thời cơ|không còn khả thi|không thỏa/.test(t) ? '' : t; };
const cauChon = o => `Chọn "${o.ten}": ${o.cau}.${o.thieu ? ` Ngươi chưa chọn được, còn thiếu: ${o.thieu}.` : ''}`;
const noiHai = (c, i) => im(() => { const w = c.ctx.world, g = i.canh_gioi ?? 0, r = []; for (const s of w.slots) { if (s.an) continue; const x = w.info(s.id); if (!x?.diaHinh?.some(d => i.dia_hinh.includes(d)) || x.diaDanh?.loai === 'tong_mon') continue; const b = Math.floor(x.capNen ?? 0); if (b < g || b > g + 1) continue; r.push([w.distance(c.run.viTri, s.id), s.id]); }
  r.sort((a, b) => a[0] - b[0]); return r.slice(0, 12).map(x => noiDi(c, x[1])).sort((a, b) => !!a.chan - !!b.chan || a.nam - b.nam)[0] ?? null; }, null);
// Nơi gần nhất mà lệnh "Truy tìm" của game chọn được đúng con này
const noiSan = (c, en) => im(() => { const H = L('world/hunt')?.huntTargets, w = c.ctx.world; if (!H) return null; const r = [];
  for (const s of w.slots) { if (s.an) continue; const x = w.info(s.id), b = x.capNen ?? 0; if (b < en.canh_gioi - 1 || b > en.canh_gioi + 1.5) continue; if (!(en.toc && x.tocYeu === en.toc) && !x.diaHinh?.some(d => en.dia_hinh?.includes(d))) continue; r.push([w.distance(c.run.viTri, s.id) * (en.toc && x.tocYeu === en.toc ? .6 : 1) * (goi('world/suong', 'slotDaMo', c.ctx, s.id) === false ? 4 : 1), s.id, [Math.floor(b), x.diaHinh, x.tocYeu, x.quocGia].join('|')]); }
  r.sort((a, b) => a[0] - b[0]); const het = performance.now() + 400, bo = new Set();
  for (const [, id, kieu] of r) { if (performance.now() > het) break; if (bo.has(kieu)) continue; bo.add(kieu); const t = im(() => H({ ...c.ctx, noi: undefined, enc: undefined, run: { ...c.run, viTri: id, active: undefined } }).find(z => z.id === en.id)); if (t) { const n = noiDi(c, id); if (!n.chan) return { n, thang: t.months }; } } return null; }, null);
// --- Gom mọi cách lấy một món. diem nhỏ là nên làm trước. ---
// Món có tiệm bán là hàng thường: mọi thứ về nó miễn phí. Chỉ món không tiệm nào bán mới cần vé.
const banTiem = (c, i) => { const tiem = goi('world/lookup', 'shopLine', c.ctx, i.id), chung = goi('world/lookup', 'generalShops', c.ctx, i); return { tiem, chung, co: !!(tiem?.text || tiem?.place || chung?.shops?.length) }; };
function cachLay(c, id) {
  const i = TT.content.items.get(id), X = lapLo(), nv = c.nv, r = [], gia = i.gia ?? 0, tien = nv.linhThach ?? 0, P = x => noiDi(c, x.slot, x.name), { tiem, chung, co } = banTiem(c, i), ve = co || duVe(c), hl = heLo() && ve, chiHL = heLo() ? '' : ' Bật "Hé lộ nơi chính xác" ở tab Khác nếu muốn biết đúng chỗ.';
  const toi = (n, viec) => n ? hl ? [`Đi tới ${cauNoi(n)}. ${canhBao(c, n)}`.trim(), viec] : [viec + chiHL] : [viec];
  // mua ở tiệm
  const dat = gia > tien ? [`chưa đủ tiền, cần thêm khoảng ${so(gia - tien, 0)} linh thạch (giá gốc ${so(gia)}, ngươi có ${so(tien, 0)})`] : [];
  c.anTL = !ve;
  const tl = p => c.anTL ? 'có thể' : tyLe(p);
  if (tiem?.place) { const n = P(tiem.place); r.push({ k: 'mua', ten: 'Mua ở tiệm', diem: 10 + (dat.length ? 40 : 0) + n.nam, thieu: dat, noi: [n], cau: `Mua: ${hl ? tiem.text : 'năm nay có tiệm đang bày bán.'} Giá gốc ${so(gia)} linh thạch, giá thật chênh đôi chút.`, b: toi(n, `Vào tiệm mua, giá gốc ${so(gia)} linh thạch, giá thật chênh đôi chút. Hàng đổi theo năm, nên đi sớm.`), kem: 'tốn linh thạch' }); }
  else if (!tiem?.text && chiVanBao(chung, i)) { const g = giaVanBao(i); r.push({ k: 'mua', ten: 'Mua ở Phân hội Vạn Bảo', diem: 62 + (g > tien ? 20 : 0), thieu: g > tien ? [`chưa đủ tiền, cần thêm khoảng ${so(g - tien, 0)} linh thạch (ở đó bán chừng ${so(g, 0)}, ngươi có ${so(tien, 0)})`] : [], noi: [], cau: `Mua: chỉ ${chung.shops[0]} thỉnh thoảng có, giá chừng ${so(g, 0)} linh thạch. Kệ ở đó mỗi năm chừng một món Tiên phẩm, nên một món đích danh rất lâu mới gặp.`, b: [`Mỗi khi qua ${chung.shops[0]} thì ghé xem kệ. Để sẵn chừng ${so(g, 0)} linh thạch.`, 'Đừng chờ riêng món này: thấy món Tiên phẩm khác hợp lối tu thì mua luôn.'], kem: 'hên mới gặp' }); }
  else if (tiem?.text || chung?.shops?.length) r.push({ k: 'mua', ten: 'Mua ở tiệm', diem: 38 + (dat.length ? 25 : 0), thieu: dat, noi: [], cau: `Mua: ${chung?.shops?.length ? `${lietKe(chung.shops.slice(0, 3), 'hoặc')} thỉnh thoảng có bán` : tiem.text.replace(/\.$/, '')}, giá gốc ${so(gia)} linh thạch. Hiện chưa thấy nơi nào gần đây đang bày.`, b: [`Mỗi khi qua thành lớn hay phường thị, ghé ${lietKe((chung?.shops ?? ['các tiệm']).slice(0, 3), 'hoặc')} xem hàng. Hàng đổi theo năm.`, `Để sẵn chừng ${so(gia * 1.3, 0)} linh thạch.`], kem: 'phải chờ tiệm bày đúng món' });
  else if (chung?.auctions?.length) r.push({ k: 'dau_gia', ten: 'Đấu giá', diem: 58 + (dat.length ? 20 : 0), thieu: dat, noi: [], cau: `Đấu giá: thỉnh thoảng có người đem bán ở ${lietKe(chung.auctions.slice(0, 2), 'hoặc')}, giá gốc ${so(gia)} linh thạch và thường bị đẩy lên cao.`, b: [`Theo dõi ${lietKe(chung.auctions.slice(0, 2), 'hoặc')}, để sẵn nhiều hơn ${so(gia)} linh thạch.`], kem: 'không biết khi nào có và dễ bị đẩy giá' });
  // tự chế
  for (const d of [...TT.content.donPhuong.values()].filter(x => x.ra === id || x.ra_cuc === id).slice(0, 1)) {
    const biet = nv.donPhuong?.includes(d.id), t = congThucTom(c, d.nghe, d), ng = tenNghe(d.nghe), co = nv.nghe?.[d.nghe], tran = goi('progress/craft_base', 'gradeCapOf', co?.bac ?? 0, nv.canhGioi) ?? 2, thieu = [], het = t.chu.filter(x => x.co < x.so);
    if (!biet) thieu.push(`chưa học bí phương "${d.ten}"`); if (!co && !biet) thieu.push(`chưa vào nghề ${ng}`); if ((t.pham ?? 1) > tran + 1) thieu.push(`tay nghề mới làm tốt tới ${tenPham(tran)}`); if (het.length) thieu.push(`thiếu ${lietKe(het.map(x => `${so(x.so - x.co, 0)} ${x.ten}`))}`);
    const lieu = [...t.chu.map(x => `${x.so} ${x.ten} (có ${so(x.co, 0)})`), ...t.phu, t.tien ? `${so(t.tien)} linh thạch` : ''].filter(Boolean), dpI = [...TT.content.items.values()].find(x => x.day === d.id), hoc = !biet ? (dpI ? `Tìm "${dpI.ten}" để học trước (gõ tên đó để hỏi cách tìm), hoặc xin học ở nơi dạy nghề ${ng}.` : `Học bí phương "${d.ten}" ở nơi dạy nghề ${ng} trước.`) : '';
    r.push({ k: 'che', ten: 'Tự chế', diem: (biet ? 6 : 46) + het.length * 8 + (co || biet ? 0 : 14) + Math.max(0, (t.pham ?? 1) - tran - 1) * 25, thieu, noi: [], cau: `Tự chế bằng nghề ${ng}: cần ${lietKe(lieu)}${t.hong !== undefined && biet ? `, tỉ lệ hỏng ${tyLe(t.hong)} ở chỗ ngươi đang đứng` : ''}.${d.ra_cuc === id && d.ra !== id ? ` Đây là bản cực phẩm, chỉ ra khi mẻ ${ten(d.ra)} thật tốt.` : ''}`, b: [hoc, `Gom đủ nguyên liệu: ${lietKe(lieu)}.`, `Tới chỗ luyện tốt, mở nghề ${ng}, chọn ${i.ten} và dùng lửa nhỏ cho ít hỏng${t.hong !== undefined && biet ? ` (lúc này hỏng ${tyLe(t.hong)})` : ''}.`].filter(Boolean), kem: 'cần đủ nghề, bí phương và nguyên liệu' });
  }
  // hái, đào theo địa hình
  if (i.dia_hinh?.length) { const icg = i.canh_gioi ?? 0, n = noiHai(c, i), cao = icg > nv.canhGioi ? [`món này chỉ mọc ở nơi linh áp bậc ${tenCG(icg)}, cao hơn ngươi ${icg - nv.canhGioi} cảnh giới`] : [], viec = i.loai === 'linh_duoc' ? 'chọn việc "Hái thuốc dại"' : 'tìm mạch quặng hoặc việc đào khoáng'; r.push({ k: 'hai', ten: 'Tự hái, tự đào', diem: 18 + (n?.nam ?? 5) + (cao.length ? 45 : 0), thieu: cao, noi: n ? [n] : [], cau: `Tự kiếm ngoài hoang: mọc ở ${tenDiaHinh(i.dia_hinh)}${n && hl ? `, gần nhất là ${cauNoi(n)}` : ''}.`, b: toi(n, `Ở ${tenDiaHinh(i.dia_hinh)}, ${viec}. Mỗi lần ra cây khác nhau, không phải lần nào cũng đúng món này.`), kem: 'mỗi lần hái ra món khác nhau, phải thử nhiều lần' }); }
  // câu cá
  if ((i.tag ?? []).some(t => /^ca_/.test(t))) r.push({ k: 'cau', ten: 'Câu cá', diem: 20, thieu: [], noi: [], cau: 'Câu cá ở đầm, sông, bến hợp cảnh giới của con cá này.', b: ['Tới đầm hoang hoặc bến có việc "Câu cá", ngồi câu tới khi trúng đúng loài.'], kem: 'cá cắn câu là do may' });
  // săn kẻ địch mang món này
  const san = []; for (const en of TT.content.enemies.values()) for (const f of en.roi ?? []) { const k = f.add_item ? 'add_item' : f.roi_quy ? 'roi_quy' : null; if (!k || gon(f[k]) !== id) continue; const d = xetDK(c, f.if), p = d.p * (k === 'roi_quy' ? goi('kernel/effects', 'rareDropChance', { ...c.ctx, dropRank: en.muc ?? 'thuong' }, i, f.uu_tien ?? 1) ?? .1 : 1); san.push({ en, p, thieu: d.thieu }); }
  for (const [m, t] of [[TT.content.tocYeu, 'toc'], [TT.content.enemyFamilies, 'ho']]) im(() => { for (const h of m.values()) for (const f of h.roi ?? []) if (f.id === id) { const cgs = f.canh_gioi ?? [0, 99], con = [...TT.content.enemies.values()].filter(en => (t === 'toc' ? 'toc.' + en.toc === h.id : en.ho_quai === h.id) && en.canh_gioi >= cgs[0] && en.canh_gioi <= cgs[1] && en.muc !== 'boss'); for (const en of con.slice(0, 12)) if (!san.some(s => s.en === en)) san.push({ en, p: f.ti_le ?? .2, thieu: '' }); } });
  san.sort((a, b) => Math.max(0, a.en.canh_gioi - nv.canhGioi) - Math.max(0, b.en.canh_gioi - nv.canhGioi) || !!a.thieu - !!b.thieu || b.p - a.p);
  const duocSan = san.filter(s => (s.en.toc || s.en.dia_hinh?.length) && s.en.loai !== 'tu_si'), s0 = duocSan[0];
  if (s0) {
    const h = goi('world/lookup', 'enemyHabitat', c.ctx, s0.en.id), tt = noiSan(c, s0.en), n = tt?.n ?? (h?.place ? P(h.place) : null), hon = s0.en.canh_gioi - nv.canhGioi, khac = duocSan.slice(1).filter(s => s.en.ten !== s0.en.ten && s.en.canh_gioi <= nv.canhGioi + 1).slice(0, 2).map(s => s.en.ten), o = String(h?.text ?? '').replace(/^.*? sống ở /, '').replace(/\.? Gần nhất:.*$/, '').replace(/\.$/, '').replace(/ \/ /g, ', ');
    const trum = s0.en.muc === 'boss', moiCon = s0.p >= .995 ? 'chắc chắn rơi' : c.anTL ? 'có thể rơi' : `${tyLe(s0.p)} rơi`; const thieu = [hon > 0 ? `${s0.en.ten} ở ${tenCG(s0.en.canh_gioi)}, hơn ngươi ${hon} cảnh giới` : '', s0.thieu].filter(Boolean);
    r.push({ k: 'san', ten: 'Săn yêu thú', diem: 20 + Math.min(30, 3 / Math.max(.02, s0.p)) + (hon > 0 ? 25 * hon : 0) + (n?.nam ?? 4) + (s0.thieu ? 40 : 0), thieu, noi: n ? [n] : [], cau: `Săn ${s0.en.ten} (${tenCG(s0.en.canh_gioi)})${o ? ` ở ${o}` : ''}${n && hl ? `, gần nhất là ${cauNoi(n)}` : ''}. Mỗi con ${moiCon} món này${khac.length ? `; ${lietKe(khac)} cũng mang nó` : ''}.`, b: [...toi(n, `${!hl && o ? `Tới ${o}. ` : ''}${tt ? `Ở đó bấm "Truy tìm" rồi chọn ${s0.en.ten}, mỗi lần mất chừng ${so(tt.thang, 0)} tháng. Mỗi nơi săn được vài lần là cạn, khi đó đổi chỗ` : `Chọn việc "Săn yêu" hoặc đánh các trận gặp ở đó, tìm ${s0.en.ten}`}${khac.length ? ` (${lietKe(khac)} cũng mang món này)` : ''}.`), `Mỗi con ${moiCon}${s0.p < .9 && trum ? '. Đây là trùm, hiếm khi gặp lại, đừng trông vào một mình cách này' : s0.p < .9 && !c.anTL ? `, trung bình cần đánh chừng ${Math.ceil(1 / s0.p)} con` : ''}. Xem tỉ lệ thắng trên màn trước khi đánh.`], kem: s0.p < .5 ? c.anTL ? 'đánh thắng cũng chưa chắc rơi' : `mỗi con chỉ ${tyLe(s0.p)} rơi` : 'phải đánh thắng', anTL: c.anTL && s0.p < .995 });
  }
  // đổi trong tông
  const tong = goi('world/lookup', 'sectLine', c.ctx, i); if (tong?.text) { const n = tong.place ? P(tong.place) : null, trong = c.run.tongMon && n && c.run.tongMon.slot === n.slot; r.push({ k: 'tong', ten: 'Đổi cống hiến', diem: trong ? 14 : 52, thieu: trong ? [] : ['phải là đệ tử của tông có món này'], noi: n ? [n] : [], cau: `Đổi trong tông môn: ${tong.text.replace(/ Gần nhất:.*$/, '').replace(/^Tông môn/, 'tông môn')}${n && hl ? ` Tông gần nhất là ${cauNoi(n)}.` : ''}`, b: ['Về tông, vào nơi đổi cống hiến, xem kho có món này không.', 'Thiếu cống hiến thì nhận việc trong tông.'], kem: 'phải ở đúng tông và tốn cống hiến' }); }
  // sự kiện cho món này, và sự kiện có mặt kẻ mang món này
  const nhom = new Map(), nap = (e, x) => (nhom.get(e) ?? nhom.set(e, []).get(e)).push({ ...x, id });
  for (const x of X.mon.get(id) ?? []) if (!(x.e.tien_ich && x.kieu === 'mua' && r.some(y => y.k === 'mua'))) nap(x.e, x);
  const xaLa = san.filter(s => !duocSan.includes(s)); for (const s of xaLa.slice(0, 4)) for (const e of new Set(X.dich.get(s.en.id) ?? [])) if (!nhom.has(e)) nhom.set(e, [{ e, id, rot: s, ch: null }]);
  const cg = nv.canhGioi, xa = e => (e.tags?.canh_gioi ? Math.max(0, e.tags.canh_gioi[0] - cg, cg - e.tags.canh_gioi[1]) : 0) + ((e.weight ?? 1) > 0 ? 0 : 1.5), het = performance.now() + 700, sk = [];
  for (const [e, ds] of [...nhom].sort((a, b) => xa(a[0]) - xa(b[0])).slice(0, 9)) { if (performance.now() > het && sk.length) break; sk.push({ e, ds, d: duongToi(c, e) }); }
  const daCo = new Map(); for (const { e, ds, d } of sk) {
    const kc = ds[0].rot ? (d.truyen ?? '') + '|' + ds[0].rot.en.id : ''; if (kc && daCo.has(kc)) { const o = daCo.get(kc); if (!o.them) o.them = []; o.them.push(chuTen(e.ten)); continue; }
    const n = d.noi[0], rot = ds[0].rot, o = rot ? [] : ds.map(x => xetChon(c, x, n)).sort((a, b) => !!a.thieu - !!b.thieu || b.p * (b.hon > 0 ? .3 ** b.hon : b.thang ? .85 : 1) - a.p * (a.hon > 0 ? .3 ** a.hon : a.thang ? .85 : 1)).filter((x, j, a) => a.findIndex(y => y.ten === x.ten) === j);
    const thieu = [...d.thieu]; if (rot && rot.en.canh_gioi > cg && !thieu.length) thieu.push(`${rot.en.ten} ở ${tenCG(rot.en.canh_gioi)}, hơn ngươi ${rot.en.canh_gioi - cg} cảnh giới`); if (rot?.thieu) thieu.push(rot.thieu); if (o.length && o.every(x => x.thieu)) thieu.push(o[0].thieu); if (n?.chan) thieu.push(n.chan.replace(/\.$/, ''));
    const p = rot ? rot.p : o[0]?.p ?? .1, hiem = d.ra && d.ra.p < .03, gapVi = rot ? `Trong đó có ${rot.en.ten} (${tenCG(rot.en.canh_gioi)}), đánh thắng thì ${c.anTL ? 'có thể' : 'chỉ ' + tyLe(rot.p)} rơi món này.` : `${o[0]?.truyen ? 'Đi tiếp trong sự kiện rồi c' : 'C'}họn "${o[0]?.ten}": ${o[0]?.cau}.`;
    const vung = hl && n ? (d.noi.length > 1 ? `Kiếp này có ${d.noi.length} nơi hợp lệ, gần nhất là ${lietKe(d.noi.slice(0, 4).map(x => `${x.ten} (${namDi(x.nam).replace('khoảng ', '')})`))}${n.nuoc && d.noi.every(x => x.nuoc === n.nuoc) ? `, đều ở ${n.nuoc}` : ''}.` : `Kiếp này chỉ có một nơi hợp lệ: ${cauNoi(n)}.`) : '';
    const doi = d.ra ? d.ra.p < .03 ? `Đi lại hoặc ở lại quanh vùng đó, và thật kiên nhẫn: mỗi lần nơi đó ra sự kiện mới ${c.anTL ? 'hiếm khi' : 'chỉ ' + tyLe(d.ra.p)} trúng "${chuTen(e.ten)}". Trong lúc chờ cứ bế quan, luyện chế, rồi nhìn bản đồ.` : `Ở lại hoặc quay lại đó: mỗi lần nơi đó ra sự kiện mới, ${tl(d.ra.p)} trúng "${chuTen(e.ten)}".` : '';
    const mo = !d.tu && d.mo ? `Chờ gặp sự kiện mở đầu "${chuTen(d.mo.e.ten)}"${vungSK(d.mo.e) ? ` ở ${vungSK(d.mo.e)}` : ''}, nhận lời rồi theo chuyện tới sự kiện "${chuTen(e.ten)}".` : '';
    const de = o.length && hl && d.noi.length > 1 ? d.noi.slice(1, 7).map(x => ({ x, v: ds.filter(y => y.ch?.check && y.nhanh === 'success').map(y => xetChon(c, y, x)).sort((a, b) => b.p - a.p)[0] })).filter(y => y.v) : [], coKT = o.find(x => x.t !== null), deN = coKT && de.filter(y => y.v.p >= coKT.p + .08).sort((a, b) => b.v.p - a.v.p || a.x.nam - b.x.nam)[0];
    const muc = { k: d.bc ? 'bi_canh' : 'su_kien', ten: `Sự kiện "${chuTen(e.ten)}"`, sk: e.id, diem: (e.tien_ich ? 16 : d.tu ? 30 : d.bc ? 48 : 62) + (n?.nam ?? 6) + (thieu.length ? 40 : 0) + Math.min(22, .8 / Math.max(.03, p)) + (hiem ? 8 : 0) + (rot ? 12 : 0), thieu, noi: hl ? d.noi.slice(0, 4) : [], anNoi: !ve && heLo() && d.noi.length > 0, anTL: c.anTL && (rot ? rot.p < .995 : o.slice(0, 3).some(x => x.t !== null || x.p < .995)), chon: o, ra: d.ra?.p, cau: `${d.cau} ${gapVi}`,
      b: [...(d.bc ? d.b : d.tu ? n ? [hl ? `Đi tới vùng có sự kiện "${chuTen(e.ten)}" (${vungSK(e) || 'nhiều nơi'}). ${vung} ${canhBao(c, n)}`.trim() : `Đi tới ${vungSK(e) || 'nơi hợp lệ'}. Sự kiện "${chuTen(e.ten)}" ${e.tags?.vung_kiep ? 'mỗi kiếp chỉ có ở một vài nước' : 'có ở nhiều nơi như vậy'}.${chiHL}`, doi, e.tien_ich ? `Vào "${chuTen(e.ten)}".` : `Khi sự kiện "${chuTen(e.ten)}" hiện trên bản đồ thì bấm vào.${d.het === 1 ? ' Mỗi kiếp chỉ gặp một lần, nên lành thương và hồi đủ sức rồi hãy vào.' : ''}`] : [d.cau] : [d.cau, mo, hl && n && d.mo ? vung.replace('nơi hợp lệ', 'nơi có thể mở đầu') : '']), ...(rot ? [`Đánh thắng ${rot.en.ten}: ${tl(rot.p)} rơi món này.`] : o.slice(0, 3).map((x, j) => j ? 'Nếu không, c' + cauChon(x).slice(1) : cauChon(x))), deN ? `Tỉ lệ trên tính ở ${n.ten}. Không muốn đánh thì chờ ở ${deN.x.ten} (${namDi(deN.x.nam)}) sẽ dễ hơn, vì linh áp ở đó thấp: "${deN.v.ten}" ${tyLe(deN.v.p)} thành.` : ''].filter(Boolean),
      kem: rot ? c.anTL ? 'đánh thắng cũng chưa chắc rơi' : `đánh thắng cũng chỉ ${tyLe(rot.p)} rơi` : hiem ? 'rất lâu mới gặp' : d.tu ? 'phải chờ sự kiện xuất hiện' : 'phải theo đúng chuyện mới gặp' }; r.push(muc); if (kc) daCo.set(kc, muc);
  }
  for (const [kc, m] of daCo) if (m.them && kc[0] === '|') { const th = m.them.slice(0, 3).map(x => `"${x}"`); m.cau += ` Kẻ này còn có mặt ở ${lietKe(th)}${m.them.length > 3 ? ' và vài sự kiện khác' : ''}.`; } else if (m.them) { const t = `${m.ten.replace('Sự kiện ', '')} và ${lietKe(m.them.map(x => `"${x}"`))}`; m.cau = m.cau.replace(/^Sự kiện "[^"]*"/, `Sự kiện ${t}`).replace('Nó là một chặng', 'Đó là các chặng').replace('Trong đó có', 'Ở cả các chặng này đều gặp'); }
  // món do mod Vạn Giới Cảnh phát qua bảng riêng, và bộ phận khôi lỗi
  const bang = coMod(MOD_VG) && id.startsWith('item.' + MOD_VG + '_') && (/hu_khong_gioi$/.test(id) ? ['vg_nhan', 'nhẫn Hư Không Giới'] : /_tl_|thong_mach_dan$/.test(id) ? ['vg_tu_linh', 'Tụ Linh Các'] : /_lt_phu$/.test(id) ? ['vg_thien_kiep', 'Lộ Trình', 'Ngự Kiếp Phù không mua được. Có từ: thưởng việc Hộ Kiếp Trận ở Luyện Khí, Kết Đan, Nguyên Anh, việc Quyết đấu trong bảng Lộ Trình, việc phụ "Danh chấn tứ phương" và "Kết giao", thắng Sinh tử trạng, và 3 lá sau mỗi Đại Kiếp.'] : /_lt_(bao|kinh)\d_/.test(id) ? ['vg_dai_kiep', 'Lộ Trình', 'Bảo vật độc nhất chỉ có khi vượt qua Đại Kiếp của nó. Lỡ mất thì vào Mod, Lộ Trình, tab Đại kiếp, bấm "Nhận" để lấy lại.'] : null), bai = bang && KT.find(e => e.id === bang[0]);
  if (bai) r.push({ k: 'mod', ten: `Lấy trong bảng ${bang[1]} của mod Vạn Giới Cảnh`, diem: 8, thieu: [], noi: [], cau: bang[2] ?? dien(typeof bai.kl === 'function' ? im(() => bai.kl(c), '') : bai.kl, c), b: [bang[2] ?? dien(typeof bai.kl === 'string' ? bai.kl : '', c), ...(bang[2] ? [] : bai.b.map(x => dien(x, c)))].filter(Boolean), kem: 'phải có mod' });
  if (i.part?.line) { const g = [...TT.content.items.values()].find(x => x.puppet_relic && (i.part.line === x.puppet_relic || i.part.line.startsWith(x.puppet_relic + '#'))); r.push({ k: 'khoi_loi', ten: 'Tự luyện ở phần khôi lỗi', diem: 50, thieu: g && !(nv.tuiDo?.[g.id] > 0) ? [`chưa có ${g.ten} để phục chế`] : [], noi: [], cau: `Bộ phận khôi lỗi không rơi sẵn mà do ngươi luyện${g ? `, sau khi phục chế ${g.ten}` : ''}.`, b: [g ? `Tìm ${g.ten} trước (gõ tên đó để hỏi cách tìm).` : '', 'Lắp một tâm pháp của phái khôi lỗi cho nó chạy trên kinh mạch.', `Mở màn Ngự linh, phần khôi lỗi, ${g ? `phục chế ${g.ten} rồi ` : ''}luyện bộ phận này.`].filter(Boolean), kem: 'cần tàn khôi và tâm pháp khôi lỗi' }); }
  // thưởng ngẫu nhiên trong nhiều sự kiện
  const nn = X.boc.filter(({ s }) => (!s.loai || [].concat(s.loai).includes(i.loai)) && (!s.tag || s.tag.some(t => i.tag?.includes(t))) && (!s.he || s.he.some(h => i.he?.includes(h))) && !(i.tag ?? []).some(t => ['chi_khai_bao', 'noi_bo'].includes(t)) && (s.loai || s.tag)).length;
  const bacBoc = i.canh_gioi ?? goi('character/pham', 'itemRealmOf', i) ?? 0;
  if (nn >= 5) r.push({ k: 'boc', ten: 'Thưởng ngẫu nhiên', diem: 75 + (bacBoc > cg ? 60 : 0), thieu: bacBoc > cg ? [`món này bậc ${tenCG(bacBoc)}, chỉ có trong sự kiện ở bậc đó`] : [], noi: [], cau: `Phần thưởng ngẫu nhiên: nhiều sự kiện cho một món bất kỳ cùng loại và hợp cảnh giới, nên có thể tình cờ trúng ${i.ten}. Không nhắm trước được.`, b: ['Cứ đi sự kiện hợp cảnh giới, món này có thể tới tình cờ.'], kem: 'hoàn toàn do may' });
  if (!ve && heLo()) for (const x of r) if (x.noi.length) x.anNoi = true;
  return r.sort((a, b) => a.diem - b.diem);
}
// --- Món này là gì, hợp với ngươi không ---
const dungViec = i => (i.dung ?? []).flatMap(d => [d.heal && `chữa ${so(d.heal)} bậc thương thế`, d.tho_nguyen && `thêm ${so(d.tho_nguyen)} năm thọ`, d.tu_vi && `thêm ${so(d.tu_vi)} tu vi`, typeof d.tam_ma === 'number' && `${d.tam_ma < 0 ? 'giảm' : 'tăng'} ${so(Math.abs(d.tam_ma))} tâm ma`, d.pha_binh_canh && `đẩy ${pt(d.pha_binh_canh.phan ?? 0)} thanh bình cảnh`, ...Object.entries(d.stat ?? {}).map(([k, v]) => `thêm ${so(v)} ${tenCS(k)}`)]).filter(Boolean);
const congDung = i => [...dungViec(i), i.tran?.khi_huyet && `hồi ${pt(i.tran.khi_huyet)} khí huyết trong trận`, i.tran?.linh_luc && `hồi ${so(i.tran.linh_luc)} linh lực trong trận`, i.dot_pha?.ti_le && `thêm ${pt(i.dot_pha.ti_le)} tỉ lệ đột phá${i.dot_pha.canh_gioi ? ` lên ${tenCG(i.dot_pha.canh_gioi)}` : ''}`, i.tu_luyen?.toc_do && `tu luyện nhanh thêm ${pt(i.tu_luyen.toc_do)} trong ${so(i.tu_luyen.nam)} năm`].filter(Boolean);
const LOAI_CAU = { di_hoa: 'dị hỏa', dan_duoc: 'đan dược', linh_duoc: 'linh dược', yeu_tai: 'yêu tài (nguyên liệu lấy từ yêu thú)', nguyen_lieu: 'nguyên liệu', phu_luc: 'phù, dùng trong trận rồi mất', tran_ban: 'trận bàn', tru_vat: 'đồ trữ vật', phuong_tien: 'phương tiện đi đường', dung_cu: 'dụng cụ nghề', don_phuong: 'bí phương, dạy cách chế một món', trung_thu: 'trứng linh thú', dac_san: 'đặc sản để buôn', lenh_bai: 'lệnh bài', tran_van: 'trận văn gắn cho khôi lỗi', puppet_part: 'bộ phận khôi lỗi', khac: 'vật linh tinh' };
function monLaGi(c, i) {
  const nv = c.nv, r = [], he = i.he ?? [], ct = nv.linhCan?.he ?? [], cg = i.canh_gioi, n = nv.tuiDo?.[i.id];
  const loai = i.loai === 'cong_phap' ? (i.chieu ? 'đấu pháp (công pháp có chiêu để đánh)' : i.linh_luc ? 'tâm pháp (công pháp cho linh lực, giúp tu luyện)' : 'công pháp') : i.loai === 'phap_khi' ? (i.chieu ? 'pháp khí có chiêu để đánh' : 'pháp khí hỗ trợ') : LOAI_CAU[i.loai] ?? (L('kernel/labels')?.TEN_LOAI_ITEM?.[i.loai] ?? 'món đồ').toLowerCase();
  r.push(`${i.ten} là ${loai}${he.length ? `, hệ ${lietKe(he.map(tenHe))}` : ''}, ${tenPham(i.pham_cap)}${coMod(MOD_VG) && i.id.includes(MOD_VG) ? ', do mod Vạn Giới Cảnh thêm vào' : ''}.${n ? ` Trong túi ngươi đang có ${so(n, 0)}.` : ''}`);
  const dcCG = cg === undefined || cg <= nv.canhGioi; if (cg !== undefined && !['yeu_tai', 'nguyen_lieu', 'linh_duoc', 'dan_duoc'].includes(i.loai)) r.push(!cg ? 'Cảnh giới nào cũng dùng được.' : dcCG ? `Cần ${tenCG(cg)}, ngươi dùng được ngay.` : `Cần ${tenCG(cg)}, ngươi mới ở ${tenCG(nv.canhGioi, nv.tieuCanhGioi)} nên chưa dùng được.`);
  if (i.loai === 'di_hoa') {
    const F = x => goi('character/fire', 'fireFitOf', nv, goi('character/fire', 'fireItemElements', x) ?? x.he ?? ['hoa']), f = F(i), dang = nv.fire?.id ? TT.content.items.get(nv.fire.id) : trangBi(c, 'di_hoa'), g = dang && F(dang), all = [...TT.content.items.values()].filter(x => x.loai === 'di_hoa').map(x => ({ x, f: F(x)?.factor ?? 0 })).sort((a, b) => b.f - a.f), nhat = f && all.length && f.factor >= all[0].f, cung = all.filter(a => f && a.f === f.factor && a.x.id !== i.id).map(a => a.x.ten);
    if (f) { const tc = im(() => TT.content.theChat.get(nv.theChat)), hop = { match: `${he.some(h => ct.includes(h)) ? 'cùng hệ' : 'hợp trọn'} với linh căn ${lietKe(ct.map(tenHe))} của ngươi`, half: 'gần hệ với linh căn của ngươi, không trọn', other: 'không liên quan tới linh căn của ngươi', clash: 'khắc với linh căn của ngươi' }[f.fit] ?? ''; r.push(`${{ match: 'Rất hợp với ngươi', half: 'Hợp vừa phải', other: 'Không hợp lắm', clash: 'Không nên dùng' }[f.fit] ?? 'Độ hợp'}: lửa này ${hop}, nên sức tăng của lửa được nhân ${so(f.factor)}${f.fit === 'match' && tc?.ten && f.factor > (hang('fire.FIRE_FIT_FACTOR')?.match ?? 9) ? `, đã tính phần thưởng của thể chất ${tc.ten}` : ''}.${nhat ? ` ${cung.length ? `Cùng với ${lietKe(cung)}, đây là ngọn hợp ngươi nhất` : 'Đây là ngọn hợp ngươi nhất'} trong ${all.length} ngọn lửa của game.` : ''}`); }
    if (dang && dang.id !== i.id && g) r.push(`Ngươi đang dùng ${dang.ten} hệ ${lietKe((dang.he ?? []).map(tenHe))}, sức tăng chỉ nhân ${so(g.factor)} và chỉ giúp chiêu hệ đó. ${f.factor > g.factor ? `Đổi sang ${i.ten} thì chiêu hệ ${lietKe(he.map(tenHe))} mạnh hơn` : `${i.ten} không hợp ngươi hơn ngọn đang dùng`}${(i.di_hoa ?? 0) !== (dang.di_hoa ?? 0) ? `; khi luyện chế thì lửa này ${i.di_hoa > dang.di_hoa ? 'tốt hơn' : 'kém hơn'} (${so(i.di_hoa)} so với ${so(dang.di_hoa)})` : ''}.`);
  } else if (i.loai === 'cong_phap' || i.loai === 'phap_khi') {
    if (he.length && ct.length && !heVo(i)) r.push(he.some(h => ct.includes(h)) ? `Hợp với ngươi vì cùng hệ linh căn ${lietKe(ct.map(tenHe))}.` : `Khác hệ linh căn ${lietKe(ct.map(tenHe))} của ngươi, nên không phát huy bằng món cùng hệ.`);
    if (laTa(i)) r.push(nv.path && nv.path !== 'chinh' ? 'Đây là đồ tà đạo, đúng đường ngươi đang theo.' : 'Đây là đồ tà đạo: ngươi theo chính đạo mà dùng thì dễ bị lộ và tăng tâm ma.');
    const cot = Object.entries(TIEU).filter(([k]) => !['pham', 'gia', 're', 'uy', 'di_lai', 'tru_vat'].includes(k)).map(([, t]) => [t.ten.toLowerCase(), im(() => t.tinh(i, nv.canhGioi, 0), 0), t]).filter(x => x[1] > 0).slice(0, 4).map(([t, v, T]) => `${t} ${T.viet(v, i)}`); if (cot.length) r.push(`Khi lắp vào kinh mạch, nó cho ${lietKe(cot)}.`);
    if (i.chieu) { const cgs = Math.max(nv.canhGioi, cg ?? 0), v = uyLuc(i, cgs, nv.tieuCanhGioi), tren = (c.kinhMach()?.manh ?? []).map(m => m?.item).filter(x => x?.chieu && x.id !== i.id).map(x => ({ x, v: uyLuc(x, cgs, nv.tieuCanhGioi) })).sort((a, b) => b.v - a.v)[0]; r.push(`Chiêu ${i.chieu.ten}: sức chiêu ${so(v * 100, 0)}%, tốn ${so(i.chieu.phi)} linh lực, hồi ${so(i.chieu.hoi)} lượt.${tren ? ` Chiêu mạnh nhất ngươi đang lắp là ${tren.x.ten} (${so(tren.v * 100, 0)}%), nên món này ${v > tren.v * 1.02 ? `mạnh hơn ${tyLe(v / tren.v - 1).replace('khoảng ', 'chừng ')}` : v < tren.v * .98 ? 'yếu hơn' : 'ngang bằng'}.` : ''}`); }
  } else if (i.loai === 'phuong_tien') { const t = tocDi(c); if (t) r.push(`Nó đi ×${so(i.di_lai)}, còn ngươi đang đi ×${so(t.toc)}. ${dcCG ? i.di_lai > t.toc ? `Đeo vào thì nhanh hơn ${pt(i.di_lai / t.toc - 1)}.` : 'Đeo vào không nhanh hơn, vì tốc độ chỉ lấy số lớn nhất.' : 'Đủ cảnh giới rồi mới tính được.'}`); if (i.vuot_bien) r.push('Mang nó thì vượt được biển.'); }
  else if (i.loai === 'tru_vat') { const t = trangBi(c, 'tru_vat'); r.push(`Nó cho thêm ${so(i.tru_vat)} ô túi${t && t.id !== i.id ? `, còn ${t.ten} ngươi đang đeo cho ${so(t.tru_vat)} ô` : t ? ', và ngươi đang đeo đúng món này' : ''}.`); }
  else if (i.loai === 'dung_cu') { const t = trangBi(c, i.dung_cu); r.push(`Dùng cho nghề ${tenNghe(i.dung_cu)}. ${t ? t.id === i.id ? 'Ngươi đang đeo đúng món này.' : `Ngươi đang đeo ${t.ten} (${tenPham(t.pham_cap)}), món này ${i.pham_cap > t.pham_cap ? 'tốt hơn' : 'không tốt hơn'}.` : 'Ngươi chưa đeo dụng cụ nào của nghề này.'}`); }
  else if (i.loai === 'dan_duoc' || i.loai === 'linh_duoc') {
    const d = congDung(i); if (d.length) r.push(`Công dụng: ${lietKe(d)}.`);
    if (i.dot_pha) { const y = { tc: 'dot_pha' }; r.push(hopCG(i, y, nv.canhGioi) ? `Đúng lúc cho ngươi: dùng được khi đột phá lên ${tenCG(nv.canhGioi + 1)}.` : i.dot_pha.canh_gioi !== undefined && i.dot_pha.canh_gioi <= nv.canhGioi ? 'Ngươi đã qua cảnh giới dùng viên này, giữ cũng không ích gì cho mình.' : 'Chưa tới lúc: viên này để dành cho lần đột phá sau.'); }
    else if (i.tu_luyen) r.push(i.tu_luyen.canh_gioi === undefined || i.tu_luyen.canh_gioi === nv.canhGioi ? 'Hợp cảnh giới của ngươi lúc này.' : `Chỉ có tác dụng ở ${tenCG(i.tu_luyen.canh_gioi)}, ngươi chưa hoặc không còn dùng được.`);
    else if (!d.length && i.mo_ta) r.push(chuTen(i.mo_ta));
  } else if (i.loai === 'don_phuong') { const d = TT.content.donPhuong.get(i.day), t = d && TT.content.items.get(d.ra); if (t) r.push(`Học xong thì chế được ${t.ten} (${tenPham(t.pham_cap)}) bằng nghề ${tenNghe(d.nghe)}. ${nv.donPhuong?.includes(d.id) ? 'Ngươi đã biết công thức này rồi, không cần tìm nữa.' : nv.nghe?.[d.nghe] ? `Ngươi đã có nghề này, đang là ${tenBac(d.nghe, nv.nghe[d.nghe].bac)}.` : 'Ngươi chưa vào nghề này.'}`); }
  else if (i.loai === 'trung_thu') { const e = TT.content.enemies.get(i.khuon); if (e) r.push(`Ấp nở ra ${e.ten}, con này gốc ở ${tenCG(e.canh_gioi)}${e.he?.length ? `, hệ ${lietKe(e.he.map(tenHe))}` : ''}.`); }
  else if (i.loai === 'phu_luc' && i.tran?.chieu?.uy) r.push(`Ném ra gây sức chiêu ${so(uyLuc(i, nv.canhGioi, nv.tieuCanhGioi) * 100, 0)}% ở cảnh giới của ngươi. Càng lên cao phù phẩm thấp càng yếu đi.`);
  else if (i.mo_ta) r.push(chuTen(i.mo_ta));
  return r;
}
// --- Có rồi thì dùng thế nào ---
function dungTheNao(c, i) {
  const nv = c.nv, r = [], uses = (goi('world/lookup', 'itemUses', c.ctx, i.id) ?? []).map(x => x?.text).filter(Boolean).map(t => t.replace('…. ', '… ')), cam = i.canh_gioi !== undefined && i.canh_gioi > nv.canhGioi ? `Cất vào túi, đợi lên ${tenCG(i.canh_gioi)}.` : '';
  if (cam && !['yeu_tai', 'nguyen_lieu', 'linh_duoc'].includes(i.loai)) r.push(cam);
  if (i.loai === 'di_hoa') { const dang = nv.fire?.id && nv.fire.id !== i.id ? ten(nv.fire.id) : ''; r.push('Mở bảng Nhân vật, bấm ô Dị hỏa ở hàng Trang bị, chọn ngọn lửa này rồi bấm Luyện hóa. Phải đánh thắng hỏa linh trong lửa, nên uống đan khắc hệ trước.', 'Chỉ đeo thì lửa mới giúp luyện chế. Luyện hóa xong thì chiêu cùng hệ mới mạnh lên.'); if (dang) r.push(`Ngươi đang có ${dang}: có thể đổi hẳn sang lửa mới, hoặc Thôn phệ để gộp. Đừng thôn phệ sát lúc đột phá vì sẽ tích hỏa độc.`); r.push('Sau đó bấm Dưỡng hỏa, đốt nguyên liệu cùng hệ để nuôi lửa lên bậc.'); }
  else if (i.loai === 'cong_phap') r.push('Mở bảng Nhân vật, phần Kinh mạch, đặt vào chỗ trống sao cho nối liền với đan điền. Món không nối thì không có tác dụng.', i.chieu ? 'Cần đủ linh lực mỗi lượt từ tâm pháp thì mới tung chiêu đều được.' : 'Nên có ít nhất một tâm pháp đang có tác dụng trước khi thêm đấu pháp.');
  else if (i.loai === 'phap_khi') r.push('Đặt vào lưới Kinh mạch trong bảng Nhân vật, nối liền với đan điền thì mới có tác dụng.', 'Từ Trúc Cơ có thể chọn một pháp khí làm bản mệnh để nuôi mạnh dần.');
  else if (['phuong_tien', 'tru_vat', 'dung_cu'].includes(i.loai)) r.push(`Mở bảng Nhân vật, hàng Trang bị, bấm ô ${i.loai === 'phuong_tien' ? 'phương tiện' : i.loai === 'tru_vat' ? 'trữ vật' : `dụng cụ ${tenNghe(i.dung_cu)}`} rồi chọn món này.`);
  else if (i.loai === 'dan_duoc') r.push(i.dot_pha ? 'Để trong túi, tới màn Đột phá thì chọn viên này trước khi bấm.' : i.tu_luyen ? 'Uống ngay trước khi bế quan, vì thuốc chỉ có tác dụng trong số năm ghi ở trên.' : i.tran && !i.dung ? 'Mang theo trong túi, dùng trong trận đánh khi cần hồi sức.' : 'Mở túi đồ trong bảng Nhân vật, bấm viên đan rồi bấm dùng. Uống nhiều viên cùng loại thì tác dụng nhạt dần.');
  else if (i.loai === 'don_phuong') r.push('Mở túi đồ, bấm vào và chọn học. Học xong món hiện trong danh sách của nghề, chưa đủ tay nghề thì cứ học trước.');
  else if (i.loai === 'trung_thu') r.push('Mở màn Ngự linh rồi ấp. Nở xong thì cho ăn đúng loại và đeo vào ô ra trận.');
  else if (i.loai === 'phu_luc') r.push('Mang sẵn trong túi, vào trận chọn dùng phù. Mỗi lá chỉ dùng một lần.');
  else if (i.loai === 'tran_ban') r.push('Mang theo rồi bày trước hoặc trong trận. Giữ trận nhãn, mất trận nhãn là mất trận bàn.');
  else if (i.loai === 'dac_san') r.push('Đem sang nước khác bán để lấy lời, bán ở đúng nơi sinh ra nó thì rẻ.');
  else if (['tran_van', 'puppet_part'].includes(i.loai)) r.push('Gắn cho khôi lỗi ở màn Ngự linh.');
  else if (dungViec(i).length) r.push('Có thể dùng thẳng trong túi đồ, nhưng dùng làm nguyên liệu thường lợi hơn.');
  if (uses.length) r.push(...uses.slice(0, 3)); if (['yeu_tai', 'nguyen_lieu', 'linh_duoc'].includes(i.loai)) { const b = [...TT.content.donPhuong.values()].filter(d => nv.donPhuong?.includes(d.id) && d.chu?.some(x => x.id === i.id)).map(d => ten(d.ra)); r.push(b.length ? `Trong các công thức ngươi đã học, món dùng tới nó là ${lietKe([...new Set(b)].slice(0, 5))}.` : uses.length ? 'Ngươi chưa học công thức nào dùng tới nó.' : 'Không thấy công thức nào dùng nó; bán đi là được.'); }
  if (!r.length) r.push(i.loai === 'lenh_bai' ? 'Cứ giữ trong túi. Lệnh bài tự có tác dụng khi gặp đúng nơi, đúng người nhắc trong lời tả ở trên.' : 'Game không ghi rõ cách dùng món này.');
  return r;
}
const NHO_MON = { khoa: '', m: new Map() };
function timMon(c, id) {                                          // khối trả lời 'mon'
  const i = TT.content.items.get(id); if (!i || !c?.nv) return null;
  const khoa = [c.run.id ?? '', c.run.nam, c.run.viTri, c.nv.canhGioi, heLo(), duVe(c)].join('|'); if (NHO_MON.khoa !== khoa) { NHO_MON.khoa = khoa; NHO_MON.m.clear(); }
  if (NHO_MON.m.has(id)) return NHO_MON.m.get(id);
  const la = thu('Hỏi một món', () => monLaGi(c, i), []), cach = thu('Tìm cách lấy món', () => cachLay(c, id), []) ?? [], dung = thu('Hỏi một món', () => dungTheNao(c, i), []);
  const san = (c.nv.tuiDo?.[id] ?? 0) > 0 && ['di_hoa', 'cong_phap', 'phap_khi', 'phuong_tien', 'tru_vat', 'dung_cu'].includes(i.loai);
  if (cach.length > 1 && cach[0].k === 'boc') cach.push(cach.shift());
  const tot = cach[0], con = cach.slice(1).filter(x => x.k !== 'boc' || cach.length < 4), qua = x => x.thieu.some(t => /vượt cảnh giới/.test(t)), khac = (con.some(x => !qua(x)) ? con.filter(x => !qua(x)) : con).slice(0, 3), lam = tot && !tot.thieu.length, biet = i.loai === 'don_phuong' && c.nv.donPhuong?.includes(i.day), ban = cach.some(x => ['mua', 'dau_gia'].includes(x.k));
  const mo = !tot ? 'Không tìm thấy nơi nào trong bản game này cho món đó. Có thể nó là đồ mở đầu, đồ của mod khác, hoặc chưa được đặt vào thế giới. Nếu là đồ của mod thì xem bảng của mod đó trong nút Mod.' : tot.k === 'boc' ? 'Món này không có chỗ chắc để lấy, chỉ trông vào phần thưởng ngẫu nhiên khi đi sự kiện.' : biet ? 'Ngươi đã học công thức này rồi, không cần tìm nữa. Nếu vẫn muốn lấy thêm thì làm như dưới đây.' : san ? `Ngươi đã có món này rồi, không cần tìm nữa. Muốn thêm một cái thì ${tot.ten.charAt(0).toLowerCase() + tot.ten.slice(1)}.` : lam ? `Nên làm: ${tot.ten.charAt(0).toLowerCase() + tot.ten.slice(1)}.` : `Lúc này chưa có cách nào làm được ngay. Gần nhất là ${tot.ten.charAt(0).toLowerCase() + tot.ten.slice(1)}, còn thiếu: ${tot.thieu.join('; ')}. Đủ rồi thì làm như sau.`;
  const kq = { loai: 'mon', item: id, ten: i.ten, la, mo, buoc: tot?.b ?? [], noi: (lam ? tot.noi : []).filter(n => !n.day && heLo() && !tot.anNoi).slice(0, 2),
    khac: [...khac.map(x => `${x.cau} ${x.thieu.length ? `Chưa làm được vì ${x.thieu.join('; ')}.` : `Kém hơn vì ${x.kem}.`}`), ...(!khac.length && ban ? ['Không có cách nào khác đáng kể.'] : []), ...(tot && !ban && !['khac'].includes(i.loai) ? ['Không tiệm hay phiên đấu giá nào bán món này, nên đừng mất công tìm mua.'] : [])], dung, cach, biet, ve: im(() => { const x = [tot, ...khac].filter(Boolean), n = x.some(y => y.anNoi), t = x.some(y => y.anTL); return n || t ? { noi: n, tl: t } : null; }, null) };
  NHO_MON.m.set(id, kq); return kq;
}
