// ===== "Vì sao tôi kẹt": câu than vãn, hỏi sớm muộn, hỏi ưu tiên. Đọc nhân vật rồi nói đúng cái đang chặn =====
// Chỉ nhận câu nói về đường tu của chính mình; có tên món, tên địch, nghề, tông thì để chỗ khác.
function hoiKet(cau) {
  const s = chuan(cau), dau = ' ' + sach(cau) + ' ', coDau = /[à-ỹđ]/i.test(dau), co = r => r.test(s), chu = (a, b) => coDau ? a.test(dau) : b.test(s);
  if (co(/\b(bi canh|tong mon|vao tong|nghe|bac|mod|save|web|may|dien thoai|linh thu|pet|thu cung|luyen dan|che phu|ve phu|hoc|dao chuong|tam ma|binh canh|tinh chuong|san|dau gia|(?<!uu )tien|linh thach)\b/)) return false;
  if (co(/\bmuc tieu (cua )?(game|tro choi)\b/)) return false;
  if (co(/\btu (vi |luyen )?(qua |rat |bi )?cham\b|\bvi sao .*\bcham\b/)) return false;                          // phần nền có thẻ "Tu chậm vì N lý do"
  const len = co(/\b(len|dot pha|toi|dat|qua)\b/), am = co(/\b(khong|chua|chang|cha)\b/);
  if (co(/\b(mai|hoai|may kiep|\d+ kiep|may nam|\d+ nam|suot|lau)\b/) && am && len) return true;                    // chơi mãi không lên nổi
  if (co(/\b(khong|chua|chang|cha) (len|qua) (noi|duoc)\b/) && !co(/\b(co|gi|nao|dau|sao)\b/)) return true;
  if (chu(/ kẹt /, /\bket (o|cung|mai|hoai|lai)\b/) && !co(/\bduong\b/)) return true;                              // kẹt ở kết đan 200 năm
  if (co(/\b\d+ (tuoi|nam)\b/) && chu(/ (chậm|trễ|muộn|kịp|ổn) /, /\b(cham|tre|muon|kip|on)\b/) && co(/\b(khong|chua)\b/)) return true;   // 60 tuổi luyện khí có chậm không
  if (co(/\bnhich\b/)) return true;
  if (co(/\bchet tre\b/)) return true;
  if (chu(/ chán /, /\bchan (qua|that|vai|game)\b/) && co(/\b(qua|vai|that|hieu|game|roi)\b/)) return true;
  if (co(/\b(khong|cha|chang|chua) (hieu|biet) (gi|cai gi|lam gi)\b/)) return true;
  if (co(/\bchoi (nhu (the|vay|nay) |vay )?(dung|sai|on)\b.*\b(khong|chua|a)\b|\bdi dung huong\b/)) return true;
  if (co(/\buu tien (cai |viec |lam )?(gi|nao)\b|\bmuc tieu\b.*\bgi\b/)) return true;
  return false;
}
function traKet(c, cau) {
  const nv = c.nv, t = namTu(c), s0 = chuan(cau), noiTuoi = +(/\b(\d+) tuoi\b/.exec(s0)?.[1] ?? 0), noiCon = +(/\bcon (\d+) nam\b/.exec(s0)?.[1] ?? 0), lechT = noiTuoi > 5 && Math.abs(noiTuoi - nv.tuoi) > 3 && !/\b(truoc|toi|den) \d+ tuoi\b/.test(s0), con0 = thoCon(c), con = con0 === null ? null : noiCon ? noiCon : lechT ? Math.max(0, con0 + nv.tuoi - noiTuoi) : con0, tuoiN = lechT ? noiTuoi : nv.tuoi, dp = c.dotPha(), v = [], s = chuan(cau); if (!t) return null;
  const them = (nang, ten1, ghi, lam) => v.push({ nang, ten: ten1, ghi, lam }), cg = nv.canhGioi, cuoi = nv.tieuCanhGioi >= tangCuoi(cg), day = t.thieu <= 0, ke = tenCG(cg + 1), cao = cg >= c.canhGioi().length - 1;
  const ch = dangChuong(c), ai = goi('character/character', 'atBottleneck', nv), dan = danAi().find(x => x.canh_gioi === cg), oDan = dan && layO(dan.i, c);
  if (ch) them(100, `Mắc đạo chướng "${ch}"`, 'còn chướng thì ngồi bao lâu cũng không lên', 'Phá đạo chướng trước: bấm cái tên đỏ cạnh thanh tu vi xem cách phá.');
  else if (ai) them(98, 'Kẹt bình cảnh', `mới phá ${so(nv.binhCanh ?? 0, 0)}/${so(goi('character/character', 'binhCanhThreshold', nv) ?? 0, 0)}, ngồi bế quan tiếp chỉ thấm một phần nhỏ`, `Đi sự kiện, đánh trận để phá ải${dan ? `, hoặc uống ${dan.i.ten} (mỗi viên phá ${pt(dan.phan)}${oDan ? ', ' + oDan : ''})` : ''}.`);
  if (day && cuoi && !cao) them(96, 'Tu vi đã đầy, giờ phải đột phá', dp?.chan ? `chưa bấm được: ${dp.chan}` : `tỉ lệ lên ${ke} lúc này ${pt(dp?.tiLe ?? 0)}`, dp?.chan ? `Lo xong điều này rồi bấm đột phá: ${dp.chan}.` : dp?.tiLe >= .6 ? 'Mở màn Đột phá và bấm được rồi, ngồi thêm không được gì.' : 'Kiếm đan đột phá và chỗ linh khí tốt để nâng tỉ lệ rồi mới bấm.');
  if (nv.thuongThe > 0) them(90, 'Đang bị thương', `mỗi bậc thương làm tu chậm ${pt(hang('cultivation.WOUND_SPEED_PENALTY', .15))}`, 'Chữa thương trước (phím H).');
  const m = (c.kinhMach()?.manh ?? []).filter(x => x?.item && x.thong), cp = m.filter(x => x.item.loai === 'cong_phap'); if (!cp.length) them(88, 'Chưa có công pháp nào chạy trên lưới', `tu chỉ được ${pt(hang('cultivation.NO_TECHNIQUE_SPEED', .5))} tốc độ`, 'Mua một quyển tâm pháp cùng hệ linh căn rồi lắp vào lưới, nối về đan điền.');
  const ll = goi('progress/lich_luyen', 'lichLuyen', nv), mx = goi('progress/lich_luyen', 'lichLuyenToiDa', cg); if (!day && mx && ll < mx * .15) them(84, 'Lịch luyện gần cạn', `còn ${so(ll, 1)}/${so(mx, 0)}; cạn thì bế quan chỉ được ${pt(hang('cultivation.HE_SO_NGUNG_TRE_BE_QUAN', .5))} tốc độ`, 'Ngừng bế quan, ra ngoài đi sự kiện và đánh vài trận vừa sức cho đầy lịch luyện.');
  if (con !== null && t.het && con < t.het * 1.1 && !(day && cuoi)) them(86, 'Tu kiểu này không kịp thọ', `tới đầy ${tenDVM(cg)} cần chừng ${so(t.het, 0)} năm, thọ còn ${so(con, 0)} năm`, 'Phải tu nhanh hơn: đổi chỗ linh khí dày, uống đan lúc bế quan, hoặc kiếm món tăng thọ.');
  const lk = t.b.linhKhi; if (lk?.heSo < 1) them(70, `Chỗ ngồi linh khí ${String(lk.ten).toLowerCase()}`, `chỉ được ×${so(lk.heSo)} tốc độ`, 'Đổi chỗ bế quan: tông môn, động phủ hoặc nơi có linh mạch.');
  const tm = nv.chiSo?.tam_ma ?? 0; if (tm >= 20) them(tm >= 70 ? 87 : 60, `Tâm ma ${so(tm, 0)}`, tm >= 70 ? 'từ 70 làm tu chậm và đột phá dễ hỏng' : 'làm đột phá dễ hỏng', 'Giảm tâm ma: thiền đường, cổ tự hoặc đan tĩnh tâm.');
  const kem = m.filter(x => x.item.pham_cap < 8 && (x.item.canh_gioi ?? 0) <= cg - 2); if (kem.length) them(50, `${kem.length} món đồ kém hơn hai cảnh giới`, lietKe(kem.slice(0, 3).map(x => x.item.ten)), 'Thay dần đồ cũ, hỏi "nên thay món nào trước".');
  const lc = im(() => [...TT.content.linhCan.values()].find(x => x.id === 'linh_can.' + nv.linhCan.pham || x.id === nv.linhCan.pham)); if (lc?.toc_do < 1) them(40, `${lc.ten} tu chậm`, `×${so(lc.toc_do)} tốc độ, không đổi được trong kiếp này`, '');
  v.sort((a, b) => b.nang - a.nang); const n = v[0], xa = t.het ? `Từ giờ tới đầy ${tenDVM(cg)} còn chừng ${so(t.het, 0)} năm bế quan (nếu đủ lịch luyện), thọ còn ${so(con ?? 0, 0)} năm` : '', kip = t.het && con !== null ? con > t.het * 1.5 ? 'còn kịp' : con > t.het * 1.1 ? 'vừa đủ, đừng phí năm' : 'không kịp nếu cứ tu như bây giờ' : '';
  const viec = bayGio(c).filter(x => x.muc < 3).slice(0, 3), moi = /\b(uu tien|muc tieu|dung|sai|hieu|biet)\b/.test(s), lam = v.map(x => x.lam).filter(Boolean).slice(0, 3); for (const x of viec) if (lam.length < 4 && !v.some(y => y.lam && boDau(x.viec).slice(0, 12) === boDau(y.lam).slice(0, 12)) && !/lịch luyện|đột phá|thương|bình cảnh|chướng|tâm ma/i.test(x.viec)) lam.push(x.viec);
  if (/\bchet tre\b/.test(s)) lam.unshift('Chết sớm phần lớn do đánh quá sức: chỉ vào nơi viền xanh, viền vàng, và lành thương rồi mới đánh trận kế.');
  if (!lam.length) lam.push(`Cứ bế quan (B), xen kẽ đi sự kiện để giữ lịch luyện. Mục tiêu gần nhất: đầy tu vi rồi lên ${cao ? 'tầng cuối' : ke}.`);
  if (/\bkiep\b/.test(s)) lam.push('Qua kiếp mới thì vào Vong Xuyên dùng điểm luân hồi mua Linh căn, Thiên tư, Túc tuệ trước, kiếp sau tu nhanh hơn hẳn.');
  const ten1 = /\b(uu tien|muc tieu)\b/.test(s) ? 'Lúc này nên lo việc gì trước' : /\b(cham|tre|muon|kip|on|dung|sai)\b/.test(s) && !/\bchet tre\b/.test(s) ? 'Đạo hữu tu tới đâu rồi, có chậm không' : 'Vì sao đạo hữu kẹt';
  return tuVan(ten1, [xa ? `${tenCG(cg, nv.tieuCanhGioi)}, ${so(tuoiN, 0)} tuổi. ${xa}: ${kip}.` : `${tenCG(cg, nv.tieuCanhGioi)}, ${so(tuoiN, 0)} tuổi.`, n && n.nang >= 60 ? `Cái chặn lớn nhất: ${n.ten.charAt(0).toLowerCase() + n.ten.slice(1)}.` : 'Không có gì hỏng, chỉ là cần thời gian.'], { viec: v.slice(0, 4).map(x => ({ ten: x.ten, xong: false, ghi: x.ghi })), b: lam, lien: [ai || ch ? 'tu_vi_day' : day && cuoi ? 'dot_pha' : 'tu_vi', 'lich_luyen', ...(moi ? ['nhap_mon'] : [])], hoi: ['bao lâu nữa đầy tu vi', ...(cao ? [] : [`lên ${ke} cần gì`]), 'bây giờ nên làm gì'] });
}
