// ===== Vé hỏi mèo: trả linh thạch một lần, dùng hết kiếp. Vé và nợ nằm trong save của kiếp, công tắc nằm trong máy. =====
const thuPhi = () => VE_OK && kho.doc('thu_phi', true) !== false;
let VE_OK = false, VE_LOI = '';                                  // chưa đăng ký được lệnh trả tiền thì coi như miễn phí, không khóa ai
const HAN_VE = [5, 10, 15, 30, 50, 100], LOAI_GIA = ['phap_khi', 'cong_phap', 'dan_duoc'];
const soVe = c => (c ? c.run : im(() => TT.state().run))?.modData?.[ID] ?? {};
const tronGia = n => { const b = 10 ** Math.max(0, Math.floor(Math.log10(n)) - (n >= 9500 ? 1 : 0)); return Math.max(10, Math.round(n / b) * b); };
let NHO_GIA = null;
function giaVe(cg) {                                             // 30% giá trung vị của pháp khí, công pháp, đan dược cùng cảnh giới
  const n = TT.content.items.size; if (NHO_GIA?.n !== n) {
    const m = new Map(); for (const i of TT.content.items.values()) if (LOAI_GIA.includes(i.loai) && i.canh_gioi !== undefined && i.gia > 0) (m.get(i.canh_gioi) ?? m.set(i.canh_gioi, []).get(i.canh_gioi)).push(i.gia);
    NHO_GIA = { n, m, ra: [] };
  }
  const { m, ra } = NHO_GIA;
  for (let k = ra.length; k <= cg; k++) {
    const a = (m.get(k) ?? []).sort((x, y) => x - y), h = a.length >> 1, tv = a.length >= 3 ? (a.length % 2 ? a[h] : (a[h - 1] + a[h]) / 2) : 0, truoc = ra[k - 1];
    ra.push(Math.max(truoc ?? 0, tronGia(tv ? tv * .3 : truoc ? truoc * 2.5 : 20)));   // cảnh giới cao hơn không bao giờ rẻ hơn
  }
  return ra[cg];
}
const giaChiu = cg => Math.round(giaVe(cg) * 1.2);
const hanChiu = cg => HAN_VE[cg] ?? Math.max(100, Math.round((L('kernel/realms')?.CANH_GIOI?.[cg]?.thoNguyen ?? 2000) * .05));
// { loai: 'tat' | 'chua' | 'co' | 'no' | 'khoa', no, han, con }
function trangVe(c) {
  if (!thuPhi()) return { loai: 'tat' };
  const v = soVe(c), nam = (c ? c.run : im(() => TT.state().run))?.nam ?? 0;
  if (!v.ve) return { loai: 'chua' }; if (!v.no) return { loai: 'co' };
  return { loai: nam > v.no.han ? 'khoa' : 'no', no: v.no.so, han: v.no.han, con: v.no.han - nam };
}
const duVe = c => ['tat', 'co', 'no'].includes(trangVe(c).loai);
let KQ_VE = '';                                                  // vì sao lệnh gần nhất bị từ chối
function lenhVe(ctx, { viec, gia } = {}) {                       // chạy trong lệnh chính thức của game; ném lỗi hay từ chối thì không trừ gì
  KQ_VE = ''; const run = ctx.run, nv = run?.nhanVat, v = run?.modData?.[ID] ?? {}, tu = t => { KQ_VE = t; return 'khong_tick'; };
  if (!nv || run.ketThuc) return tu('Chưa có kiếp đang chơi.');
  const cg = nv.canhGioi, tien = Number(nv.linhThach) || 0, tra = n => { nv.linhThach = tien - n; };
  const thieu = n => `Không đủ linh thạch: cần ${so(n, 0)}, ngươi có ${so(Math.floor(tien), 0)}.`;
  let moi;
  if (viec === 'mua' || viec === 'chiu') {
    if (v.ve) return tu('Kiếp này ngươi đã có vé rồi.');
    const g = viec === 'mua' ? giaVe(cg) : giaChiu(cg); if (!(g > 0)) return tu('Chưa tính được giá vé.'); if (gia !== g) return tu('Giá vé vừa đổi, xem lại rồi bấm lần nữa.');
    if (viec === 'mua') { if (tien < g) return tu(thieu(g)); tra(g); moi = { ve: { cg, gia: g, nam: run.nam } }; }
    else moi = { ve: { cg, gia: g, nam: run.nam }, no: { so: g, han: run.nam + hanChiu(cg) } };
  } else if (viec === 'tra') { if (!v.no) return tu('Ngươi không nợ gì.'); if (tien < v.no.so) return tu(thieu(v.no.so)); tra(v.no.so); moi = { ve: v.ve }; }
  else if (viec === 'nhac') { if (!v.no || v.no.nhac) return 'khong_tick'; moi = { ...v, no: { ...v.no, nhac: 1 } }; }
  else return tu('Lệnh lạ.');
  (run.modData ??= {})[ID] = moi; return 'khong_tick';
}
function goiVe(viec, gia) {                                      // trả '' nếu xong, hoặc câu nói vì sao không được
  KQ_VE = 'Game chưa nhận lệnh lúc này, thử lại sau.'; const truoc = JSON.stringify(soVe());
  try { TT.game.modAction(ID, 've', { viec, gia }); } catch (e) { ghi('vé', String(e?.stack ?? e)); return 'Chưa làm được: ' + (e?.message ?? e); }
  return KQ_VE || (JSON.stringify(soVe()) === truoc ? 'Game chưa ghi nhận, linh thạch chưa bị trừ. Thử lại sau.' : '');
}
const namHan = h => 'năm ' + so(Math.floor(h), 0);
async function bamVe(viec) {                                     // hỏi lại, ghi rõ giá và còn lại bao nhiêu, rồi mới trừ
  const c = taoC(); if (!c.nv) { im(() => MOD.ui.toast('Vào một kiếp rồi mới mua vé được.')); return false; }
  const cg = c.nv.canhGioi, tien = Math.floor(c.nv.linhThach ?? 0), no = soVe(c).no, gia = viec === 'mua' ? giaVe(cg) : viec === 'chiu' ? giaChiu(cg) : no?.so ?? 0;
  if (viec !== 'chiu' && tien < gia) { im(() => MOD.ui.toast(`Không đủ linh thạch: cần ${so(gia, 0)}, ngươi có ${so(tien, 0)}.${viec === 'mua' ? ' Có thể lấy vé trước, trả sau.' : ''}`)); return false; }
  const h = viec === 'chiu' ? { title: 'Lấy vé trước, trả sau?', text: `Nhận vé ngay, chưa trừ gì, ngươi vẫn còn ${so(tien, 0)} linh thạch. Phải trả ${so(gia, 0)} linh thạch trong ${so(hanChiu(cg), 0)} năm, tới ${namHan(c.run.nam + hanChiu(cg))}. Trả sớm lúc nào cũng được. Quá hạn thì phần của vé tạm khóa tới khi trả đủ, không thêm lãi.`, ok: 'Lấy vé' }
    : viec === 'mua' ? { title: 'Mua vé hỏi mèo?', text: `Giá ${so(gia, 0)} linh thạch. Ngươi có ${so(tien, 0)}, mua xong còn ${so(tien - gia, 0)}. Vé dùng tới hết kiếp này.`, ok: 'Mua' }
    : { title: 'Trả nợ vé hỏi mèo?', text: `Trả ${so(gia, 0)} linh thạch. Ngươi có ${so(tien, 0)}, trả xong còn ${so(tien - gia, 0)}. Trả xong thì vé dùng tới hết kiếp.`, ok: 'Trả' };
  if (!await (MOD.ui.confirm ?? TT.ui.confirm)(h)) return false;
  const loi = goiVe(viec, gia); im(() => MOD.ui.toast(loi || (viec === 'tra' ? 'Đã trả đủ. Vé dùng tới hết kiếp này.' : 'Đã có vé hỏi mèo cho kiếp này.'))); return !loi;
}
// Trước hạn một năm thì nhắc một lần. Bế quan nhảy qua cả hạn thì cũng chỉ nhắc một lần.
function nhacNo() {
  const t = trangVe(null); if (!t.no || t.con > 1 || soVe().no?.nhac) return;
  if (goiVe('nhac')) return;
  im(() => MOD.ui.toast(t.loai === 'khoa' ? `Vé hỏi mèo đã quá hạn trả ${so(t.no, 0)} linh thạch, phần của vé tạm khóa. Trả lúc nào thì mở lại lúc đó.` : `Vé hỏi mèo sắp tới hạn: còn chưa tới một năm để trả ${so(t.no, 0)} linh thạch.`));
}
