// ===== Cửa ra: đổi câu trả lời sang đúng kiểu thẻ của tab Hỏi Bot, và đưa dữ liệu cho hai tab Học nghề, Cẩm nang =====
// Thẻ của tab Hỏi Bot: { tieu, phu, dong: [{ t, dam, mon, ten, noi }], goi: [{ hoi, ma }], mon: [id] }
const xung = t => String(t ?? '').replace(/Ngươi/g, 'Đạo hữu').replace(/ngươi/g, 'đạo hữu');   // xưng hô theo phần nền
const sachChu = t => xung(t).replace(/\s+/g, ' ').trim();
const maBai = x => ({ hoi: x.ten, ma: { loai: 'mb', bai: x.id } });
const DONG = t => ({ t: sachChu(t) }), DAM = t => ({ t: sachChu(t), dam: 1 });
const soThuTu = a => a.map((x, i) => ({ t: `${i + 1}. ${sachChu(x)}` }));
const bangDong = b => (b?.length > 1 ? b.slice(1).map(r => DONG('• ' + r[0] + ': ' + r.slice(1).map((v, i) => (r.length > 2 && b[0][i + 1] ? String(b[0][i + 1]).toLowerCase() + ' ' : '') + v).join(', '))) : []);
function theMon(x) {
  const duoc = x.chuaNV ? '' : x.voIch && x.dungNgay ? 'dùng được nhưng vô ích' : x.dungNgay ? 'dùng được ngay' : 'chưa dùng được';
  return [{ t: `${x.hang}. ${x.ten}: ${sachChu(x.so)}`, mon: x.id, ten: x.ten }, DONG('   ' + [x.pham, 'cần ' + x.cg, duoc, x.ta ? 'đồ tà, dễ bị lộ' : '', x.hon].filter(Boolean).join(' · ')), x.nguon ? DONG('Lấy ở: ' + x.nguon.join(' ')) : null].filter(Boolean);
}
function doiThe(k) {
  const the = { tieu: k.ten ?? '', phu: '', dong: [], goi: [], mon: [] }, d = the.dong, them = (...a) => d.push(...a.flat(3).filter(x => x && x.t));
  if (k.gan1?.length) the.phu = `Không có tên đúng như đạo hữu gõ. Mèo đoán đạo hữu hỏi về ${lietKe(k.gan1)}.`; else if (k.gan) the.phu = 'Không có tên đúng như đạo hữu gõ, đây là tên gần giống nhất.';
  if (k.loai === 'xep_hang') {
    the.tieu = `Xếp hạng ${k.y.tenNhom} theo ${k.cot.toLowerCase()}`; them(DAM(k.kl1), DONG(k.kl2), k.bang.map(theMon));
    if (k.them.length) them(DAM('Mạnh hơn nhưng để về sau'), k.them.map(theMon)); them(k.ghiChu.map(DONG));
    if (k.nenMon) the.goi.push({ hoi: 'Cách lấy ' + k.nenMon.ten, ma: { loai: 'mb', mon: k.nenMon.id } });
  } else if (k.loai === 'bay_gio') {
    the.tieu = 'Bây giờ nên làm gì'; const N = { 1: 'Làm trước', 2: 'Nên làm', 3: 'Khi rảnh' };
    for (const m of [1, 2, 3]) { const a = k.viec.filter(x => x.muc === m); if (a.length) them(DAM(N[m]), a.map(x => DONG('• ' + x.viec + (x.vi ? ' ' + x.vi : '')))); }
    for (const x of k.viec) { const e = x.bai && KT.find(y => y.id === x.bai); if (e && !the.goi.some(g => g.ma.bai === e.id)) the.goi.push(maBai(e)); }
  } else if (k.loai === 'mon') {
    const P = {
      la: () => [DAM('Món này là gì, có hợp ngươi không'), k.la.map(DONG)],
      lay: () => [DAM('Cách nên làm'), DONG(k.mo), soThuTu(k.buoc), (k.noi ?? []).map(n => ({ t: `${n.ten} (${namDi(n.nam)})`, noi: { slot: n.slot, name: n.ten } }))],
      dung: () => [DAM('Có rồi thì dùng thế nào'), (k.dung.length ? k.dung : ['Cứ để trong túi. Lúc luyện chế game tự lấy ra dùng.']).map(DONG)],
      can: () => (k.can?.length ? [DAM('Cần cho việc gì'), k.can.map(x => DONG('• ' + x))] : []),
    };
    for (const n of k.dau === 'dung' ? ['dung', 'can', 'la', 'lay'] : k.dau === 'lay' ? ['lay', 'la', 'dung', 'can'] : ['la', 'lay', 'dung', 'can']) them(P[n]().flat());
    the.mon = [k.item];
  } else if (k.loai === 'tu_van') {
    them(DAM(k.kl), k.viec.map(x => DONG((x.xong === true ? '✓ ' : x.xong === false ? '✗ ' : '• ') + x.ten + (x.ghi ? '. ' + hoaDau(x.ghi) : ''))));
    for (const n of k.nhom) them(DAM(n.ten), n.mon.map(m => ({ t: '• ' + m.ten + (m.ghi ? ': ' + sachChu(m.ghi) : ''), ...(m.id ? { mon: m.id, ten: m.ten } : m.noi ? { noi: m.noi } : {}), ...(m.luoi ? { luoi: m.luoi } : {}) })));
    them(bangDong(k.bang), soThuTu(k.b), k.ghi.map(DONG)); the.goi.push(...k.hoi.map(q => ({ hoi: q })), ...k.lien.map(maBai));
  } else if (k.loai === 'the') {
    the.phu ||= sachChu(k.phu); them(DONG(k.chu), k.dong.map(([a, b]) => DONG(`${a}: ${b}`))); if (k.item) the.mon = [k.item];
  } else {
    if (k.ngo) the.phu = 'Có lẽ đạo hữu muốn hỏi chủ đề này.';
    them(DAM(k.kl), k.tt.map(x => DONG('▸ ' + x)), bangDong(k.bang), soThuTu(k.b)); if (k.vi) them(DAM('Vì sao'), DONG(k.vi)); the.goi.push(...k.lien.map(maBai));
  }
  the.tieu = xung(the.tieu); return the;
}
// "Hỏa gì hợp với tôi", "nên dùng hỏa nào": chữ hỏa đứng một mình là hỏi dị hỏa (không đụng "hệ hỏa nào", "địa tâm hỏa")
const goiLua = cau => { const s = sach(cau), m = /^(?:(?:tôi|ta|mình|em|toi|minh)\s)?(?:(?:nên|thì|nen|thi)\s)?(?:(?:dùng|chọn|đeo|nuôi|luyện hóa|kiếm|lấy|dung|chon|deo|nuoi|luyen hoa|kiem|lay)\s)?(?:(?:loại|ngọn|loai|ngon)\s)?(hỏa|hoa)\s(gì|nào|gi|nao)(?=\s|$)/.exec(s); if (!m || m[1] === 'hoa' && !/(^|\s)(hợp|hop)(\s|$)/.test(s)) return cau; const i = m[0].length - m[1].length - m[2].length - 1; return (s.slice(0, i) + 'dị ' + s.slice(i)).replace('dị hoa', 'dị hỏa'); };
// "Linh thú nào hợp với tôi" cùng nghĩa với "nên nuôi linh thú nào": đổi về cách hỏi mà bộ chọn món đã hiểu, và không dính sang món vừa hỏi trước đó
const goiHop = cau => { const m = /^(.+?) (?:nào|gì|nao|gi)(?: (?:thì|là|thi|la))? (?:hợp|hop)(?: (?:nhất|nhat))?(?: (?:với|voi))? (?:tôi|toi|ta|mình|minh|em|tớ|tui)(?: (?:nhất|nhat|vậy|thế|nhỉ|ạ|bây giờ|lúc này))?$/.exec(sach(cau)), x = m?.[1]; if (!x || /^(?:món|cái|con|đồ|mon|cai|do|tông|tông môn|tong|tong mon|môn phái|nghề|nghe)$/.test(x)) return cau; return /linh thú|linh thu|trứng|^thú/.test(x) ? 'nên nuôi linh thú nào' : `nên dùng ${x.replace(/^(?:chiêu thức|chiêu|chieu)$/, 'đấu pháp').replace(/^kiếm$/, 'phi kiếm')} nào`; };
// Hỏi não: trả null khi không chắc, để phần nền trả lời. nho: nhớ câu này cho câu nối "nó mua ở đâu"
function hoiNao(cau, { nho = true } = {}) {
  const rieng = thu('Hỏi riêng', () => hoiRieng(cau), null); if (rieng && nho) { moHoi(); const m = rieng.monNho ?? rieng.nhom[0]?.mon[0]?.id; if (m) { NGU.mon = m; NGU.dich = null; } }
  const k = rieng ? { khoi: [rieng], goiY: [] } : thu('Hỏi não', () => traLoi(goiHop(goiLua(cau)), undefined, { nho }), null); if (!k?.khoi?.length) return null;
  const d = k.khoi[0], the = k.khoi.map(doiThe).filter(x => x.dong.length); if (!the.length) return null;
  const co = new Set(the.flatMap(t => t.goi.map(g => g.hoi))); the[the.length - 1].goi.push(...k.goiY.filter(x => !co.has(x.ten)).map(maBai));
  return { the, loai: d.loai, uuTien: !!d.uuTien, noiTiep: !!k.noi, diem: d.diem ?? 1, ngo: !!d.ngo, gan: !!(d.gan || d.gan1?.length) };
}
function hoiMaNao(ma) {
  const c = taoC(); if (ma.mon) { const i = TT.content.items.get(ma.mon), k = i && thu('Hỏi một món', () => monBlock(c, i)); if (!k) return null; moHoi(); NGU.mon = ma.mon; return { the: [doiThe(k)] }; }
  if (ma.bai) { const e = KT.find(x => x.id === ma.bai); if (e) { moHoi(); NGU.bai = e.id; } return e ? { the: [doiThe(giaiBai(e, c))] } : null; } return null;
}
const camNang = () => { const N = new Map(); for (const e of dangDung()) (N.get(e.nhom) ?? N.set(e.nhom, []).get(e.nhom)).push({ id: e.id, ten: e.ten }); return [...N]; };
const timCam = q => (sachChu(q) ? (thu('Tìm chủ đề', () => timChuDe(q, dangDung()), []) ?? []).slice(0, 6).map(x => ({ id: x.id, ten: x.e.ten })) : []);
function ngheCua(n) {
  const c = taoC(), D = dsNghe(), id = D.includes(n) ? n : D.find(x => c.nv?.nghe?.[x]) ?? D[0], x = thu('Học nghề', () => hocNghe(c, id));
  const chu = v => (typeof v === 'string' ? xung(dien(v, c)) : '');
  if (x) { x.ke = x.ke.map(xung); x.loi = x.loi.map(xung); if (Array.isArray(x.chan)) x.chan = x.chan.map(xung); }
  return { id, ds: D.map(k => ({ id: k, ten: tenNghe(k), co: !!c.nv?.nghe?.[k] })), nv: !!c.nv, x, kl: chu(x?.bai?.kl), vi: chu(x?.bai?.vi), buoc: (x?.bai?.b ?? []).map(y => xung(dien(y, c))), cacBuoc: CAC_BUOC, so, pt, tenPham, tenCS };
}
const xuat = { nguoiHoi, PB, KT, TT: () => TT, TINH_TRANG, LOI_DOC, timChuDe, hieuXepHang, xepHang, traLoiXepHang, traLoi, taoC, bayGio, hocNghe, timMon, cachLay, noiRa, lapLo, giaVe, giaChiu, hanChiu, trangVe, soVe, duVe, soiViec, moHoi, cacTen, yDinh, goiYGo, LICH, NGU, danhThu, thayMon, datThu, deLay, phanTui, canViec, doiThe, hoiNao, hoiMaNao, tbXep, tbChon, tbMa, tbLapMuc, tbLapDan, tbQuen: () => { TB_MUC = null; TB_DO = null; }, tbXong: () => !!TB_MUC };
return {
  // Chỉ nhận tt, mod; không đăng ký bảng, phím, nút, vé hay tự cập nhật nào: những thứ đó phần nền lo.
  noi(tt, mod, heLoTu) { TT = tt; MOD = mod; setTimeout(() => im(tbLapDan), 6000); if (heLoTu) HE_LO = heLoTu; if (im(() => localStorage.getItem('mod:' + ID + ':thu') === '1', false)) window.__mbt = xuat; },
  hoi: hoiNao, nho: nhoThe, hoiMa: hoiMaNao, trung: (cau, t) => { const w = new Set(chuan(t).split(' ')); return new Set(chuan(cau).split(' ').filter(x => !NHE.has(x) && w.has(x))).size; }, chon: (cau, r, n) => thu('Xếp hạng chung', () => tbChon(cau, r, n), null), camNang, timBai: timCam, nghe: ngheCua, soBai: () => dangDung().length, aiCon: nv => aiCon(nv), boss: h => dsBoss(taoC(), h), bossMuc: b => mucBoss(taoC(), b), bossVao: vaoBoss, bossNoi: s => noiDi(taoC(), s), namLL: () => namLL(taoC()), nghia: v => TN_DUNG[chuan(v.ten)] ?? v.nghia, hong: () => TINH_TRANG.filter(x => !x.ok).map(x => x.ten + ': ' + x.loi),
};
})(); } catch (e) { MB_LOI = e; }
