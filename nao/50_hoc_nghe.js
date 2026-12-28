// ===== Học nghề: dạy từng bước theo tình trạng thật của nhân vật =====
const LOI_HAY_GAP = {
  luyen_dan: ['Luyện món vượt tay nghề ngay mẻ đầu: hỏng quá nửa.', 'Luyện mãi một món dễ: kinh nghiệm gần như đứng yên.', 'Bán hết linh dược rồi mới biết đang cần nó.', 'Dùng đan lô đất nung cho đan phẩm cao: lò kém món quá một phẩm thì không luyện được.'],
  che_phu: ['Tưởng cần lò và dị hỏa: phù chỉ cần bút, Chu Sa và Phù Chỉ.', 'Vẽ phù trái hệ linh căn rồi thấy hay hỏng.', 'Bán sạch phù, vào trận không còn tờ nào dùng.'],
  luyen_bao: ['Mong lời ngay từ Thiết Kiếm: món đầu chỉ hòa vốn.', 'Quên rằng đỉnh, đan lô, bút đều tự rèn được để bán hoặc dùng.', 'Mang đồ quý ra nâng khi tay nghề chưa tới: hỏng là mất nguyên liệu.'],
  tran_phap: ['Đi tìm nơi thi ở Y quán hay Lò rèn: trận pháp chỉ thi ở Phường thị tu sĩ hoặc Trận các.', 'Bày trận xong bỏ mặc trận nhãn: mất trận nhãn là mất trận bàn.', 'Dùng trận bàn cao hơn tay nghề ngoài trời rồi không thu lại được.'],
};
const NHO_NOI = {};
function noiThi(n) { // nơi khảo hạch, đọc từ dữ liệu sự kiện đang chạy
  return NHO_NOI[n] ??= im(() => {
    const t = new Set(); for (const e of TT.content.encounters.values()) { const ma = JSON.stringify(e.choices ?? []); if (!ma.includes(`"khao_hach_duoc":"${n}"`) && !ma.includes(`"khao_hach_duoc":{"nghe":"${n}"`)) continue; const tong = e.kind === 'tong_mon' || e.tags?.noi?.some?.(x => /tong|mon_phai/.test(x)); if (tong) t.add('tông môn có nghề này'); else if (e.dia_diem) t.add(e.ten); } return [...t].slice(0, 5); }, []);
}
const phamCua = d => im(() => TT.content.items.get(d.ra).pham_cap, 1) ?? 1;
const giaCua = id => im(() => TT.content.items.get(id).gia, 0) ?? 0;
function congThucTom(c, n, d) {
  const i = TT.content.items.get(d.ra), tui = c.nv?.tuiDo ?? {}, chu = (d.chu ?? []).map(x => ({ id: x.id, ten: ten(x.id), so: x.so, co: tui[x.id] ?? 0 }));
  const von = chu.reduce((a, x) => a + giaCua(x.id) * x.so, 0) + (d.linh_thach ?? 0), sp = im(() => (d.so ?? dfNghe(n).so)[1], 1) ?? 1;
  const p = c.nv ? im(() => L('progress/crafting').previewCraft(c.ctx, { dp: d.id, phu: [], hoa: 'on', soMe: 1 }, goi('progress/craft_base', 'localVenue', c.ctx))) : null;
  return { id: d.id, ra: d.ra, ten: i?.ten ?? d.ten, pham: i?.pham_cap ?? 1, dung: i?.mo_ta ?? '', chu, phu: (d.phu ?? []).map(x => `${x.so ?? 1} ${(L('kernel/labels')?.TEN_LOAI_ITEM?.[x.loai] ?? 'phụ liệu').toLowerCase()} ${x.pham ? tenPham(x.pham) + ' trở lên' : ''}`.trim()), tien: d.linh_thach ?? 0, von, gia: (i?.gia ?? 0) * sp, so: sp, hong: p?.fail, du: chu.every(x => x.co >= x.so) };
}
function hocNghe(c, n) {
  const df = dfNghe(n), bai = KT.find(e => e.nghe === n), nv = c.nv, st = nv?.nghe?.[n], bac = st?.bac ?? 0, tran = goi('progress/craft_base', 'gradeCapOf', bac, nv?.canhGioi ?? 0) ?? 2;
  const all = [...TT.content.donPhuong.values()].filter(d => d.nghe === n), biet = all.filter(d => nv?.donPhuong?.includes(d.id)), lo = trangBi(c, n), ke = [], dc = df?.dungCu ?? 'dụng cụ';
  // công thức nên học trước: phẩm thấp, nguyên liệu rẻ, bán không lỗ
  const day = (goi('progress/crafting', 'teachableRecipes', c.ctx, n, Math.min(tran, 3)) ?? all.filter(d => phamCua(d) <= tran && !d.nguon?.includes('co'))).filter(d => !nv?.donPhuong?.includes(d.id));
  const goiY = day.map(d => congThucTom({ ...c, nv: null }, n, d)).filter(x => x.von > 0).sort((a, b) => Math.abs(a.pham - (st ? tran : 1)) - Math.abs(b.pham - (st ? tran : 1)) || (b.gia - b.von) - (a.gia - a.von)).filter((x, i, a) => a.findIndex(y => y.ra === x.ra) === i).slice(0, 4);
  const luyen = biet.map(d => congThucTom(c, n, d)).filter(x => x.pham <= tran + 1).sort((a, b) => Math.abs(a.pham - tran) - Math.abs(b.pham - tran) || (a.hong ?? 1) - (b.hong ?? 1)).slice(0, 4);
  const noi = noiThi(n), chan = nv ? goi('progress/craft_exam', 'examBlockers', c.ctx, n) : null, phi = nv ? goi('progress/craft_exam', 'examFee', c.ctx, n, 'linh_thach') : null, odds = nv && st ? goi('progress/craft_exam', 'examOdds', c.ctx, n, 'on') : null, tl = bacKe(bac);
  const dcRe = [...TT.content.items.values()].filter(i => i.dung_cu === n && i.pham_cap < 8).sort((a, b) => (a.gia ?? 0) - (b.gia ?? 0));
  if (nv) {
    if (!biet.length) ke.push(`Học bí phương đầu tiên: ${goiY[0] ? `${goiY[0].ten} (${goiY[0].chu.map(x => `${x.so} ${x.ten}`).join(', ')})` : 'món phẩm thấp nhất nơi dạy có'}.`);
    if (!lo) ke.push(`Mua ${dc}: rẻ nhất là ${dcRe[0]?.ten ?? dc}${dcRe[0]?.gia ? ` (giá gốc ${so(dcRe[0].gia)})` : ''}, rồi đeo vào hàng Trang bị.`);
    else { const tot = dcRe.filter(i => (i.canh_gioi ?? 0) <= nv.canhGioi).pop(); if (lo.pham_cap < tran && tot && tot.pham_cap > lo.pham_cap) ke.push(`Đổi ${dc} tốt hơn khi có tiền: ${tot.ten} (${tenPham(tot.pham_cap)}, giá gốc ${so(tot.gia)}).`); }
    if (biet.length && st) {
      if (chan && !chan.length) ke.unshift(`Đi khảo hạch lên ${tenBac(n, bac + 1)}: đủ điều kiện rồi.${phi ? ` Lệ phí ${so(phi)} linh thạch.` : ''}${odds?.pass ? ` Dùng lửa nhỏ, tỉ lệ đỗ chừng ${pt(odds.pass)}.` : ''}`);
      else if (tl) {
        const m = luyen[0], con = Math.max(0, tl.kinhNghiem - (st.kinhNghiem ?? 0));
        if (con > 0 && m) { const f = hang('crafting.CRAFT_FIRE.on.exp', .75), h = m.hong ?? .3, moi = m.pham * f * (h * .5 + (1 - h) * 1.5) * (m.pham === tran ? 1 : m.pham > tran ? 1.5 : bac === 0 ? 1 : m.pham === tran - 1 ? .25 : 0); ke.push(`Luyện ${m.ten} bằng lửa nhỏ${m.hong !== undefined ? ` (hỏng chừng ${pt(m.hong)})` : ''}. Còn thiếu ${so(con, 0)} kinh nghiệm, ${moi > 0 ? `ước chừng ${Math.max(1, Math.ceil(con / moi))} mẻ` : 'nhưng món này quá dễ so với tay nghề, luyện bao nhiêu cũng không lên'}.`); if (m.pham < tran && goiY[0]) ke.push(`Món này dễ hơn tay nghề nên lên chậm. Học thêm món ${tenPham(tran)}: ${goiY[0].ten}.`); const thieu = m.chu.filter(x => x.co < x.so); if (thieu.length) ke.push(`Còn thiếu nguyên liệu: ${thieu.map(x => `${x.ten} (có ${x.co}/${x.so})`).join(', ')}.`); }
        if (nv.canhGioi < tl.canhGioi) ke.push(`Lên ${tenCG(tl.canhGioi)} rồi mới thi bậc kế được.`);
      } else ke.push('Đã tới bậc cao nhất của nghề này.');
    }
    const p = (goi('progress/craft_insight', 'craftPace', nv) ?? []).find(x => x.craft === n); if (p && !p.ready) ke.push(p.text);
  }
  const muc = !nv ? 0 : !biet.length ? 1 : !lo ? 2 : (chan && !chan.length) ? 4 : 3;
  return { id: n, ten: tenNghe(n), bai, st, bac, tenBac: st ? tenBac(n, bac) : 'chưa vào nghề', kn: st?.kinhNghiem ?? 0, can: tl?.kinhNghiem, ke, goiY, luyen, noi, chan, phi, odds, lo, dcRe, tran, buoc: muc, dc, chiSo: df?.chiSo ?? [], loi: LOI_HAY_GAP[n] ?? [], bacs: (L('balance/crafting')?.BAC_NGHE ?? []).map((x, i) => [tenBac(n, i), so(x.kinhNghiem, 0), tenCG(x.canhGioi)]) };
}
const CAC_BUOC = ['Học một bí phương', 'Mua và đeo dụng cụ', 'Gom nguyên liệu, tìm chỗ luyện', 'Luyện món vừa tay nghề', 'Khảo hạch lên bậc'];
