// Câu "món X nhất" + cách tính đáp án chuẩn ĐỘC LẬP với mã của mod (viết trước khi làm bộ xếp hạng).
// Mỗi câu: [câu hỏi, lọc, điểm, tuỳ chọn]. Đáp án: ta = tốt nhất nhân vật dùng được ngay; ca = tốt nhất cả game.
// Từ câu có de_rieng:true trở đi (1/3 cuối) để riêng, không dùng để chỉnh.
export const LOC = {
  giay: i => i.loai === 'phuong_tien' && /Ngoa|Hài/.test(i.ten), canh: i => i.loai === 'phuong_tien' && /Sí$/.test(i.ten),
  thuyen: i => i.loai === 'phuong_tien' && /Chu$|Thuyền/.test(i.ten), xe: i => i.loai === 'phuong_tien',
  kiem: i => i.loai === 'phap_khi' && i.vu_khi === 'kiem', dao: i => i.loai === 'phap_khi' && i.vu_khi === 'dao',
  am_khi: i => i.loai === 'phap_khi' && i.vu_khi === 'am_khi', trong: i => i.loai === 'phap_khi' && i.vu_khi === 'trong_binh',
  cung: i => i.loai === 'phap_khi' && /Cung$/.test(i.ten), vk: i => i.loai === 'phap_khi' && !!i.vu_khi,
  giap: i => i.loai === 'phap_khi' && /(Giáp|Bào|Y)$/.test(i.ten), cp: i => i.loai === 'cong_phap', pk: i => i.loai === 'phap_khi',
  tui: i => i.loai === 'tru_vat', lo: i => i.dung_cu === 'luyen_dan', dinh: i => i.dung_cu === 'luyen_bao', but: i => i.dung_cu === 'che_phu',
  dan: i => i.loai === 'dan_duoc', phu: i => i.loai === 'phu_luc', hoa: i => i.loai === 'di_hoa', bi: i => ['cong_phap', 'phap_khi'].includes(i.loai),
  uong: i => ['dan_duoc', 'linh_duoc'].includes(i.loai),
};
const L = LOC, h = { giam: true };
export const CAU = [
  ['giày chạy nhanh nhất', L.giay, 'di_lai'], ['giay chay nhanh nhat', L.giay, 'di_lai'], ['đôi dép nào đi lẹ nhất', L.giay, 'di_lai'],
  ['giầy nào nhanh nhất vậy', L.giay, 'di_lai'], ['phương tiện nhanh nhất', L.xe, 'di_lai'], ['món nào giúp đi đường nhanh nhất', L.xe, 'di_lai'],
  ['cánh bay nhanh nhất', L.canh, 'di_lai'], ['thuyền nhanh nhất', L.thuyen, 'di_lai'], ['tìm đồ đi lại nhanh hơn đồ đang mang', L.xe, 'di_lai'],
  ['kiếm mạnh nhất', L.kiem, 'uy'], ['kiem nao manh nhat ta dung duoc', L.kiem, 'uy'], ['đao sát thương cao nhất', L.dao, 'uy'],
  ['ám khí đánh đau nhất', L.am_khi, 'uy'], ['vũ khí mạnh nhất hợp cảnh giới ta', L.vk, 'uy'], ['túi rộng nhất', L.tui, 'tru_vat'],
  ['tui tru vat nhieu o nhat', L.tui, 'tru_vat'], ['công pháp tu luyện nhanh nhất', L.cp, 'toc_do'], ['cong phap tu nhanh nhat cho ket dan', L.cp, 'toc_do'],
  ['công pháp cho nhiều linh lực nhất', L.cp, 'linh_luc'], ['lò luyện đan tốt nhất', L.lo, 'pham'], ['đan hồi máu mạnh nhất trong trận', L.dan, 'tran.khi_huyet'],
  ['đan hồi linh lực nhiều nhất', L.dan, 'tran.linh_luc'], ['đan tăng thọ nhiều nhất', L.dan, 'dung.tho_nguyen'], ['đan đột phá tốt nhất cho ta lúc này', L.dan, 'dot_pha'],
  ['đan giảm tâm ma tốt nhất', L.dan, 'dung.tam_ma', h], ['áo giáp thủ cao nhất', L.giap, 'ho_the'], ['món tăng máu nhiều nhất', L.bi, 'khi_huyet'],
  ['bùa đánh mạnh nhất', L.phu, 'phu_uy'], ['pháp khí hộ thể cao nhất', L.pk, 'ho_the'], ['đan tu luyện tốt nhất cho kết đan', L.dan, 'tu_luyen'],
  ['túi trữ vật rẻ nhất', L.tui, 'gia', h], ['top 5 kiếm mạnh nhất', L.kiem, 'uy'],
  // ---- để riêng ----
  ['hài nào chạy mau nhất', L.giay, 'di_lai', { de_rieng: true }], ['do di duong nhanh nhat o ket dan', L.xe, 'di_lai'], ['phi chu nhanh nhat', L.thuyen, 'di_lai'],
  ['cung bắn mạnh nhất', L.cung, 'uy'], ['trọng binh uy lực lớn nhất', L.trong, 'uy'], ['kiếm xịn nhất', L.kiem, 'uy'],
  ['nhẫn trữ vật nào chứa được nhiều nhất', L.tui, 'tru_vat'], ['tâm pháp tu lẹ nhất', L.cp, 'toc_do'], ['đỉnh luyện bảo xịn nhất', L.dinh, 'pham'],
  ['phù bút tốt nhất', L.but, 'pham'], ['thuốc kéo dài tuổi thọ nhiều nhất', L.uong, 'dung.tho_nguyen'], ['pháp khí tăng pháp lực nhiều nhất', L.pk, 'phap_luc'],
  ['công pháp tăng tỉ lệ đột phá cao nhất', L.cp, 'bd.dot_pha'], ['dị hỏa mạnh nhất', L.hoa, 'pham'], ['đan thăng cảnh giới mạnh nhất lên nguyên anh', L.dan, 'dot_pha'],
  ['mon do chong tam ma tot nhat', L.bi, 'khang_tam_ma'],
];
