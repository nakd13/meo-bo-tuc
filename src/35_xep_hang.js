// ===== "Món X nhất": xếp hạng tính thẳng từ kho vật phẩm của game lúc hỏi =====
const RX = (r) => i => r.test(i.ten ?? '');
const NHOM = [ // [mã, tên hiện, cách nói thường (không dấu), lọc, tiêu chí mặc định, ô đang đeo]
  ['giay', 'giày', 'doi giay|giay|giầy|hai|doi hai|dep|doi dep|ngoa|ung|boot|giay dep', i => i.loai === 'phuong_tien' && /Ngoa|Hài|Lý$|Ủng/.test(i.ten), 'di_lai', 'di_lai'],
  ['canh', 'cánh bay', 'canh bay|doi canh|canh|si', i => i.loai === 'phuong_tien' && /Sí$|Dực$|Cánh/.test(i.ten), 'di_lai', 'di_lai'],
  ['thuyen', 'thuyền', 'phi chu|linh chu|thuyen bay|phi thuyen|thuyen|tau|chu', i => i.loai === 'phuong_tien' && /Chu$|Thuyền|Chu /.test(i.ten), 'di_lai', 'di_lai'],
  ['xe', 'đồ đi đường', 'phuong tien|do di duong|do di lai|mon di duong|do di chuyen|xe|vat cuoi|thu cuoi|toa ky|do bay|do de bay', i => i.loai === 'phuong_tien', 'di_lai', 'di_lai'],
  ['kiem', 'kiếm', 'phi kiem|thanh kiem|cay kiem|kiem', i => i.loai === 'phap_khi' && i.vu_khi === 'kiem', 'uy'],
  ['dao', 'đao', 'thanh dao|cay dao|dao', i => i.loai === 'phap_khi' && i.vu_khi === 'dao', 'uy'],
  ['cung', 'cung', 'cung ten|cay cung|cung|no', i => i.loai === 'phap_khi' && /Cung$|Nỏ/.test(i.ten), 'uy'],
  ['cham', 'châm', 'phi cham|cham|kim cham', i => i.loai === 'phap_khi' && /Châm$/.test(i.ten), 'uy'],
  ['thuong', 'thương', 'cay thuong|ngon thuong|truong thuong|giao mac|mau thuong', i => i.loai === 'phap_khi' && /(Thương|Mâu|Kích)$/.test(i.ten), 'uy'],
  ['bua', 'chùy', 'chuy|bua ta|cay bua|dai chuy', i => i.loai === 'phap_khi' && /(Chùy|Phủ)$/.test(i.ten), 'uy'],
  ['am_khi', 'ám khí', 'am khi|phi tieu|do nem', i => i.loai === 'phap_khi' && i.vu_khi === 'am_khi', 'uy'],
  ['trong_binh', 'trọng binh', 'trong binh|vu khi nang|binh khi nang', i => i.loai === 'phap_khi' && i.vu_khi === 'trong_binh', 'uy'],
  ['vu_khi', 'vũ khí', 'vu khi|binh khi|do danh', i => i.loai === 'phap_khi' && !!i.vu_khi, 'uy'],
  ['khien', 'khiên', 'khien|thuan|la chan', i => i.loai === 'phap_khi' && /Thuẫn$|Khiên|Thuẫn /.test(i.ten) && !/Phá Thuẫn/.test(i.ten), 'ho_the'],
  ['giap', 'áo giáp', 'ao giap|bo giap|giap|ao choang|phap y|phap bao|dao bao|ao', i => i.loai === 'phap_khi' && /(Giáp|Bào|Y)$/.test(i.ten), 'ho_the'],
  ['tui', 'túi trữ vật', 'tui tru vat|nhan tru vat|tui do|nhan chua do|tru vat|nhan khong gian|balo|ba lo|tui|nhan', i => i.loai === 'tru_vat', 'tru_vat', 'tru_vat'],
  ['lo', 'lò luyện đan', 'lo luyen dan|dan lo|lo dan|lo', i => i.dung_cu === 'luyen_dan', 'pham', 'luyen_dan'],
  ['dinh', 'đỉnh luyện bảo', 'dinh luyen bao|khi lo|lo ren|dinh', i => i.dung_cu === 'luyen_bao', 'pham', 'luyen_bao'],
  ['phu_but', 'phù bút', 'phu but|but ve phu|but ve bua|but phu', i => i.dung_cu === 'che_phu', 'pham', 'che_phu'],
  ['tran_but', 'trận bút', 'tran but|but khac tran|but tran', i => i.dung_cu === 'tran_phap', 'pham', 'tran_phap'],
  ['dung_cu', 'dụng cụ nghề', 'dung cu nghe|dung cu', i => i.loai === 'dung_cu', 'pham'],
  ['dau_phap', 'đấu pháp', 'dau phap|vo cong|chieu thuc|phap thuat', i => i.loai === 'cong_phap' && !!i.chieu, 'uy'],
  ['tam_phap', 'tâm pháp', 'tam phap|noi cong', i => i.loai === 'cong_phap' && !!i.linh_luc, 'toc_do'],
  ['cong_phap', 'công pháp', 'cong phap|bi kip|sach tu luyen|bi tich', i => i.loai === 'cong_phap', 'toc_do'],
  ['tran_ban', 'trận bàn', 'tran ban|tran phap|bo tran', i => i.loai === 'tran_ban', 'pham'],
  ['phu', 'phù', 'phu luc|phu chu|la phu|to phu|la bua|bua chu|bua|phu', i => i.loai === 'phu_luc', 'uy'],
  ['thuoc', 'đan và linh dược', 'thuoc|do uong|do an', i => i.loai === 'dan_duoc' || i.loai === 'linh_duoc', 'pham'],
  ['dan', 'đan dược', 'dan duoc|vien dan|linh dan|dan', i => i.loai === 'dan_duoc', 'pham'],
  ['linh_duoc', 'linh dược', 'linh duoc|linh thao|duoc lieu|thao duoc|cay thuoc', i => i.loai === 'linh_duoc', 'pham'],
  ['di_hoa', 'dị hỏa', 'di hoa|ngon lua|lua la', i => i.loai === 'di_hoa', 'pham', 'di_hoa'],
  ['trung', 'trứng linh thú', 'trung linh thu|trung thu|trung|linh thu|thu nuoi|ngu linh|sung vat', i => i.loai === 'trung_thu', 'pham'],
  ['yeu_tai', 'yêu tài', 'yeu tai|nguyen lieu yeu thu', i => i.loai === 'yeu_tai', 'gia'],
  ['nguyen_lieu', 'nguyên liệu', 'nguyen lieu|khoang|quang', i => i.loai === 'nguyen_lieu', 'gia'],
  ['bao_vat', 'pháp khí', 'phap khi|phap bao|bao vat|trang bi', i => i.loai === 'phap_khi', 'uy'],
];
const doi = (i, k) => (i.dung ?? []).reduce((a, d) => a + (typeof d[k] === 'number' ? d[k] : 0), 0);
const heVo = i => (i.he?.[0] ?? 'vo_sac') === 'vo_sac';
const heSoPham = (i, cg) => goi('character/pham', 'gradeMult', i, cg) ?? 1;
const biDong = k => ({ tinh: (i, cg) => (i.bi_dong?.[k] ?? 0) * heSoPham(i, cg), viet: v => '+' + pt(v) });
// Sức chiêu đúng cách game tính: uy × hệ số phẩm × pháp lực gốc (có trần theo phẩm). Đồ vượt cảnh giới thì tính ở cảnh giới của nó.
function uyLuc(i, cg, tieu) {
  if (i.loai === 'phu_luc') { const u = i.tran?.chieu?.uy; if (!u) return 0; return u * heSoPham(i, cg) * Math.min(1, tranPham(i) / phapLuc(cg, tieu)); }
  const u = i.chieu?.uy; if (!u) return 0;
  const the = (i.tag ?? []).some(t => (hang('cultivation.VO_SAC_UY_EXCLUDED_TAGS') ?? ['the', 'ma']).includes(t));
  return u * heSoPham(i, cg) * Math.min(1, tranPham(i) / phapLuc(cg, tieu)) * (goi('balance/cultivation', 'effectUyRefund', i.chieu) ?? 1) * (heVo(i) && !the ? hang('cultivation.VO_SAC_UY_HE_SO', 1) : 1);
}
const phapLuc = (cg, t) => goi('balance/combat', 'spellPower', cg, t ?? 0) ?? 1;
const tranPham = i => goi('character/pham', 'skillCap', i) ?? Infinity;
const TIEU = { // mã: tên cột, cách nói, cách tính, cách viết, loại hợp, tăng/giảm
  di_lai: { ten: 'Tốc độ đi', nhat: 'nhanh nhất', noi: 'chay nhanh|di nhanh|bay nhanh|di le|di mau|chay mau|chay le|bay le|bay mau|di chuyen nhanh|di duong nhanh|di lai nhanh|toc do di|toc do chay|toc do bay|nhanh|le|mau le|toc do', tinh: i => i.di_lai ?? 0, viet: v => '×' + so(v), hop: ['xe'] },
  toc_do: { ten: 'Tốc độ tu luyện', nhat: 'giúp tu nhanh nhất', noi: 'tu luyen nhanh|tu nhanh|tu le|tu luyen le|tu mau|toc do tu luyen|toc do tu|tang tu vi|nhieu tu vi|len cap nhanh|tu luyen', ...biDong('toc_do'), hop: ['cong_phap'] },
  tu_dan: { ten: 'Tốc độ tu khi uống', nhat: 'giúp bế quan nhanh nhất', tinh: i => i.tu_luyen?.toc_do ?? 0, viet: (v, i) => `+${pt(v)} trong ${so(i.tu_luyen.nam)} năm`, hop: ['dan'] },
  linh_luc: { ten: 'Linh lực mỗi lượt', nhat: 'cho nhiều linh lực nhất', noi: 'linh luc|hoi linh luc|noi luc', tinh: (i, cg) => (i.linh_luc ?? 0) * heSoPham(i, cg) * (heVo(i) ? hang('cultivation.VO_SAC_LINH_LUC_HE_SO', 1) : 1), viet: v => '+' + so(v), hop: ['cong_phap'] },
  linh_luc_dan: { ten: 'Hồi linh lực', nhat: 'hồi nhiều linh lực nhất', tinh: i => i.tran?.linh_luc ?? 0, viet: v => 'hồi ' + so(v), hop: ['dan'] },
  uy: { ten: 'Sức chiêu', nhat: 'mạnh nhất', noi: 'sat thuong|danh dau|ba dao|ba|khung|danh manh|ban manh|chem dau|uy luc|suc manh|dau nhat|manh|dau|bao phat|chem', tinh: uyLuc, viet: v => so(v * 100, 0) + '%', hop: ['vu_khi', 'dau_phap'] },
  khi_huyet: { ten: 'Khí huyết', nhat: 'tăng nhiều máu nhất', noi: 'khi huyet|tang mau|nhieu mau|cong mau|trau|mau', ...biDong('khi_huyet'), hop: ['do_deo'] },
  hoi_mau: { ten: 'Hồi khí huyết trong trận', nhat: 'hồi nhiều máu nhất', noi: 'hoi mau|bom mau|hoi khi huyet|hoi phuc|cuu mang', tinh: i => i.tran?.khi_huyet ?? 0, viet: v => 'hồi ' + pt(v), hop: ['dan'] },
  chua: { ten: 'Chữa thương thế', nhat: 'chữa thương tốt nhất', noi: 'chua thuong|tri thuong|chua lanh|chua vet thuong|tri lieu', tinh: i => doi(i, 'heal'), viet: v => `chữa ${so(v)} bậc`, hop: ['dan'] },
  ho_the: { ten: 'Hộ thể', nhat: 'thủ tốt nhất', noi: 'ho the|phong thu|thu cao|thu tot|thu|cung cap|chong chiu|do don|giam sat thuong|cung nhat|chiu don|ben', ...biDong('ho_the'), hop: ['do_deo'] },
  phap_luc: { ten: 'Pháp lực', nhat: 'tăng nhiều pháp lực nhất', noi: 'phap luc|suc danh', ...biDong('phap_luc'), hop: ['do_deo'] },
  tho: { ten: 'Thọ nguyên', nhat: 'tăng thọ nhiều nhất', noi: 'tang tho|tuoi tho|tho nguyen|keo dai tho|song lau|truong tho|tho', tinh: i => doi(i, 'tho_nguyen'), viet: v => `+${so(v)} năm`, hop: ['thuoc'] },
  dot_pha: { ten: 'Tỉ lệ đột phá', nhat: 'giúp đột phá nhiều nhất', noi: 'ti le dot pha|dot pha|len canh gioi|thang canh gioi|thang cap|len cap', tinh: (i, cg) => i.dot_pha ? i.dot_pha.ti_le ?? 0 : (i.bi_dong?.dot_pha ?? 0) * heSoPham(i, cg), viet: v => '+' + pt(v), hop: ['dan'] },
  binh_canh: { ten: 'Phá bình cảnh', nhat: 'phá bình cảnh tốt nhất', noi: 'pha binh canh|binh canh', tinh: i => Math.max(0, ...(i.dung ?? []).map(d => d.pha_binh_canh?.phan ?? 0)), viet: v => pt(v) + ' thanh', hop: ['dan'] },
  tam_ma: { ten: 'Giảm tâm ma', nhat: 'giảm tâm ma tốt nhất', noi: 'giam tam ma|xoa tam ma|ha tam ma|tru tam ma|tinh tam|tam ma', tinh: i => Math.max(0, -doi(i, 'tam_ma')), viet: v => '−' + so(v), hop: ['thuoc'] },
  khang_tam_ma: { ten: 'Kháng tâm ma', nhat: 'kháng tâm ma tốt nhất', noi: 'khang tam ma|chong tam ma', ...biDong('khang_tam_ma'), hop: ['do_deo'] },
  an_tuc: { ten: 'Ẩn tức', nhat: 'giấu khí tốt nhất', noi: 'an tuc|liem tuc|giau khi|che ma khi|an than|giau ma khi', tinh: (i, cg) => (i.bi_dong?.an_tuc ?? 0) * heSoPham(i, cg), viet: v => '+' + so(v), hop: ['do_deo'] },
  tru_vat: { ten: 'Số ô thêm', nhat: 'rộng nhất', noi: 'nhieu o|rong|chua nhieu|chua duoc nhieu|to nhat|lon nhat|nhieu cho|suc chua', tinh: i => i.tru_vat ?? i.tui ?? 0, viet: v => `+${so(v)} ô`, hop: ['tui'] },
  re: { ten: 'Giá gốc', nhat: 'rẻ nhất', noi: 're|gia thap|it tien|binh dan', tinh: i => i.gia ?? 0, viet: v => so(v) + ' linh thạch', giam: true },
  gia: { ten: 'Giá gốc', nhat: 'đáng giá nhất', noi: 'dat|gia cao|duoc gia|dat gia|gia tri|mac nhat|nhieu tien|ban loi|quy|hiem', tinh: i => i.gia ?? 0, viet: v => so(v) + ' linh thạch' },
  pham: { ten: 'Phẩm', nhat: 'tốt nhất', noi: 'pham cao|cap cao|pham cap', tinh: i => i.pham_cap ?? 0, viet: v => tenPham(v) },
};
for (const [k, t] of Object.entries(TEN_CS)) if (k !== 'tam_ma') TIEU['cs_' + k] = { ten: hoaDau(t), nhat: `tăng ${t} nhiều nhất`, noi: boDau(t), tinh: (i, cg) => (i.bi_dong?.chi_so?.[k] ?? 0) * heSoPham(i, cg) + (i.dung ?? []).reduce((a, d) => a + (d.stat?.[k] ?? 0), 0), viet: v => '+' + so(v), hop: ['do_deo', 'dan'] };
const LOC_HOP = { do_deo: i => i.loai === 'cong_phap' || i.loai === 'phap_khi' };
const locNhom = k => LOC_HOP[k] ?? NHOM.find(n => n[0] === k)?.[3];
const co = (s, cum) => cum.split('|').map(boDau).filter(x => (' ' + s + ' ').includes(' ' + x + ' ')).sort((a, b) => b.length - a.length)[0];
const NHAT = /\b(nhat|top \d+|top|xin|ba dao|vip|khung|hang dau|so mot|dinh cua chop|bang xep hang|xep hang)\b/, HON = /\b(hon|thay the|nang cap len)\b.*\b(do|mon|cai|thu)?\b.*\b(dang (mang|deo|dung|mac|cam|co|di)|hien tai|hien co|cua ta|nay)\b|\btot hon\b|\bnhanh hon\b|\bmanh hon\b|\bxin hon\b/;
const TA = /\b(ta|minh|toi|tui|em) (dung|xai|mang|deo|mac|di|cam)? ?duoc\b|\bdung duoc\b|\bxai duoc\b|hop (canh gioi|voi) (cua )?(ta|minh|toi|tui)?|\bcho (ta|minh|toi|tui)\b|\bluc nay\b|\bbay gio\b|\bhien gio\b|\bdung ngay\b|\bhien tai\b/;
const KHONG_PHAI = /\b(nghe|linh can|the chat|tong mon|mon phai|do kho|boss|npc|tong|phai) (nao|gi)\b|\bcach\b.*\b(nhanh|tot|hieu qua) nhat\b|kiem (tien|linh thach|duoc nhieu)|\bkiem (it|nhieu) (tien|linh thach)|\b(tu luyen|tu vi|tu|len cap|len canh gioi|dot pha)\b.*\b(sao|the nao|cach|o dau|cho nao)\b|\bo dau\b|\bcho nao\b|\bnoi nao\b/;
function hieuXepHang(cau) {
  // sửa chữ gõ sai theo từ vựng của bộ xếp hạng
  const tuVung = TU_VUNG ??= new Set([...NHOM.flatMap(n => n[2].split(/[| ]/).map(boDau)), ...Object.values(TIEU).flatMap(t => (t.noi ?? '').split(/[| ]/)), 'nhat', 'manh', 'duoc', 'dang', 'hon', 'xin']);
  CHI_MUC ??= lapChiMuc(KT);
  const goc = tach(cau), chu = goc.map(x => { if (tuVung.has(x.k) || CHI_MUC.idf.has(x.k) || x.k.length < 4) return x.k; let t = null; for (const w of tuVung) { if (w.length < 3 || lech(x.k, w, 1) > 1) continue; t = w; if (w[0] === x.k[0]) break; } return t ?? x.k; });
  const s = chu.join(' '), dau = ' ' + sach(cau) + ' ';
  const hon = HON.test(s), long = !NHAT.test(s) && !hon && /\b(nao|goi y|tim|kiem)\b/.test(s), nhat = NHAT.test(s) || long; if (!nhat && !hon) return null;
  if (KHONG_PHAI.test(s) && !/\b(mon|do|vien|cay|doi|loai) nao\b/.test(s)) return null;
  // nhóm món: chọn cách nói dài nhất; có dấu thì dấu phải khớp (đao khác đạo, cung khác cũng)
  const lechDau = { dao: /\s(đạo|dao|đảo)\s/, cung: /\scũng\s/, giay: /\s(giấy|giây)\s/, hai: /\shai\s/, canh: /\s(cảnh|canh)\s/, phu: /\s(phủ|phu|phụ)\s/, no: /\s(nó|no|nổ)\s/, dan: /\s(đàn|dân|dẫn|dàn)\s/, kiem: /\s(kiếm)\s(tiền|được|đâu)/, dinh: /\s(định|đính)\s/, chu: /\s(chữ|chủ|chú)\s/, si: /\s(sĩ|si|sỉ)\s/, nhan: /\s(nhân|nhận)\s/, tau: /\stẩu\s/, ao: /\sảo\s/, ung: /\sứng\s/, lo: /\s(lo|lỡ|lộ)\s/, quy: /\squy\s/, trung: /\s(trung|trúng|trùng)\s/, bua: /\sbữa\s/, dep: /\sđẹp\s/, tui: /\stui\s/, thuoc: /\sthuộc\s/, mau: /\s(mẫu|mầu|màu|mau)\s/, tho: /\s(thổ|thơ|thợ|thở)\s/, le: /\s(lễ|lệ)\s/, xe: /\sxẻ\s/ };
  const coDau = /[\u0080-\uffff]/.test(sach(cau));
  let nh = null;
  for (const n of NHOM) { const x = co(s, n[2]); if (!x) continue; if (coDau && !x.includes(' ') && lechDau[x]?.test(dau) && !new RegExp('\\s(' + ({ dao: 'đao', cung: 'cung', giay: 'giày|giầy', hai: 'hài', canh: 'cánh', phu: 'phù', dan: 'đan', no: 'nỏ', dinh: 'đỉnh', nhan: 'nhẫn', tau: 'tàu', ao: 'áo', ung: 'ủng', lo: 'lò', trung: 'trứng', bua: 'bùa', dep: 'dép', tui: 'túi', thuoc: 'thuốc', xe: 'xe' })[x] + ')\\s').test(dau)) continue; if (!nh || x.length > nh.x.length) nh = { n, x }; }
  if (nh && nh.x === 'dan' && /\bluyen dan\b/.test(s)) nh = NHOM.some(n => n[0] === 'lo' && co(s, n[2])) ? { n: NHOM.find(n => n[0] === 'lo'), x: 'lo luyen dan' } : nh;
  const boNhom = nh ? (' ' + s + ' ').replace(' ' + nh.x + ' ', ' ') : ' ' + s + ' ';
  let tc = null;
  for (const [k, t] of Object.entries(TIEU)) { if (!t.noi) continue; const x = co(boNhom.trim(), t.noi); if (!x) continue; if (coDau && !x.includes(' ') && lechDau[x]?.test(dau) && !(x === 'mau' && /\smáu\s/.test(dau)) && !(x === 'tho' && /\sthọ\s/.test(dau)) && !(x === 'le' && /\slẹ\s/.test(dau))) continue; if (!tc || x.length > tc.x.length) tc = { k, x }; }
  let k = tc?.k, g = nh?.n[0]; if (!k && /\blen (truc co|ket dan|kim dan|nguyen anh|hoa than)\b/.test(s) && (g === 'dan' || g === 'thuoc')) k = 'dot_pha';
  if (long && !(g && (k || /\b(tot|xin|ngon|vip|khung)\b/.test(s)))) return null;   // không có chữ "nhất" thì phải nói rõ cả nhóm lẫn tiêu chí
  if (!g && !k) return null;
  if (/\b(khoi loi|tong mon|mon phai|linh can|the chat|npc|boss|yeu thu|quai|ke dich)\b/.test(s) && !['phu', 'trung'].includes(g)) return null;
  if (k && /\blen (truc co|ket dan|kim dan|nguyen anh|hoa than|luyen khi)\b/.test(s) && (g === 'dan' || g === 'thuoc' || !g)) k = 'dot_pha';
  if (!g && k === 'uy' && !/\b(mon|do|vat|chieu|phep)\b/.test(s)) return null;
  // cùng một chữ nhưng nghĩa đổi theo nhóm
  const thuoc = g === 'dan' || g === 'thuoc' || g === 'linh_duoc', di = ['giay', 'canh', 'thuyen', 'xe'].includes(g);
  if (di && (!k || ['uy', 'toc_do'].includes(k))) k = 'di_lai';
  if (thuoc) { if (k === 'toc_do') k = 'tu_dan'; if (k === 'linh_luc') k = 'linh_luc_dan'; if (k === 'khi_huyet') k = 'hoi_mau'; if (k === 'khang_tam_ma') k = 'tam_ma'; if (k === 'di_lai' && /\btu\b/.test(s)) k = 'tu_dan'; }
  else if (['cong_phap', 'tam_phap'].includes(g)) { if (k === 'di_lai') k = 'toc_do'; if (k === 'tam_ma') k = 'khang_tam_ma'; if (k === 'hoi_mau') k = 'khi_huyet'; if (k === 'uy' && g === 'cong_phap') g = 'dau_phap'; }
  else if (k === 'tam_ma' && g) k = 'khang_tam_ma';
  if (!g && k === 'khi_huyet' && /\bdan\b|thuoc|uong/.test(s)) { g = 'dan'; k = 'hoi_mau'; }
  if (!g && k === 'di_lai' && !/\b(di|chay|bay|duong|di chuyen)\b/.test(s)) return null;
  if (['tui'].includes(g) && k === 'uy') k = 'tru_vat';
  k ??= nh.n[4]; g ??= TIEU[k].hop?.[0];
  if (!g || !locNhom(g)) return null;
  // lọc thêm: hệ, phẩm, cảnh giới nói trong câu
  const he = im(() => Object.entries(L('kernel/labels').TEN_HE).find(([, t]) => new RegExp('\\bhe ' + boDau(String(t)).toLowerCase() + '\\b').test(s))?.[0]);
  const pham = im(() => L('character/pham').PHAM.map((p, i) => [i + 1, boDau(p.ten).toLowerCase()]).find(([, t]) => s.includes(t))?.[0]);
  const cgs = im(() => L('kernel/realms').CANH_GIOI.map((r, i) => [i, boDau(r.ten).toLowerCase()]).filter(([, t]) => (' ' + s + ' ').includes(' ' + t + ' ')).pop()?.[0]);
  return { nhom: g, tenNhom: ({ do_deo: 'công pháp, pháp khí' })[g] ?? NHOM.find(n => n[0] === g)[1], o: NHOM.find(n => n[0] === g)?.[5], tc: k, hon, ta: hon || TA.test(s) || cgs !== undefined, he, pham, cg: cgs, len: k === 'dot_pha' && cgs !== undefined && /\b(len|thang)\b/.test(s), soMon: Math.min(10, +(s.match(/\btop (\d+)/)?.[1] ?? 5)) };
}
let TU_VUNG = null;
const hopCG = (i, y, cg, t) => {                                // nhân vật ở cảnh giới cg dùng ngay được không
  if ((i.canh_gioi ?? 0) > cg && !i.dot_pha && !i.tu_luyen) return false;
  if (y.tc === 'dot_pha' && i.dot_pha) { const d = i.dot_pha; if (d.canh_gioi_toi_da !== undefined && cg + 1 > d.canh_gioi_toi_da) return false; return (goi('progress/dot_pha', 'pillFitsRealm', d, cg + 1) ?? ((d.canh_gioi === undefined || d.canh_gioi === cg + 1) && (d.canh_gioi_toi_da === undefined || cg + 1 <= d.canh_gioi_toi_da))); }
  if (y.tc === 'tu_dan') return i.tu_luyen?.canh_gioi === undefined || i.tu_luyen.canh_gioi === cg;
  if (y.tc === 'binh_canh') return (i.dung ?? []).some(d => d.pha_binh_canh && (d.pha_binh_canh.canh_gioi ?? cg) === cg);
  return (i.canh_gioi ?? 0) <= cg;
};
function xepHang(y, c) {
  const T = TIEU[y.tc], loc = locNhom(y.nhom), cgT = c?.nv?.canhGioi, cg = y.len ? y.cg - 1 : y.cg ?? cgT ?? 0, tieu = y.cg === undefined ? c?.nv?.tieuCanhGioi ?? 0 : 0;
  const ds = [...TT.content.items.values()].filter(i => i.loai !== 'don_phuong' && loc(i) && (!y.he || (i.he ?? []).includes(y.he)) && (!y.pham || i.pham_cap === y.pham));
  const dinh = Math.max(cg, ...ds.map(i => i.canh_gioi ?? 0));
  const cham = (cs, r, t) => cs.map(i => ({ i, v: T.tinh(i, r, t) })).filter(x => x.v > 0).sort((a, b) => (T.giam ? a.v - b.v : b.v - a.v) || (b.i.pham_cap ?? 0) - (a.i.pham_cap ?? 0) || (a.i.gia ?? 0) - (b.i.gia ?? 0));
  const ta = cham(ds.filter(i => hopCG(i, y, cg)), cg, tieu), ca = cham(ds, dinh, 0);
  return { y, T, cg, ta, ca, coNV: !!c?.nv };
}
const HIEM = /chỉ có cơ duyên|Chưa ai nghe|tùy cơ duyên/;
const laTa = i => goi('combat/evilGear', 'isEvilGear', i) ?? (i.tag ?? []).some(t => t === 'ma' || t === 'ta');   // game kể cả đồ độc, quỷ, thi, hợp hoan
const nguonMon = (c, id) => { const r = c?.ctx ? goi('world/lookup', 'generalSources', c.ctx, id) : null; return Array.isArray(r) && r.length ? r.map(x => typeof x === 'string' ? x : x?.text).filter(Boolean) : null; };
const congThuc = id => im(() => { const d = [...TT.content.donPhuong.values()].find(x => x.ra === id); if (!d) return ''; const p = (d.phu ?? []).map(x => `${x.so ?? 1} ${(L('kernel/labels')?.TEN_LOAI_ITEM?.[x.loai] ?? x.loai ?? 'phụ liệu').toLowerCase()} ${x.pham ? tenPham(x.pham) + ' trở lên' : ''}`.trim()); return `${tenNghe(d.nghe)}: ${[...d.chu.map(x => `${x.so} ${ten(x.id)}`), ...p, d.linh_thach ? `${so(d.linh_thach)} linh thạch` : ''].filter(Boolean).join(', ')}`; }, '');
// Món đang mang cùng nhóm, để so hơn kém
function dangMang(r, c) {
  if (!c?.nv) return null; const y = r.y;
  if (y.o) { const i = trangBi(c, y.o); return i ? { i, v: r.T.tinh(i, r.cg, c.nv.tieuCanhGioi) } : null; }
  const loc = locNhom(y.nhom), tren = (c.nv.kinhMach?.manh ?? []).map(m => im(() => TT.content.items.get(m.item))).filter(i => i && loc(i)).map(i => ({ i, v: r.T.tinh(i, r.cg, c.nv.tieuCanhGioi) })).filter(x => x.v > 0);
  return tren.sort((a, b) => b.v - a.v)[0] ?? null;
}
function traLoiXepHang(y, c) {
  const r = xepHang(y, c), T = r.T, ta = r.ta[0], ca = r.ca[0]; if (!ca) return null;
  const mang = dangMang(r, c), diDuong = y.tc === 'di_lai', chan = c?.nv ? tocDi(c, undefined) : null, tocCG = c?.canhGioi()[r.cg]?.tocDoDiLai ?? 0;
  const theoCanh = ['dot_pha', 'tu_dan', 'binh_canh'].includes(y.tc) && y.nhom !== 'cong_phap' && y.nhom !== 'tam_phap' && y.nhom !== 'do_deo';
  const ten1 = x => `${x.i.ten} (${T.viet(x.v, x.i)})`, cgTen = tenCG(r.cg), ai = y.cg !== undefined ? `Ở ${cgTen}` : 'Ngươi', ghiChu = [], nguon = x => nguonMon(c, x.i.id), hiem = x => { const n = nguon(x); return !n || n.every(t => HIEM.test(t)); };
  let kl = [], nenMon = ta && !diDuong ? { id: ta.i.id, ten: ta.i.ten } : null;
  if (y.tc === 'dot_pha' && theoCanh) kl.push(ta ? `Để lên ${tenCG(r.cg + 1)}, ${ten1(ta)} giúp nhiều nhất.` : `Không thấy ${y.tenNhom} nào giúp lên ${tenCG(r.cg + 1)}.`);
  else if (theoCanh) kl.push(ta ? `${ai} nên dùng ${ten1(ta)}: ${T.nhat}.` : `Không có ${y.tenNhom} nào hợp ${cgTen}.`);
  else if (!r.coNV && y.cg === undefined) kl.push(`${hoaDau(y.tenNhom)} ${T.nhat}: ${ten1(ca)}, cần ${tenCG(ca.i.canh_gioi ?? 0)}.`);
  else if (diDuong) {
    if (['giay', 'canh', 'thuyen'].includes(y.nhom) || y.ta) kl.push(`${hoaDau(y.tenNhom)} nhanh nhất${y.ta && ta ? (y.cg !== undefined ? ` ở ${cgTen}` : ' ngươi dùng được') : ''} là ${ten1(y.ta && ta ? ta : ca)}.`);
    else kl.push(`${hoaDau(y.tenNhom)} nhanh nhất là ${ten1(ca)}, cần ${tenCG(ca.i.canh_gioi ?? 0)}.`);
    const hon = r.ta.filter(x => x.v > tocCG), nen = (hon.some(x => !hiem(x)) ? hon : xepHang({ ...y, nhom: 'xe', he: undefined, pham: undefined }, c).ta.filter(x => x.v > tocCG)), de = nen.find(x => !hiem(x)), kho = nen.find(hiem);
    if (!hon.length) kl.push(`Nhưng ${y.cg !== undefined ? '' : 'ngươi đang ở '}${cgTen} đã đi ×${so(tocCG)}, nên ${y.tenNhom} dùng được ở cảnh giới này không làm ${y.cg !== undefined ? 'người' : 'ngươi'} đi nhanh hơn.`);
    if (kho && (!de || kho.v > de.v)) { const dk = suKienCho(kho.i.id), t = `${ten1(kho)} đủ cảnh giới để dùng nhưng rất khó lấy: không bán, không chế được${dk ? `, chỉ có ở ${dk}` : ', chỉ gặp do cơ duyên'}.`; if (hon.includes(kho)) kl.push(hoaDau(t)); else ghiChu.push(t); }
    if (de && y.nhom !== 'xe' && de.i.id === (y.ta && ta ? ta : ca).i.id) kl.push(`Món này nhanh hơn cảnh giới ${pt(de.v / tocCG - 1)}, nên đáng mang.`);
    else if (de) { nenMon = { id: de.i.id, ten: de.i.ten }; const ct = congThuc(de.i.id), ng = (nguon(de) ?? []).filter(t => !/^Luyện từ/.test(t)).join(' '); kl.push(`Nhanh hơn được ngay: ${ten1(de)}, hơn hiện tại ${pt(de.v / Math.max(tocCG, mang && (mang.i.canh_gioi ?? 0) <= r.cg ? mang.v : 0) - 1)}.${ct ? ` Tự chế bằng nghề ${ct.replace(': ', ' thì cần ')}.` : ''}${ng ? ` ${ng}` : ''}`); }
    else if (!kho) kl.push('Hiện không có phương tiện nào ngươi dùng được mà nhanh hơn cảnh giới của ngươi.');
    ghiChu.push(`Tốc độ đi lấy số lớn hơn giữa cảnh giới (${cgTen} ×${so(tocCG)}) và phương tiện, không cộng dồn. Phương tiện chỉ chạy khi đủ cảnh giới của món.`);
    if (mang && mang.v <= tocCG) ghiChu.push(`${mang.i.ten} đang mang (×${so(mang.v)}) cũng không làm ngươi nhanh thêm.`);
    const danh = [...TT.content.items.values()].filter(i => i.loai === 'phap_khi' && (y.nhom === 'giay' ? /Ngoa$|Hài$/ : y.nhom === 'canh' ? /Sí$|Dực$/ : /^$/).test(i.ten)).map(i => i.ten);
    if (danh.length) ghiChu.push(`${danh.join(', ')} là pháp khí để đánh trận, không tăng tốc đi đường.`);
    const cao = xepHang({ ...y, nhom: 'xe' }, c).ca.filter(x => (x.i.canh_gioi ?? 0) > r.cg && x.v > (c.canhGioi()[x.i.canh_gioi]?.tocDoDiLai ?? 0)).slice(0, 3);
    if (cao.length) ghiChu.push(`Về sau: ${cao.reverse().map(x => `${ten1(x)} từ ${tenCG(x.i.canh_gioi)}`).join(', ')}.`);
  } else {
    if (ta) kl.push(`${y.cg !== undefined ? `Ở ${cgTen}` : `Ngươi (${cgTen})`} dùng được: ${ten1(ta)} là ${y.tenNhom} ${T.nhat}.`); else kl.push(`${ai} chưa dùng được ${y.tenNhom} nào loại này.`);
    if (ta && hiem(ta)) { const de = r.ta.slice(1).find(x => !hiem(x) && !(laTa(x.i) && c?.nv?.path === 'chinh')); kl.push(`Món đó chỉ gặp do cơ duyên.${de ? ` Dễ kiếm hơn: ${ten1(de)}.` : ''}`); }
    const heTa = c?.nv?.linhCan?.he ?? []; if (ta && !y.he && heTa.length && ['uy', 'toc_do', 'linh_luc'].includes(y.tc) && y.nhom !== 'phu' && !(ta.i.he ?? []).some(h => heTa.includes(h))) { const cung = r.ta.find(x => (x.i.he ?? []).some(h => heTa.includes(h)) && !hiem(x)) ?? r.ta.find(x => (x.i.he ?? []).some(h => heTa.includes(h))); if (cung) kl.push(`Cùng hệ ${heTa.map(tenHe).join(', ')} với linh căn của ngươi: ${ten1(cung)}.`); }
    if (!y.ta && ca.i.id !== ta?.i.id) kl.push((ca.i.canh_gioi ?? 0) > r.cg ? `Cả game thì ${ca.i.ten} đứng đầu, cần ${tenCG(ca.i.canh_gioi)}.` : `Lên tới cảnh giới cao nhất thì ${ca.i.ten} mới vượt lên đứng đầu, vì món này không bị trần phẩm chặn sức.`);
    if (mang && ta && !T.giam) kl.push(mang.i.id === ta.i.id ? 'Ngươi đang mang đúng món này rồi.' : mang.v >= ta.v ? `Ngươi đang mang ${ten1(mang)}, ngang hoặc hơn rồi.` : `Hơn ${ten1(mang)} ngươi đang mang${y.tc === 'pham' ? '' : ` ${pt(ta.v / mang.v - 1)}`}.`);
    if (y.tc === 'uy') ghiChu.push('So bằng sức một chiêu ở cảnh giới tương ứng, đã tính hệ số phẩm và trần phẩm. Chưa tính hệ linh căn, hồi chiêu, đánh lan và chỗ đặt trên kinh mạch: món cùng hệ thường lợi hơn món hơn vài phần trăm.');
    if (y.tc === 'toc_do') ghiChu.push('Đây là tốc độ tu luyện, khác với tốc độ đi đường. Cộng nhiều quyển thì phần sau ăn ít dần.');
    if (['re', 'gia'].includes(y.tc)) ghiChu.push('Đây là giá gốc. Giá mua bán thật đổi theo nơi, quan hệ và hạng của món.');
    if (y.tc === 'pham' && ['lo', 'dinh', 'phu_but', 'tran_but', 'dung_cu'].includes(y.nhom)) ghiChu.push('Dụng cụ phẩm càng cao thì mẻ càng ít hỏng. Hơn món đang luyện một phẩm là đủ lợi nhất.');
  }
  let bang = (theoCanh || y.ta ? r.ta : diDuong || T.giam ? r.ca : r.ta).slice(0, y.soMon); if (!bang.length) bang = r.ca.slice(0, y.soMon);
  if (y.hon && mang) { const h = bang.filter(x => x.v > (diDuong ? Math.max(mang.v, tocCG) : mang.v)); if (h.length) bang = h; else if (!diDuong) kl.unshift(`Không có ${y.tenNhom} nào ngươi dùng được mà hơn món đang mang.`); }
  const them = !theoCanh && !y.ta && !diDuong && !T.giam ? r.ca.filter(x => (x.i.canh_gioi ?? 0) > r.cg).slice(0, 3) : [];
  const dong = (x, i) => ({ hang: i + 1, id: x.i.id, ten: x.i.ten, so: T.viet(x.v, x.i), v: x.v, cg: tenCG(x.i.canh_gioi ?? 0), pham: tenPham(x.i.pham_cap), chuaNV: !r.coNV && y.cg === undefined, dungNgay: hopCG(x.i, y, r.cg), voIch: diDuong && x.v <= tocCG,
    hon: diDuong && r.coNV ? (hopCG(x.i, y, r.cg) ? (x.v > tocCG ? `nhanh hơn cảnh giới ${pt(x.v / tocCG - 1)}` : 'không nhanh hơn ngươi đang đi') : '') : mang && mang.v > 0 && y.tc !== 'pham' && !T.giam && hopCG(x.i, y, r.cg) ? (mang.i.id === x.i.id ? 'đang mang' : `${x.v >= mang.v ? 'hơn' : 'kém'} ${mang.i.ten} ${pt(Math.abs(x.v / mang.v - 1))}`) : '', ta: laTa(x.i), nguon: nguonMon(c, x.i.id), ct: congThuc(x.i.id) });
  return { y, nenMon, kl: kl.join(' '), kl1: kl.slice(0, diDuong ? 3 : 1).filter(t => !/Tự chế bằng/.test(t)).join(' '), kl2: kl.slice(diDuong ? 3 : 1).concat(diDuong ? kl.slice(0, 3).filter(t => /Tự chế bằng/.test(t)) : []).join(' '), cot: T.ten, bang: bang.map(dong), them: them.map(dong), ghiChu, dauTa: r.ta[0]?.i.ten, dauCa: ca.i.ten, r };
}
// Sự kiện nào cho món này và đòi gì (đọc từ dữ liệu sự kiện)
function suKienCho(id) {
  return im(() => { for (const e of TT.content.encounters.values()) { for (const ch of e.choices ?? []) { const s = JSON.stringify(ch); if (!s.includes('"add_item":"' + id + '"')) continue; const cg = +(String(ch.requires?.canh_gioi ?? '').match(/>=\s*(\d+)/)?.[1] ?? 0); return `sự kiện "${e.ten}"${cg ? `, cần ${tenCG(cg)}` : ''}${/relic_chance/.test(s) ? ', tỉ lệ thấp' : ''}`; } } return ''; }, '');
}
