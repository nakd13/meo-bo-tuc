// ===== "Săn hộ": mèo tự đi săn, chỉ đánh trận mà game đoán là thắng =====
// Không lưu trạng thái đang chạy: tải lại trang là dừng hẳn. Không sửa cài đặt nào của game.
const SAN_MAC = { che_do: 'quanh', muc: 'an_toan', dau_dan: false, su_kien: false, chua: true, xem: false, mon: '', so_mon: 3, tran: 20, nam: 5, tho: .1, xa: .5 };
const caiSan = () => ({ ...SAN_MAC, ...(kho.doc('san', {}) ?? {}) }), ghiSan = x => kho.ghi('san', { ...caiSan(), ...x });
let SAN = null, DOCK_SAN = null;                                 // lượt đang chạy hoặc lượt vừa xong
const NGHE_SAN = new Set(), baoSan = () => { for (const f of [...NGHE_SAN]) if (im(() => f(), false) === false) NGHE_SAN.delete(f); im(veNoiSan); im(() => DOCK_SAN?.setValue?.(!SAN || SAN.xong ? 'nghỉ' : SAN.tam ? 'tạm dừng' : `${SAN.thang} trận`)); };
const nghi = ms => new Promise(r => setTimeout(r, ms));
const thoiSan = ly => Object.assign(Error(ly), { san: 'dung' }), hoiSan = ly => Object.assign(Error(ly), { san: 'tam' });
const HUNT = () => L('world/hunt')?.HUNT_ENCOUNTER ?? 'ev.san_yeu', HAI = 'ev.hd_hai_thuoc_dai', DAO = ['ev.hd_dao_quang_mach', 'ev.km_dao_khoang'];
const SO_LAN_DAT = () => L('world/hunt')?.HUNTS_PER_SLOT ?? 3;
const TEN_CHE = { quanh: 'săn yêu thú quanh đây', mon: 'săn tìm một món', hai: 'hái thuốc, đào quặng' };

// --- Lệnh gọi vào game: gọi xong thì soi lỗi ngay, game từ chối thì dừng và nói lý do ---
function lenhSan(S, f) {
  f(); const s = TT.state(); if (s.error) throw thoiSan(`Game không nhận lệnh: ${s.error}`);
  if (s.run?.thongBao && !s.run.ketThuc) { const t = boKyHieu(s.run.thongBao); if (t) nhatSan(S, 'Game báo: ' + t); im(() => TT.game.dongThongBao()); }
}
const chuaChay = () => ['huntTargets', 'choose', 'encounterView', 'closeEncounter', 'doAction', 'duKienTran', 'tocChienTran', 'hanhDongTran', 'xongTran', 'targetedHunt', 'travelTo'].filter(k => typeof TT.game[k] !== 'function').concat(['combatRisk'].filter(k => typeof L('encounter/choice_risk')?.[k] !== 'function'));
const chup = nv => ({ tui: { ...(nv.tuiDo ?? {}) }, lt: nv.linhThach ?? 0 });
function doTuVi(S, nv) {                                         // cộng dồn tu vi qua cả lúc lên bậc nhỏ
  const t = S.tv; if (t.cg === nv.canhGioi && t.tc === nv.tieuCanhGioi) S.tuVi += nv.tuVi - t.v;
  else S.tuVi += Math.max(0, (goi('kernel/realms', 'tuViCan', t.cg, t.tc) ?? t.v) - t.v) + nv.tuVi;
  S.tv = { cg: nv.canhGioi, tc: nv.tieuCanhGioi, v: nv.tuVi };
}
const nhatSan = (S, cau) => { S.nk.unshift({ nam: TT.state().run?.nam ?? 0, cau }); S.nk.length = Math.min(S.nk.length, 60); };
const doNhat = S => { const nv = TT.state().run?.nhanVat, ra = []; if (!nv) return S.cuoi ?? []; for (const [i, n] of Object.entries(nv.tuiDo ?? {})) { const d = n - (S.dau.tui[i] ?? 0); if (d > 0) ra.push([i, d]); } return S.cuoi = ra.sort((a, b) => (TT.content.items.get(b[0])?.gia ?? 0) - (TT.content.items.get(a[0])?.gia ?? 0)); };

