// ===== Túi đồ: món nào dùng, món nào giữ, món nào bán. Chỉ bán khi người chơi bấm và đồng ý. =====
const conTrongTui = (c, id) => goi('character/tui_do', 'spareInBag', c.nv, TT.content, id) ?? c.nv.tuiDo?.[id] ?? 0;
const DO_XEP = ['cong_phap', 'phap_khi'];
// Món nào đang là nguyên liệu của công thức đã học: Map(id -> [tên thành phẩm])
function canChoNghe(c) {
  const m = new Map(), them = (id, t) => { if (id) (m.get(id) ?? m.set(id, []).get(id)).push(t); };
  for (const id of c.nv.donPhuong ?? []) {
    const d = TT.content.donPhuong.get(id); if (!d) continue; const ra = ten(d.ra);
    for (const p of d.phu ?? []) if (p?.loai) (m.phu ??= []).push({ ...p, ra });                     // phụ liệu khai theo loại và hệ, không ghi tên món
    im(() => JSON.stringify(d, (k, v) => { if (typeof v === 'string' && v.startsWith('item.') && v !== d.ra && v !== d.ra_cuc) them(v, ra); return v; }));
  }
  return m;
}
// Luật an toàn: nhóm "bán" chỉ được chứa đồ thừa chắc chắn. Có bất kỳ lý do nào dưới đây thì không bao giờ vào nhóm bán, kể cả khi luật phía sau xếp nhầm.
const PHAM_QUY = 5;                                              // từ phẩm Thiên trở lên: luôn để người chơi tự quyết
function lyDoGiu(c, i, nghe) {
  const id = i.id, tag = i.tag ?? [], viec = (c.run.viecNhan ?? []).find(v => v?.need?.item === id);
  if (viec) return ['giu', `Đang nhận việc cần giao ${viec.need.n ?? 1} món này.`];
  if (c.run.tongMon?.order?.id === id) return ['giu', 'Tông môn đang cần món này, đem về nộp.'];
  if (i.theo_kiep) return ['giu', 'Bảo vật mang được qua kiếp sau, sức mạnh lớn theo cảnh giới của ngươi. Đừng bán.'];
  if (i.noi_tai && Object.keys(i.noi_tai).length) return ['giu', 'Chỉ cần nằm trong túi là có tác dụng.'];
  if (!(i.gia > 0) || tag.some(t => ['chi_khai_bao', 'nhiem_vu', 'rieng_bi_canh'].includes(t))) return ['giu', 'Đồ riêng, khó kiếm lại. Chạm vào tên để xem công dụng.'];
  if (i.khuon || i.puppet_relic || i.mang || i.fowl) return ['giu', 'Dùng để tạo hoặc nâng khôi lỗi, ngự linh.'];
  if (i.ngu_linh) return ['xem', 'Công pháp ngự linh. Còn nuôi con hợp với nó thì giữ.'];
  if (i.luyen_hoa) return ['dung', 'Luyện hóa khi bế quan để thêm tu vi.'];
  if (['yeu_tai', 'nguyen_lieu'].includes(i.loai) && i.dung?.length) { const d = congDung(i); return ['dung', d.length ? `Dùng được ngay: ${lietKe(d.slice(0, 2))}.` : 'Dùng được ngay, chạm vào tên để xem.']; }
  const p = (nghe.phu ?? []).find(x => x.loai === i.loai && (!x.he?.length || x.he.some(h => i.he?.includes(h))) && (i.pham_cap ?? 1) >= (x.pham ?? 1)); if (p) return ['giu', `Làm phụ liệu khi chế ${p.ra}.`];
  if ((i.pham_cap ?? 1) >= PHAM_QUY) return ['xem', `Phẩm ${tenPham(i.pham_cap)}, hiếm. Mèo không tự xếp vào đồ thừa.`];
  return null;
}
// { nhom: 'dung' | 'giu' | 'ban' | 'xem' | 'nl', vi } cho một món trong túi
function xetMon(c, id, nghe = canChoNghe(c)) {
  const x = xetMonGoc(c, id, nghe); if (!x || x.nhom !== 'ban' && x.nhom !== 'nl') return x;
  let l; try { l = lyDoGiu(c, x.i, nghe); } catch (e) { ghi('xét món', String(e?.message ?? e)); l = ['xem', 'Chưa xét chắc được món này.']; }
  if (l) { x.nhom = l[0]; x.vi = l[1]; } return x;
}
function xetMonGoc(c, id, nghe) {
  const i = TT.content.items.get(id), nv = c.nv, cg = nv.canhGioi; if (!i) return null;
  const r = (nhom, vi) => ({ id, i, nhom, vi, so: conTrongTui(c, id) });
  const don = c.run.tongMon?.order?.id;
  if (don === id) return r('giu', 'Tông môn đang cần món này, đem về nộp.');
  if (i.loai === 'don_phuong') return nv.donPhuong?.includes(i.day) ? r('ban', 'Ngươi đã học công thức này rồi.') : r('dung', 'Học được công thức mới. Xem có hợp nghề của ngươi không.');
  if (i.loai === 'dan_duoc' || i.loai === 'linh_duoc') {
    const uong = im(() => i.dung?.length || i.tu_luyen || i.dot_pha || i.tran, false);
    if (i.dot_pha) { const k = i.dot_pha.canh_gioi; if (k === undefined || k === cg + 1) return r('giu', `Để dành uống khi đột phá lên ${tenCG(cg + 1)}.`); if (k > cg + 1) return r('giu', `Để dành cho lần đột phá lên ${tenCG(k)}.`); return r('ban', 'Ngươi đã qua lần đột phá dùng viên này.'); }
    if (i.tu_luyen) { const k = i.tu_luyen.canh_gioi; if (k === undefined || k === cg) return r('dung', 'Uống ngay trước khi bế quan để tu nhanh hơn.'); return k < cg ? r('ban', `Chỉ có tác dụng ở ${tenCG(k)}, ngươi đã qua.`) : r('giu', `Để dành tới ${tenCG(k)}.`); }
    const chua = (i.dung ?? []).some(d => d.heal); if (chua) return nv.thuongThe > 0 ? r('dung', 'Ngươi đang bị thương, dùng để chữa.') : r('giu', 'Thuốc chữa thương, luôn nên có vài viên.');
    if (i.tran) return r('giu', 'Dùng trong trận để hồi sức.');
    if (nghe.has(id)) return r('giu', `Nguyên liệu để chế ${lietKe([...new Set(nghe.get(id))].slice(0, 2))}.`);
    if (uong) {
      const co = k => (i.dung ?? []).some(d => d[k] !== undefined);
      if (co('unlock_cell')) { const t = (nv.kinhMach?.trangThai ?? []).filter(x => x === 'tac').length; return t ? r('dung', `Ngươi có ${t} ô kinh mạch bị tắc, mỗi viên mở một ô.`) : r('giu', 'Mở ô kinh mạch bị tắc. Hiện ngươi không có ô nào tắc.'); }
      if (co('heal_breakthrough_scar')) return r('giu', 'Chữa vết rạn sau khi đột phá thất bại. Để phòng.');
      const d = congDung(i); return r('dung', d.length ? `Công dụng: ${lietKe(d.slice(0, 2))}.` : i.mo_ta ? String(i.mo_ta) : 'Uống được.'); }
  }
  if (nghe.has(id)) return r('giu', `Nguyên liệu để chế ${lietKe([...new Set(nghe.get(id))].slice(0, 2))}.`);
  if (DO_XEP.includes(i.loai)) {
    const kem = cg - (i.canh_gioi ?? 0); if ((i.canh_gioi ?? 0) > cg) return r('giu', `Dùng được khi lên ${tenCG(i.canh_gioi)}.`);
    if (kem >= 2) return r('ban', `Thấp hơn ngươi ${kem} cảnh giới, lắp vào cũng yếu.`);
    return r('xem', 'Còn hợp cảnh giới. Vào mục Kinh mạch để mèo thử xem lắp vào có mạnh hơn không.');
  }
  if (['phuong_tien', 'tru_vat', 'dung_cu', 'di_hoa'].includes(i.loai)) {
    const o = goi('character/tui_do', 'oTrangBiCua', TT.content, id), dang = o && trangBi(c, o);
    if (i.loai === 'di_hoa') return r('giu', 'Dị hỏa hiếm, dùng để đổi hoặc nuôi ngọn lửa đang có.');
    if (dang && dang.id !== id) { const kem = ['pham_cap', 'di_lai', 'tui', 'tru_vat', 'tam', 'bo_chay', 'duoi_theo', 'phuc_kich', 'than_phap'].every(k => (dang[k] ?? 0) >= (i[k] ?? 0)) && ['bay', 'vuot_bien'].every(k => !i[k] || dang[k]) && !i.bi_dong && !i.net;
      if (kem) return r('ban', `${dang.ten} ngươi đang đeo hơn hoặc ngang nó ở mọi mặt.`); return r('xem', `So với ${dang.ten} đang đeo thì mỗi món hơn một mặt${i.vuot_bien && !dang.vuot_bien ? ', món này vượt biển được' : i.bay && !dang.bay ? ', món này bay được' : ''}.`); }
    return (i.canh_gioi ?? 0) > cg ? r('giu', `Đeo được khi lên ${tenCG(i.canh_gioi)}.`) : r('dung', dang ? `Có vẻ tốt hơn ${dang.ten} ngươi đang đeo.` : 'Ngươi chưa đeo món nào loại này.');
  }
  if (i.loai === 'phu_luc' || i.loai === 'tran_ban') return (cg - (i.canh_gioi ?? cg)) >= 2 ? r('xem', 'Cảnh giới thấp hơn ngươi. Loại đánh trận thì yếu, còn loại dịch chuyển, tìm đường, truyền tin thì vẫn dùng tốt.') : r('giu', i.loai === 'phu_luc' ? 'Ném trong trận khi nguy cấp.' : 'Đặt khi bế quan hoặc trong trận.');
  if (['trung_thu', 'lenh_bai', 'khac', 'tran_van', 'puppet_part'].includes(i.loai)) return r('giu', { trung_thu: 'Ấp ra linh thú.', lenh_bai: 'Có tác dụng khi gặp đúng nơi hoặc đúng người.' }[i.loai] ?? 'Có công dụng riêng, chạm vào tên để xem.');
  if (i.loai === 'dac_san') return r('giu', 'Hàng buôn: đem sang nước khác bán được giá hơn, đừng bán ở nơi vừa mua.');
  if (['yeu_tai', 'nguyen_lieu', 'linh_duoc'].includes(i.loai)) { const d = goi('world/lookup', 'itemUses', c.ctx, id); if (!Array.isArray(d)) return r('xem', 'Chưa tra được công dụng trong bản game này.'); return d.length ? r((i.pham_cap ?? 1) >= 4 ? 'giu' : 'nl', chuTen(d[0].text).replace(/\s*Cần có bí phương tương ứng\.?/, '')) : r('ban', 'Ngươi chưa có việc gì cần tới nó.'); }
  return r('xem', 'Chạm vào tên để xem kỹ.');
}
function soiTui(c) {
  const nghe = canChoNghe(c), khoa = new Set(c.nv.lockedItems ?? []), ra = [];
  for (const id of Object.keys(c.nv.tuiDo ?? {})) {
    if (!(conTrongTui(c, id) > 0)) continue; const x = im(() => xetMon(c, id, nghe), null); if (!x) continue;
    x.khoa = khoa.has(id); x.gia = (x.i.gia ?? 0) * x.so; if (x.khoa && (x.nhom === 'ban' || x.nhom === 'nl')) { x.nhom = 'giu'; x.vi = 'Ngươi đã khóa món này. ' + x.vi; } ra.push(x);
  }
  return ra;
}
// Bảo khố của tông cũng là một "tiệm" nhưng đưa đồ vào là NỘP lấy cống hiến, không phải bán: mèo không đụng tới
const laTiemBan = () => { const s = im(() => TT.game.shopView(), null); return !!s && s.currency === 'linh_thach' && !s.offering; };
const dangOTiem = c => laTiemBan() && !!c.run.active;
// Hỏi thêm chính bộ lọc Bán nhanh của game: món nào game coi là không nên bán gộp thì mèo cũng bỏ ra
function gameChoBan(c, ds) {
  const f = L('encounter/shop/trade')?.previewBulkSell; if (typeof f !== 'function') return ds;
  // hỏi từng món một: hỏi cả lô thì game chia tiền của tiệm cho cả túi, món thừa bị gạt ra oan
  return ds.filter(x => { const p = im(() => f(c.ctx, { kinds: [x.i.loai], maxGrade: PHAM_QUY - 1, keepEach: 0, query: x.i.ten }), null), k = p?.skipped; if (!p?.lines) return true; return p.lines.some(l => l.itemId === x.id) || !!k?.overFunds && !k.relic && !k.unsellable; });
}
const dsBan = c => gameChoBan(c, soiTui(c).filter(x => x.nhom === 'ban')).sort((a, b) => b.gia - a.gia);
async function banHet(ds, ve) {
  if (!laTiemBan()) { MOD.ui.toast('Chỗ này không trả linh thạch nên mèo không bán gộp. Vào một tiệm thường rồi bấm lại.'); return; }
  ds = gameChoBan(taoC(), ds).sort((a, b) => b.gia - a.gia);
  const G = TT.game, gia = x => im(() => G.shopSellQuote(x.id, x.so), 0) ?? 0, duoc = ds.map(x => ({ ...x, tra: gia(x) })).filter(x => x.tra > 0), tong = duoc.reduce((s, x) => s + x.tra, 0);
  if (!duoc.length) { MOD.ui.toast('Tiệm này không mua món nào trong nhóm đó. Thử Phường thị tu sĩ hoặc tiệm khác.'); return; }
  if (!await MOD.ui.confirm({ title: `Bán ${duoc.length} loại đồ?`, text: `${lietKe(duoc.slice(0, 40).map(x => `${x.i.ten} ×${so(x.so, 0)}`))}${duoc.length > 40 ? ` và ${duoc.length - 40} loại rẻ hơn` : ''}. Tiệm trả khoảng ${so(tong, 0)} linh thạch.`, ok: 'Bán' })) return;
  const cu = TT.state().run.nhanVat.linhThach; let xong = 0;
  const c1 = taoC(), nghe1 = canChoNghe(c1), khoa1 = new Set(c1.nv.lockedItems ?? []);           // hỏi xong mới bán, nên xét lại từng món theo lúc này
  for (const x of duoc) { if (khoa1.has(x.id) || xetMon(c1, x.id, nghe1)?.nhom !== x.nhom || conTrongTui(c1, x.id) < x.so) continue; try { G.shopSell(x.id, x.so); if (!(conTrongTui(taoC(), x.id) >= x.so)) xong++; } catch (e) { ghi('bán', String(e)); } }
  const het = xong < duoc.length ? ` Còn ${duoc.length - xong} loại chưa bán được, thường do tiệm hết tiền: thử tiệm khác.` : ''; im(() => TT.state().run?.thongBao && TT.game.dongThongBao());
  MOD.ui.toast(`Đã bán ${xong} loại, được ${so(TT.state().run.nhanVat.linhThach - cu, 0)} linh thạch.${het}`); ve();
}
TAB_THEM.push({ id: 'tui', ten: 'Túi đồ', thu_tu: 35, ve(h, { V, mo, ve, c }) {
  if (!c.nv) { h.append(el('p', '', 'Vào một kiếp rồi mở lại mục này.')); return; }
  const a = soiTui(c), o = goi('character/tui_do', 'sucChua', c.nv, TT.content), dung = (goi('character/tui_do', 'oTui', c.nv, TT.content) ?? []).length;
  h.append(V.chu(`Túi có ${a.length} loại đồ${o ? `, dùng ${dung}/${o} ô${o - dung <= 5 ? ', sắp đầy' : ''}` : ''}. Mèo chia giúp theo nhân vật của ngươi. Chạm vào tên món để hỏi kỹ.`, 'mbt-mo'));
  const N = [['dung', 'Nên dùng'], ['ban', 'Bán được'], ['nl', 'Nguyên liệu chưa dùng tới'], ['xem', 'Nên xem lại'], ['giu', 'Nên giữ']], tiem = dangOTiem(c);
  for (const [k, t] of N) {
    const d = a.filter(x => x.nhom === k).sort((x, y) => y.gia - x.gia || y.so - x.so); if (!d.length) continue;
    const tong = d.reduce((s, x) => s + x.gia, 0), dai = b => { b.append(el('ul', 'mbt-tui', d.map(x => { const li = el('li', 'mbt-mt', V.icon(x.id)), nd = el('div', 'mbt-nd', V.nut(`${x.i.ten}${x.so > 1 ? ' ×' + so(x.so, 0) : ''}`, () => mo('mon:' + x.id), 'link', 'sm'), el('div', 'mbt-mo', x.vi)); li.append(nd);
      if (k === 'ban' || k === 'nl' || x.khoa) li.append(V.nut(x.khoa ? 'Mở khóa' : 'Giữ lại', () => { im(() => TT.game.toggleItemLock(x.id)); ve(); }, 'ghost', 'xs')); return li; }))); };
    if (k === 'ban') { h.append(el('div', 'mbt-h', `${t} (${d.length}), giá gốc khoảng ${so(tong, 0)} linh thạch`)); h.append(tiem ? el('div', 'mbt-nut', V.nut('Bán hết nhóm này ở tiệm đang mở', () => banHet(d, ve), 'primary')) : V.chu('Vào một tiệm rồi mở lại mục này, mèo sẽ bán cả nhóm một lần. Món nào tiếc thì bấm Giữ lại.', 'mbt-mo')); dai(h); }
    else h.append(V.gap(`${t} (${d.length})`, b => { if (k === 'nl') { b.append(V.chu('Ngươi chưa học công thức nào cần mấy món này. Định học nghề thì giữ lại, còn không thì bán cho trống túi.', 'mbt-mo')); if (tiem) b.append(el('div', 'mbt-nut', V.nut('Bán hết nhóm này ở tiệm đang mở', () => banHet(d, ve)))); } dai(b); }, k === 'dung'));
  }
} });
SOI_THEM.push({ ten: 'Túi đồ', soi(c) {
  const ra = [], o = goi('character/tui_do', 'sucChua', c.nv, TT.content), d = (goi('character/tui_do', 'oTui', c.nv, TT.content) ?? []).length;
  if (o && o - d <= 3) ra.push({ muc: o - d <= 0 ? 1 : 2, viec: `Dọn túi: ${o - d <= 0 ? 'túi đã đầy' : `chỉ còn ${o - d} ô trống`}.`, vi: 'Túi đầy thì nhặt đồ sẽ phải bỏ lại.', nut: { ten: 'Xem nên bán gì', lam: () => moMeo('tab:tui') } });
  return ra;
} });
const banThua = c => banHet(dsBan(c), () => { });
// Màn tiệm che hết bảng mèo, nên nút bán hiện ngay trên màn tiệm
KHOI_DONG.push({ ten: 'Nút bán ở tiệm', chay(tt) {
  document.getElementById('mbt-nut-ban')?.remove(); const n = document.createElement('div'); n.id = 'mbt-nut-ban'; n.style.cssText = 'position:fixed;left:50%;bottom:34px;transform:translateX(-50%);display:none;gap:8px;z-index:70'; document.body.append(n);
  let cu = ''; const xem = () => im(() => {
    const r = tt.state().run, mo = r?.active && !r.tran && kho.doc('nut_ban', true) && laTiemBan(); if (!mo) { if (cu) { cu = ''; n.style.display = 'none'; n.replaceChildren(); } return; }
    const k = [r.active.id, r.nhanVat.linhThach, Object.keys(r.nhanVat.tuiDo ?? {}).length, (r.nhanVat.lockedItems ?? []).length].join(); if (k === cu) return; cu = k;
    const d = dsBan(taoC()).filter(x => (im(() => tt.game.shopSellQuote(x.id, x.so), 0) ?? 0) > 0); if (!d.length) { n.style.display = 'none'; return; }
    n.replaceChildren(boVe().nut(`Mèo: bán ${d.length} món thừa`, () => banHet(d, () => { cu = '-'; xem(); }), 'primary')); n.style.display = 'flex';
  });
  tt.subscribe(() => setTimeout(xem, 150)); setInterval(xem, 1200);
} });
