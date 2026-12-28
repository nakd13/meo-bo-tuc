// ===== Hiểu người chơi muốn gì: bóc tên trong câu, nhận loại câu hỏi, nhớ câu trước để hỏi nối =====
const NGU = { mon: null, dich: null, ds: [], y: '', bai: null, tong: null, thay: null };             // món, con địch, danh sách món vừa nhắc
const moHoi = () => { NGU.mon = NGU.dich = null; NGU.ds = []; NGU.y = ''; NGU.bai = NGU.tong = NGU.thay = null; };
// Phần nền vừa trả lời: thẻ nói về một món hay một con địch thì nhớ lấy, để câu "nó sợ hệ gì" hiểu được
function nhoThe(t, n) {
  if (n?.noiTiep) return; const chu = (t.dong ?? []).map(d => d.t ?? '').join(' '), tong1 = im(() => dsTong(taoC()).map(x => ({ t: x.d.ten, i: chu.indexOf(x.d.ten) })).filter(x => x.i >= 0).sort((a, b) => a.i - b.i)[0]?.t); if (tong1 && /tông/i.test(t.tieu ?? '')) NGU.tong = tong1; const e = T1 => im(() => lapTen().m.get(chuan(T1)))?.find(x => x.loai === 'enemy' || x.loai === 'item'), x = e(t.tieu ?? '');
  if (x?.loai === 'enemy') { NGU.dich = x.x.id; NGU.mon = null; } else if (x || (t.mon ?? []).length === 1) { NGU.mon = x?.x.id ?? t.mon[0]; NGU.dich = null; }
}
let TU_TEN = null;
const tuTen = () => { const T = lapTen(); if (TU_TEN?.T !== T) TU_TEN = { T, s: new Set(T.ds.flatMap(x => x.split(' '))) }; return TU_TEN.s; };
const tungChu = (a, b) => { const x = a.split(' '), y = b.split(' '); return x.length !== y.length || x.every((w, i) => lech(w, y[i], 1) <= 1); };   // mỗi chữ sai nhiều nhất một lỗi, để "Hàn" không thành "Thanh"
const khopDau = (q, t) => { const w = sach(t).split(' '); return q.every((x, i) => !x.d || x.d === w[i]); };
// Mọi tên món, tên địch có trong câu, theo thứ tự xuất hiện
function cacTen(cau, c0 = taoC()) {
  const T = lapTen(), q = tach(cau), k = q.map(x => x.k), dung = k.map(() => false), ra = [], CO = new Set(['item', 'enemy']);
  const nhan = (i, d, e, gan) => { for (let j = i; j < i + d; j++) dung[j] = true; ra.push({ i, d, loai: e.loai, x: e.x, ten: e.ten, gan }); };
  for (let d = Math.min(8, k.length); d >= 1; d--) for (let i = 0; i + d <= k.length; i++) {
    if (dung.slice(i, i + d).some(Boolean)) continue; const s = k.slice(i, i + d).join(' '), ds = T.m.get(s)?.filter(e => CO.has(e.loai)); if (!ds?.length || s === 'kiem linh' && /^(thach|duoc|can|khi|luc|vat|thu|dia|dan|hoa)$/.test(k[i + d] ?? '')) continue;
    const g = q.slice(i, i + d), kh = ds.filter(e => khopDau(g, e.ten)); if (d === 1 && !(kh.length && (g[0].d || k.length <= 2) && kh.some(e => sach(e.ten) === g[0].d || !g[0].d))) continue; if (d === 2 && !kh.length) continue; const c = gopBac(kh.length ? kh : ds, c0).sort((a, b) => UU.indexOf(a.loai) - UU.indexOf(b.loai)); nhan(i, d, c[0], false);
  }
  // gõ sai: chỉ thử đoạn có ít nhất một chữ lạ
  CHI_MUC ??= lapChiMuc(KT); const tt = tuTen(), la = w => w.length > 1 && !NHE.has(w) && !(CHI_MUC.idf.has(w) && tt.has(w)); let tot = [];
  for (let d = Math.min(5, k.length); d >= 2; d--) for (let i = 0; i + d <= k.length; i++) {
    if (dung.slice(i, i + d).some(Boolean) || !k.slice(i, i + d).some(la)) continue; const s = k.slice(i, i + d).join(' '); if (s.length < 7) continue; const max = s.length >= 16 ? 2 : 1;
    for (const t of T.ds) { if (Math.abs(t.length - s.length) > max || t[0] !== s[0] && s.length < 10) continue; const l = lech(s, t, max); if (l > max || !tungChu(s, t)) continue; const e = gopBac(T.m.get(t).filter(e => CO.has(e.loai)), c0)[0]; if (e) tot.push({ i, d, e, l: l - t.length * .02 }); }
  }
  for (const x of tot.sort((a, b) => a.l - b.l)) if (!dung.slice(x.i, x.i + x.d).some(Boolean)) nhan(x.i, x.d, x.e, true);
  ra.sort((a, b) => a.i - b.i); ra.du = q.filter((_, j) => !dung[j]).map(x => x.k); return ra;
}
const cgTrong = s => im(() => { let t; L('kernel/realms').CANH_GIOI.forEach((r, i) => { const k = boDau(r.ten).toLowerCase(), v = (' ' + s + ' ').lastIndexOf(' ' + k + ' '); if (v >= 0 && (!t || v > t.v)) t = { i, v }; }); if (!t && / kim dan /.test(' ' + s + ' ')) return 3; return t?.i; });
const heTrong = s => im(() => Object.entries(L('kernel/labels').TEN_HE).find(([k, t]) => k !== 'vo_sac' && new RegExp('\\b(he|linh can|can|thuoc tinh) ' + boDau(String(t)).toLowerCase() + '\\b').test(s))?.[0]);
const ngheTrong = s => dsNghe().map(n => [n, s.indexOf(boDau(tenNghe(n)).toLowerCase())]).filter(x => x[1] >= 0).sort((a, b) => a[1] - b[1]).map(x => x[0]);
// --- Vài câu trả lời chỉ dùng khi hỏi nối hoặc hỏi thẳng một món ---
const monBlock = (c, i, dau) => { const m = timMon(c, i.id); return m ? { ...m, kieu: 'item', dau, can: thu('Cần cho việc gì', () => canViec(c, i), []) } : null; };
function traCheCan(c, i) {
  const d = [...TT.content.donPhuong.values()].filter(x => x.ra === i.id).sort((a, b) => c.nv.donPhuong?.includes(b.id) - c.nv.donPhuong?.includes(a.id))[0]; if (!d) return tuVan(`Chế ${i.ten}`, `${i.ten} không tự chế được trong bản game này. ${hoaDau(deLay(c, i).cau)}.`, { nhom: [{ ten: 'Xem cách lấy', mon: [dong1(i, '')] }] });
  const x = loiLo(c, d), biet = x.biet, bac = c.nv.nghe?.[d.nghe]?.bac ?? 0, tran = goi('progress/craft_base', 'gradeCapOf', bac, c.nv.canhGioi) ?? 2, lo = trangBi(c, d.nghe);
  return tuVan(`Chế ${i.ten} cần gì`, [`Chế ${i.ten} bằng nghề ${tenNghe(d.nghe)}: cần ${lietKe([...x.t.chu.map(m => `${so(m.so)} ${m.ten}`), ...x.t.phu, x.t.tien ? `${so(x.t.tien)} linh thạch` : ''].filter(Boolean))}.`, biet ? `Ngươi đã học công thức này, tỉ lệ hỏng lúc này ${pt(x.hong)}.` : 'Ngươi chưa học công thức này.'], { viec: [{ ten: `Học bí phương "${d.ten}"`, xong: biet, ghi: '' }, { ten: `Tay nghề làm được ${tenPham(i.pham_cap)}`, xong: i.pham_cap <= tran, ghi: `ngươi làm tốt tới ${tenPham(tran)}` }, { ten: `Có ${dfNghe(d.nghe)?.dungCu ?? 'dụng cụ'}`, xong: !!lo, ghi: lo?.ten ?? '' }, ...x.t.chu.map(m => ({ ten: `${so(m.so)} ${m.ten}`, xong: m.co >= m.so, ghi: `đang có ${so(m.co, 0)}` }))], nhom: [{ ten: 'Tìm nguyên liệu', mon: x.t.chu.map(m => dong1(monId(m.id) ?? m, monId(m.id) ? deLay(c, monId(m.id)).cau : '')) }], lien: ['bi_phuong', 'nguyen_lieu', 'luyen_hong'], hoi: [`chế ${i.ten} lời không`] });
}
function traHop(c, i) { const la = monLaGi(c, i), hop = i.loai === 'di_hoa' ? !/Không/.test(la.join(' ')) : i.hinh ? cungHe(c, i) || heVo(i) : !quaCG(c, i); return tuVan(`${i.ten} có hợp với ngươi không`, [`${hop ? quaCG(c, i) ? `Hợp, nhưng phải lên ${tenCG(i.canh_gioi)} mới dùng được` : 'Hợp với ngươi' : 'Không hợp lắm'}: ${i.hinh ? cungHe(c, i) ? `cùng hệ ${tenHeTa(c)} với linh căn` : heVo(i) ? 'món vô sắc, linh căn nào cũng dùng được' : `khác hệ linh căn ${tenHeTa(c)}` : quaCG(c, i) ? `cần ${tenCG(i.canh_gioi)}` : 'đủ cảnh giới để dùng'}.`, ...la.slice(1, 3)], { b: la.slice(3), nhom: [{ ten: 'Cách lấy', mon: [dong1(i, deLay(c, i).cau)] }], hoi: ['nên thay món nào trước', `kiếm ${i.ten} ở đâu`] }); }
function yTuMon(c, i) {                                           // món này thuộc nhóm nào, mạnh về gì
  const nhom = i.loai === 'cong_phap' ? i.chieu ? 'dau_phap' : 'tam_phap' : i.vu_khi ? 'vu_khi' : i.loai === 'phap_khi' ? 'bao_vat' : i.loai === 'phuong_tien' ? 'xe' : i.loai === 'dan_duoc' ? 'dan' : NHOM.find(n => n[3](i))?.[0]; if (!nhom) return null;
  const tc = i.dot_pha ? 'dot_pha' : i.tu_luyen ? 'tu_dan' : ['tho', 'chua', 'binh_canh', 'tam_ma', 'hoi_mau', 'linh_luc_dan', 'di_lai', 'tru_vat'].find(k => im(() => TIEU[k].tinh(i, c.nv.canhGioi, 0), 0) > 0) ?? (i.chieu ? 'uy' : nhom === 'tam_phap' ? 'toc_do' : NHOM.find(n => n[0] === nhom)?.[4] ?? 'pham');
  return { nhom, tenNhom: NHOM.find(n => n[0] === nhom)?.[1] ?? 'món cùng loại', tc, ...(tc === 'dot_pha' ? { cg: i.dot_pha.canh_gioi ?? c.nv.canhGioi + 1, len: true } : {}) };
}
function traKhac(c, i) {
  if (!i) return null; let k = i.loai === 'di_hoa' ? traDiHoa(c) : null; const y = k ? null : yTuMon(c, i); if (!k && y) k = y.tc === 'dot_pha' ? traDanDotPha(c, y.cg) : traChon(c, y); if (!k) return null;
  const nhom = k.nhom.map(n => ({ ...n, mon: n.mon.filter(m => m.id !== i.id) })).filter(n => n.mon.length), a = nhom.flatMap(n => n.mon); if (!a.length) return tuVan(`Món thay cho ${i.ten}`, `Không thấy món nào khác làm được việc của ${i.ten} mà hợp với ngươi.`);
  return { ...k, ten: `Ngoài ${i.ten} còn món nào`, kl: `Ngoài ${i.ten}, ngươi có thể dùng ${lietKe([...new Set(a.map(m => m.ten))].slice(0, 3), 'hoặc')}. ${a[0].ten}: ${a[0].ghi.split(' · ').slice(0, 2).join(', ')}.`, nhom };
}
const oCua = i => i.loai === 'phuong_tien' ? 'di_lai' : i.loai === 'dung_cu' ? i.dung_cu : i.loai;
function monDangDung(c, i) { if (i.loai === 'di_hoa') return c.nv.fire?.id && monId(c.nv.fire.id); if (i.hinh) return manhLuoi(c).map(x => x.i).filter(x => x.id !== i.id && !!x.chieu === !!i.chieu).sort((a, b) => (x => x)(a.loai !== i.loai) - (b.loai !== i.loai) || diemMon(c, a) - diemMon(c, b))[0]; return trangBi(c, oCua(i)); }
function traTanThu(c) { const y = { cg: 0, tenNhom: '', ta: true }, A = chonTheo(c, { ...y, nhom: 'tam_phap', tc: 'toc_do' }, { gon: 'Tâm pháp' }), B = chonTheo(c, { ...y, nhom: 'vu_khi', tc: 'uy' }, { gon: 'Vũ khí' }), C1 = chonTheo(c, { ...y, nhom: 'dan', tc: 'hoi_mau' }, { gon: 'Đan mang theo' }), lay = z => [...z.co, ...z.gan][0], ds = [A, B, C1].map(lay).filter(Boolean); return tuVan('Người mới nên lấy đồ gì', [`Lấy theo thứ tự: một tâm pháp để có linh lực, một món vũ khí có chiêu, rồi vài viên đan hồi máu.`, ds.length ? `Dễ có và dùng được từ ${tenCG(0)}: ${lietKe(ds.map(x => x.i.ten))}.` : ''], { nhom: [A, B, C1].flatMap(z => z.nhom.slice(0, 2)), lien: ['nhap_mon', 'chon_do'], hoi: ['học nghề nào hợp ta', 'nên thay món nào trước'] }); }
// --- Nhận loại câu hỏi. Mỗi luật trả một khối, hoặc undefined để luật sau thử ---
const R1 = {
  soSanh: /\b(voi|hay|hoac|hon|doi|thay|bo|so|nen|va|manh|tot|vs|khac|lap|lay|bang)\b/, doi: /\b(doi|thay|bo|vut|go)\b.*\b(lay|bang|lap|sang|qua|deo|xai|dung|len)\b/,
  gia: /\b(gia (bao nhieu|ca|the nao|may)|bao nhieu (tien|linh thach|linh)|ban duoc (bao nhieu|nhieu|may)|gia (cua no )?(la )?bao nhieu|may (tien|linh thach)|dat khong|gia$)/, giuBan: /\b(giu|ban|vut)\b.*\b(hay|khong|di|chua)\b|\bnen (giu|ban|vut)\b/,
  loi: /\b(che|luyen|ren|ve|lam|khac|dieu che)\b.*\b(loi|lai|lo von|hoa von)\b.*\b(khong|chu|bao nhieu|nhieu)\b|\b(co|duoc) (loi|lai)\b/, deLamGi: /\b(de lam gi|dung lam gi|lam (duoc )?gi$|lam duoc (cai )?gi|cong dung|co tac dung|tac dung (gi|cua)|dung (vao|cho) (viec )?gi|can cho|dung de)\b/,
  cheCan: /\b(che|luyen|ren|ve|lam ra|dieu che)\b.*\b(can (gi|nhung)|the nao|ra sao|nguyen lieu|lam sao|kieu gi|sao|cach)\b|\btu (che|luyen|ren|ve) (duoc|noi)\b|\b(cach|cong thuc|nguyen lieu) (che|luyen|ren|ve|lam|cua)?\b/, hop: /\bhop (voi )?(ta|minh|toi|tui|khong)\b|\bco hop\b|\bhop khong\b/, dungSao: /\b(dung|xai|su dung|lap|deo|uong|an|kich hoat)\b.{0,12}\b(sao|the nao|kieu gi|ra sao|cach nao|lam sao)\b|\bcach (dung|xai|su dung|lap|deo|uong)\b|\bco roi thi\b/,
  oDau: /\b(o dau|cho nao|noi nao|dau ra|kiem dau|tim dau|mua dau|kiem sao|lay sao|cach (lay|kiem|tim)|dau (vay|the|a)?$)|\b(kiem|mua|tim|lay) .*\b(dau|sao|the nao|cach nao)\b/, khac: /\bcon (mon|cai|loai|vien|thu|con|do|ngon|gi)?.*\bkhac\b|\b(loai|mon|cai|vien) (nao )?khac\b|\bthay the\b|\bthay bang (cai |mon |do )?gi\b/, honDang: /\bhon\b.*\b(khong|dang|chua)\b|\bdang (deo|dung|mang|lap|co)\b.*\b(hon|sao|the nao)\b/,
  danh: /\b(danh|thang|solo|an (duoc|noi)|choi lai|ha|giet|diet|chay|so no|nguy hiem|manh khong|noi khong|dau (duoc|noi|lai))\b/, mang: /\b(mang|dung|chuan bi|dem|can|xai|lap|uong)\b.*\bgi\b/, heDich: /\b(he gi|so (he )?gi|khac (bang|bang gi|che|gi|he)|yeu (he )?gi|diem yeu|ky gi|thuoc he)\b/,
};
const NOI_LAI = /\b(no|mon (nay|do|kia)|cai (nay|do|kia|dau tien)|con (nay|do|kia)|vien (nay|do)|thu (nay|do)|ngon (nay|do))\b/, TU_NOI = new Set('dung mua ban gia kiem tim lay che luyen ren ve hop manh hon roi dau khac loai mon vien thu con xai deo lap uong tien linh thach nguyen lieu cong thuc cho noi danh thang duoc giu so dang sua kho dat re can mang bang thay'.split(' '));
// Câu ngắn nhưng tự nó đã đủ nghĩa: không phải hỏi nối về món vừa nhắc
const CHUYEN_KHAC = /\b(kiem|lam|can|thieu|het|cay) tien\b|\b(kiem|dung|tieu|co|nhieu|het|thieu|cay) linh thach\b|\b(ban|mua|che|ren|luyen|kiem|tim|lap|xai|dung|giu|mang) do\b|\b(tim|kiem|hoc|mua|lay) cong thuc\b/, CHUYEN_DANH = /\bdanh\b|\bthang\b|\bkho (qua|the)\b|\b(mang|dem|chuan bi) (gi|nhung)\b/;
const THU_TU = [[/\b(mon|cai|vien|con)? ?(dau tien|thu nhat|so 1)\b/, 0], [/\b(mon|cai|vien|con)? ?(thu hai|thu 2|so 2)\b/, 1], [/\b(mon|cai|vien|con)? ?(thu ba|thu 3|so 3)\b/, 2]];
function hoiMon(c, s, i, noi) {                                   // câu hỏi về đúng một món
  const x = R1; if (x.loi.test(s)) return traLoiMon(c, i); if (x.gia.test(s)) return traGia(c, i); if (x.khac.test(s)) return traKhac(c, i);
  if (x.cheCan.test(s) && !/\bdung (sao|the nao)\b/.test(s) && [...TT.content.donPhuong.values()].some(d => d.ra === i.id)) return traCheCan(c, i); if (x.dungSao.test(s)) return monBlock(c, i, 'dung'); if (x.oDau.test(s)) return monBlock(c, i, 'lay');
  if (x.giuBan.test(s)) return traGiuBan(c, i); if (x.deLamGi.test(s)) return traDungGi(c, i); if (x.hop.test(s)) return traHop(c, i); if (x.honDang.test(s)) { const d = monDangDung(c, i); if (d && d.id !== i.id) return soSanh(c, i, d); }
  return noi ? monBlock(c, i) : undefined;
}
function hoiDich(c, s, e, noi) { const x = R1; if (/\b(roi|rot|nhat|cho) (ra |duoc )?(do|mon|cai|thu)?( )?gi\b/.test(s)) { const r = [...new Set((e.roi ?? []).map(y => monId(gon(y.add_item) ?? gon(y.id) ?? gon(y.item))).filter(Boolean))]; return tuVan(`${e.ten} rơi đồ gì`, r.length ? `Đánh thắng ${e.ten} có thể được: ${lietKe(r.slice(0, 8).map(i => i.ten))}.` : `Game không ghi món rơi riêng cho ${e.ten}. Thắng nó được phần thưởng chung theo cảnh giới.`, { nhom: [{ ten: 'Món có thể rơi', mon: r.slice(0, 8).map(i => dong1(i, '')) }], lien: ['san_yeu'] }); } if (/\b(o dau|cho nao|tim|gap)\b/.test(s)) return traDanh(c, e, 'o_dau'); if (x.heDich.test(s)) return traDanh(c, e, 'he'); if (x.mang.test(s)) return traDanh(c, e, 'mang'); if (x.danh.test(s) || noi) return traDanh(c, e); }
function yDinh(cau, c, nho) {                                      // { khoi, mon, dich } hoặc null
  if (!c?.nv) return null; const s = chuan(cau).replace(/\b(ko|hem|hok|khum)\b/g, 'khong'), dau = ' ' + sach(cau) + ' ', T = (TB_NHO.cau = cau, TB_NHO.ten = cacTen(cau, c)), mon = T.filter(x => x.loai === 'item').map(x => x.x), dich = T.filter(x => x.loai === 'enemy').map(x => x.x), g = T.some(x => x.gan);
  const tra = (khoi, them = {}) => khoi ? { khoi: g ? { ...khoi, gan1: T.filter(x => x.gan).map(x => x.ten) } : khoi, mon: mon[0], dich: dich[0], ...them } : undefined, ng = ngheTrong(s), cg = cgTrong(s), ta = c.nv.canhGioi;
  if (mon.length >= 2 && R1.soSanh.test(s) && mon[0].id !== mon[1].id) { const d = R1.doi.test(s), t = tach(cau).map(x => x.k), [p, q] = T.filter(x => x.loai === 'item'), nguoc = d && /^(sang|bang|lay|lap|deo|dung)$/.test(t[p.i - 1] ?? '') && /^(bo|cho|vut|thay|doi)$/.test(t[q.i - 1] ?? ''); return tra(nguoc ? soSanh(c, mon[1], mon[0], true) : soSanh(c, mon[0], mon[1], d)); }
  if (ng.length >= 2 && /\b(voi|hay|hoac|nen|hon|chon)\b/.test(s) && !mon.length) return tra(traNghe(c, ng.slice(0, 2)));
  if (dich.length && !mon.length) { const k = hoiDich(c, s, dich[0]); if (k) return tra(k); }
  // hỏi nối: câu không có tên nào mà nhắc tới "nó", hoặc chỉ gồm chữ hỏi chung
  if (!T.length && nho) {
    const q = tach(cau).map(x => x.k), vt = THU_TU.find(([r]) => r.test(s)), chung = NOI_LAI.test(s) || q.length <= 7 && q.every(w => NHE.has(w) || TU_NOI.has(w) || TU_TRA.has(w)) && !/\b(boss|tong|nghe|tui)\b/.test(s) && !CHUYEN_KHAC.test(s) && !(NGU.mon && CHUYEN_DANH.test(s));
    if (vt && NGU.ds[vt[1]]) { const i = monId(NGU.ds[vt[1]]); if (i) return { khoi: hoiMon(c, s.replace(vt[0], ' '), i, true), mon: i, noi: true }; }
    if (/\b(khong|chua|chang) (co|du) (tien|linh thach)\b|\bhet tien\b/.test(s) && (NGU.mon || NGU.bai || NGU.tong)) { const e = KT.find(x => x.id === 'linh_thach'); if (e) return { khoi: { ...giaiBai(e, c), diem: 1 }, noi: true }; }
    if (NGU.tong && (/\btong (do|nay|ay|kia)\b/.test(s) || !/\btong\b/.test(s) && /^((vay|the|roi) )?(di |muon )?(vao|o dau|bao xa|xa khong)\b/.test(s)) && !/\b(bac|roi|len|nhiem vu)\b/.test(s) && q.length <= 7) { const k = traTongNay(c, s); if (k) return { khoi: k, noi: true, tong: NGU.tong }; }
    if (chung && NGU.dich && !(NGU.mon && /\b(mua|ban|che|luyen|dung sao|xai)\b/.test(s))) { const e = TT.content.enemies.get(NGU.dich), k = e && hoiDich(c, s, e, true); if (k) return { khoi: k, dich: e, noi: true }; }
    if (chung && NGU.mon) { const i = monId(NGU.mon), k = i && (NGU.thay && /\bthay (bang|the)\b/.test(s) && monId(NGU.thay) ? monBlock(c, monId(NGU.thay), c.nv.tuiDo?.[NGU.thay] > 0 ? 'dung' : 'lay') : /\b(cho|noi|tiem) nao khac\b/.test(s) ? monBlock(c, i, 'lay') : /\bdang (deo|dung|mang|lap|co)\b/.test(s) && monDangDung(c, i) ? soSanh(c, i, monDangDung(c, i)) : hoiMon(c, s, i, NOI_LAI.test(s) || T.du.length <= 4)); if (k) return { khoi: k, mon: NGU.thay && /\bthay (bang|the)\b/.test(s) ? monId(NGU.thay) : R1.khac.test(s) && k.nhom ? undefined : i, noi: true }; }
    // hỏi nối về chuyện đang nói: "vậy uống đan gì", "học ở đâu". Ghép tên chuyện đó vào rồi tìm lại
    const e = NGU.bai && KT.find(x => x.id === NGU.bai); if (e && /^(la sao|noi ro|giai thich|(khong|chua) hieu|sao nua|the la sao)\b/.test(s)) { const k = giaiBai(e, c); return { khoi: { ...k, diem: 1 }, noi: true }; }
    if (e && q.length <= 7 && !HOI_GIO.test(s) && !CHUYEN_KHAC.test(s) && (/^(vay|the|roi|con) /.test(s) || q.every(w => NHE.has(w) || TU_NOI.has(w) || TU_TRA.has(w) || /^(hoc|vao|bat|dau|nam|xong|nhieu)$/.test(w)))) {
      const chuDe = e.nghe ? 'nghề ' + tenNghe(e.nghe) : e.noi_tiep ?? NOI_BAI[e.id] ?? ''; if (chuDe) { const s1 = cau.replace(/^\s*(vậy|thế|rồi|còn|vay|the|roi|con)\s+/i, '') + ' ' + chuDe, k = hoiChung(c, chuan(s1), ' ' + sach(s1) + ' ', { ng: ngheTrong(chuan(s1)), cg: cgTrong(chuan(s1)), ta }) ?? traLoiGoc(s1, c).khoi.find(x => x.loai === 'bai' && !x.ngo && x.diem >= .5); if (k) return { khoi: { ...k, diem: 1 }, noi: true }; }
    }
  }
  if (mon.length === 1) { const k = hoiMon(c, s, mon[0]); if (k) return tra(k); if (nho && /\b(the con|con)\b/.test(s) && T.du.every(w => NHE.has(w))) return tra(NGU.y && hoiMon(c, NGU.y, mon[0]) || monBlock(c, mon[0]), { noi: !!NGU.y }); if (/\b(danh|thang|manh)\b/.test(s) && R1.honDang.test(s)) return tra(hoiMon(c, 'hon dang', mon[0])); }
  if (mon.length || dich.length) return null;                       // có tên mà không rõ ý: để phần tra tên trả lời
  const k = hoiChung(c, s, dau, { ng, cg, ta }); return k ? { khoi: k } : null;
}
const LA_GI = /\b(la gi|la sao|nghia la|la cai gi|la the nao|khac nhau|khac gi nhau|co may|tinh the nao|hoat dong)\b/;
function hoiChung(c, s, dau, { ng, cg, ta }) {
  const co1 = r => r.test(s), nao = co1(/\b(nao|gi|sao|khong|chua|may|bao nhieu|bao lau|bao gio)\b/), la = co1(LA_GI), minh = co1(/\b(ta|minh|toi|tui|em|con|bay gio|hien tai|luc nay|gio|nua)\b/);
  // tính toán
  if (co1(/\b(bao lau|may nam|bao nhieu nam|bao gio|(?<!vu |phap |binh |am )khi nao)\b.*\b(day|len (trung ky|hau ky|so ky|dai vien man|tang)|xong tang|tu vi)\b/) || co1(/\b(con|thieu|can)\b.*\bbao nhieu\b.*\btu vi\b|\bbao nhieu\b.*\btu vi\b.*\b(nua|moi (day|len))\b|\btu vi\b.*\b(con thieu|thieu|con) bao nhieu\b/) || co1(/\b(moi|mot) nam\b.*\b(tu|tu vi|duoc)\b.*\bbao nhieu\b/) && !co1(/\blinh thach|cong hien\b/)) return traDayTuVi(c);
  if (co1(/\b(du|kip|het|con)\b.*\btho\b|\btho (nguyen )?(con|cua ta)\b|\b(chet gia|gia chet)\b|\b(song|sot) (duoc |them |toi )?(bao|may|duoc bao)\b|\bcon song\b|\bkip len\b.*\btho\b/) && !co1(/\b(tang|keo dai|them|dan|mon|thuoc|an) (gi )?tho\b/) && !la && (nao || minh) && !((cg !== undefined || co1(/\bkim dan\b/)) && !co1(/\b(ta|minh|toi|tui|em|con)\b/))) return traTho(c);
  if (co1(/\bnen dot pha\b|\bdot pha (bay gio |luc nay |gio |lien |luon |ngay )?(duoc|noi) (khong|chua)\b|\bdot pha (chua|gio duoc|duoc roi)\b|\b(du|san sang) (dieu kien )?dot pha\b|\bbam dot pha\b/) || co1(/\b(ti le|xac suat|phan tram|co hoi|kha nang)\b.*\b(dot pha|len|thanh)\b/) && co1(/\b(ta|minh|bao nhieu|hien tai|bay gio|luc nay|may)\b/) && !co1(/\b(tang|cach|lam sao|giam|the nao)\b/)) return traDotPhaChua(c);
  if (co1(/\b(len|thang)\b.*\b(truong lao|chan truyen|noi mon|ngoai mon|bac trong tong)\b|\b(truong lao|chan truyen|noi mon)\b.*\b(can|thieu|dieu kien)\b/) && nao) return traThangBac(c, s);
  if (cg !== undefined && /\b(dan|thuoc|vien|uong)\b/.test(s.replace(/\b(ket|kim) dan\b/g, '')) && co1(/\b(len|dot pha|xung kich|thanh)\b/) && nao) return traDanDotPha(c, cg);
  if (/\b(dan|thuoc|vien)\b.*\bdot pha\b/.test(s.replace(/\b(ket|kim) dan\b/g, '')) && co1(/\b(nao|gi)\b/) && !la) return traDanDotPha(c, cg ?? ta + 1);
  if (cg !== undefined && (co1(/\b(len|thanh|dat|toi|dot pha|xung kich)\b/) && co1(/\b(can (gi|nhung|chuan bi)|chuan bi|dieu kien|phai co|thieu gi|yeu cau|lam gi)\b/) || co1(/\bdieu kien\b/))) return traLenCG(c, cg);
  if (co1(/\blen (canh gioi|cap)( tiep theo| moi| ke)?\b.*\b(can gi|dieu kien|thieu gi)\b/)) return traLenCG(c);
  // đánh nhau
  if (co1(/\b(thua|chet|bai)\b.*\b(hoai|mai|suot|lien tuc|lien mien|quai|nhieu|ca)\b|\b(tran nao|toan|cu|hay|luon|bi) (cung )?thua\b|\bsao\b.*\bthua\b|\bthua\b.*\b(tai sao|vi sao|sao)\b|\ban (hanh|don|dap)\b.*\b(suot|hoai|mai|sao|quai)\b|\bbi (hanh|dap|danh)\b.*\b(suot|hoai|mai|quai)\b|\bdanh (khong lai|chang lai|khong thang)\b/) && !co1(/\b(the con|dau gia|kien|ti thi|boss|trum|co|bac|tam ma)\b/) && !co1(/\b(mat gi|bi sao|co mat|thi mat)\b/)) return traThua(c);
  const chongDoc = co1(/\b(so|bi|dinh|trung|chong|go|giai|khang|het)\b/) && !co1(/\b(dan doc|hoa doc|doc dan|ta doc|duoc dan|nhiem doc dan)\b/) && !la;
  if (chongDoc) { if (co1(/\b(trung|so|bi|dinh|chong|khang|go|giai) (hieu ung )?doc\b/) || co1(/\bdoc\b/) && co1(/\b(tran|danh)\b/)) return traChong(c, 'doc'); if (co1(/\b(thieu dot|dot chay|bi dot|bi chay|chay mau|xuat huyet)\b/)) return traChong(c, co1(/\b(chay mau|xuat huyet)\b/) ? 'mau' : 'chay'); if (co1(/\b(han khi|dong bang|bi bang)\b/)) return traChong(c, 'han'); if (co1(/\b(khong che|choang|troi|dinh than|mat luot|giam luot|bi giu|tru ngu)\b/)) return traChong(c, 'giu'); }
  if (co1(/\b(het|can|thieu|khong du|do het|do ton|hut|do can)\b.*\blinh luc\b/) && co1(/\b(danh|tran|chieu|sao|lam|cach)\b/)) return traChong(c, 'linh_luc');
  if (co1(/\b(boss|trum)\b/) && co1(/\b(mang|chuan bi|dem|can|dung|uong|lap)\b.*\b(gi|nao)\b/) && !la) return traMangBoss(c);
  if (co1(/\b(san|danh|diet|kiem|tim|farm|gap)\b.*\b(con|quai|yeu thu|ke dich)\b.*\b(nao|gi)\b|\b(con|quai|yeu thu|ke dich) (nao|gi)\b.*\b(vua suc|de|danh duoc|ngang suc|hop|yeu|thang)\b|\bvua suc\b/) && !co1(/\b(con duong|con lai|nuoi|roi|rot|mang)\b/) && !la) return traSan(c);
  // chọn đồ
  const heH = heTrong(s);
  if (co1(/\b(thay|doi|nang cap|bo) (mon|do|cai|trang bi) (nao|gi)\b|\b(mon|do|cai|trang bi) nao\b.*\b(yeu|te|do|kem|lac hau|can thay|nen thay|phai thay|thay truoc)\b|\bnen thay (gi|do|mon)\b/) && !co1(/\blinh can|the chat\b/)) return traThayMon(c);
  if (co1(/\btan thu\b|\bnguoi moi\b|\bmoi choi\b|\bnoob\b/) && co1(/\b(do|lay|mon|trang bi|mua|xai)\b/) && co1(/\b(gi|nao)\b/) && !co1(/\blam gi\b/)) return traTanThu(c);
  if (co1(/\b(ban|vut|bo|thanh ly|thua)\b/) && co1(/\b(mon|do|cai|thu|dong)\b/) && co1(/\b(nao|gi)\b/) && (co1(/\btui\b/) || co1(/\b(nen|co the) (ban|vut|bo)\b|\bban (mon|do|cai|thu) (nao|gi)\b/)) && !co1(/\b(mua|cho nao|o dau|loi|lai|chet)\b/)) return traBan(c);
  if (co1(/\btui\b/) && co1(/\b(gi|nao)\b/) && co1(/\b(dung|xai|co|lap|uong)\b/) && !co1(/\b(day|rong|them o|mo rong|tui do nao)\b/) && !la) return traTui(c);
  if (co1(/\b(che|luyen|ren|ve|dieu che|lam|craft)\b/) && co1(/\b(gi|nao)\b/) && (co1(/\b(loi|lai|kiem tien|ra tien|ban (duoc|kiem|ra)|nhieu tien|kiem linh thach)\b/) && !/ (lôi|lỗi|lại) /.test(dau))) return traCheLoi(c, 'ban');
  if (co1(/\bnen (che|luyen|ren|ve)\b.*\b(gi|nao)\b|\b(che|luyen|ren|ve) (dan|phu|mon|do|bao)? ?(gi|nao)\b.*\b(bay gio|gio|luc nay|nen|hop)\b/) && !co1(/\b(cong phap|chieu|truoc khi)\b/)) return traCheLoi(c, 'dung');
  if (co1(/\b(cong thuc|bi phuong|dan phuong|phuong thuoc) (nao|gi)\b|\bnen hoc (cong thuc|bi phuong)\b/) && !la && !co1(/\bo dau\b/)) return traCongThuc(c);
  if (co1(/\b(tong|tong mon|mon phai|phai) (nao|gi)\b|\bvao (tong|mon phai|tong mon)\b.*\b(nao|gi)\b/) && co1(/\b(hop|nen|vao|tot|chon|gia nhap|theo)\b/) && !co1(/\btu (nho|huyet|phu|tran)|lap tong\b/)) return traTong(c);
  if (co1(/\b(nghe (nao|gi))\b/) && co1(/\b(hop|nen|ta|minh|toi|chon|hoc|theo)\b/) && !co1(/\b(kiem tien|de nhat|co may|bac|nguoi moi|truoc)\b/)) return traNghe(c);
  if (co1(/\bnuoi (con |linh thu |thu |pet )?(gi|nao|con nao)\b|\b(linh thu|trung) nao\b.*\b(hop|nen|tot|nuoi)\b|\bnen (nuoi|bat|ap)\b.*\b(gi|nao)\b/) && !co1(/\bcon cai|an gi|cho an\b/)) return traNuoi(c);
  if (co1(/\b(phu|bua|phu luc|bua chu)( loai)? (gi|nao)\b/) && co1(/\b(mang|nen|dem|theo|dung|xai|tot)\b/) && !/ (phụ|phủ|bữa) /.test(dau) && !co1(/\b(nghe|but)\b/)) return traPhu(c);
  if (co1(/\b(di hoa|ngon lua|lua) (nao|gi)\b|\bchon (di hoa|lua)\b/) && !la && !co1(/\b(hong|lua nho|nho hay|luyen dan dung lua)\b/)) return traDiHoa(c);
  if (co1(/\bban menh\b/) && co1(/\b(nao|gi)\b/) && !la && co1(/\b(chon|nen|lam|phap khi|mon)\b/)) { const y = { nhom: 'bao_vat', tenNhom: 'pháp khí', tc: 'uy', ta: true }, z = chonTheo(c, y), x = [...z.co, ...z.gan, ...z.kho].filter(m => cungHe(c, m.i)), n = x[0] ?? z.co[0]; return tuVan('Chọn pháp khí nào làm bản mệnh', [n ? `Nên chọn ${n.i.ten}: ${z.hop(n.i) || 'sức cao nhất ngươi dùng được'}, ${n.l.cau}.` : 'Chưa có pháp khí nào đủ tốt.', 'Bản mệnh lớn theo ngươi cả kiếp, nên chọn đúng hệ linh căn trước, phẩm cao sau.'], { nhom: z.nhom.map(g => ({ ...g, mon: g.mon.filter(m => cungHe(c, monId(m.id))) })), lien: ['ban_menh'] }); }
  if (co1(/\b(mua (gi|mon nao|do gi|cai gi)|nen mua|tieu (tien|linh thach)|xai (tien|linh thach))\b/) && co1(/\b(gi|nao|dau)\b/) && !co1(/\bdong phu|luan hoi|diem|cong hien|cong tich\b/)) return traMua(c);
  if (co1(/\bhe\b.*\b(khac|ky|so)\b/) && heH && !co1(/\bcong phap|dan\b/)) return traHe(c, heH);
  if (co1(/\b(thong tin|tinh trang|chi so|ho so) (nhan vat )?(cua )?(ta|minh|toi)\b|\bnhan vat (cua )?(ta|minh|toi)\b|\bta la ai\b/) && !co1(/\btang\b/)) return traHoSo(c);
  const trau = co1(/\b(trau|tank|cung cap|song dai|khoe|lau chet)\b/), manh = co1(/\b(manh|dau|dmg|sat thuong|bao phat)\b/); if (co1(/\b(build|len do|xay do|chon do|phoi do|do gi|mac gi|do sao|do nao)\b/) && (trau || manh) && !co1(/\b(vi sao|khong dau|yeu qua)\b/)) { const A = chonTheo(c, { nhom: 'do_deo', tenNhom: 'công pháp, pháp khí', tc: trau ? 'khi_huyet' : 'uy' }, { gon: trau ? 'Thêm máu' : 'Đánh mạnh' }), B = trau ? chonTheo(c, { nhom: 'do_deo', tenNhom: 'công pháp, pháp khí', tc: 'ho_the' }, { gon: 'Bớt đòn (hộ thể)' }) : null, n = [...A.gan, ...A.co, ...(B?.gan ?? [])].slice(0, 3); return tuVan(trau ? 'Xếp đồ sao cho trâu' : 'Xếp đồ sao cho đánh mạnh', [n.length ? `Nên lấy ${lietKe(n.map(x => x.i.ten))}.` : '', trau ? 'Cần ba thứ: món thêm khí huyết, món thêm hộ thể và ít nhất một chiêu dựng thuẫn.' : 'Cần chiêu cùng hệ linh căn, đủ linh lực mỗi lượt và dị hỏa hợp hệ.'], { nhom: [...A.nhom.slice(0, 3), ...(B?.nhom.slice(0, 3) ?? [])], lien: ['chon_do', 'kinh_mach'], hoi: ['nên thay món nào trước'] }); }
  return hoiNhom(c, s, dau, heH, la);
}
// "nên dùng <nhóm món> nào": mượn bộ hiểu nhóm và tiêu chí của phần xếp hạng
function hoiNhom(c, s, dau, he, la) {
  if (/\bnhat\b/.test(s) && !/\b(nen|hop)\b/.test(s)) return;                      // “món nào … nhất” đã có phần xếp hạng trả lời
  if (la || !/\b(nao|gi|khong)\b/.test(s) || !/\b(nen|hop|dung|xai|co|chon|kiem|mua|hoc|uong|mang|lap|ngon|tot|goi y|muon|giup|tang|giam|them|nhanh)\b/.test(s)) return;
  if (/\b(cach|o dau|cho nao|lam sao|the nao|bao nhieu|bao lau|vi sao|tai sao|(?<!vu |phap |binh |am )khi nao|mat gi|bi gi|lam gi|bi sao|co the|co phai|co mat|co bi|co duoc|co can|co an|hong|o tac|dan doc|loi dan|tac dung|cong dung|kim dan|diem he thong|kiem kieu|pham nao|voi)\b/.test(s)) return;
  const xs = dau.trim().replace(/linh căn |linh can /g, 'hệ ').replace(/uống gì|uong gi/g, 'uống đan gì').replace(/tâm pháp gì/g, 'tâm pháp nào'), be = /\bbe quan\b/.test(s) && /\b(uong|dan|thuoc|an)\b/.test(s), tangTu = /\b(dan|thuoc|uong)\b/.test(s) && /\b(tang tu vi|tu nhanh|tu luyen)\b/.test(s);
  let y = be || tangTu ? { nhom: 'dan', tenNhom: 'đan dược', tc: 'tu_dan' } : im(() => hieuXepHang(xs + ' tốt nhất')); if (!y && he) y = im(() => hieuXepHang(xs.replace(/\S*lôi\S* thì/, '') + ' mạnh nhất'));
  if (!y || y.hon) return; if (!/\b(nao|gi)\b/.test(s) && !/\bco\b.*\bkhong\b/.test(s)) return; if (he && !y.he) y.he = he; if (y.cg !== undefined && !y.len) y.ta = true;
  if (['linh_duoc', 'yeu_tai', 'nguyen_lieu', 'dung_cu'].includes(y.nhom)) return; return traChon(c, y);
}
const NOI_BAI = { tu_vi_day: 'phá bình cảnh', dao_chuong: 'đạo chướng', dot_pha: 'đột phá', tam_ma: 'tâm ma', tho_nguyen: 'tăng thọ', lich_luyen: 'lịch luyện', be_quan: 'bế quan', di_hoa: 'dị hỏa', y_canh: 'ý cảnh', ban_menh: 'bản mệnh', bi_canh: 'bí cảnh', dong_phu: 'động phủ', luan_hoi: 'luân hồi', dao_lu: 'đạo lữ', kinh_mach: 'kinh mạch', o_tac: 'mở ô kinh mạch', khao_hach: 'khảo hạch nghề', chon_nghe: 'học nghề', vao_tong: 'vào tông môn', mon_quy: 'tông môn', len_bac_tong: 'thăng bậc tông môn', ngu_linh: 'linh thú', bi_phuong: 'bí phương', nguyen_lieu: 'nguyên liệu', thuong_the: 'chữa thương', linh_can: 'linh căn', dau_gia: 'đấu giá', phu_tran: 'phù' };
function tongGoiY(c) { return im(() => /(?:Hợp nhất là|Nếu vẫn muốn đổi thì) (.+?)(?: hợp nhất)?:/.exec(traTong(c).kl)[1]) ?? null; }
function traTongNay(c, s) {                                      // tông vừa gợi ý: ở đâu, vào thế nào, tốn gì
  const t = NGU.tong, x = dsTong(c).find(y => y.d.ten === t); if (!x) return null;
  if (/\b(tien|linh thach|ton|phi|cach|sao|the nao|dieu kien|can gi|lam gi)\b/.test(s) && !/\bo dau\b/.test(s)) { const e = KT.find(y => y.id === 'vao_tong'); return e ? { ...giaiBai(e, c), diem: 1 } : null; }
  const n = noiDi(c, x.id, x.d.ten); return tuVan(`${t} ở đâu`, [`${t}: ${cauNoi(n)}.`, canhBao(c, n)], { nhom: [{ ten: 'Bấm tên để đi tới', mon: [{ ten: t, ghi: n.day ? 'ngay chỗ ngươi đứng' : 'đi ' + namDi(n.nam), noi: { slot: n.slot, name: t } }] }], b: ['Tới nơi, bấm sơn môn rồi chọn xin vào, qua khảo nghiệm là được nhận.'], lien: ['vao_tong'] });
}
// Nhớ món và con địch vừa nói để câu sau hỏi nối được
function nhoNgu(kq, y, c0 = taoC()) {
  const k = kq.khoi[0]; if (!k) return; const ds = (k.nhom ?? []).filter?.(() => true) ?? [], a = Array.isArray(ds) ? ds.flatMap(n => n.mon ?? []) : []; const theo = a.filter(m => m.id).map(m => ({ id: m.id, v: (k.kl ?? '').indexOf(m.ten) })).map(m => ({ ...m, v: m.v < 0 ? 1e6 : m.v })).sort((p, q) => p.v - q.v).map(m => m.id);
  const dsMoi = k.loai === 'xep_hang' ? k.bang.map(m => m.id) : [...new Set(theo)], mon = y?.mon?.id ?? k.item ?? dsMoi[0], dich = y?.dich?.id ?? (k.kieu === 'enemy' ? k.dich : null);
  if (dich) { NGU.dich = dich; NGU.mon = null; } else if (mon) { NGU.mon = mon; NGU.dich = null; } if (dsMoi.length > 1 || k.loai === 'xep_hang') NGU.ds = dsMoi;
  const s = chuan(kq.cau), e = k.loai === 'bai' ? (k.ngo ? null : KT.find(x => x.id === k.id)) : null; if (y?.mon && !y.noi) NGU.y = s; else if (!y?.noi) NGU.y = '';
  if (y?.noi && k.loai !== 'bai') return; if (k.loai === 'bai' || k.loai === 'tu_van') NGU.bai = e?.id ?? k.lien?.[0]?.id ?? NGU.bai; if (e && !y?.mon && !y?.dich) NGU.mon = NGU.dich = null;   // câu mới nói chuyện khác thì thôi nhớ món cũ
  NGU.tong = /^Vào tông nào/.test(k.ten ?? '') || k.id === 'vao_tong' ? tongGoiY(c0) : y?.noi ? NGU.tong : null; NGU.thay = /^Nên thay món nào/.test(k.ten ?? '') ? k.nhom?.[0]?.mon?.[0]?.id : null;
}
// --- Gợi ý khi đang gõ, câu gần đây, câu đã ghim. Chỉ lưu trong máy. ---
const LICH = { doc: () => kho.doc('lich', []), them(q) { q = String(q).trim().slice(0, 120); if (q) kho.ghi('lich', [q, ...LICH.doc().filter(x => x.toLowerCase() !== q.toLowerCase())].slice(0, 12)); }, xoa: () => kho.ghi('lich', []), ghim: () => kho.doc('ghim', []), doiGhim(q) { const a = LICH.ghim(); kho.ghi('ghim', a.includes(q) ? a.filter(x => x !== q) : [q, ...a].slice(0, 12)); return !a.includes(q); } };
const CAU_MAU = ['nên thay món nào trước', 'nên đột phá chưa', 'bao lâu nữa đầy tu vi', 'còn đủ thọ không', 'sao ta thua hoài', 'giờ đi săn con nào vừa sức', 'trong túi có gì dùng được', 'nên bán món nào trong túi', 'luyện món nào lời nhất', 'nên học công thức nào tiếp theo', 'vào tông nào hợp với ta', 'học nghề nào hợp ta', 'nên nuôi con gì', 'nên mang phù gì theo', 'đánh trùm cần mang gì', 'nên dùng công pháp nào', 'nên dùng vũ khí nào', 'dị hỏa nào hợp ta', 'mua gì với số tiền ta đang có', 'nhân vật của ta', 'bây giờ nên làm gì'];
function goiYGo(cau, max = 7) {                                   // [{ loai, ten, phu, hoi | mon | bai }]
  const s = chuan(String(cau ?? '').slice(0, 120)); if (s.length < 2) return []; const tu = s.split(' '), cuoi = tu[tu.length - 1], ra = [], bo = new Set(), them = (d, x) => { const k = x.ten + x.loai; if (!bo.has(k)) { bo.add(k); ra.push({ d, ...x }); } };
  const diem = t => { if (t === s) return 5; if (t.startsWith(s)) return 4 - (t.length - s.length) * .02; if ((' ' + t).includes(' ' + s)) return 3 - (t.length - s.length) * .02; const w = t.split(' '); return tu.length > 1 && tu.every((x, i) => i < tu.length - 1 ? w.includes(x) : w.some(y => y.startsWith(x))) ? 2 - (w.length - tu.length) * .05 : 0; };
  for (const q of [...LICH.ghim(), ...LICH.doc()]) { const v = diem(chuan(q)); if (v) them(v + .3, { loai: 'Đã hỏi', ten: q, hoi: q }); }
  for (const q of CAU_MAU) { const v = diem(chuan(q)); if (v) them(v + .1, { loai: 'Câu hỏi', ten: q, hoi: q }); }
  for (const e of dangDung()) { const v = Math.max(...[e.ten, ...e.tu.split(';').slice(0, 12)].map((t, i) => diem(chuan(t)) - (i ? .4 : 0))); if (v > 0) them(v - .1, { loai: 'Chủ đề', ten: e.ten, bai: e.id }); }
  const T = lapTen(), c0 = taoC(); for (const [k, ds] of T.m) { let v = diem(k); if (!v) for (let n = 2; n <= Math.min(4, tu.length - 1); n++) { const d = tu.slice(-n).join(' '); if (d.length >= 5 && k.startsWith(d)) { v = 1.5 + n * .2; break; } } if (!v) continue; for (const e of gopBac(ds, c0)) if (e.loai === 'item') them(v, { loai: 'Món', ten: e.ten, mon: e.x.id }); else if (e.loai === 'enemy') them(v - .15, { loai: 'Kẻ địch', ten: e.ten, hoi: `đánh ${e.ten} được không` }); }
  if (ra.length < 3 && s.length >= 6) for (const k of T.ds) { if (Math.abs(k.length - s.length) > 2) continue; if (lech(s, k, 2) <= (s.length > 9 ? 2 : 1)) for (const e of T.m.get(k)) if (e.loai === 'item') them(.8, { loai: 'Món', ten: e.ten, mon: e.x.id }); }
  void cuoi; return ra.sort((a, b) => b.d - a.d || a.ten.length - b.ten.length).slice(0, max);
}
KHOI_DONG.push({ ten: 'Hiểu câu hỏi', chay() { Object.assign(xuat, { moHoi, cacTen, yDinh, goiYGo, LICH, NGU, danhThu, thayMon, datThu, deLay, phanTui, canViec }); } });
