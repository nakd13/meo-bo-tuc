// ===== "Bây giờ nên làm gì": soi nhân vật, xếp việc gấp lên trước =====
function bayGio(c) {
  if (!c.nv) return [];
  const nv = c.nv, run = c.run, ra = [], v = (muc, viec, vi, bai) => ra.push({ muc, viec, vi, bai });
  const soi = (n, f) => { try { f(); } catch (e) { LOI_DOC.set('bay_gio.' + n, String(e?.message ?? e)); } };
  soi('bi_canh', () => run.realmTrip && v(1, 'Gom vừa đủ rồi tìm cửa ra.', 'Đang trong bí cảnh: đồ trong túi gom chỉ giữ được khi ra bằng cửa ra.', 'bi_canh'));
  soi('thuong', () => nv.thuongThe > 0 && v(1, 'Chữa thương trước: mở khung Tình trạng, bấm nút Chữa.', `Mỗi bậc thương làm chậm tu luyện và trừ tỉ lệ đột phá.${nv.thuongThe >= 2 ? ' Thua thêm một trận lúc này có thể chết.' : ''}`, 'thuong_the'));
  soi('tho', () => { const m = goi('character/character', 'thoNguyenToiDa', nv), con = m - nv.tuoi; if (m && con < m * .15) v(con < m * .06 ? 1 : 2, `Lo thọ nguyên: chỉ còn ${nam(con)}.`, 'Lên cảnh giới là tăng thọ nhiều nhất. Chưa lên kịp thì tìm đan tăng thọ.', 'tho_nguyen'); });
  soi('chuong', () => { const k = goi('character/character', 'activeObstacle', nv); if (k) { const x = chuongLa(k); v(1, x?.ten ? `Giải đạo chướng "${x.ten}".` : 'Giải đạo chướng (tên đỏ cạnh thanh tu vi).', (x?.hint ? x.hint.replace(/\.?$/, '. ') : '') + 'Phá được nó thì ải vỡ ngay và được chọn một ngộ.', 'dao_chuong'); } });
  soi('tong', () => { const n = goi('progress/tong_mon', 'yearsUntilExpelled', c.ctx); if (typeof n === 'number' && n < 10) v(n < 3 ? 1 : 2, `Về tông trong ${nam(n)} tới.`, 'Bỏ bê quá lâu thì bị trục xuất.', 'mon_quy');
    const d = run.tongMon?.duty; if (d?.deadline && (d.done ?? 0) < (d.need ?? 1)) { const con = d.deadline - run.nam; v(con < 1 ? 1 : 2, con >= 0 ? `Làm xong việc tông môn trong ${nam(con)}.` : 'Việc tông môn đã quá hạn, về tông trình ngay.', run.tongMon.order?.id ? `Tông cần ${run.tongMon.order.qty ?? 1} ${ten(run.tongMon.order.id)}.` : 'Trễ hạn thì bị ghi lỗi.', 'mon_quy'); } });
  soi('tam_ma', () => { const t = nv.chiSo?.tam_ma ?? 0; if (theoTa(c)) { const d = goi('character/path', 'overControlCap', nv, TT.content) ?? 0; if (d > 0) v(1, `Hạ ma niệm: đang vượt trần ${so(d, 0)} điểm.`, 'Mỗi điểm vượt trần trừ 2% đột phá và dễ mất kiểm soát trong trận. Dưới trần thì cứ để.', 'ta_tu'); return; } if (t >= 20) v(t >= 50 ? 1 : 2, `Giảm tâm ma (đang ${so(t, 0)}).`, 'Tâm ma cao làm đột phá dễ hỏng.', 'tam_ma'); });
  soi('luoi', () => { const k = c.kinhMach(), m = (k?.manh ?? []).filter(x => x?.item), d = m.filter(x => !x.thong); if (!m.length) v(1, 'Lắp công pháp vào lưới kinh mạch.', 'Lưới trống thì tu rất chậm và không có chiêu.', 'kinh_mach'); else if (d.length) v(2, `Xếp lại ${d.map(x => x.item.ten).slice(0, 3).join(', ')}.`, 'Món này không nối về đan điền nên không có tác dụng.', 'kinh_mach'); });
  const can = goi('kernel/realms', 'tuViCan', nv.canhGioi, nv.tieuCanhGioi), day = can && nv.tuVi >= can * .999, dinh = nv.tieuCanhGioi >= tangCuoi(nv.canhGioi), nenBam = nv.canhGioi === 4 ? .4 : nv.canhGioi === 1 ? .5 : .6, dp = c.dotPha(), cao = c.canhGioi().length - 1;
  soi('binh_canh', () => { if (goi('character/character', 'atBottleneck', nv)) v(1, 'Phá bình cảnh.', 'Tu vi đầy nhưng đang kẹt. Uống đan phá ải, đi sự kiện cơ duyên, hoặc phá đạo chướng nếu đang có tên đỏ.', 'tu_vi_day'); });
  soi('dot_pha', () => { if (!(day && dinh) || nv.canhGioi >= cao) return; if (dp?.chan) v(1, 'Chuẩn bị đột phá: ' + dp.chan + '.', 'Tu vi đã đủ, chỉ còn vướng điều này.', 'dot_pha'); else if (dp) v(1, `Có thể đột phá lên ${tenCG(nv.canhGioi + 1)}: tỉ lệ ${pt(dp.tiLe)}.`, dp.tiLe < nenBam ? 'Tỉ lệ còn thấp. Kiếm đan đột phá và chỗ ngồi tốt trước.' : 'Lành thương, tâm ma thấp thì bấm được.', 'dot_pha'); });
  soi('tam_dac', () => { if (nv.tieuCanhGioi < 2 || nv.canhGioi < 1) return; for (const x of goi('progress/craft_insight', 'craftPace', nv) ?? []) if (!x.ready) v(2, `Lên bậc nghề ${tenNghe(x.craft)} trước khi đột phá.`, 'Đột phá mà nghề chưa kịp thì mất hẳn một tâm đắc.', 'tam_dac'); });
  soi('chon_tam_dac', () => { for (const n of dsNghe()) { if ((nv.nghe?.[n]?.insightsOwed ?? 0) > 0) v(2, `Chọn tâm đắc ${tenNghe(n)} (bảng Nhân vật, dòng Nghề).`, 'Có tâm đắc chưa dùng.', 'tam_dac'); } });
  soi('o_tac', () => { const n = goi('character/kinh_mach', 'luotMo', nv), o = goi('character/kinh_mach', 'oMoDuoc', nv, TT.content); if (n > 0 && (o?.length ?? 1)) v(2, `Mở thêm ô kinh mạch: còn ${n} lượt.`, 'Có lượt mà để không thì phí chỗ lắp đồ.', 'o_tac'); });
  soi('nghe', () => { for (const n of dsNghe()) if (nv.nghe?.[n]) { const b = goi('progress/craft_exam', 'examBlockers', c.ctx, n); if (Array.isArray(b) && !b.length) v(2, `Đi khảo hạch ${tenNghe(n)}.`, 'Đã đủ điều kiện, bậc nghề không tự lên.', 'khao_hach'); }
    if (!Object.keys(nv.nghe ?? {}).length) v(3, 'Học một nghề.', 'Học càng sớm càng kịp nhận tâm đắc lúc đột phá.', 'chon_nghe'); });
  soi('tu_luyen', () => {
    if (day) return; const b = c.beQuan(), ll = goi('progress/lich_luyen', 'lichLuyen', nv), mx = goi('progress/lich_luyen', 'lichLuyenToiDa', nv.canhGioi), con = namLL(c);
    if (b?.chan) { v(2, 'Đổi chỗ để bế quan: ' + b.chan + '.', '', 'be_quan'); return; }
    const n = b?.tuViNam > 0 ? (can - nv.tuVi) / b.tuViNam : 0;
    if (mx && ll < mx * .15) v(2, 'Ra ngoài lịch luyện: đi sự kiện, đánh vài trận.', `Lịch luyện chỉ còn ${so(ll, 1)}/${so(mx, 0)}. Cạn thì bế quan chỉ được một phần.`, 'lich_luyen');
    else if (n > 0) v(3, `Bế quan (B): khoảng ${nam(n)} nữa đầy ${tenCG(nv.canhGioi, nv.tieuCanhGioi)}.`, `Tại ${b.ten} được ${so(b.tuViNam, 1)} tu vi mỗi năm${con && con < n ? `, lịch luyện hiện có chỉ đủ chừng ${nam(con)}` : ''}.`, 'be_quan');
  });
  soi('do_cu', () => { const k = (c.kinhMach()?.manh ?? []).filter(x => x?.item && x.item.pham_cap < 8 && (x.item.canh_gioi ?? 0) <= nv.canhGioi - 2); if (k.length) v(3, `Tìm món thay ${k.slice(0, 3).map(x => x.item.ten).join(', ')}${k.length > 3 ? `… (${k.length} món)` : ''}.`, 'Đồ kém cảnh giới từ hai bậc: chiêu bị chặn sức, hiệu ứng yếu hẳn.', 'chon_do'); });
  soi('ngu', () => { if ((nv.familiars ?? []).length && !nv.petSlot && !nv.familiarSlots?.some?.(Boolean)) v(3, 'Đeo một con linh thú (phím P).', 'Có nuôi mà chưa cho ra trận.', 'ngu_linh'); });
  soi('vao_tong', () => { if (!run.tongMon && nv.canhGioi >= 1) v(3, 'Xin vào một tông môn.', 'Bảo khố tông dễ có đan đột phá hơn chợ.', 'vao_tong'); });
  soi('mod', () => { if (!coMod(MOD_VG)) return; const f = run.flags ?? {}; if (!f.ht_bat) v(3, 'Mở bảng Hệ Thống của mod Vạn Giới và liên kết.', 'Mỗi năm điểm danh một lần có thưởng.', 'vg_he_thong'); else if (typeof f.ht_nam_diem_danh === 'number' && Math.floor(run.nam) > Math.floor(f.ht_nam_diem_danh)) v(3, 'Điểm danh Hệ Thống năm nay.', '', 'vg_he_thong'); });
  for (const s of SOI_THEM) for (const x of thu(s.ten, () => s.soi(c), []) ?? []) ra.push(x);
  return ra.sort((a, b) => a.muc - b.muc);
}
