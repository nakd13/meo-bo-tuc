// ===== "Quanh đây": chuyện gì đang ở gần, đi mất bao lâu, có kịp và có nguy hiểm không =====
const boKyHieu = s => String(s ?? '').replace(/[\uE000-\uF8FF]/g, '').trim();
const daMo = (c, slot) => goi('world/suong', 'slotDaMo', c.ctx, slot) !== false;
const conBaoLau = y => y < .09 ? 'vài ngày' : namDi(y).replace('khoảng ', 'chừng ');
const LOC_QUANH = [['tat', 'Tất cả'], ['su_kien', 'Sự kiện'], ['mua_ban', 'Tiệm, chợ, nghề'], ['bi_canh', 'Bí cảnh'], ['the_cuc', 'Thế cục'], ['viec', 'Chuyện dở, việc tông'], ['nguoi', 'Người quen']];
const MUC_NGUY = { an_toan: ['Có đánh nhau, ngươi chắc thắng.', 0], ngang_suc: ['Có đánh nhau, thắng được nhưng dễ bị thương.', 1], hiem: ['Nguy hiểm: dự đoán ngươi thua.', 2], tu_dia: ['Tử địa: kẻ ở đó mạnh hơn ngươi nhiều, đừng tới.', 2], unknown: ['Có đánh nhau và thần thức không dò ra sức địch. Coi như đánh là thua.', 2], chua_ro: ['Có đánh nhau, chưa rõ sức kẻ địch.', 1] };

