// ===== Lộ Trình, thiên kiếp, quyết đấu, Đại Kiếp của mod Vạn Giới Cảnh từ bản 3. Chỉ hiện khi mod đang bật có các phần này. =====
// Con số dưới đây chép theo luật của mod 3.1/3.2; tiến độ thì đọc từ save (run.flags lt_*), nên mod đổi luật thì bài có thể lệch.
const LT = {
  PHU: 'item.canh_gioi_van_gioi_lt_phu',
  co: () => im(() => coMod(MOD_VG) && TT.content.items.has(LT.PHU), false),
  CUA: [5, 9, 20, 29, 39, 44],                                    // cảnh giới cuối mỗi giới: phải hạ tướng trấn giới
  DOT: [0, 1, 2, 2, 2, 4, 3, 3, 3, 4, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 3, 3, 3, 3, 3, 3, 3, 3, 4, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 3, 3, 3, 3, 4],
  DK: [['Huyết Nguyệt Thú Triều', 3], ['Ma Uyên Xâm Thế', 6], ['Phong Thần Sát Kiếp', 10], ['Tiên Ma Đại Chiến', 15], ['Chư Thần Hoàng Hôn', 21], ['Khai Thiên Lượng Kiếp', 30], ['Vô Lượng Chung Kiếp', 40], ['Vạn Giới Thời Không Chi Kiếp', 44]],
  TRAN_DK: [5, 5, 6, 6, 7, 8, 9, 10],
  muc: r => r < 6 ? [5, 20, 60, 200, 500, 1000][r] : 300 * (r - 1),
  canTran: r => r < 6 ? 3 : r < 21 ? 5 : r < 40 ? 7 : 10,
  canDau: r => r < 21 ? 1 : r < 40 ? 2 : 3,
  tenR: (c, r) => c.canhGioi()[r]?.ten ?? 'cảnh giới kế',
};
// Đọc tiến độ từ save. Trả null nếu không có nhân vật hoặc mod không có Lộ Trình.
function ltTienDo(c) {
  if (!c.nv || !LT.co()) return null;
  const nv = c.nv, f = c.run.flags ?? {}, r = nv.canhGioi, n = k => Number(f[k]) || 0, dem = k => n('lt_canh') === r + 1 ? n(k) : 0, cuoi = c.canhGioi().length - 1;
  const can = goi('kernel/realms', 'tuViCan', r, nv.tieuCanhGioi), dinh = (L('kernel/realms')?.TIEU_CANH_GIOI?.length ?? 4) - 1, vien = r > 0 && nv.tieuCanhGioi >= dinh && can > 0 && nv.tuVi >= can;
  const viec = r < 1 || r >= cuoi ? [] : [
    { ten: 'Trảm địch', co: Math.min(dem('lt_tran'), LT.canTran(r)), can: LT.canTran(r) },
    { ten: 'Quyết đấu', co: Math.min(dem('lt_dau'), LT.canDau(r)), can: LT.canDau(r) },
    { ten: 'Hộ Kiếp Trận', co: Math.min(dem('lt_phap'), 1), can: 1, gia: 4 * LT.muc(r) },
    ...(LT.CUA.includes(r) ? [{ ten: 'Hạ tướng trấn giới', co: Math.min(dem('lt_tuong'), 1), can: 1 }] : []),
    ...(r === cuoi - 1 ? [{ ten: 'Vượt Đại Kiếp cuối', co: n('lt_dk_xong') >> 7 & 1, can: 1 }] : []),
  ];
  const xong = n('lt_dk_xong'), k = n('lt_dk') - 1, du7 = (xong & 127) === 127;
  return { r, cuoi, vien, viec, thieu: viec.filter(x => x.co < x.can), kiep: n('lt_kiep') === r + 1, dot: LT.DOT[r] ?? 3, phu: Number(nv.tuiDo?.[LT.PHU]) || 0, thu: !!n('lt_thu'),
    dk: LT.DK[k] ? { k, ten: LT.DK[k][0], hoi: n('lt_dk_hoi'), cd: n('lt_dk_cd'), kk: n('lt_dk_kk'), tran: Math.max(0, Math.min(LT.TRAN_DK[k], n('lt_t_tran') - n('lt_dk_moc'))), canTran: LT.TRAN_DK[k] } : null,
    xong, mo: LT.DK.map(([ten, tu], i) => ({ i, ten, tu, qua: !!(xong & (1 << i)), mo: r >= tu && (i < 7 || du7) })), kimLuan: Number(nv.vgKimLuan) || 0 };
}
const ltCau = x => `${x.ten}${x.can > 1 ? ` ${x.co}/${x.can}` : ''}${x.gia ? ` (${so(x.gia, 0)} linh thạch)` : ''}`;
KT.push(...[
{ id: 'vg_lo_trinh', ten: 'Lộ Trình: việc phải xong mới được đột phá',
  tu: 'lộ trình; lộ trình tu luyện; lộ trình chưa đủ; nhiệm vụ chính của mod; không đột phá được vì lộ trình; trảm địch; hộ kiếp trận; bày trận hộ kiếp; thí luyện; trấn giới; tướng trấn giới; điều kiện đột phá mod vạn giới; việc phụ lộ trình; kết giao; tàng kinh; du ngoạn; trừ hại; vượt cấp; nghịch thiên; bảng lộ trình',
  kl: c => { const t = ltTienDo(c); if (!t || !t.viec.length) return 'Mod Vạn Giới bản mới thêm bảng Lộ Trình: mỗi cảnh giới có vài việc chính, xong hết mới được xung kích lên cảnh giới sau.';
    return `Ở ${LT.tenR(c, t.r)}, muốn xung kích lên ${LT.tenR(c, t.r + 1)} phải xong: tu vi viên mãn, ${lietKe(t.viec.map(x => x.ten === 'Trảm địch' ? `thắng ${x.can} trận với địch không kém ngươi quá một đại cảnh giới` : x.ten === 'Quyết đấu' ? `thắng ${x.can} trận quyết đấu` : x.ten === 'Hộ Kiếp Trận' ? `nộp ${so(x.gia, 0)} linh thạch bày Hộ Kiếp Trận` : x.ten.toLowerCase()))}.`; },
  tt: c => { const t = ltTienDo(c); if (!t || !t.viec.length) return []; return [t.thieu.length ? `Ngươi còn thiếu: ${lietKe(t.thieu.map(ltCau))}.` : 'Ngươi đã xong hết việc chính của cảnh giới này.', t.vien ? 'Tu vi đã viên mãn.' : 'Tu vi chưa viên mãn, cứ làm dần các việc kia trong lúc tu.']; },
  b: ['Bấm nút Mod trong game, mở "Lộ Trình". Tab Lộ trình có nút cho từng việc.',
    'Trảm địch: bấm "Thí luyện" (mỗi năm một lần) hoặc cứ đi săn. Trận nào thắng địch cùng cảnh giới hoặc kém một bậc đều được tính.',
    'Quyết đấu: bấm "Tìm đấu" (mỗi năm một lần) hoặc nhận chiến thư. Chọn Luận bàn là an toàn nhất.',
    'Hộ Kiếp Trận: bấm "Bày trận", trả linh thạch một lần cho mỗi cảnh giới.',
    'Xong việc nào thì bấm "Nhận" lấy thưởng. Quên nhận thì lúc lên cảnh giới mod tự trao.',
    'Đủ hết thì bế quan tới viên mãn rồi xung kích như thường. Xung kích xong còn phải qua thiên kiếp.'],
  vi: 'Bộ đếm tính lại từ đầu mỗi khi lên một đại cảnh giới. Tab "Việc phụ" làm lúc nào cũng được và không chặn đột phá. Số ở đây mèo tính theo bản mod 3.1 và 3.2, bảng Lộ Trình trong mod là số đúng nhất.',
  lien: ['vg_thien_kiep', 'vg_quyet_dau', 'vg_dai_kiep', 'dot_pha'] },
{ id: 'vg_thien_kiep', ten: 'Thiên kiếp: xung kích xong còn phải độ kiếp',
  tu: 'thiên kiếp; độ kiếp; thiên kiếp giáng lâm; ngự kiếp phù; mây kiếp; kiếp lôi; thua thiên kiếp; đột phá xong chưa lên cảnh giới; bình cảnh vỡ mà chưa lên; mấy đợt kiếp; đợt thiên kiếp; lấy ngự kiếp phù ở đâu; thiên đạo hóa thân',
  kl: c => { const t = ltTienDo(c); return `Từ Luyện Khí trở lên, xung kích thành công thì chưa lên ngay: phải đánh qua thiên kiếp, qua rồi mới thật sự lên cảnh giới.${!t || t.r < 1 || t.r >= t.cuoi ? '' : t.r === t.cuoi - 1 ? ` Riêng lần lên ${LT.tenR(c, t.cuoi)} thì không có thiên kiếp: đã qua Đại Kiếp cuối là lên thẳng.` : ` Từ ${LT.tenR(c, t.r)} lên ${LT.tenR(c, t.r + 1)} là ${t.dot} đợt.`}`; },
  tt: c => { const t = ltTienDo(c); if (!t) return []; return [t.kiep ? (t.vien ? 'Thiên kiếp đang chờ ngươi. Mở Mod, Lộ Trình, bấm Độ kiếp.' : 'Thiên kiếp đang chờ, nhưng tu vi đã hao. Tu đầy lại rồi mới độ kiếp được.') : '', `Ngươi có ${so(t.phu, 0)} Ngự Kiếp Phù.`, [1, 3, 4].includes(t.r) && t.viec.some(x => x.ten === 'Hộ Kiếp Trận') ? 'Ở cảnh giới này, bày Hộ Kiếp Trận rồi bấm Nhận là được một lá Ngự Kiếp Phù.' : ''].filter(Boolean); },
  b: ['Khi hộp "Thiên kiếp giáng lâm" hiện, bấm "Độ kiếp". Bấm "Để sau" thì vào Mod, Lộ Trình bấm sau cũng được.',
    'Trước khi vào: chữa hết thương, lắp chiêu mạnh nhất. Mục Sao lưu của mèo tự cất một bản ngay trước lúc độ kiếp.',
    'Mỗi lá Ngự Kiếp Phù bỏ qua một đợt. Đợt cuối luôn phải tự đỡ, nên chỉ đốt phù khi ngươi chắc thắng được đợt cuối.',
    'Thua hoặc bỏ chạy: bị thương và mất 25% tu vi. Dưỡng thương, tu đầy lại rồi độ lần nữa, không phải xung kích lại. Nhưng lần sau đánh lại từ đợt 1, và phù đã đốt thì không được trả.',
    'Thắng: lên cảnh giới, phẩm chất đột phá giữ như lúc phá quan, kèm một khoản linh thạch.'],
  vi: 'Ngự Kiếp Phù có từ: thưởng việc Hộ Kiếp Trận ở Luyện Khí, Kết Đan và Nguyên Anh (cảnh giới khác thì thưởng đan phá cảnh), nhiệm vụ Quyết đấu, việc phụ "Danh chấn tứ phương" và "Kết giao", thắng Sinh tử trạng, và 3 lá sau mỗi Đại Kiếp. Số đợt: cảnh giới thấp 1 tới 2 đợt, về sau 3 đợt, cảnh giới cuối mỗi giới 4 đợt.',
  lien: ['vg_lo_trinh', 'vg_dai_kiep', 'dot_pha'] },
{ id: 'vg_quyet_dau', ten: 'Quyết đấu và chiến thư',
  tu: 'quyết đấu; chiến thư; luận bàn; đặt cược quyết đấu; sinh tử trạng; tìm người quyết đấu; ứng chiến; từ chối chiến thư; lôi đài; thách đấu; có người gửi chiến thư; danh chấn tứ phương; bất bại',
  kl: c => { const t = ltTienDo(c); return `Quyết đấu là đánh tay đôi với một tu sĩ cùng cảnh giới.${t && t.r > 0 && t.r < t.cuoi ? ` Ở ${LT.tenR(c, t.r)} cần thắng ${LT.canDau(t.r)} trận để đủ Lộ Trình.` : ''}`; },
  tt: c => { const t = ltTienDo(c); if (!t || t.r < 1) return []; const m = LT.muc(t.r); return [t.thu ? 'Đang có một chiến thư chờ ngươi trả lời.' : '', `Ở cảnh giới của ngươi: Luận bàn thắng được ${so(m, 0)} linh thạch, Đặt cược ăn thua ${so(3 * m, 0)}, Sinh tử trạng thắng được ${so(5 * m, 0)} và một Ngự Kiếp Phù.`].filter(Boolean); },
  b: ['Mở Mod, Lộ Trình, tab Đấu, bấm "Tìm người quyết đấu" (mỗi năm một lần). Thỉnh thoảng chiến thư cũng tự tới.',
    'Luận bàn: thua chỉ bị thương. Chọn kiểu này khi chỉ cần đủ nhiệm vụ.',
    'Đặt cược: thua thì mất linh thạch cược.',
    'Sinh tử trạng: địch hạng tinh anh, thua có thể mất mạng. Chỉ chọn khi ngươi thắng chắc.',
    'Từ chối chiến thư không mất gì.'],
  vi: 'Thắng liền nhiều trận thì việc phụ "Bất bại" thưởng công pháp, cứ ba trận thắng thì "Danh chấn tứ phương" thưởng một Ngự Kiếp Phù.',
  lien: ['vg_lo_trinh', 'vg_thien_kiep'] },
{ id: 'vg_dai_kiep', ten: 'Đại Kiếp: thưởng lớn, thua một trận là hết kiếp chơi',
  tu: 'đại kiếp; gánh kiếp; có nên gánh kiếp; huyết nguyệt thú triều; ma uyên xâm thế; phong thần sát kiếp; tiên ma đại chiến; chư thần hoàng hôn; khai thiên lượng kiếp; vô lượng chung kiếp; vạn giới thời không chi kiếp; công đức; kiếp khí; công đức kim luân; kim luân; bảo vật độc nhất; trấn kiếp khí; tích lực; giữ trận; quyết chiến đại kiếp; tám đại kiếp',
  kl: 'Đại Kiếp là nhiệm vụ lớn năm hồi, thưởng rất lớn. Nhưng thua, bỏ chạy hay nhận thua một trận trong đó là hết kiếp chơi, vào luân hồi. Chưa vào trận thì vẫn dừng được.',
  tt: c => { const t = ltTienDo(c); if (!t) return []; const d = t.dk; return [d ? `Ngươi đang gánh ${d.ten}: xong ${d.hoi}/5 hồi, công đức ${d.cd}, kiếp khí ${d.kk}/3.${d.hoi === 1 ? ` Hồi 2 cần thắng ${d.canTran} trận bất kỳ, đã được ${d.tran}.` : ''}` : '', t.kimLuan ? `Công Đức Kim Luân ${t.kimLuan} vòng: +${5 * t.kimLuan}% khí huyết và sức đánh, +${t.kimLuan}% tỉ lệ đột phá.` : ''].filter(Boolean); },
  bang: c => { const t = ltTienDo(c); return [['Đại Kiếp', 'Mở từ', 'Của ngươi'], ...LT.DK.map(([ten, tu], i) => [ten, LT.tenR(c, tu) + (i === 7 ? ', sau bảy kiếp trước' : ''), !t ? '' : t.mo[i].qua ? 'đã qua' : t.dk?.k === i ? 'đang gánh' : t.mo[i].mo ? 'gánh được' : 'chưa tới'])]; },
  b: ['Chỉ gánh khi ngươi thắng dễ quái tinh anh cùng cảnh giới. Kiếp sau khó hơn kiếp trước nhiều.',
    'Hồi 1 Điềm báo là chọn lời. Giúp người thì chắc chắn được 1 công đức. Dùng thần thức là phép thử: đậu được 2, trượt thì không được gì.',
    'Hồi 2 Tích lực: thắng đủ số trận bất kỳ (5 tới 10 trận tùy kiếp), bấm Thí luyện hoặc đi săn.',
    'Hồi 3 Giữ trận và hồi 5 Quyết chiến là đánh thật, nhiều trận liền. Trước mỗi hồi này hãy chữa thương; mèo tự cất một bản lưu lúc ngươi bước vào. Thắng hồi 3 được 1 công đức. "Đứng chắn phía trước mọi người" được thêm 1 nhưng địch chiếm ưu thế.',
    'Hồi 4 Lựa chọn: làm điều thiện được 2 công đức. Làm điều ác được linh thạch nhưng kiếp khí nặng thêm 2.',
    'Hạ trùm xong còn một lựa chọn: "Hóa giải kiếp khí" được 2 công đức, "Hút lấy kiếp khí" được linh thạch mà không có công đức.',
    'Bấm "Tạm lui" thì không thua nhưng kiếp khí nặng thêm 1. Kiếp khí tới 3 thì trùm cuối mạnh hẳn lên: bấm "Trấn kiếp khí" trả linh thạch để hạ bớt.',
    'Công đức từ 6 trở lên thì thưởng gấp đôi và lên hai tiểu cảnh giới thay vì một. Đường chắc chắn là hồi 1 giúp người, thắng hồi 3, hồi 4 làm điều thiện, cuối cùng Hóa giải: vừa đủ 6, không dư điểm nào.'],
  vi: 'Qua một kiếp được: một vòng Công Đức Kim Luân (+5% khí huyết và sức đánh, +1% tỉ lệ đột phá, giữ tới hết kiếp chơi), một pháp bảo và một công pháp độc nhất (chiêu và linh lực gấp đôi đồ cùng phẩm, tự lớn theo cảnh giới, không bán được), linh thạch và 3 Ngự Kiếp Phù. Công đức của các kiếp được cộng dồn: ở kiếp thứ tám đổi 10 điểm để bỏ qua một đợt, 4 điểm để lành hết thương. Kiếp thứ tám chỉ mở khi qua đủ bảy kiếp trước và là điều kiện để lên cảnh giới cuối.',
  lien: ['vg_lo_trinh', 'vg_thien_kiep', 'vg_quyet_dau'] },
].map(e => ({ nhom: 'Mod Vạn Giới Cảnh', khi: 'canh_gioi_van_gioi', neu: () => LT.co(), ...e })));
SOI_THEM.push({ ten: 'Lộ Trình của Vạn Giới', soi(c) {
  const t = ltTienDo(c), ra = []; if (!t) return ra;
  if (t.kiep) ra.push({ muc: 1, khoa: 'lt:kiep:' + t.r, viec: `Thiên kiếp lên ${LT.tenR(c, t.r + 1)} đang chờ: ${t.dot} đợt.`, vi: t.vien ? `Mở Mod, Lộ Trình, bấm Độ kiếp. Ngươi có ${so(t.phu, 0)} Ngự Kiếp Phù, mỗi lá bỏ qua một đợt, trừ đợt cuối.` : 'Tu vi đã hao sau lần thua. Tu đầy lại rồi mới độ kiếp được.', bai: 'vg_thien_kiep' });
  else if (t.thieu.length && t.vien && im(() => { const d = c.dotPha(); return !!d && !d.chan; }, false)) { /* mod không còn chặn (móc của nó đã tắt): đừng bắt người chơi làm việc không cần */ }
  else if (t.thieu.length) ra.push(t.vien ? { muc: 2, khoa: 'lt:thieu:' + t.r, viec: `Chưa xung kích được lên ${LT.tenR(c, t.r + 1)}: còn thiếu ${lietKe(t.thieu.map(ltCau))}.`, vi: 'Mod Vạn Giới chặn đột phá cho tới khi xong việc chính trong bảng Lộ Trình.', bai: 'vg_lo_trinh' }
    : { muc: 3, viec: `Làm dần việc Lộ Trình để lúc đầy tu vi khỏi kẹt: ${lietKe(t.thieu.map(ltCau))}.`, vi: 'Xong hết mới được xung kích cảnh giới sau.', bai: 'vg_lo_trinh' });
  if (t.thu) ra.push({ muc: 2, khoa: 'lt:thu:' + (c.run.flags?.lt_thu_nam ?? ''), viec: 'Có chiến thư chờ ngươi trả lời.', vi: 'Mở Mod, Lộ Trình, tab Đấu. Thắng thì tính vào việc Quyết đấu, từ chối không mất gì.', bai: 'vg_quyet_dau' });
  if (t.dk) ra.push({ muc: 2, khoa: `lt:dk:${t.dk.k}:${t.dk.hoi}`, viec: `Đang gánh ${t.dk.ten}, xong ${t.dk.hoi}/5 hồi.`, vi: (t.dk.hoi === 1 ? `Hồi 2 cần thắng ${t.dk.canTran} trận bất kỳ, đã được ${t.dk.tran}. ` : '') + (t.dk.kk >= 2 ? `Kiếp khí đã ${t.dk.kk}/3, nên trấn bớt trước trận cuối. ` : '') + 'Thua một trận trong Đại Kiếp là hết kiếp chơi.', bai: 'vg_dai_kiep', nut: { ten: 'Cất bản lưu', lam: () => moMeo('tab:luu') } });
  else { const m = t.mo.find(x => x.mo && !x.qua); if (m) ra.push({ muc: 3, viec: `${m.ten} đã mở cho ngươi gánh.`, vi: 'Thưởng lớn, nhưng thua một trận trong đó là hết kiếp chơi. Đọc kỹ rồi hãy gánh.', bai: 'vg_dai_kiep' }); }
  return ra;
} });