// --- Xét mức nguy hiểm ---
const chiuDuoc = (S, nv, muc) => muc === 'an_toan' || (muc === 'ngang_suc' && S.cai.muc === 'ngang_suc' && !(nv.thuongThe > 0));
// Mức "có thể bị thương" của game gồm cả thương nặng. Đánh thử thêm một lượt để bỏ những trận thắng mà rách nát.
function thuongNang(x, id, eff) {
  const rq = im(() => L('combat/combat').taoRequest(x, id, eff, rngSoi(x)(khoaTran(x, id))), null), k = rq && im(() => L('combat/autoCombat').tocChien(x, rq), null); if (!k) return true;
  const mx = im(() => L('combat/setup').taoBenTa(x.run.nhanVat, TT.content).khiHuyetToiDa, 0) ?? 0; return !k.thang || (k.ketQua?.thuongThe ?? 0) > 1 || (mx > 0 && k.khiHuyetThapNhat / mx < .3);
}
function mucSan(S, c, slot, id, opt = {}) {
  const m = doanTran(c, slot, id, opt); if (m !== 'ngang_suc' || !chiuDuoc(S, c.nv, m)) return m; const en = TT.content.enemies.get(id);
  return thuongNang({ ...ctxTai(c, slot), noi: slot, enc: opt.enc }, id, { combat: id, ...(opt.dau ? { muc: 'tinh_anh' } : {}), ...(en?.canh_gioi >= 2 && en.tieu_canh_gioi === undefined ? { tieu_canh_gioi: 3 } : {}) }) ? 'hiem' : m;
}
// Sự kiện vào rồi là phải đánh: con thú mỗi lần một khác (bậc, chiêu, đồng bọn), nên thử nhiều con giả định, con nào cũng thắng mà không bị thương mới đi.
function chacCaNhom(c, slot, id, opt = {}) {
  const en = TT.content.enemies.get(id), eff = { combat: id, ...(opt.dau ? { muc: 'tinh_anh' } : {}), ...(en?.canh_gioi >= 2 && en.tieu_canh_gioi === undefined ? { tieu_canh_gioi: 3 } : {}) }, x = { ...ctxTai(c, slot), noi: slot, enc: opt.enc };
  for (let i = 0; i < 10; i++) { const y = { ...x, readCache: undefined, sharedCache: undefined, rngFor: k => c.ctx.rngFor(`${k}|san${i}`), run: { ...x.run, nam: x.run.nam + i * .13 } }, rq = im(() => L('combat/combat').taoRequest(y, id, eff, y.rngFor(khoaTran(y, id))), null), k = rq && im(() => L('combat/autoCombat').tocChien(y, rq), null); if (!k || !(k.thang || k.ketQua?.enemyFled) || (k.ketQua?.thuongThe ?? 0) > 0) return false; }
  return true;
}
const khoaTran = (x, id) => `tran:${x.enc?.id ?? HUNT()}:${id}`;     // đúng tên dòng ngẫu nhiên mà game dùng lúc mở trận
function chonDuoc(S, c, o) {                                     // dựng đúng trận sắp mở rồi đánh thử, trước khi bấm vào lựa chọn
  const m = o.x.risk?.level; if (!['an_toan', 'ngang_suc'].includes(m)) return false; /* game đã ghi là nguy hiểm thì không cãi */ const a = c.run.active, e = [].concat(o.g?.effects ?? []).find(x => x.combat !== undefined); if (!e) return false;
  const x = { ...c.ctx, readCache: undefined, sharedCache: undefined, rngFor: rngSoi(c.ctx), enc: { id: a.id, slot: a.slot, scene: a.scene, vars: a.vars, nodeFlags: a.nodeFlags ?? {} } };
  const t = im(() => L('combat/setup').batDauTran(x, L('combat/combat').taoRequest(x, e.combat, e, x.rngFor(khoaTran(x, o.thu?.id ?? e.combat)))), null), k = t && im(() => L('combat/autoCombat').moPhongTran(t, TT.content), null); if (!t || !k) return chiuDuoc(S, c.nv, m) && !(m === 'ngang_suc' && thuongNang(x, e.combat, e));
  if (k.duocTocChien && !(k.ketQua?.thuongThe > 0)) return true; const d = thuTran(t, c); return !!d && nhanTran(S, c.nv, d);
}
const nhanTran = (S, nv, d) => d.thang && (!(d.thuong > 0) || (S.cai.muc === 'ngang_suc' && !(nv.thuongThe > 0) && d.thuong <= 1 && d.mau >= .2));
const rngSoi = ctx => { const m = new Map(); return k => { if (!m.has(k)) { const r = ctx.rngFor(k); m.set(k, new r.constructor(r.state)); } return m.get(k); }; };   // xem trước số ngẫu nhiên mà không làm nó chạy tới
function thuTran(tran, c) {                                      // đánh thử trên bản sao bằng đúng cách tự đánh của game, trả kết quả
  const A = L('combat/playerAutomation')?.nextAutomatedAction, H = L('combat/actions')?.hanhDong, K = L('combat/result')?.ketQuaTran; if (!A || !H || !K) return null;
  return im(() => {
    const t = structuredClone(tran), dat = caiDanh(), rng = im(() => rngSoi(c.ctx)(`talisman:${c.run.active?.id ?? 'combat'}:${t.req.enemyId}`)); t.fx = undefined; if (!t.daGiaoChien) H(t, TT.content, { loai: 'giao_chien' });
    let n = 0; for (; n < 600 && !t.ketThuc; n++) { if (H(t, TT.content, A(t, TT.content, dat) ?? { loai: 'ket_luot' }, rng)) H(t, TT.content, { loai: 'ket_luot' }, rng); }
    const k = K(t); return { thang: !!k.thang || !!k.enemyFled, thuong: k.thuongThe ?? 0, mau: (t.ta.khiHuyetThapNhat ?? 0) / Math.max(1, t.ta.khiHuyetToiDa) };
  }, null);
}
const caiGoc = () => TT.state().meta?.settings?.['tu-tien:combat-automation'] ?? L('combat/playerAutomation')?.DEFAULT_COMBAT_AUTOMATION ?? { usePills: false, useTalismans: false, skillPriority: [] };
const caiDanh = () => ({ ...caiGoc(), enabled: true, autoEndTurn: true });   // chỉ đọc cài đặt tự đánh của người chơi, không ghi lại

async function danhSan(S) {
  const c = taoC(), tr = c.run.tran, G = TT.game; if (tr.pvp || tr.req?.tower) throw hoiSan('Đang trong trận riêng của ngươi.');
  if (tr.ketThuc) { lenhSan(S, () => G.xongTran()); S.tran = null; return; }
  if (!tr.daGiaoChien) {
    const dk = im(() => G.duKienTran(), null), muc = !dk ? null : dk.thang || dk.ketQua?.enemyFled ? (dk.ketQua?.thuongThe ?? 0) > 0 ? 'ngang_suc' : 'an_toan' : 'hiem';
    if (dk?.duocTocChien && chiuDuoc(S, c.nv, muc) && !S.cai.xem) { ghiTran(S, tr); lenhSan(S, () => G.tocChienTran()); return; }
    const t = thuTran(tr, c); if (!t || !nhanTran(S, c.nv, t)) { if (dk?.duocTocChien && muc === 'an_toan') { ghiTran(S, tr); lenhSan(S, () => G.tocChienTran()); return; } throw hoiSan(`Trận với ${tr.dich?.[0]?.ten ?? 'kẻ địch'} không đủ chắc thắng. Ngươi tự chọn đánh hay chạy.`); }
    ghiTran(S, tr); S.tran = { id: tr.req?.enemyId, xet: 0 }; lenhSan(S, () => G.hanhDongTran({ loai: 'giao_chien' })); return;
  }
  // đang đánh: người chơi bật tự đánh thì để game ra chiêu, mèo chỉ ra tay khi game đứng yên
  const vet = t => JSON.stringify([t.hiep, t.luot, t.ta.khiHuyet, t.ta.linhLuc, t.dich.map(d => d.khiHuyet), t.nhatKy?.length]), dau = vet(tr);
  if (S.cai.xem || caiGoc().enabled) for (let i = 0; i < (S.cai.xem ? 20 : 8); i++) { await nghi(60); const t = TT.state().run?.tran; if (!t || t.ketThuc || vet(t) !== dau) return; }
  if (S.dung || S.tam) return; const t2 = TT.state().run?.tran; if (!t2 || t2.ketThuc) return;
  if (!S.tran || S.tran.dau === dau) S.tran = { ...S.tran, lap: (S.tran?.lap ?? 0) + 1 }; else S.tran.lap = 0; S.tran.dau = dau;
  if ((S.tran.xet = (S.tran.xet ?? 0) + 1) % 6 === 0) { const x = thuTran(t2, taoC()); if (x && (!x.thang || x.thuong >= 2)) throw hoiSan('Trận đang đánh trở nên bất lợi. Ngươi tự đánh tiếp hoặc bỏ chạy.'); }
  const a = im(() => L('combat/playerAutomation').nextAutomatedAction(t2, TT.content, caiDanh())) ?? { loai: 'ket_luot' };
  lenhSan(S, () => G.hanhDongTran(S.tran.lap > 3 ? { loai: 'ket_luot' } : a)); await nghi(S.cai.xem ? 200 : 25);
}
function ghiTran(S, tr) { S.danh = { ten: tr.dich?.[0]?.ten ?? 'yêu thú', nam: TT.state().run.nam, thuong: TT.state().run.nhanVat.thuongThe ?? 0 }; S.khong = 0; }
function xongTranSan(S) {                                        // gọi khi trận do mèo đánh vừa khép lại
  if (!S.danh) return; const nv = TT.state().run?.nhanVat, loi = im(() => TT.game.encounterView()?.transcript.map(x => x.text).join(' '), '') ?? ''; const thua = /Ngươi bại dưới tay/.test(loi);
  thua ? S.thua++ : S.thang++; nhatSan(S, `${thua ? 'Thua' : 'Thắng'} ${S.danh.ten}${nv?.thuongThe > (S.danh.thuong ?? 0) ? ', bị thương' : ''}.`); S.danh = null; if (thua) throw thoiSan('Vừa thua một trận, dừng lại cho an toàn.');
}

