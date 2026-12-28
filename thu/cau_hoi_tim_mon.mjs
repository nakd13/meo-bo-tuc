// Bộ thử "hỏi một món": mỗi món có những điều phải nói đúng, rút tay từ dữ liệu game, và luật đọc hiểu chung.
// can: phải có (chuỗi hoặc biểu thức); cam: không được có; mod: cần bật mod Vạn Giới Cảnh.
export const MON = [
  { q: 'Tử Lôi Hỏa', can: ['dị hỏa', 'hệ Lôi', /hợp ngươi nhất/, 'Huyền Băng Diễm', 'Đầm sét tím', 'Bắc Minh', '7 nơi', 'Ngưu Nguyên (1,75', 'Thái Diễm Lâm Hải (1,91', 'Mộng Đàm (1,98', 'Đoạn Hư Đàm (2,67', '0,5%', 'Tam Túc Kim Thiềm', /chắc chắn có món này/, 'kiên nhẫn', 'Phiên Thiên Lão Quái', 'Nguyên Anh', 'Nguyên anh bỏ xác', /Không tiệm/, 'Luyện hóa'], cam: [/chuyện "[^"]*ma tu/i] },
  { q: 'Dưỡng Anh Đan', can: ['đan dược', '9%', 'Đột phá', 'Đúng lúc cho ngươi', 'Đan Hà Cốc'] },
  { q: 'Trúc Cơ Đan', can: ['đã qua cảnh giới', '15%', /tiệm|Phường thị/] },
  { q: 'Kim Sang Dược', can: ['12%', /tiệm/, 'Sa Căn Thảo'] },
  { q: 'Thái Bạch Kiếm Tâm', can: ['tâm pháp', 'hệ Kim', 'Khác hệ', 'Phân hội Vạn Bảo', 'Cô Hồng Kiếm Khách', 'Kinh mạch'] },
  { q: 'Thanh Tiêu Lôi Trượng', can: ['pháp khí', 'cùng hệ', 'Thanh Tiêu Thần Lôi', 'Phù Diêu Bằng', 'bản mệnh'] },
  { q: 'Bằng Vũ', can: ['yêu tài', '150 linh thạch', /Bằng/, 'Lưu Liên Đô'] },
  { q: 'Tuyết Bằng Cốt', can: ['yêu tài', 'Kim Bằng Sí', 'Lăng Vân Bằng'] },
  { q: 'Niết Bàn Hoa', can: ['linh dược', '80 năm thọ', 'Hóa Thần', 'Cửu Chuyển Kim Đan'] },
  { q: 'Huyền Băng Diễm', can: ['Ngươi đã có món này', 'hệ Băng', 'Lửa dưới mặt băng', 'đã gặp'] },
  { q: 'Kim Bằng Sí', can: ['×3', '×2,5', '20%', 'Tàn Bằng Vệ', 'Tuyết Bằng Cốt', 'Truy tìm'] },
  { q: 'Tu Di Giới', can: ['33 ô', '25 ô', '3.000'] },
  { q: 'Độc Thích Phù', can: ['phù', 'Chu Sa', 'chưa vào nghề Chế phù'] },
  { q: 'Phá Giáp Trận Bàn', can: ['trận bàn', 'Đào Mộc Phôi'] },
  { q: 'Trứng Ngân Giác Lộc', can: ['Ngân Giác Lộc', 'Dưỡng Linh Thị', 'ấp'] },
  { q: 'Kim Thuế Bảo Y đồ phổ', can: ['bí phương', 'Luyện bảo', 'Bách Miếu Xà Vương', 'Hóa Thần'] },
  { q: 'Huyền Vũ Lệnh', can: ['lệnh bài', 'Bến Ngao Dương'] },
  { q: 'Thi Khôi Hắc Cốt Thân', can: ['khôi lỗi', 'Tàn Khôi Hắc Cốt'] },
  { q: 'Thiên Lôi Mộc Tâm', can: ['linh dược', 'Hóa Thần', 'Yêu nấp tránh kiếp'] },
  { q: 'Côn Bằng Sí', can: ['×13', 'chưa dùng được'] },
  { q: 'Hư Không Giới', mod: 1, can: ['500 ô', 'nút Mod', 'mod Vạn Giới Cảnh'] },
  { q: 'Kim Đan Tụ Linh Quyết', mod: 1, can: ['Tụ Linh Các', 'tâm pháp'] },
  { q: 'Vạn Mạch Thông Thiên Đan', mod: 1, can: ['Tụ Linh Các'] },
  { q: 'Phá Luyện Hư Đan', mod: 1, can: ['8%', 'Chưa tới lúc'] },
  { q: 'Luyện Hư Thần Kiếm', mod: 1, can: ['chưa dùng được', 'Luyện Hư Thú Hoàng'] },
];
export const LUAT = [ // [tên lỗi, biểu thức không được xuất hiện]
  ['lộ mã', /\b(item|ev|enemy|dp|slot|chain|noi|toc|npc|quoc)\.[a-z0-9_]+|\w_\w/], ['ngoặc chưa thay', /[{}]|\[\[/], ['giá trị hỏng', /undefined|NaN|\[object|null/],
  ['nhãn cụt kiểu cũ', /Chắc được:|May rủi:|Chưa có chỗ chắc|Rơi hiếm ·/], ['lặp chữ', /(?:^|\s)(nên|vùng|là|và|thì|có|đi|chỉ|của|ở|với|được) \1(?=[\s,.])/u], ['dấu câu lạ', /\.\.(?!\.)|,,|;\.| \.|\s,/],
];
