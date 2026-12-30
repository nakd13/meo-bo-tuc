// ===== Boss trên bản đồ: chủ lãnh thổ, kẻ canh dị bảo, vương sào huyệt, chuyện có boss đang mở, chủ các giới =====
// Chỉ đọc. Boss nào ở đâu là do game định sẵn cho kiếp này; phần vẽ và nút bấm nằm ở noi/lop_boss.js.
const EV_CHU = 'ev.chu_o_lanh_tho';
let NHO_BOSS = null;
const duyet = (o, f) => { if (!o || typeof o !== 'object') return; if (Array.isArray(o)) { for (const x of o) duyet(x, f); return; } f(o); for (const v of Object.values(o)) if (v && typeof v === 'object') duyet(v, f); };
function suKienBoss() {                                          // sự kiện nào có boss, boss nào: đọc một lần
  const E = TT.content.encounters, N = TT.content.enemies; if (NHO_BOSS?.E === E && NHO_BOSS.n === E.size) return NHO_BOSS;
  const co = new Map(), bao = [], vuong = [], cua = [];
  for (const e of E.values()) {
    let id = null, mon = null, ty = null, t = 0;
    duyet([e.choices, e.scenes], x => { t = typeof x.relic_chance === 'number' ? x.relic_chance : t; if (t && ty === null) ty = t; if (typeof x.add_item === 'string' && !mon && !x.add_item.includes('{')) mon = x.add_item; if (typeof x.combat === 'string') { const m = N.get(x.combat)?.muc; if (!id && !x.combat.includes('{') && (x.muc === 'boss' || m === 'boss' || N.get(x.combat)?.overlord)) id = x.combat; } });
    if (id) co.set(e.id, id);
    const dd = [].concat(e.requires?.dia_danh ?? []);
    if (/^ev\.di_bao_/.test(e.id) && dd.length) { let k = id; if (!k) duyet(e.choices, x => { if (!k && typeof x.combat === 'string' && !x.combat.includes('{')) k = x.combat; }); if (k) bao.push({ e, dd, id: k, mon, ty }); }
    if (/^ev\.toc_thach_vuong_/.test(e.id)) vuong.push(e);
    const g = /^ev\.canh_gioi_van_gioi_vao_(\w+)$/.exec(e.id); if (g) cua.push({ e, loi: E.get('ev.canh_gioi_van_gioi_loi_' + g[1]) });
  }
  return NHO_BOSS = { E, n: E.size, co, bao, vuong, cua };
}
const duocMo = (c, e, slot) => im(() => L('encounter/director').eligible(c.ctx, e, slot, undefined, true), false);
// loai: chu | bao | vuong | chuyen | gioi. vao: tới nơi thì mở thẳng được trận bằng sự kiện ev
function dsBoss(c, hetBanDo) {
  const ra = []; if (!c.nv || c.run.ketThuc) return ra; const w = c.ctx.world, K = suKienBoss(), I = TT.content.items, cg = c.nv.canhGioi, thay = s => hetBanDo || daMo(c, s);
  const them = (slot, loai, id, x) => { const n = id ? TT.content.enemies.get(id) : null, s = w.slot(slot); if (s && (!id || n)) ra.push({ slot, x: s.x, y: s.y, loai, id, ten: n ? n.ten : x.ten, cg: n ? n.canh_gioi : x.cg, may: !daMo(c, slot), ...x, ten0: x.ten }); };
  im(() => { for (const s of w.slots) { if (s.an || !thay(s.id)) continue; const m = goi('world/wild_master', 'wildMasterAt', c.ctx, s.id); if (m) them(s.id, 'chu', m.enemyId, { danh: m.title, ev: EV_CHU, dau: true, vao: true, thuong: 'Thắng được gấp đôi đồ rơi của tộc nó, thêm linh thạch. Chiếm được hang làm động phủ.' }); } });
  im(() => { for (const b of K.bao) for (const s of w.slots) { if (s.an || !b.dd.includes(s.dia_danh) || !thay(s.id) || !duocMo(c, b.e, s.id)) continue; const t = b.e.tags?.canh_gioi?.[0] ?? 0, vat = b.mon ? I.get(b.mon)?.ten : ''; them(s.id, 'bao', b.id, { danh: 'Canh dị bảo', ev: b.e.id, vao: cg >= t, can: cg >= t ? '' : `Cần ${tenCG(t)} mới gặp được.`, thuong: vat ? `Canh giữ ${vat} (Nghịch Thiên)${b.ty ? `, thắng thì có ${pt(b.ty)} cơ hội lấy được` : ''}. Mỗi nơi 120 năm mới đánh lại được.` : '' }); break; } });
  im(() => { for (const s of w.slots) { if (s.an || !thay(s.id) || goi('world/noi', 'placeKind', c.ctx, s.id) === null) continue; for (const e of K.vuong) { if (!duocMo(c, e, s.id)) continue; const x = { ...c.ctx, noi: s.id, enc: undefined }, ok = d => !d || im(() => L('kernel/conditions').checkCondition(d, x), false), a = (e.choices ?? []).filter(k => ok(k.hien_khi) && (k.effects ?? []).some(f => typeof f.combat === 'string')), k = a.find(k => ok(k.requires)); if (!k) continue; them(s.id, 'vuong', k.effects.find(f => f.combat).combat, { danh: 'Vương sào huyệt', ev: e.id, vao: true, thuong: 'Thắng thì cả tộc nể, danh vọng với tộc tăng. 60 năm mới thách lại được.' }); break; } } });
  im(() => { for (const n of Object.values(c.run.nodes ?? {})) { if (!n.encounter || n.encounter === EV_CHU || !K.co.has(n.encounter) || !thay(n.slot)) continue; const e = TT.content.encounters.get(n.encounter); them(n.slot, 'chuyen', K.co.get(n.encounter), { danh: chuTen(e?.ten), ev: n.encounter, con: n.hetHanNam ? n.hetHanNam - c.run.nam : null, thuong: 'Đang có sẵn ở đó, tới nơi là gặp.' }); } });
  im(() => { for (const g of K.cua) { const t = g.e.tags?.canh_gioi; if (!t || cg < t[0] || cg > t[1]) continue; let gan = null, xa = Infinity; for (const s of w.slots) { if (s.an || !daMo(c, s.id)) continue; const d = w.distance(c.run.viTri, s.id); if (d < xa && duocMo(c, g.e, s.id)) { xa = d; gan = s.id; } } if (gan) them(gan, 'gioi', null, { ten: g.loi?.ten ?? g.e.ten, cg, danh: 'Vạn Giới', ev: g.e.id, vao: true, thuong: `Vào bằng ${g.e.ten}. Chủ giới ở thánh địa trong cùng, thắng được công pháp, tu vi, linh thạch.` }); } });
  return ra;
}
function mucBoss(c, b) { return b.id ? doanTran(c, b.slot, b.id, { dau: b.dau, enc: { id: b.ev, slot: b.slot, vars: b.loai === 'chu' ? { chu_o: b.id } : {}, nodeFlags: {} } }) ?? 'unknown' : 'unknown'; }
function vaoBoss(ctx, a) {                                       // chạy trong lệnh của game: mở đúng sự kiện của con boss đang ở chỗ mình đứng
  const r = ctx.run, e = TT.content.encounters.get(a?.ev); if (!e || r.viTri !== a.slot || r.active || r.realmTrip || r.ketThuc) return 'khong_tick';
  const con = a.ev === EV_CHU ? L('world/wild_master').wildMasterAt(ctx, a.slot) : L('encounter/director').eligible(ctx, e, a.slot, undefined, true);
  if (con) L('encounter/encounter').startEncounter(ctx, a.ev, a.slot); return 'khong_tick';
}