// --- Sự kiện đang mở ---
const chonGoc = (run, i) => { const e = TT.content.encounters.get(run.active.id), a = run.active.scene ? e?.scenes?.[run.active.scene]?.choices : e?.choices; return a?.[i]; };
const LANH = ['combat', 'log', 'if', 'san_yeu', 'roi_toc', 'roi_ho', 'nhan', 'muc', 'add_item', 'roi_quy', 'uu_tien', 'linh_thach', 'time', 'yeu_dan', 'so', 'ghi_nam', 'san_nghiep_dung', 'goto_scene'];
function sanDanhThu(run, g) {                                       // lựa chọn này là đánh một con yêu thú và không kèm hậu quả khác?
  const f = [].concat(g?.effects ?? []), t = f.find(x => x.combat !== undefined); if (!t || g.check || typeof t.combat !== 'string') return null;
  if (f.some(x => Object.keys(x).some(k => !LANH.includes(k)))) return null;
  const v = t.combat.match(/^\{(\w+)\}$/)?.[1], id = v ? run.active.vars?.[v] : t.combat, e = im(() => TT.content.enemies.get(id)); return e?.loai === 'yeu_thu' ? { id, dau: t.muc === 'tinh_anh' } : null;
}
function suKienSan(S) {
  const G = TT.game, c = taoC(), run = c.run, a = run.active, v = im(() => G.encounterView(), null), nv = c.nv; if (!v) throw hoiSan('Game đang mở một sự kiện mà mèo không đọc được.');
  S.vuaDanh = !!S.danh || S.vuaDanh; if (S.danh) xongTranSan(S);
  if (v.done) { if (S.cua !== a.id) throw hoiSan(`Có chuyện "${tenNode(v)}" vừa xong, ngươi đọc rồi đóng lại.`); lenhSan(S, () => G.closeEncounter()); S.cua = null; return; }
  if (v.waiting === 'enemy_escape') { if (S.cua !== a.id && !S.vuaDanh) throw hoiSan('Kẻ địch vừa chạy, ngươi chọn đuổi hay thôi.'); lenhSan(S, () => G.choosePursuit('release')); return; }                    // không đuổi theo: đường xa, dễ gặp nguy
  if (v.waiting === 'xu_tri') throw hoiSan('Có kẻ bại trận chờ ngươi xử trí.');
  if (v.waiting) throw hoiSan(`Chuyện "${tenNode(v)}" cần ngươi tự chọn.`);
  const mo = v.choices.filter(x => x.available), thoat = mo.find(x => x.thoat), ch = mo.map(x => ({ x, g: chonGoc(run, x.index) })).map(o => ({ ...o, thu: sanDanhThu(run, o.g) })), can = o => !o.x.canhBao && !o.x.xacNhan;
  const chon = (o, thu) => { S.cua = a.id; S.vuaDanh = false; lenhSan(S, () => G.choose(o.index)); if (thu && !TT.state().run.tran && Number(TT.state().meta?.settings?.['tu-tien:tu-toc-chien']) === 1) { S.danh = { ten: TT.content.enemies.get(thu.id)?.ten ?? 'yêu thú', nam: TT.state().run.nam }; S.khong = 0; } };   // game đang bật tự tốc chiến: trận xong ngay trong lúc chọn
  if (a.id === HUNT()) {
    const muc = S.cai.che_do === 'mon' ? S.dich : null, duoc = ch.filter(o => o.thu && can(o) && chonDuoc(S, c, o) && (!muc || muc.has(o.thu.id)) && (!o.thu.dau || S.cai.dau_dan)), o = duoc.find(x => x.thu.dau) ?? duoc[0];
    if (o) { chon(o.x, o.thu); return; } S.nhin.set(run.viTri, String(run.sanYeu?.[run.viTri] ?? '0')); if (!muc) S.bo++; if (thoat) { chon(thoat); return; }
  } else if (a.id === HAI || DAO.includes(a.id)) {
    if (S.cai.che_do === 'hai') {
      const uy = ch.find(o => o.g?.requires?.chenh_canh_gioi && !o.g.check && !o.thu && can(o)), danh = ch.find(o => o.thu && can(o) && chonDuoc(S, c, o)), nhe = ch.find(o => a.scene && !o.g?.check && !o.thu && !(o.g?.effects ?? []).some(f => f.combat || f.injury) && can(o)), dau = !a.scene && ch.find(o => o.x.index === 0 && !o.g?.check && can(o));
      if (uy || danh || dau) { const o = uy ?? danh ?? dau; if (dau === o) { S.hai++; S.khong = 0; nhatSan(S, `${a.id === HAI ? 'Hái thuốc' : 'Đào quặng'} ở ${v.noi}.`); S.nhin.set('hai|' + run.viTri, 1); } chon(o.x, o === danh ? o.thu : null); return; }
      if (nhe) { nhatSan(S, 'Có kẻ đòi phần thuốc, mèo nhường cho khỏi đánh nhau.'); chon(nhe.x); return; }
    }
    if (thoat) { S.nhin.set('hai|' + run.viTri, 1); chon(thoat); return; }
  } else {
    const nghiChan = ch.find(o => S.cua === a.id && (o.g?.effects ?? []).some(f => typeof f.heal === 'number') && !o.g.check && can(o)); if (nghiChan) { nhatSan(S, 'Nghỉ lại dưỡng thương.'); chon(nghiChan.x); return; }
    const o = ch.find(y => y.thu && can(y) && chonDuoc(S, c, y)); if (o && ch.filter(y => !y.x.thoat).every(y => y.thu || y.g?.check?.do_kho)) { chon(o.x); return; }
  }
  throw hoiSan(`Gặp chuyện "${tenNode(v)}". Mèo không chọn thay ngươi, chọn xong thì bấm Săn tiếp.`);
}