// Dự đoán của chính game cho một trận đánh yêu thú ở nơi khác. dau: con đầu đàn.
function doanTran(c, slot, id, { dau = false, enc } = {}) {
  const en = im(() => TT.content.enemies.get(id)); if (!en) return null;
  const x = { ...c.ctx, noi: slot, readCache: undefined, sharedCache: undefined, enc: enc ?? undefined, run: slot === c.run.viTri ? c.run : { ...c.run, viTri: slot, active: undefined } };
  // con từ Trúc Cơ trở lên có bậc nhỏ ngẫu nhiên: xét luôn bậc cao nhất cho chắc
  const e = { combat: id, ...(dau ? { muc: 'tinh_anh' } : {}), ...(en.canh_gioi >= 2 && en.tieu_canh_gioi === undefined ? { tieu_canh_gioi: 3 } : {}) };
  return goi('encounter/choice_risk', 'combatRisk', x, id, e)?.level ?? null;
}
// Việc có hạn: việc tông giao, việc đã nhận, chuyện đang dở, mốc bị trục xuất. Dùng chung với phần Săn hộ.
function viecCoHan(c) {
  const run = c.run, nam = run.nam, ra = [], them = (id, ten, slot, con) => { if (!Number.isFinite(con)) return; const n = slot && c.ctx.world.hasSlot?.(slot) !== false ? noiDi(c, slot) : null; ra.push({ id, ten, con, n, toi: n?.nam ?? 0, kip: con > 0 && !n?.chan && (n?.nam ?? 0) < con }); };
  im(() => { const t = run.tongMon, d = t?.duty; if (d?.deadline && (d.done ?? 0) < (d.need ?? 1)) them('tong_giao', 'việc tông môn giao', t.slot, d.deadline - nam); });
  im(() => { const n = goi('progress/tong_mon', 'yearsUntilExpelled', c.ctx); if (typeof n === 'number') them('truc_xuat', 'về tông trình diện', run.tongMon.slot, n); });
  im(() => { for (const v of run.viecNhan ?? []) if (v.hetHanNam) them('viec|' + v.id, `việc đã nhận "${boKyHieu(chuTen(v.ten))}"`, v.slot, v.hetHanNam - nam); });
  im(() => { for (const n of Object.values(run.nodes ?? {})) if (n.encounter && !n.viec && n.hetHanNam) { const d = goi('world/noi', 'describeNode', c.ctx, run, n.slot); if (d?.chuoi) them('chuyen|' + n.slot, `chuyện đang dở "${tenNode(d)}"`, n.slot, n.hetHanNam - nam); } });
  return ra.sort((a, b) => a.con - b.con);
}
const tenNode = d => boKyHieu(chuTen(d?.ten)).replace(/,\s*còn [^,]*$/, '') || 'chuyện lạ';
const BI_CANH_VAO = () => im(() => [...TT.content.encounters.values()].filter(e => e.kind === 'bi_canh' && e.tien_ich && e.requires?.dai_bi_canh), []);
const khuonBC = e => im(() => { const id = JSON.stringify(e.choices ?? []).match(/"khuon":"([^"]+)"/)?.[1] ?? e.requires?.dai_bi_canh; return TT.content.realmTemplates.get(id); }, null);
let NHO_TIEM = null;                                             // tên cơ sở -> có phải chỗ mua bán, chỗ thi nghề không
function loaiCoSo() {
  const E = TT.content.encounters; if (NHO_TIEM?.E === E && NHO_TIEM.n === E.size) return NHO_TIEM;
  const m = new Map(), thi = new Map(); for (const e of E.values()) if (e.tien_ich && e.ten) { const g = /dau_gia/.test(e.id) || /[Đđ]ấu giá/.test(e.ten); if (e.kind === 'cua_hang' || g) m.set(e.ten, g ? 'dau_gia' : 'tiem'); }
  for (const n of dsNghe()) for (const t of im(() => noiThi(n), []) ?? []) (thi.get(t) ?? thi.set(t, []).get(t)).push(tenNghe(n));
  return NHO_TIEM = { E, n: E.size, m, thi };
}
function dsQuanh(c) {
  const run = c.run, w = c.ctx.world, nam = run.nam, cg = c.nv.canhGioi, ra = [];
  const phan = (ten, f) => { try { f(); } catch (e) { LOI_DOC.set('quanh.' + ten, String(e?.message ?? e)); } };
  phan('su_kien', () => {
    for (const n of Object.values(run.nodes ?? {})) {
      if (!n.encounter || n.viec) continue; const d = goi('world/noi', 'describeNode', c.ctx, run, n.slot), e = TT.content.encounters.get(n.encounter); if (!d || !e) continue;
      if (!d.chuoi && !daMo(c, n.slot)) continue;                // còn dưới mây thì bản đồ cũng chưa cho thấy
      const x = { loai: d.chuoi ? 'viec' : 'su_kien', ten: d.an ? 'Điều bí ẩn' : tenNode(d), nhan: d.chuoi ? 'chuyện đang dở' : n.npc ? 'người quen' : 'sự kiện', slot: n.slot, con: n.hetHanNam ? n.hetHanNam - nam : null };
      if (!d.an) {
        const t = e.tags?.canh_gioi; if (t && (t[0] > 0 || t[1] < c0() - 1)) { x.cg = `Dành cho ${cgSK(e)}`; if (cg < t[0]) x.duoi = true; }
        const dich = e.kind === 'chien_dau' ? Object.values(n.vars ?? {}).find(v => typeof v === 'string' && im(() => TT.content.enemies.get(v)?.loai === 'yeu_thu')) : null;
        x.nguy = e.kind === 'chien_dau' ? MUC_NGUY[dich ? doanTran(c, n.slot, dich, { enc: { id: e.id, slot: n.slot, vars: n.vars, nodeFlags: {} } }) ?? 'chua_ro' : 'chua_ro'] : [].concat(e.tags?.tinh_chat ?? []).includes('nguy_hiem') ? ['Có thể gặp nguy hiểm.', 1] : null;
      }
      ra.push(x);
    }
  });
  phan('mua_ban', () => {
    const K = loaiCoSo(), W = L('world/noi'), a = w.slots.filter(s => !s.an && im(() => W.isPlace(c.ctx, s.id)) && daMo(c, s.id)).map(s => [w.distance(run.viTri, s.id), s.id]).sort((x, y) => x[0] - y[0]).slice(0, 18);
    for (const [, slot] of a) {
      const f = [...new Set(im(() => TT.game.facilitiesAt(slot), []) ?? [])], ban = f.filter(t => K.m.has(t)), thi = f.filter(t => K.thi.has(t)), gia = ban.filter(t => K.m.get(t) === 'dau_gia');
      if (!ban.length && !thi.length) continue;
      const cho = gia.length ? (goi('world/the_gioi', 'knownWaits', c.ctx, slot) ?? []).find(x => /danh mục/.test(x.ten)) : null;
      ra.push({ loai: 'mua_ban', nhan: gia.length ? 'có đấu giá' : 'tiệm, chợ', ten: '', slot, phu: [...gia, ...ban.filter(t => !gia.includes(t))].slice(0, 6).join(', '), them: [cho ? `Đấu giá thay hàng sau ${conBaoLau(cho.hen - nam)}.` : '', thi.length ? `Thi lên bậc nghề ${lietKe([...new Set(thi.flatMap(t => K.thi.get(t)))])} ở ${lietKe(thi, 'hoặc')}.` : ''].filter(Boolean).join(' ') });
    }
  });
  phan('bi_canh', () => {
    const W = L('world/noi'); if (!W?.secretRealmWindow) return; const r = [];
    for (const s of w.slots) {
      if (s.an || !daMo(c, s.id)) continue; const k = im(() => W.secretRealmWindow(c.ctx, run, s.id)); if (!k || (!k.open && k.opensAt - nam > 3)) continue;
      const biet = heLo() || run.daKhamPha.includes(s.id), e = biet ? im(() => W.secretRealmType(c.ctx, run, s.id)) : null, khoa = e ? goi('world/noi', 'realmLockReason', e, cg) : '';
      r.push({ loai: 'bi_canh', nhan: 'bí cảnh', ten: e ? chuTen(e.ten) : 'Bí cảnh chưa rõ loại', slot: s.id, mo: k.open, con: k.open ? k.closesAt - nam : null, sau: k.open ? 0 : k.opensAt - nam, cg: e ? `Dành cho ${cgSK(e) || 'mọi cảnh giới'}` : '', duoi: !!khoa, khoa, tpl: e ? khuonBC(e) : null, nguy: e && [].concat(e.tags?.tinh_chat ?? []).includes('nguy_hiem') ? ['Bên trong nguy hiểm.', 1] : null, roi: im(() => run.noiChon[s.id].enteredCycle === k.cycle, false) });
    }
    for (const e of BI_CANH_VAO()) {                             // bí cảnh lớn mở theo thời cuộc, cửa vào có ở nhiều nơi
      const t = im(() => TT.content.realmTemplates.get(e.requires.dai_bi_canh)), noi = ra.filter(x => x.loai === 'mua_ban').map(x => x.slot).concat(run.viTri).find(x => (im(() => TT.game.facilitiesAt(x), []) ?? []).includes(e.ten)); if (!noi) continue;
      const v = (run.theGioi?.dangDien ?? []).filter(x => x.denNam > nam && im(() => (TT.content.theCuc.get(x.id)?.encounter ?? []).includes(e.id), false))[0], g = e.tags?.canh_gioi;
      r.push({ loai: 'bi_canh', nhan: 'bí cảnh lớn', ten: chuTen(t?.ten ?? e.ten), slot: noi, mo: true, con: v ? v.denNam - nam : null, cg: g ? `Dành cho ${cgSK(e)}` : '', duoi: !!g && cg < g[0], tpl: t, them: `Vào bằng việc "${e.ten}" tại nơi đó.`, nguy: ['Bên trong nguy hiểm.', 1] });
    }
    ra.push(...r.sort((a, b) => !!b.mo - !!a.mo).slice(0, 12));
  });
  phan('the_cuc', () => { for (const x of run.theGioi?.dangDien ?? []) if (x.daBiet && x.denNam > nam && x.slot) { const d = im(() => TT.content.theCuc.get(x.id)); ra.push({ loai: 'the_cuc', nhan: 'thế cục', ten: boKyHieu(chuTen(goi('world/noi', 'theCucName', TT.content, x) ?? d?.ten)), slot: x.slot, con: x.denNam - nam, vo: !(d?.encounter?.length) }); } });
  phan('viec', () => {
    for (const v of run.viecNhan ?? []) ra.push({ loai: 'viec', nhan: 'việc đã nhận', ten: boKyHieu(chuTen(v.ten)), slot: v.slot, con: v.hetHanNam ? v.hetHanNam - nam : null });
    for (const x of im(() => TT.game.chainList(), []) ?? []) if (x.slot && !ra.some(y => y.loai === 'viec' && y.slot === x.slot)) ra.push({ loai: 'viec', nhan: 'chuyện đang dở', ten: boKyHieu(chuTen(x.ten)), slot: x.slot, con: null });
    for (const x of viecCoHan(c)) if (x.id === 'tong_giao' || (x.id === 'truc_xuat' && x.con < 15)) ra.push({ loai: 'viec', nhan: 'việc tông', ten: x.id === 'tong_giao' ? 'Làm việc tông môn giao' : 'Về tông kẻo bị trục xuất', slot: c.run.tongMon.slot, con: x.con });
  });
  for (const x of ra) { x.n = noiDi(c, x.slot); x.kip = x.con === null || x.con === undefined ? null : x.con > x.n.nam; }
  return ra.sort((a, b) => !!(a.n.chan || a.n.may) - !!(b.n.chan || b.n.may) || (a.kip === false) - (b.kip === false) || a.n.nam - b.n.nam);
}
function vanSaoKhongDi(c, x) { return x.n.day ? 'Ngươi đang ở đây.' : x.n.chan ? x.n.chan.replace(/\.?$/, '.') : x.n.may ? 'Chưa đi được: nơi này còn bị mây che, phải đi mở đường tới gần trước.' : goi2(() => TT.game.travelBlockReason(x.slot)); }
function veDongQuanh(c, x, V) {
  const nd = el('div', 'mbt-nd'), chan = vanSaoKhongDi(c, x), noi = `${x.n.ten}${x.n.nuoc ? ` (${x.n.nuoc})` : ''}`;
  nd.append(el('div', 'mbt-dau', el('b', '', x.ten || noi), el('span', 'mbt-mo', x.nhan)));
  nd.append(el('div', 'mbt-mo', [x.ten ? noi : '', x.n.day ? '' : `đi mất ${namDi(x.n.nam)}`, x.cg ? x.cg[0].toLowerCase() + x.cg.slice(1) : ''].filter(Boolean).join(' · ')));
  if (x.phu) nd.append(el('div', '', x.phu));
  if (x.them) nd.append(el('div', 'mbt-mo', x.them));
  if (x.mo === false) nd.append(el('div', 'mbt-mo', `Chưa mở, ${conBaoLau(x.sau)} nữa mới mở.`));
  if (x.con !== null && x.con !== undefined) nd.append(el('div', x.kip ? '' : 'mbt-chua', `Còn ${conBaoLau(x.con)} thì hết${x.n.day ? '.' : x.kip ? ', đi bây giờ là kịp.' : ', đi bây giờ không kịp.'}`));
  if (x.nguy) nd.append(el('div', x.nguy[1] > 1 ? 'mbt-chua' : x.nguy[1] ? '' : 'mbt-duoc', x.nguy[0]));
  if (x.khoa) nd.append(el('div', 'mbt-chua', x.khoa)); else if (x.duoi) nd.append(el('div', 'mbt-chua', 'Ngươi chưa đủ cảnh giới.'));
  if (x.roi) nd.append(el('div', 'mbt-mo', 'Kỳ này ngươi đã vào rồi.'));
  const cb = x.n.may || x.n.chan ? '' : canhBao(c, x.n); if (cb) nd.append(el('div', 'mbt-chua', cb));
  nd.append(chan ? el('div', 'mbt-mo', chan) : V.nut('Đi tới', () => diToi(x.n), x.kip === false ? 'flat' : 'secondary', 'xs'));
  const h = el('div', 'mbt-mon', nd); h.dataset.loai = x.loai; return h;
}
// Luật trong bí cảnh đọc từ chính lời game: cửa ra, luật riêng, đặc điểm
function luatBiCanh(t) {
  if (!t) return []; const o = { exit: t.thoat, rule: t.luat, trait: t.dac_trung, zones: [], ext: {}, grand: t.dai, limit: im(() => Math.max(...Object.values(t.han_ngay))) };
  return ['exitEntry', 'ruleEntry', 'traitEntry'].map(k => goi('realm_trip/brief', k, o)).filter(x => x?.text).map(x => `**${x.name}**: ${x.text}`);
}
function veBiCanh(c, ds0, h, V) {
  const a = ds0.filter(x => x.loai === 'bi_canh' && x.mo && x.kip !== false && !x.duoi && !x.khoa), I = TT.content.items, thuoc = Object.entries(c.nv.tuiDo ?? {}).reduce((t, [i, n]) => t + ((goi('character/heal_item', 'healOf', I.get(i) ?? {}) ?? 0) > 0 ? n : 0), 0);
  const k = el('section', 'mbt-khoi', el('div', 'mbt-ten', 'Trước khi vào bí cảnh')); h.append(k);
  k.append(V.chu(a.length ? `Đang mở và hợp cảnh giới của ngươi: ${lietKe([...new Set(a.map(x => x.ten))].slice(0, 5))}.` : 'Lúc này chưa có bí cảnh nào vừa hợp cảnh giới vừa kịp tới ở vùng đã đi qua.', 'mbt-kl'));
  k.append(ds('ul', [thuoc ? `Mang thuốc chữa thương: trong túi có ${thuoc} viên.${thuoc < 3 ? ' Nên có ít nhất 3 viên.' : ''}` : 'Mang thuốc chữa thương: trong túi chưa có viên nào, mua vài viên trước.', c.nv.thuongThe > 0 ? 'Ngươi đang bị thương, chữa lành rồi hãy vào.' : '', 'Đồ nhặt được nằm trong túi gom, phải ra bằng cửa ra mới giữ được.', 'Tìm cửa ra trước, gom đồ sau. Để dành ngày cuối cho đường về.'].filter(Boolean), V));
  for (const x of a) { const l = luatBiCanh(x.tpl); if (l.length) k.append(V.gap(`Luật của ${x.ten}`, e => e.append(ds('ul', l, V)))); }
}
function veTong(c, h, V, mo) {
  const t = im(() => TT.game.tongMonView()), k = el('section', 'mbt-khoi', el('div', 'mbt-ten', t?.ten ?? 'Tông môn')); h.append(k);
  if (!t || !c.run.tongMon) { k.append(V.chu('Ngươi chưa vào tông môn nào.')); if (KT.some(e => e.id === 'vao_tong')) k.append(el('div', 'mbt-nut', V.nut('Cách vào tông môn', () => mo('vao_tong')))); return; }
  const n = noiDi(c, c.run.tongMon.slot), d = t.law?.duty, o = c.run.tongMon.order, a = [];
  a.push(`Ngươi là ${t.capBac}, có ${so(c.nv.congHien ?? 0, 0)} cống hiến để đổi đồ và ${so(t.congTich ?? 0, 0)} công tích để thăng bậc.`);
  if (d && (d.done ?? 0) < (d.need ?? 1)) a.push(`Việc tông giao: ${d.name}. Đã xong ${d.done ?? 0}/${d.need ?? 1}, còn ${conBaoLau(d.yearsLeft ?? 0)}.`);
  if (o?.id) a.push(`Tông đang cần ${o.qty ?? 1} ${ten(o.id)}, trong túi ngươi có ${c.nv.tuiDo?.[o.id] ?? 0}.`);
  a.push(t.thieu?.length ? `Muốn lên ${t.bacKe ?? 'bậc kế'} còn thiếu: ${t.thieu.join('; ')}.` : t.bacKe ? `Ngươi đủ điều kiện lên ${t.bacKe}, về tông xin thăng.` : 'Ngươi đã ở bậc cao nhất.');
  if (t.realm) a.push(t.realm.open ? 'Bí cảnh của tông đang mở.' : typeof t.realm.years === 'number' ? `Bí cảnh của tông còn ${conBaoLau(t.realm.years)} nữa mới mở.` : '');
  k.append(ds('ul', a.filter(Boolean), V)); if (!n.day && !n.chan) k.append(el('div', 'mbt-nut', V.nut(`Về ${n.ten} (${namDi(n.nam)})`, () => diToi(n))));
}
// Ai đáng thăm hay tặng quà lúc này: còn sống, không phải kẻ thù, lâu chưa gặp hoặc năm nay chưa tặng
function nguoiNen(c) {
  const nam = c.run.nam, tui = Object.keys(c.nv.tuiDo ?? {});
  return (im(() => TT.game.npcWhereabouts(), []) ?? []).filter(x => !x.foe && x.slot).map(x => {
    const p = c.run.npc?.[x.id] ?? {}, lau = nam - (p.namGapCuoi ?? p.namGap ?? nam), thich = p.giftLikeKnown ? p.giftLike : null, qua = thich ? tui.filter(i => im(() => TT.content.items.get(i).loai === thich) && goi('character/npc_interact', 'giftable', c.ctx, i)) : [];
    const tang = p.lastGiftYear === undefined || nam - p.lastGiftYear >= 1; return { ...x, lau, qua: tang ? qua : [], tang, tinh: p.haoCam ?? 0, n: noiDi(c, x.slot) };
  }).filter(x => !x.n.chan && x.onMap !== false && (x.lau >= 5 || x.qua.length || (x.n.day && x.tang))).sort((a, b) => !!b.pinned - !!a.pinned || b.tinh - a.tinh || a.n.nam - b.n.nam).slice(0, 5);
}
function veNguoi(c, h, V) {
  const a = nguoiNen(c), k = el('section', 'mbt-khoi', el('div', 'mbt-ten', 'Nên thăm hay tặng quà ai')); h.append(k);
  if (!a.length) { k.append(V.chu('Lúc này không ai cần thăm gấp. Gặp ai cũng nên tặng một món nhỏ, mỗi năm tặng được một lần.')); return; }
  for (const x of a) { const nd = el('div', 'mbt-nd', el('div', 'mbt-dau', el('b', '', x.name), el('span', 'mbt-mo', x.bond)), el('div', 'mbt-mo', x.n.day ? 'đang ở ngay đây' : `${x.n.ten} · đi mất ${namDi(x.n.nam)}`),
    el('div', '', [x.lau >= 5 ? `Đã ${so(x.lau, 0)} năm chưa gặp.` : '', x.qua.length ? `Thích loại đồ ngươi đang có: ${lietKe(x.qua.slice(0, 3).map(ten), 'hoặc')}.` : x.tang ? 'Năm nay chưa tặng quà.' : ''].filter(Boolean).join(' ')));
    const chan = vanSaoKhongDi(c, { n: x.n, slot: x.slot }); if (!chan) nd.append(V.nut('Đi tới', () => diToi(x.n), 'secondary', 'xs')); k.append(el('div', 'mbt-mon', nd)); }
}
let LOC_QD = 'tat', HET_QD = false;
TAB_THEM.push({ id: 'quanh', ten: 'Quanh đây', thu_tu: 30, ve(h, { V, mo, ve, c }) {
  if (!c.nv) { h.append(el('p', '', 'Chưa có nhân vật. Vào một kiếp rồi mở lại mục này.')); return; }
  if (c.run.ketThuc) { h.append(el('p', '', 'Kiếp này đã kết thúc. Vào kiếp mới rồi mở lại mục này.')); return; }
  h.append(el('div', 'mbt-nut', LOC_QUANH.map(([i, t]) => { const b = V.nut(t, () => { LOC_QD = i; HET_QD = false; ve(); }, LOC_QD === i ? 'primary' : 'secondary', 'xs'); b.dataset.loc = i; return b; })));
  if (c.run.realmTrip) h.append(el('div', 'mbt-ta', V.chu('Ngươi đang ở trong bí cảnh, ra ngoài rồi mới đi tới các nơi dưới đây được.')));
  const a = thu('Quanh đây', () => dsQuanh(c), []) ?? [], loc = LOC_QD === 'tat' ? a : a.filter(x => x.loai === LOC_QD), hien = HET_QD ? loc : loc.slice(0, 12);
  if (LOC_QD === 'viec') thu('Quanh đây: tông môn', () => veTong(c, h, V, mo)); if (LOC_QD === 'bi_canh') thu('Quanh đây: bí cảnh', () => veBiCanh(c, a, h, V)); if (LOC_QD === 'nguoi') { thu('Quanh đây: người quen', () => veNguoi(c, h, V)); return; }
  if (!hien.length) { h.append(el('p', '', LOC_QD === 'tat' ? 'Quanh đây chưa có gì. Đi mở thêm bản đồ thì sẽ thấy nhiều hơn.' : 'Lúc này không có mục nào thuộc loại này ở vùng ngươi đã mở.')); return; }
  h.append(el('p', 'mbt-mo', 'Gần xếp trước. Nơi không tới kịp hoặc bị chặn nằm cuối.')); const k = el('div', ''); h.append(k); for (const x of hien) k.append(veDongQuanh(c, x, V));
  if (loc.length > hien.length) h.append(el('div', 'mbt-nut', V.nut(`Xem thêm ${loc.length - hien.length} nơi`, () => { HET_QD = true; ve(); })));
} });
// Việc sắp lỡ hạn mà đi bây giờ vẫn kịp. Hạn việc tông và trục xuất đã có sẵn trong "Bây giờ".
SOI_THEM.push({ ten: 'Việc sắp lỡ hạn', soi(c) {
  if (!c.nv || c.run.realmTrip) return []; const ra = [], nut = n => n && !n.day ? { ten: `Đi tới ${n.ten}`, lam: () => diToi(n) } : undefined;
  for (const x of viecCoHan(c)) if (x.kip && x.con < 4 && !['tong_giao', 'truc_xuat'].includes(x.id)) ra.push({ muc: x.con - x.toi < 1 ? 1 : 2, viec: `Làm ${x.ten}.`, vi: `Còn ${conBaoLau(x.con)}, đi mất ${namDi(x.toi)}.`, nut: nut(x.n) });
  for (const x of dsQuanh(c)) if (['bi_canh', 'the_cuc', 'su_kien'].includes(x.loai) && x.kip && !x.duoi && !x.khoa && !x.roi && !x.vo && x.con < 2 && x.n.nam < 1.5 && !x.n.chan && !x.n.may && !(x.nguy?.[1] > 1) && (x.loai !== 'su_kien' || x.con < 1)) ra.push({ muc: x.loai === 'bi_canh' ? 2 : 3, viec: `${x.loai === 'bi_canh' ? 'Vào' : 'Ghé'} "${x.ten}" ở ${x.n.ten}.`, vi: `Còn ${conBaoLau(x.con)} thì hết, đi mất ${namDi(x.n.nam)}.`, nut: nut(x.n) });
  return ra.slice(0, 4);
} });
