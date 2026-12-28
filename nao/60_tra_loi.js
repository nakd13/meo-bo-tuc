// ===== Tra tên trong kho game đang chạy (gồm cả thứ do mod thêm) và ghép câu trả lời =====
const LOAI_TEN = { item: 'Vật phẩm', enemy: 'Kẻ địch', npc: 'Nhân vật', the_chat: 'Thể chất', tn: 'Thuật ngữ', toc: 'Yêu tộc', noi: 'Địa điểm, sự kiện', phai: 'Phái', cg: 'Cảnh giới', bo: 'Bộ món', bi_canh: 'Bí cảnh' };
let CHI_TEN = null;
function lapTen() {
  if (CHI_TEN && CHI_TEN.n === TT.content.items.size) return CHI_TEN;
  const m = new Map(), them = (loai, x, t = x?.ten ?? x?.name) => { if (!t || typeof t !== 'string') return; const k = chuan(t); if (!k) return; (m.get(k) ?? m.set(k, []).get(k)).push({ loai, x, ten: t }); };
  const quet = (map, f) => im(() => { for (const x of map?.values?.() ?? []) f(x); });
  const C = TT.content; quet(C.items, x => them('item', x)); quet(C.enemies, x => them('enemy', x)); quet(C.npc, x => { them('npc', x); if (x.goi) them('npc', x, x.goi); }); quet(C.theChat, x => them('the_chat', x)); quet(C.thuatNgu, x => them('tn', x)); quet(C.tocYeu, x => them('toc', x)); quet(C.itemSets, x => them('bo', x)); quet(C.realmTemplates, x => them('bi_canh', x)); quet(C.encounters, x => x.dia_diem && them('noi', x)); quet(C.schools, x => them('phai', x));
  im(() => L('kernel/realms').CANH_GIOI.forEach((r, i) => them('cg', { ...r, i })));
  return CHI_TEN = { m, n: C.items.size, ds: [...m.keys()] };
}
const TU_TRA = new Set('o dau kiem mua ban la gi roi tu san danh gia cong dung tac dung cach che luyen lay tim cho nao de lam sao the nao con mon do vat ai co tot khong bao nhieu tien thong tin tra cuu xem ve o'.split(' '));
function timTen(cau) {
  const T = lapTen(), q = tach(cau), k = q.map(x => x.k); let tot = null;
  for (let d = Math.min(8, k.length); d >= 1 && !tot; d--) for (let i = 0; i + d <= k.length; i++) {
    const s = k.slice(i, i + d).join(' '); if (!T.m.has(s)) continue; const du = k.filter((_, j) => j < i || j >= i + d);
    if (d === 1 && du.some(w => !NHE.has(w) && !TU_TRA.has(w))) continue;
    // gõ có dấu thì ưu tiên tên khớp dấu
    const g = q.slice(i, i + d).map(x => x.d || x.k).join(' '), ds = T.m.get(s), khop = ds.filter(e => sach(e.ten) === g); tot = { ds: khop.length ? khop : q.slice(i, i + d).some(x => x.d) && d <= 2 ? [] : ds, d, du }; if (!tot.ds.length) tot = null; else break;
  }
  if (tot) return { ...tot, gan: false };
  const loi = k.filter(w => !TU_TRA.has(w)).join(' '); if (loi.length < 6) return null;
  let b = null; const max = loi.length >= 12 ? 3 : loi.length >= 8 ? 2 : 1;
  for (const s of T.ds) { if (Math.abs(s.length - loi.length) > max) continue; const l = lech(loi, s, max); if (l <= max && (!b || l < b.l)) b = { s, l }; }
  return b ? { ds: T.m.get(b.s), d: b.s.split(' ').length, du: [], gan: k.join(' ') !== b.s } : null;
}
// Mod hay có một món nhiều bậc trùng tên: chỉ giữ một. Ưu tiên bậc người chơi đang giữ, rồi bậc cao nhất dùng được, chưa dùng được bậc nào thì lấy bậc thấp nhất
function gopBac(ds, c = taoC()) {
  const cg = c?.nv?.canhGioi ?? 0, r = [], giu = i => im(() => c.nv.tuiDo?.[i.id] > 0 || (c.nv.kinhMach?.manh ?? []).some(m => m.item === i.id) || Object.values(c.nv.trangBi ?? {}).includes(i.id), false), hon = (a, b) => { const ga = giu(a.x), gb = giu(b.x); if (ga !== gb) return ga; const x = a.x.canh_gioi ?? 0, y = b.x.canh_gioi ?? 0; return x <= cg && y <= cg ? x > y || x === y && (a.x.pham_cap ?? 0) > (b.x.pham_cap ?? 0) : x < y; };
  for (const e of ds) { const i = e.loai === 'item' ? r.findIndex(k => k.loai === 'item' && k.ten === e.ten) : -1; if (i < 0) r.push(e); else if (hon(e, r[i])) r[i] = e; } return r;
}
const UU = ['item', 'enemy', 'npc', 'cg', 'the_chat', 'bi_canh', 'toc', 'phai', 'bo', 'noi', 'tn'];
// Bốn mục từ điển của game ghi sai hoặc đã cũ: Mèo trả câu đã kiểm
const TN_DUNG = { 'binh canh': 'Ải chặn khi thanh tu vi đã đầy. Phải mài thêm tu vi, uống đan phá ải hoặc giải đạo chướng cho ải vỡ rồi mới lên tầng kế. Chú giải trong game ghi bình cảnh làm yếu đan đột phá là câu cũ, nay chỉ Nghịch Thiên và Tuyệt Mệnh mới bị giảm.', 'ngung tre': 'Lịch luyện cạn thì tu vi vào chậm: bế quan còn một nửa, tu vi từ sự kiện và đan uống ngay còn ba phần mười. Ra ngoài đánh vài trận là hết.', 'can cot': 'Cho máu và lượng hồi máu. Không làm tu nhanh hơn, dù chú giải trong game ghi vậy.' };
const thoDung = t => { const i = im(() => L('kernel/realms').CANH_GIOI.findIndex(r => chuan(r.ten) === chuan(t)), -1); return i >= 0 ? L('kernel/realms').CANH_GIOI[i].thoNguyen : 0; };
function theThucThe(e, c) {                                      // thẻ tra cứu cho một thứ
  if (e.loai === 'item' && c?.nv) { const m = thu('Hỏi một món', () => timMon(c, e.x.id)); if (m) return { ...m, kieu: 'item', can: thu('Cần cho việc gì', () => canViec(c, e.x), []) }; }
  const x = e.x, d = [], tu = coMod(MOD_VG) && String(x.id ?? '').includes(MOD_VG) ? ' · do mod Vạn Giới thêm' : ''; let phu = LOAI_TEN[e.loai] + tu, chu = e.loai === 'tn' && TN_DUNG[chuan(e.ten)] || (x.mo_ta ?? x.nghia ?? x.tinh ?? ''); if (e.loai === 'tn' && thoDung(e.ten) > 0) chu = String(chu).replace(/Thọ chừng [^.]*\./, `Thọ ${so(thoDung(e.ten), 0)} năm.`);
  if (e.loai === 'item') {
    phu = [(L('kernel/labels')?.TEN_LOAI_ITEM?.[x.loai] ?? x.loai), tenPham(x.pham_cap), x.canh_gioi !== undefined ? tenCG(x.canh_gioi) : ''].filter(Boolean).join(' · ') + tu;
    for (const [k, t] of Object.entries(TIEU)) { if (['pham', 'gia', 're', 'uy'].includes(k)) continue; if (k === 'linh_luc' && !['cong_phap', 'phap_khi'].includes(x.loai)) continue; const v = im(() => t.tinh(x, Math.max(x.canh_gioi ?? 0, 2), 0), 0); if (v > 0) d.push([t.ten, t.viet(v, x)]); }
    if (x.chieu) d.push(['Chiêu', `${x.chieu.ten}: uy ${so(x.chieu.uy)}, tốn ${so(x.chieu.phi)} linh lực, hồi ${so(x.chieu.hoi)} lượt`]);
    if (x.gia) d.push(['Giá gốc', so(x.gia) + ' linh thạch']);
    const ct = congThuc(x.id); if (ct) d.push(['Cách chế', ct]);
    if (x.day) { const p = im(() => TT.content.donPhuong.get(x.day)); if (p) d.push(['Dạy chế', ten(p.ra)]); }
    const n = c?.ctx ? nguonMon(c, x.id) : null; if (n) d.push(['Kiếm ở đâu', n.join(' ')]);
    if (c?.nv && (x.canh_gioi ?? 0) > c.nv.canhGioi) d.push(['Lưu ý', `Cần ${tenCG(x.canh_gioi)}, ngươi chưa dùng được.`]); else if (c?.nv?.tuiDo?.[x.id]) d.push(['Trong túi', `Ngươi có ${c.nv.tuiDo[x.id]}`]);
  } else if (e.loai === 'enemy') {
    phu = ['Kẻ địch', tenCG(x.canh_gioi ?? 0, x.tieu_canh_gioi), (x.he ?? []).map(tenHe).join(', ')].filter(Boolean).join(' · ') + tu;
    const khac = { kim: 'hoa', moc: 'kim', thuy: 'tho', hoa: 'thuy', tho: 'moc', loi: 'kim', phong: 'kim', bang: 'tho', am: 'tho' }[x.he?.[0]]; if (khac) d.push(['Khắc bằng', `chiêu hệ ${tenHe(khac)}`]);
    const r = (x.roi ?? []).map(y => monId(gon(y.add_item) ?? gon(y.id) ?? gon(y.item))?.ten).filter(Boolean); if (r.length) d.push(['Có thể rơi', [...new Set(r)].slice(0, 8).join(', ')]);
    const h = c?.ctx ? goi('world/lookup', 'enemyHabitat', c.ctx, x.id) : null; if (h?.text) d.push(['Ở đâu', heLo() ? h.text : boNoi(h.text, h.place?.name)]); if (x.ngu_linh) d.push(['Thu phục', 'được, bằng món ngự linh hợp loài']);
    if (c?.nv) { const l = (x.canh_gioi ?? 0) - c.nv.canhGioi; d.push(['So với ngươi', l >= 2 ? 'hơn từ hai cảnh giới: đừng đánh' : l === 1 ? 'hơn một cảnh giới: rất nguy hiểm' : l === 0 ? 'ngang cảnh giới' : 'thấp hơn ngươi']); }
  } else if (e.loai === 'npc') { const cg = Array.isArray(x.canh_gioi) ? x.canh_gioi[0] : x.canh_gioi; phu = ['Nhân vật', x.goi && x.goi !== e.ten ? x.goi : '', cg !== undefined ? tenCG(cg) : ''].filter(Boolean).join(' · ') + tu; }
  else if (e.loai === 'cg') { d.push(['Thọ tối đa', so(x.thoNguyen, 0) + ' năm'], ['Tu vi mỗi tầng', so(x.tuViMoiTieu, 0) + ' trở lên'], ['Tốc độ đi', '×' + so(x.tocDoDiLai)]); if (x.tiLeDotPha) d.push(['Tỉ lệ gốc để lên', pt(x.tiLeDotPha)]); chu ||= `Cảnh giới thứ ${x.i + 1} trong game đang chạy.`; }
  else if (e.loai === 'bi_canh') chu ||= x.text ?? x.gioi_thieu ?? 'Bí cảnh.';
  else if (e.loai === 'noi') { chu = String(x.text ?? '').replace(/\{[^}]*\}/g, '…').trim().slice(0, 260); const k = (x.ke_hang ?? []).map(h => L('kernel/labels')?.TEN_LOAI_ITEM?.[h.loai] ?? h.loai); if (k.length) d.push(['Bán', [...new Set(k)].join(', ')]); }
  return { loai: 'the', ten: e.ten, phu, chu: typeof chu === 'string' ? chu.trim() : '', dong: d, item: e.loai === 'item' ? x.id : null, dich: e.loai === 'enemy' ? x.id : null, kieu: e.loai };
}
const giaiBai = (e, c) => { const chuoi = f => { const v = typeof f === 'function' ? im(() => f(c), '') : f; return Array.isArray(v) ? v.filter(Boolean).map(x => dien(x, c)) : v ? [dien(v, c)] : []; };
  return { loai: 'bai', id: e.id, ten: e.ten, nhom: e.nhom, kl: chuoi(e.kl).join(' '), tt: c.nv && e.tt ? chuoi(e.tt) : [], bang: e.bang ? im(() => e.bang(c), []) : [], b: (e.b ?? []).map(x => dien(x, c)), vi: chuoi(e.vi).join(' '), lien: (e.lien ?? []).map(i => KT.find(x => x.id === i)).filter(x => x && (!x.khi || coMod(x.khi)) && (!x.neu || im(x.neu, false))).map(x => ({ id: x.id, ten: x.ten })), nghe: e.nghe }; };