// --- Chọn chỗ đi tiếp ---
const ctxTai = (c, slot) => slot === c.run.viTri ? c.ctx : { ...c.ctx, noi: undefined, enc: undefined, readCache: undefined, sharedCache: undefined, run: { ...c.run, viTri: slot, active: undefined } };
const conSan = (c, slot) => (goi('world/hunt', 'huntCount', c.ctx, slot) ?? 0) <= SO_LAN_DAT() - 1;
function thuHop(S, c, slot) {                                    // những con ở nơi này mà ngươi thắng được theo mức đã chọn
  const x = ctxTai(c, slot); return (im(() => L('world/hunt').huntTargets(x), []) ?? []).filter(t => (S.cai.che_do !== 'mon' || S.dich.has(t.id)) && chiuDuoc(S, c.nv, mucSan(S, c, slot, t.id)));
}
function hoangGan(S, c, toiDa) {                                 // nơi hoang dã trong tầm đường đã đặt, gần trước
  const w = c.ctx.world, W = L('world/noi'), r = []; for (const s of w.slots) { if (s.an || S.cam.has(s.id)) continue; r.push([w.distance(c.run.viTri, s.id), s.id]); } r.sort((a, b) => a[0] - b[0]);
  const ra = []; let xa = 0; for (const [, id] of r) { if (ra.length >= toiDa || xa > 12) break; if (im(() => W.isPlace(c.ctx, id), true) || !daMo(c, id)) continue; const n = noiDi(c, id); if (n.nam > S.cai.xa) { xa++; continue; } if (n.chan || n.nen > c.nv.canhGioi + .75 || goi2(() => TT.game.travelBlockReason(id))) continue; if (n.nam > 0 && im(() => TT.game.roadDanger(id)?.strongerRealm)) continue; ra.push(n); }
  return ra;
}
function suKienGan(S, c) {                                       // sự kiện đánh yêu thú trên bản đồ, còn kịp và chắc thắng
  const ra = []; for (const n of Object.values(c.run.nodes ?? {})) {
    if (!n.encounter || n.viec || n.npc || S.cam.has('sk|' + n.slot) || !daMo(c, n.slot)) continue; const e = TT.content.encounters.get(n.encounter); if (e?.kind !== 'chien_dau' || e.an || e.tien_ich) continue;
    const d = goi('world/noi', 'describeNode', c.ctx, c.run, n.slot); if (!d || d.an || d.chuoi || d.cachBien) continue; const g = e.choices ?? [], vr = { active: { vars: n.vars } }, t = g.map(x => sanDanhThu(vr, x)).filter(Boolean); if (!t.length || !g.every(x => sanDanhThu(vr, x) || x.check || !(x.effects ?? []).length)) continue;
    if (S.cai.che_do === 'mon' && !t.some(x => S.dich.has(x.id))) continue; { const o = { dau: t[0].dau, enc: { id: e.id, slot: n.slot, vars: n.vars, nodeFlags: {} } }; if (doanTran(c, n.slot, t[0].id, o) !== 'an_toan' || !chacCaNhom(c, n.slot, t[0].id, o)) continue; }
    const m = noiDi(c, n.slot); if (m.chan || m.nam > S.cai.xa || (n.hetHanNam && n.hetHanNam - c.run.nam <= m.nam) || m.nen > c.nv.canhGioi + .75) continue; ra.push(m);
  } return ra.sort((a, b) => a.nam - b.nam)[0];
}
const sapTre = x => x.con < x.toi + 1.5;                         // còn ít giờ ngay từ lúc bắt đầu: báo trước trong bảng, người chơi vẫn cho săn thì coi như đã biết
const conNam = (S, run) => S.cai.nam - (run.nam - S.namDau);
function duGio(S, c, y) {                                        // việc sắp làm mất y năm: còn đủ năm đã đặt, không làm trễ hẹn, không ăn vào phần thọ giữ lại?
  if (y > conNam(S, c.run)) throw thoiSan(`Đã dùng gần hết ${so(S.cai.nam)} năm đặt trước.`);
  for (const x of viecCoHan(c)) if (!S.biet.has(x.id) && x.con - y < x.toi + .5) throw thoiSan(`Sắp trễ hạn: ${x.ten}, còn ${conBaoLau(Math.max(0, x.con))}.`);
  const mx = goi('character/character', 'thoNguyenToiDa', c.nv); if (mx && mx - c.nv.tuoi - y < Math.max(1, mx * S.cai.tho)) throw thoiSan(`Thọ chỉ còn ${nam(Math.max(0, mx - c.nv.tuoi))}, dừng để lo thọ nguyên.`);
}
function diSan(S, n, c, sk) { duGio(S, c, n.nam); S.cau = `Đang tới ${n.ten}`; nhatSan(S, `Đi tới ${n.ten}, ${namDi(n.nam)}.`); lenhSan(S, () => sk ? TT.game.enterNode(n.slot) : TT.game.travelTo(n.slot)); if (sk) { S.cam.add('sk|' + n.slot); S.cua = TT.state().run.active?.id ?? null; } }
async function timBai(S, c) {                                    // xét dần từng nơi, nhường máy giữa chừng để không giật
  const ds = hoangGan(S, c, S.cai.che_do === 'mon' ? 160 : 40), bo = new Set(); let t0 = performance.now();
  for (const n of ds) {
    if (performance.now() - t0 > 30) { await nghi(0); if (S.dung || S.tam) return null; t0 = performance.now(); }
    if (n.day || !conSan(c, n.slot)) continue; const i = im(() => c.ctx.world.info(n.slot)) ?? {}, k = [Math.floor(i.capNen ?? 0), i.diaHinh, i.tocYeu, i.quocGia].join('|'); if (bo.has(k)) continue;
    if (thuHop(S, c, n.slot).length) return n; bo.add(k);
  } return null;
}
async function vietSan(S) {
  const c = taoC(), G = TT.game, run = c.run, tai = run.viTri, W = L('world/noi'), hoang = !im(() => W.isPlace(c.ctx, tai), true);
  if (S.cai.che_do === 'hai') {
    const co = (im(() => G.noiView()?.hoatDong, []) ?? []).filter(x => !x.lockedReason && (x.id === HAI || DAO.includes(x.id))).map(x => x.id), id = hoang ? co[0] ?? HAI : co.find(x => DAO.includes(x));
    if (id && !S.nhin.has('hai|' + tai) && (hoang || co.length) && (id !== HAI || goi('world/forage', 'herbPatchAt', c.ctx, tai))) { duGio(S, c, .15); S.cau = 'Đang tìm thuốc và quặng'; S.cua = id; lenhSan(S, () => G.doAction(id)); if (TT.state().run.active) return; }
    S.nhin.set('hai|' + tai, 1); const F = L('world/forage'), n = hoangGan(S, c, 40).find(x => !x.day && !S.nhin.has('hai|' + x.slot) && (im(() => F.herbsAt(c.ctx, x.slot), []) ?? []).length);
    if (!n) throw thoiSan(`Trong ${namDi(S.cai.xa)} đường không còn chỗ nào chưa hái.`); diSan(S, n, c); return;
  }
  if (hoang && conSan(c, tai) && !S.cam.has(tai)) {
    const dau = String(run.sanYeu?.[tai] ?? '0');
    if (S.nhin.get(tai) !== dau) { S.cau = `Đang dò dấu yêu thú ở ${im(() => c.ctx.world.info(tai).ten, 'đây')}`; S.cua = HUNT(); lenhSan(S, () => G.doAction(HUNT())); if (TT.state().run.active) return; S.nhin.set(tai, dau); }
    if (!im(() => G.targetHuntBlock(), '')) {                    // con tình cờ gặp không hợp: lần theo đúng con mình thắng được
      const a = thuHop(S, c, tai).filter(t => im(() => G.huntRisk(t.id, false)?.level) === 'an_toan' && doanTran(c, tai, t.id) === 'an_toan'), diem = t => (S.cai.che_do === 'mon' ? S.dich.get(t.id) ?? 0 : 1) / Math.max(1, t.months), t = a.sort((x, y) => diem(y) - diem(x)).find(t => t.months <= 12 && chacCaNhom(c, tai, t.id));
      if (t) { duGio(S, c, t.months / 12); S.cau = `Đang lần theo dấu ${t.ten}`; S.cua = L('world/hunt')?.TARGET_HUNT_ENCOUNTER ?? 'ev.truy_tim_yeu'; lenhSan(S, () => G.targetedHunt(t.id, false)); return; }
    }
    S.cam.add(tai);
  }
  const sk = S.cai.su_kien ? suKienGan(S, c) : null; S.cau = 'Đang tìm chỗ săn gần nhất'; const n = await timBai(S, c); if (S.dung || S.tam) return;
  if (sk && (!n || sk.nam <= n.nam + .15)) { diSan(S, sk, c, true); return; }
  if (!n) throw thoiSan(S.cai.che_do === 'mon' ? `Trong ${namDi(S.cai.xa)} đường không còn con nào rơi món này mà ngươi chắc thắng. Thử cho đi xa hơn.` : `Trong ${namDi(S.cai.xa)} đường không còn chỗ nào có yêu thú ngươi chắc thắng. Luyện mạnh thêm, hoặc cho đi xa hơn.`);
  diSan(S, n, c);
}

// --- Kiểm trước mỗi việc mới: tới lúc nên dừng chưa ---
function xetDungSan(S, c) {
  const nv = c.nv, run = c.run, C = TT.content, cai = S.cai;
  if (S.thang + S.thua >= cai.tran) throw thoiSan(`Đã đánh đủ ${so(cai.tran, 0)} trận.`);
  if (cai.che_do === 'hai' && S.hai >= cai.tran) throw thoiSan(`Đã hái đủ ${so(cai.tran, 0)} lần.`);
  if (conNam(S, run) <= 0) throw thoiSan(`Đã săn đủ ${so(cai.nam)} năm.`);
  if (cai.che_do === 'mon' && (nv.tuiDo?.[cai.mon] ?? 0) - (S.dau.tui[cai.mon] ?? 0) >= cai.so_mon) throw thoiSan(`Đã nhặt đủ ${so(cai.so_mon, 0)} ${ten(cai.mon)}.`);
  if (nv.thuongThe >= 3) throw thoiSan('Ngươi đang trọng thương, phải chữa trước.');
  if (goi('character/tui_do', 'coDoChoCat', nv)) throw thoiSan('Có đồ đang chờ cất vì túi đầy. Dọn túi rồi săn tiếp.');
  const suc = goi('character/tui_do', 'sucChua', nv, C), dung = goi('character/tui_do', 'oTui', nv, C)?.length; if (suc && dung >= suc) throw thoiSan('Túi đã đầy. Bán hoặc cất bớt rồi săn tiếp.');
  duGio(S, c, 0);
}
function chuaSan(S, c) {                                         // true nếu vừa làm một việc chữa thương
  const nv = c.nv; if (!(nv.thuongThe > 0) || !S.cai.chua) { if (nv.thuongThe >= 2) throw thoiSan('Ngươi đang bị thương nặng, phải chữa trước.'); return false; }
  // Chỉ dùng thuốc thường: không khóa, chỉ có tác dụng chữa thương, không đắt. Thuốc quý để người chơi tự quyết.
  const khoa = new Set(nv.lockedItems ?? []), re = Math.max(300, (nv.linhThach ?? 0) * .05), tui = Object.fromEntries(Object.entries(nv.tuiDo ?? {}).filter(([id]) => { const i = TT.content.items.get(id); return i?.loai === 'dan_duoc' && !khoa.has(id) && i.dung?.length && i.dung.every(d => Object.keys(d).every(k => k === 'heal' || k === 'log')) && (i.gia ?? 1e9) <= re && !i.dot_pha && !i.tu_luyen; }));
  const t = goi('character/heal_item', 'pickHealItem', { ...nv, tuiDo: tui }, TT.content.items, 'cheapest'); if (t && tui[t.id] && !S.thuocHong.has(t.id)) { const cu = nv.thuongThe; lenhSan(S, () => TT.game.useItem(t.id)); if (TT.state().run.nhanVat.thuongThe >= cu) S.thuocHong.add(t.id); else nhatSan(S, `Dùng ${ten(t.id)} chữa thương.`); return true; }
  if (!im(() => L('world/noi').isPlace(c.ctx, c.run.viTri), true)) for (const e of TT.content.encounters.values()) if (e.nhom === 'nghi_chan' && e.tien_ich && [].concat(e.tags?.noi ?? []).includes('hoang_da')) {
    const g = (e.choices ?? []).find(x => (x.effects ?? []).some(f => typeof f.heal === 'number') && im(() => L('kernel/conditions').checkCondition(x.requires ?? {}, { ...c.ctx, enc: undefined }), false)); if (!g) continue; const y = (g.effects.find(f => typeof f.time === 'number')?.time ?? 0); duGio(S, c, y); S.cua = e.id; S.cau = 'Đang nghỉ dưỡng thương'; lenhSan(S, () => TT.game.doAction(e.id)); return !!TT.state().run.active; }
  if (nv.thuongThe >= 2) throw thoiSan('Ngươi bị thương nặng mà trong túi không có thuốc thường để chữa. Chữa xong rồi săn tiếp.');
  return false;                                                  // thương nhẹ, hết thuốc: chỉ nhận trận chắc thắng, vết thương tự lành dần
}
async function buocSan(S) {
  const s = TT.state(), run = s.run; if (!run?.nhanVat || run.ketThuc || s.summary) throw thoiSan('Kiếp này đã kết thúc.'); if (run.seed !== S.seed || run.kiep !== S.kiep) throw thoiSan('Ngươi đã sang kiếp khác.'); if (run.nam < (S.namTruoc ?? -1e9) - .001) throw thoiSan('Bản lưu vừa đổi về lúc trước.'); S.namTruoc = run.nam;
  doTuVi(S, run.nhanVat); if (s.error) throw thoiSan(`Game đang báo: ${s.error}`); if (s.realmOpportunityNotice || s.realmSummary) throw hoiSan('Game đang có tin về bí cảnh, ngươi xem xong rồi bấm Săn tiếp.');
  if (run.thongBaoDai) throw hoiSan('Game đang có bản tin dài, ngươi đọc xong rồi bấm Săn tiếp.'); if (run.mortalLife) throw thoiSan('Ngươi đang sống đời phàm, chưa đi săn được.'); if (run.realmTrip) throw thoiSan('Ngươi đang ở trong bí cảnh, mèo không săn trong đó.');
  if (run.tran) { S.cau = `Đang đánh ${run.tran.dich?.[0]?.ten ?? 'yêu thú'}`; await danhSan(S); return; }
  if (run.active) { suKienSan(S); return; }
  if (S.danh) xongTranSan(S); if (TT.game.busy) { S.cau = 'Đang chờ game'; return; }
  const c = taoC(); xetDungSan(S, c); if (++S.khong > 60) throw thoiSan('Đi mãi mà chưa gặp con nào đánh được.'); if (chuaSan(S, c)) return; await vietSan(S);
}
const dauVet = () => { const r = TT.state().run, a = r?.active, t = r?.tran; return JSON.stringify([r?.nam, r?.viTri, a?.id, a?.scene, a?.waiting?.kind, a?.done, t?.hiep, t?.luot, t?.ta?.khiHuyet, t?.ta?.linhLuc, t?.dich?.map(d => d.khiHuyet), r?.nhanVat?.thuongThe, r?.rng]); };
const NHIP = { nghi: 280, lien: 0 };
async function vongSan(S) {
  try {
    while (!S.dung) {
      if (S.tam) { await nghi(200); if (TT.state().run?.ketThuc) S.dung = 'Kiếp này đã kết thúc.'; continue; }
      const cu = dauVet() + S.cam.size + S.nhin.size + S.thuocHong.size;
      try { S.trongLenh = true; await buocSan(S); } catch (e) { if (e?.san === 'tam') { S.tam = e.message; nhatSan(S, 'Tạm dừng: ' + e.message); im(() => MOD.ui.toast('Săn hộ tạm dừng. ' + e.message)); } else if (e?.san === 'dung') S.dung = e.message; else throw e; } finally { S.trongLenh = false; }
      S.ket = cu === dauVet() + S.cam.size + S.nhin.size + S.thuocHong.size ? S.ket + 1 : 0; if (S.ket >= 12 && !S.tam) S.dung = 'Mèo thử 12 lần mà game không tiến thêm bước nào, nên dừng lại.';
      const r = TT.state().run; if (S.dung) break; baoSan(); await nghi(r?.tran ? 0 : r?.active ? (S.cai.xem ? 500 : NHIP.lien) : S.ket ? 200 : NHIP.nghi);
    }
  } catch (e) { ghi('Săn hộ', String(e?.stack ?? e)); S.dung = 'Phần Săn hộ gặp lỗi: ' + (e?.message ?? e); }
  im(() => { const r = TT.state().run; if (r?.nhanVat && r.seed === S.seed) { doTuVi(S, r.nhanVat); S.namCuoi = r.nam; doNhat(S); } }); S.xong = true; S.tam = '';
  im(() => { const d = kho.doc('san_nk', []) ?? []; d.unshift({ luc: Date.now(), che: S.cai.che_do, tran: S.thang + S.thua, thang: S.thang, hai: S.hai, nam: (S.namCuoi ?? S.namDau) - S.namDau, tuVi: S.tuVi, lt: S.lt(), do: (S.cuoi ?? []).slice(0, 12).map(([i, n]) => `${ten(i)}${n > 1 ? ` ×${n}` : ''}`), ly: S.dung }); kho.ghi('san_nk', d.slice(0, 8)); });
  im(() => MOD.ui.toast(`Săn hộ dừng. ${S.dung}`)); baoSan();
}
function batDauSan() {
  if (SAN && !SAN.xong) return 'Mèo đang săn rồi.'; const thieu = chuaChay(); if (thieu.length) return 'Bản game này đổi cách săn nên Săn hộ tạm nghỉ.';
  const c = taoC(), cai = caiSan(), nv = c.nv; if (!nv || c.run.ketThuc) return 'Vào một kiếp rồi mới săn được.'; if (c.run.realmTrip) return 'Ngươi đang ở trong bí cảnh, ra ngoài đã.'; if (c.run.active || c.run.tran) return 'Đang dở một sự kiện, làm xong đã.'; if (TT.game.busy) return 'Game đang bận, đợi một chút rồi bấm lại.';
  let dich = new Map(); if (cai.che_do === 'mon') { if (!cai.mon || !TT.content.items.has(cai.mon)) return 'Chọn món muốn săn trước đã.'; dich = conRoi(c, cai.mon); if (!dich.size) return 'Không con yêu thú nào rơi món này.'; if (!banTiem(c, TT.content.items.get(cai.mon)).co && !duVe(c)) return 'Món này hiếm, cần vé hỏi mèo thì mèo mới dẫn đi săn đúng chỗ.'; }
  if (!(nv.canhGioi >= 1) && cai.che_do !== 'hai') return 'Ngươi còn là phàm nhân, gặp yêu thú nào cũng nguy. Vào Luyện Khí rồi hãy đi săn.';
  const S = SAN = { cai, dich, seed: c.run.seed, kiep: c.run.kiep, dau: chup(nv), namDau: c.run.nam, tv: { cg: nv.canhGioi, tc: nv.tieuCanhGioi, v: nv.tuVi }, tuVi: 0, thang: 0, thua: 0, hai: 0, bo: 0, nk: [], cau: 'Bắt đầu', tam: '', dung: '', ket: 0, khong: 0, cam: new Set(), nhin: new Map(), thuocHong: new Set(), cua: null, danh: null, biet: new Set(viecCoHan(c).filter(sapTre).map(x => x.id)), lt: () => (TT.state().run?.nhanVat?.linhThach ?? 0) - S.dau.lt };
  vongSan(S); baoSan(); return '';
}
const dungSan = (ly = 'Ngươi bấm dừng.') => { if (SAN && !SAN.xong) { SAN.dung ||= ly; baoSan(); } }, tiepSan = () => { if (!SAN || SAN.xong) return; const r = TT.state().run, a = r?.active; if (!SAN.danh && (r?.tran || a && SAN.cua !== a.id && ![HUNT(), HAI, ...DAO].includes(a.id))) { MOD.ui.toast('Ngươi đang dở một trận hoặc một chuyện khác. Làm xong rồi bấm Săn tiếp.'); return; } SAN.tam = ''; SAN.ket = 0; baoSan(); };
function conRoi(c, id) {                                         // con nào rơi món này -> tỉ lệ
  const m = new Map(), H = L('world/hunt')?.huntDrops; if (!H) return m; for (const e of TT.content.enemies.values()) if (e.loai === 'yeu_thu') { const d = (im(() => H(c.ctx, e.id), []) ?? []).find(x => x.id === id); if (d?.chance >= .01) m.set(e.id, d.chance); } return m;
}
// Người chơi chạm vào game thì mèo nhường ngay
function chamGame(e) { try { if (!e.isTrusted || !SAN || SAN.xong || SAN.tam || SAN.dung) return; if (e.type === 'keydown' && (e.ctrlKey || e.altKey || e.metaKey || ['Shift', 'Control', 'Alt', 'Meta', 'y', 'Y', 'f', 'F', 'Tab'].includes(e.key))) return; if (e.target?.closest?.('.mbt,.mbt-noi,.mod-panel,#mbt-nut-meo,#mbt-nut-ban,[class*="mod-dock"],[class*="mod-fab"]')) return; SAN.tam = 'Ngươi vừa chạm vào game nên mèo nhường. Bấm Săn tiếp khi rảnh.'; baoSan(); } catch { } }