const HOI_GIO = /\b(bay gio|gio|luc nay|hien tai|tiep theo|tiep|ke tiep)\b.*\b(lam gi|nen lam|lam j|di dau)\b|\b(lam gi|nen lam gi)\b.*\b(bay gio|luc nay|tiep|gio|tiep theo)\b|^(nen )?lam gi (day|bay gio|tiep)$/;
const CAN_NHAN_VAT = /\b(nen (thay|dung|xai|mua|hoc|ban|mang|nuoi|lay|luyen|che|vao|dot pha|lap)|hop (voi )?(ta|minh)|cua (ta|minh)|sao ta|ta dang|trong tui|du tho|bao lau nua|bay gio|vua suc|voi ta|cai nao hon|lay do gi)\b/;   // chưa có nhân vật thì không tính được
const NGUONG = .29, CHAC = .42;
function traLoi(cau, c = taoC(), { nho = false } = {}) {         // nho: nhớ câu này để câu sau hỏi nối được
  cau = String(cau ?? '').slice(0, 240);                          // dán nhầm cả đoạn văn thì chỉ đọc phần đầu, khỏi treo trang
  const s = chuan(cau), y = s && !HOI_GIO.test(s) ? thu('Hiểu câu hỏi', () => yDinh(cau, c, nho)) : null; let kq;
  if (!y?.khoi && !c?.nv && CAN_NHAN_VAT.test(s)) { const cd = thu('Tìm chủ đề', () => timChuDe(cau, dangDung()), []) ?? []; return { cau, khoi: [tuVan('Câu này cần có nhân vật', 'Vào một kiếp rồi hỏi lại. Lúc đó mèo đọc cảnh giới, linh căn, túi đồ của ngươi để trả lời đúng cho ngươi.', { hoi: [] })], goiY: cd.slice(0, 3).map(x => ({ id: x.id, ten: x.e.ten })), biet: true }; }
  if (y?.khoi) { const cd = thu('Tìm chủ đề', () => timChuDe(cau, dangDung()), []) ?? [], lien = new Set((y.khoi.lien ?? []).map(x => x.id)); kq = { cau, noi: !!y.noi, khoi: [y.khoi], goiY: cd.filter(x => !lien.has(x.id)).slice(0, 3).map(x => ({ id: x.id, ten: x.e.ten })), biet: true }; }
  else kq = traLoiGoc(cau, c);
  if (nho) im(() => nhoNgu(kq, y)); return kq;
}
function traLoiGoc(cau, c) {
  const s = chuan(cau), kq = { cau, khoi: [], goiY: [], biet: true }; if (!s) return kq;
  if (HOI_GIO.test(s)) { const v = bayGio(c); if (v.length) kq.khoi.push({ loai: 'bay_gio', viec: v }); }
  const y = thu('Xếp hạng món', () => hieuXepHang(cau)), xh = y && thu('Xếp hạng món', () => traLoiXepHang(y, c)); if (xh) kq.khoi.push({ loai: 'xep_hang', ...xh });
  const cd = thu('Tìm chủ đề', () => timChuDe(cau, dangDung()), []) ?? [], th = thu('Tra tên trong game', () => timTen(cau));
  if (th?.gan && /\b(con gi|la ai)\b/.test(s)) th.ds = th.ds.filter(e => e.loai !== 'item');
  const the = !th || xh ? [] : gopBac(th.ds, c).sort((a, b) => UU.indexOf(a.loai) - UU.indexOf(b.loai)).slice(0, 3).map(e => ({ ...theThucThe(e, c), gan: th.gan }));
  const chinh = cd[0], du = th?.du.filter(w => !NHE.has(w) && !TU_TRA.has(w)).length ?? 9, chiTen = the.length && the[0].kieu !== 'tn' && (du === 0 || (th.d >= 3 && du <= 1)) && !(cd[0]?.diem > .75 && th.d < 3 && !(the[0].kieu === 'cg' && du === 0)), laAi = !the.length && /\b(la ai|la con gi)$/.test(s) && !(chinh?.diem > .7);
  if (chiTen) kq.khoi.push(...the);
  if (chinh && chinh.diem >= NGUONG && !laAi && !(chiTen && the[0].kieu === 'item' && !the[0].gan) && !(kq.khoi[0]?.loai === 'bay_gio' && chinh.diem < .8) && !(chiTen && chinh.diem < .5) && !(xh && chinh.diem < .5)) { kq.khoi.push({ ...giaiBai(chinh.e, c), diem: chinh.diem, ngo: chinh.diem < CHAC }); }
  if (!chiTen && the.length && (!kq.khoi.length || th.d >= 2 && !kq.khoi.some(k => k.loai === 'xep_hang'))) { const tb = kq.khoi.find(k => k.loai === 'bai'), tt = tb ? chuan(tb.ten) : '';   // tên trùng một khúc của chính bài đang trả lời ("kiếm linh" trong "kiếm linh thạch") thì không phải người chơi hỏi về nó
    kq.khoi.push(...the.filter(x => !tt || x.kieu === 'tn' || !x.ten || !tt.includes(chuan(x.ten))).slice(0, 2)); }
  kq.goiY = cd.filter(x => !kq.khoi.some(k => k.id === x.id)).slice(0, 4).map(x => ({ id: x.id, ten: x.e.ten }));
  kq.biet = kq.khoi.length > 0; return kq;
}
// Câu chưa biết: giữ trong máy, tối đa 200 câu, để người chơi chép gửi đi
const chuaBiet = { doc: () => kho.doc('chua_biet', []), them(q) { const d = chuaBiet.doc().filter(x => x.q !== q); d.unshift({ q, ngay: new Date().toISOString().slice(0, 10), pb: TT?.gameVersion ?? '' }); kho.ghi('chua_biet', d.slice(0, 200)); }, xoa: () => kho.ghi('chua_biet', []) };