// --- Thanh nổi: luôn thấy khi đang chạy ---
let NOI = null;
function veNoiSan() {
  if (!SAN || SAN.xong) { NOI?.remove(); NOI = null; return; }
  if (!NOI?.isConnected) { NOI = el('div', 'mbt-noi'); NOI.setAttribute('role', 'status'); NOI.append(el('style', '', `.mbt-noi{position:fixed;left:8px;right:8px;margin:0 auto;top:calc(64px + env(safe-area-inset-top,0px));z-index:9000;box-sizing:border-box;width:fit-content;max-width:440px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:6px 8px 6px 12px;border:1px solid var(--vien-muc,#8a7552);border-radius:6px;background:var(--giay,#f4ead3);color:var(--muc,#2b2116);font-size:14px;line-height:1.35;box-shadow:0 2px 10px rgba(0,0,0,.25)}.mbt-noi span{min-width:0;flex:1 1 180px;overflow-wrap:break-word}.mbt-noi button{flex:none;min-height:36px;padding:4px 14px;border-radius:4px;border:1px solid var(--vien-muc,#8a7552);background:transparent;color:inherit;font:inherit;cursor:pointer}.mbt-noi button{margin-left:auto}.mbt-noi button+button{margin-left:0}@media(max-width:700px){.mbt-noi{top:auto;bottom:calc(124px + env(safe-area-inset-bottom,0px))}}.mbt-noi button.chinh{background:var(--chu-do,#a3321f);border-color:var(--chu-do,#a3321f);color:#fff}`), el('span'), el('button', ''), el('button', 'chinh', 'Dừng')); const [, , t, d] = NOI.children; t.onclick = () => tiepSan(); d.onclick = () => dungSan(); document.body.append(NOI); }
  const [, chu, t] = NOI.children; const cau = SAN.tam || `${SAN.cau}. ${dongSoSan(SAN)}`; if (chu.textContent !== cau) chu.textContent = cau; t.textContent = 'Săn tiếp'; t.style.display = SAN.tam ? '' : 'none'; chu.style.flexBasis = SAN.tam ? '100%' : '';
}
const dongSoSan = S => S.cai.che_do === 'hai' ? `Đã hái ${S.hai} lần, ${conBaoLau(Math.max(0, (S.namCuoi ?? TT.state().run?.nam ?? S.namDau) - S.namDau))}.` : `Đã thắng ${S.thang} trận, ${conBaoLau(Math.max(0, (S.namCuoi ?? TT.state().run?.nam ?? S.namDau) - S.namDau))}.`;

// --- Tab ---
const chonSo = (V, nhan, k, ds0, doc = x => String(x)) => { const cai = caiSan(), d = el('div', '', el('div', 'mbt-mo', nhan)), n = el('div', 'mbt-nut'); d.append(n); const ve = () => { const v = caiSan()[k]; n.replaceChildren(...ds0.map(x => V.nut(doc(x), () => { ghiSan({ [k]: x }); ve(); }, v === x ? 'primary' : 'secondary', 'xs'))); }; ve(); return d; };
function veTimMon(c, V, ve) {
  const cai = caiSan(), h = el('div', ''), i = el('input'), ds0 = el('div', 'mbt-nut'); i.type = 'search'; i.placeholder = 'Gõ tên món muốn săn'; i.style.cssText = 'width:100%;min-height:36px;padding:4px 10px;border:1px solid var(--vien-hud,#c9b896);border-radius:4px;background:transparent;color:inherit;font:inherit';
  const roi = im(() => { const s = new Set(); const H = L('world/hunt').huntDrops; for (const e of TT.content.enemies.values()) if (e.loai === 'yeu_thu') for (const d of H(c.ctx, e.id) ?? []) if (d.chance >= .01) s.add(d.id); return [...s].map(x => TT.content.items.get(x)).filter(Boolean); }, []);
  const tim = () => { const q = chuan(i.value); ds0.replaceChildren(...(q.length < 2 ? [] : roi.filter(x => chuan(x.ten).includes(q)).slice(0, 8).map(x => V.nut(x.ten, () => { ghiSan({ mon: x.id }); ve(); }, 'secondary', 'xs')))); if (q.length >= 2 && !ds0.childNodes.length) ds0.append(el('span', 'mbt-mo', 'Không yêu thú nào rơi món tên như vậy.')); };
  i.oninput = tim; h.append(i, ds0); const it = TT.content.items.get(cai.mon); if (it) {
    const m = conRoi(c, it.id), hiem = !banTiem(c, it).co, ve0 = !hiem || duVe(c), a = [...m].map(([e, p]) => [TT.content.enemies.get(e), p]).sort((x, y) => Math.abs(x[0].canh_gioi - c.nv.canhGioi) - Math.abs(y[0].canh_gioi - c.nv.canhGioi) || y[1] - x[1]).slice(0, 4);
    h.append(el('div', 'mbt-dau', V.icon(it.id), el('b', '', it.ten), el('span', 'mbt-mo', `trong túi có ${c.nv.tuiDo?.[it.id] ?? 0}`)), el('p', 'mbt-mo', a.length ? `Rơi từ: ${a.map(([e, p]) => `${e.ten} (${tenCG(e.canh_gioi)}${ve0 ? `, ${tyLe(p)} mỗi trận` : ''})`).join(', ')}${m.size > 4 ? ` và ${m.size - 4} con khác` : ''}. Lần theo dấu thì rơi nhiều hơn.` : 'Không con nào rơi món này.'));
    if (!ve0) h.append(veVe({ noi: true, tl: true }, V, ve)); h.append(chonSo(V, 'Nhặt thêm bao nhiêu món thì dừng', 'so_mon', [1, 3, 5, 10]));
  } return h;
}
function veKetSan(S, V) {
  const k = el('div', ''), d = doNhat(S); const lt = S.lt(); k.append(el('p', '', `${dongSoSan(S)}${S.thua ? ` Thua ${S.thua} trận.` : ''} Tu vi ${S.tuVi >= 0 ? 'tăng' : 'giảm'} ${so(Math.abs(S.tuVi), 0)}.${lt ? ` Linh thạch ${lt > 0 ? 'thêm' : 'bớt'} ${so(Math.abs(lt), 0)}.` : ''}`));
  k.append(el('p', '', d.length ? `Nhặt được: ${d.slice(0, 12).map(([i, n]) => `${ten(i)}${n > 1 ? ` ×${n}` : ''}`).join(', ')}${d.length > 12 ? ` và ${d.length - 12} món khác` : ''}.` : 'Chưa nhặt được món nào.')); if (S.nk.length) k.append(el('ul', '', S.nk.slice(0, 8).map(x => el('li', '', x.cau)))); return k;
}
TAB_THEM.push({ id: 'san', ten: 'Săn hộ', thu_tu: 40, ve(h, { V, mo, ve, c }) {
  if (!c.nv) { h.append(el('p', '', 'Chưa có nhân vật. Vào một kiếp rồi mở lại mục này.')); return; }
  if (c.run.ketThuc) { h.append(el('p', '', 'Kiếp này đã kết thúc. Vào kiếp mới rồi mở lại mục này.')); return; }
  const thieu = chuaChay(); if (thieu.length) { h.append(V.chu('Bản game này đổi cách săn nên phần Săn hộ tạm nghỉ. Các phần khác vẫn dùng bình thường.')); ghi('Săn hộ thiếu lệnh', thieu.join(', ')); return; }
  const chay = SAN && !SAN.xong, k = el('section', 'mbt-khoi'); h.append(k);
  if (chay) {
    const than = el('div', ''), dau = el('div', 'mbt-ten'), cau = el('p', 'mbt-kl'), tiep = V.nut('Săn tiếp', () => tiepSan(), 'primary', 'md'), kq = el('div'); let cu = '';
    than.append(dau, cau, el('div', 'mbt-nut', tiep, V.nut('Dừng', () => dungSan(), 'secondary', 'md')), kq);      // nút giữ nguyên, chỉ đổi chữ: dựng lại liên tục thì bấm không ăn
    const lam = () => { if (!than.isConnected) return false; if (!SAN || SAN.xong) { ve(); return false; } dau.textContent = SAN.tam ? 'Đang tạm dừng' : 'Mèo đang săn'; cau.textContent = SAN.tam || SAN.cau + '.'; tiep.style.display = SAN.tam ? '' : 'none'; const k = [SAN.thang, SAN.thua, SAN.hai, SAN.nk.length, SAN.nk[0]?.cau, Math.floor((TT.state().run?.nam ?? 0) * 4)].join(); if (k !== cu) { cu = k; kq.replaceChildren(veKetSan(SAN, V)); } return true; };
    k.append(than); lam(); NGHE_SAN.add(lam); return;
  }
  const cai = caiSan(), loi = el('p', 'mbt-chua'), bat = () => { const l = batDauSan(); if (l) { loi.textContent = l; return; } ve(); };
  k.append(el('div', 'mbt-ten', 'Mèo đi săn thay ngươi'), V.chu('Mèo chỉ đánh trận mà game đoán là ngươi thắng. Gặp chuyện phải chọn thì mèo dừng lại hỏi. Chạm vào game là mèo nhường ngay.'));
  k.append(el('div', 'mbt-nut', Object.entries(TEN_CHE).map(([i, t]) => { const b = V.nut(hoaDau(t), () => { ghiSan({ che_do: i }); ve(); }, cai.che_do === i ? 'primary' : 'secondary'); b.dataset.che = i; return b; })));
  if (cai.che_do === 'mon') k.append(veTimMon(c, V, ve));
  const cb = [c.nv.thuongThe > 0 ? 'Ngươi đang bị thương. Mèo chữa trước nếu trong túi có thuốc thường; không có thì chỉ nhận trận không gây thương thêm.' : '', ...viecCoHan(c).filter(sapTre).map(x => `Sắp trễ hạn: ${x.ten}, còn ${conBaoLau(Math.max(0, x.con))}. Nên lo việc này trước, bắt đầu săn thì mèo coi như ngươi đã biết.`)].filter(Boolean); if (cb.length) k.append(el('div', 'mbt-ta', cb.map(x => V.chu(x))));
  k.append(el('div', 'mbt-nut', V.nut('Bắt đầu săn', bat, 'primary', 'md')), loi);
  k.append(chonSo(V, cai.che_do === 'hai' ? 'Dừng sau bao nhiêu lần' : 'Dừng sau bao nhiêu trận', 'tran', [10, 20, 50, 100]), chonSo(V, 'Dừng sau bao nhiêu năm', 'nam', [1, 5, 10, 20, 50]), chonSo(V, 'Mỗi chặng đi xa nhất', 'xa', [.25, .5, 1, 2], x => ({ .25: '3 tháng', .5: 'nửa năm' })[x] ?? x + ' năm'));
  k.append(V.gap('An toàn và cách đánh', e => {
    e.append(chonSo(V, 'Nhận trận nào', 'muc', ['an_toan', 'ngang_suc'], x => x === 'an_toan' ? 'Chắc thắng, không bị thương' : 'Thắng được, có thể bị thương'), chonSo(V, 'Dừng khi thọ còn dưới', 'tho', [.05, .1, .2, .3], x => pt(x)));
    for (const [i, t] of [['chua', 'Tự chữa thương bằng thuốc trong túi hoặc nghỉ lại'], ['su_kien', 'Ghé sự kiện đánh yêu thú ở gần'], ['dau_dan', 'Đánh cả con đầu đàn khi chắc thắng (đồ rơi tốt hơn, bãi mau cạn hơn)'], ['xem', 'Xem từng trận thay vì đánh nhanh']]) e.append(el('div', '', V.tick(t, !!cai[i], v => ghiSan({ [i]: !!(v?.target ? v.target.checked : v) }))));
    e.append(el('p', 'mbt-mo', 'Mèo dừng khi túi đầy, trọng thương, thua một trận, hoặc việc tông môn hay việc đã nhận sắp trễ hạn. Tải lại trang thì mèo cũng dừng.'));
  }));
  if (SAN?.xong) h.append(el('section', 'mbt-khoi', el('div', 'mbt-ten', 'Lượt vừa rồi'), V.chu('Dừng vì: ' + SAN.dung, 'mbt-kl'), veKetSan(SAN, V)));
  const cu = (kho.doc('san_nk', []) ?? []).slice(SAN?.xong ? 1 : 0); if (cu.length) h.append(V.gap(`Các lượt trước (${cu.length})`, e => e.append(el('ul', '', cu.map(x => el('li', '', `${hoaDau(TEN_CHE[x.che] ?? '')}: ${x.che === 'hai' ? `${x.hai} lần` : `${x.thang}/${x.tran} trận thắng`}, ${conBaoLau(x.nam)}, tu vi +${so(x.tuVi, 0)}, linh thạch ${x.lt >= 0 ? '+' : ''}${so(x.lt, 0)}${x.do?.length ? `, nhặt ${x.do.join(', ')}` : ''}. Dừng vì: ${x.ly}`))))));
} });
KHOI_DONG.push({ ten: 'Săn hộ', chay(tt, mod) {
  for (const k of ['pointerdown', 'keydown']) { const c = '__mbtSan_' + k; window[c] && document.removeEventListener(k, window[c], true); window[c] = chamGame; document.addEventListener(k, chamGame, true); }
  DOCK_SAN = im(() => mod.ui.addDock({ id: 'san', title: 'Săn hộ', mount(e) { const than = el('div', 'mbt'), lam = () => { if (!than.isConnected && than.dataset.co) return false; than.dataset.co = 1; const S = SAN, c = S && !S.xong; than.replaceChildren(el('p', '', c ? S.tam || `${S.cau}. ${dongSoSan(S)}` : S?.dung ? 'Dừng vì: ' + S.dung : 'Mèo đang nghỉ.')); const n = (t, f) => { const b = el('button', 'nut-phu', t); b.type = 'button'; b.onclick = f; return b; }; than.append(el('div', 'mbt-nut', c && S.tam ? n('Săn tiếp', tiepSan) : null, c ? n('Dừng', () => dungSan()) : n('Mở bảng săn', () => moMeo('tab:san')))); return true; }; e.append(than); lam(); delete than.dataset.co; NGHE_SAN.add(lam); return () => { NGHE_SAN.delete(lam); than.remove(); }; } }), null); baoSan();
  if (im(() => localStorage.getItem(KHO + 'thu') === '1', false)) window.__mbtSan = { chac: chacCaNhom, batDauSan, dungSan, tiepSan, ghiSan, caiSan, dsQuanh, viecCoHan, taoC, doanTran, conRoi, get S() { return SAN; } };
} });
