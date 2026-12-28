// ===== Đọc tình trạng nhân vật và số liệu đang chạy =====
const dien = (s, c) => String(s ?? '').replace(/\[\[([^|\]]+)\|([%n])\|([^\]]*)\]\]/g, (_, d, kieu, mac) => {
  const v = hang(d); if (typeof v !== 'number') return 'khoảng ' + mac;
  return kieu === '%' ? pt(v) : so(v);
});
const ten = id => im(() => TT.content.items.get(id)?.ten) ?? im(() => TT.content.enemies.get(id)?.ten) ?? im(() => TT.content.npc.get(id)?.ten) ?? String(id ?? '');
const tenCG = (cg, t) => t === undefined ? (im(() => L('kernel/realms').CANH_GIOI[cg]?.ten) ?? 'cảnh giới ' + cg) : (goi('kernel/realms', 'tenCanhGioi', cg, t) ?? tenCG(cg));
const TEN_CS = { can_cot: 'căn cốt', ngo_tinh: 'ngộ tính', than_thuc: 'thần thức', than_phap: 'thân pháp', khi_van: 'khí vận', dao_tam: 'đạo tâm', tam_ma: 'tâm ma' };
const tenCS = k => (L('kernel/labels')?.TEN_CHI_SO?.[k] ?? TEN_CS[k] ?? k).toLowerCase();
const tenPham = p => im(() => L('character/pham').PHAM[p - 1]?.ten) ?? ['Phàm phẩm', 'Hoàng phẩm', 'Huyền phẩm', 'Địa phẩm', 'Thiên phẩm', 'Tiên phẩm', 'Thần phẩm', 'Nghịch Thiên'][p - 1] ?? 'phẩm ' + p;
const tenHe = h => im(() => L('kernel/labels').TEN_HE[h]) ?? h;
const nam = n => so(n, n < 10 ? 1 : 0) + ' năm';
const coMod = id => im(() => TT.mods.some(m => m.id === id), false);
const MOD_VG = 'canh_gioi_van_gioi';
const chuongLa = k => typeof k === 'string' ? goi('progress/obstacle', 'obstacleDef', TT.content, k) ?? null : k;   // game trả mã ngắn của đạo chướng, tên nằm trong kho nội dung
const dangDung = () => KT.filter(e => (!e.khi || coMod(e.khi)) && (!e.neu || im(e.neu, false)));

const DOC = {
  canhGioi(c) { return [...(L('kernel/realms')?.CANH_GIOI ?? [])]; },
  bangCanhGioi(c) {
    const r = c.canhGioi(); if (!r.length) return [];
    const cur = c.nv?.canhGioi ?? 0, hien = r.map((_, i) => i).filter(i => r.length <= 8 || i <= 5 || Math.abs(i - cur) <= 3 || i === r.length - 1);
    const ra = [['Cảnh giới', 'Thọ tối đa', 'Tu vi mỗi tầng', 'Tốc độ đi']];
    let truoc = -1; for (const i of hien) { if (i - truoc > 1) ra.push(['…', '', '', '']); truoc = i; const x = r[i];
      ra.push([(c.nv && i === cur ? '▶ ' : '') + x.ten, so(x.thoNguyen, 0), so(goi('kernel/realms', 'tuViCan', i, 0) ?? x.tuViMoiTieu, 0) + ' → ' + so(goi('kernel/realms', 'tuViCan', i, 3) ?? x.tuViMoiTieu, 0), '×' + so(x.tocDoDiLai)]); }
    return ra;
  },
  tiLeGoc(c) { const r = c.canhGioi(); return r.slice(2, 6).map((x, i) => `lên ${x.ten} ${pt(x.tiLeDotPha ?? 0)}`).join(', ') || 'xem ở màn Đột phá'; },
  dongTuVi(c) {
    const nv = c.nv, can = goi('kernel/realms', 'tuViCan', nv.canhGioi, nv.tieuCanhGioi), v = goi('character/character', 'tocDoTuLuyen', nv, TT.content), bq = c.beQuan(), a = [];
    a.push(`Ngươi: ${tenCG(nv.canhGioi, nv.tieuCanhGioi)}, tu vi ${so(nv.tuVi, 1)}/${so(can, 0)}.`);
    if (v) a.push(`Hệ số tốc độ tu luyện hiện tại ×${so(v)}.`);
    if (bq?.tuViNam > 0 && can) a.push(`Bế quan tại ${bq.ten} được ${so(bq.tuViNam, 1)} tu vi mỗi năm, còn chừng ${nam(Math.max(0, can - nv.tuVi) / bq.tuViNam)} là đầy tầng này.`);
    return a;
  },
  dongBinhCanh(c) {
    const nv = c.nv, kd = goi('character/character', 'activeObstacle', nv), ket = goi('character/character', 'atBottleneck', nv), nguong = goi('character/character', 'binhCanhThreshold', nv);
    if (kd) return `Ngươi đang mắc đạo chướng "${chuongLa(kd)?.ten ?? 'đang hiện tên đỏ'}".`;
    return ket ? `Ngươi đang kẹt bình cảnh: ${so(nv.binhCanh, 0)}/${so(nguong, 0)}.` : 'Hiện ngươi chưa kẹt bình cảnh.';
  },
  dongDaoChuong(c) { const k = goi('character/character', 'activeObstacle', c.nv); return k ? `Ngươi đang mắc đạo chướng "${chuongLa(k)?.ten ?? 'đang hiện tên đỏ'}".` : 'Hiện ngươi không mắc đạo chướng nào.'; },
  dongDotPha(c) {
    const d = c.dotPha(); if (!d) return ''; const a = [];
    if (d.chan) a.push('Chưa bấm đột phá được: ' + d.chan + '.');
    im(() => { const t = ltTienDo(c); if (!t || t.r < 1 || t.r >= t.cuoi) return; if (t.thieu.length && d.chan) a.push(`Mod Vạn Giới còn đòi xong Lộ Trình trước khi xung kích: thiếu ${lietKe(t.thieu.map(ltCau))}.`); if (t.r < t.cuoi - 1) a.push(`Xung kích xong còn phải qua ${t.dot} đợt thiên kiếp mới lên cảnh giới.`); });
    if (typeof d.tiLe === 'number') a.push(`Tỉ lệ tính lúc này ${pt(d.tiLe)}. Gồm: ${(d.nguon ?? []).map(x => `${x.ten} ${x.gt >= 0 ? '+' : '−'}${pt(Math.abs(x.gt))}`).join('; ')}.`);
    return a;
  },
  dongPham(c) {
    const T = { ha: 'Hạ', trung: 'Trung', thuong: 'Thượng', hoan_my: 'Hoàn Mỹ' }, a = [], p = Object.entries(c.nv.phamChat ?? {});
    if (p.length) a.push('Phẩm đã đạt: ' + p.map(([k, v]) => `${tenCG(+k)} ${T[v] ?? v}`).join(', ') + '.');
    const o = c.dotPha()?.gradeOdds?.filter(x => x.chance > 0); if (o?.length) a.push('Nếu đột phá lúc này: ' + o.map(x => `${T[x.grade] ?? x.grade} ${pt(x.chance)}`).join(', ') + '.');
    return a;
  },
  dongTamMa(c) { const nv = c.nv, k = goi('character/stats', 'karmaOf', nv), t = nv.chiSo?.tam_ma; return `Tâm ma của ngươi: ${so(t, 0)}${k ? `, trong đó nghiệp ${so(k, 0)}` : ''}.`; },
  dongMaKhi(c) { const nv = c.nv, ta = nv.path && nv.path !== 'chinh'; const lo = Object.keys(c.run.exposed ?? {}); return (ta ? 'Ngươi đang theo tà đạo.' : 'Ngươi đang theo chính đạo.') + (lo.length ? ` Đang bị lộ ở ${lo.length} nơi.` : ''); },
  dongYCanh(c) {
    const p = Object.entries(c.nv.intentPoints ?? {}).sort((a, b) => b[1] - a[1]).slice(0, 3); if (!p.length) return 'Ngươi chưa có ý cảnh nào.';
    const n = k => im(() => TT.content.yCanh?.get?.(k)?.ten) ?? im(() => L('kernel/labels').TEN_HE[k]) ?? ({ kiem: 'Kiếm', dao: 'Đao', ngu: 'Ngự', tu_bi: 'Từ bi', vo_sac: 'Vô sắc' })[k] ?? k;
    return `Ý cao nhất của ngươi: ${p.map(([k, v]) => `${n(k)} ${so(v, 0)}`).join(', ')}${c.nv.mainIntent ? `; ý chính là ${n(c.nv.mainIntent)}` : ''}.`;
  },
  dongLinhCan(c) { const l = c.nv.linhCan; if (!l) return ''; const d = im(() => [...TT.content.linhCan.values()].find(x => x.id === 'linh_can.' + l.pham || x.id === l.pham)); return `Ngươi: ${d?.ten ?? l.pham}, hệ ${(l.he ?? []).map(tenHe).join(', ')}.${d?.toc_do ? ` Tu luyện ×${so(d.toc_do)}.` : ''}`; },
  dongTheChat(c) { const t = im(() => TT.content.theChat.get(c.nv.theChat)); return t ? `Ngươi có ${t.ten}. ${t.mo_ta}` : ''; },
  dongTho(c) { const m = goi('character/character', 'thoNguyenToiDa', c.nv); return m ? `Ngươi ${so(c.nv.tuoi, 0)} tuổi, thọ tối đa ${so(m, 0)}, còn ${nam(m - c.nv.tuoi)}.` : ''; },
  dongLinhKhi(c) { const b = c.beQuan(); return b?.linhKhi ? `Nơi ngươi đứng (${b.ten}): linh khí ${b.linhKhi.ten}. ${b.linhKhi.loi ?? ''}` : ''; },
  dongBeQuan(c) { const b = c.beQuan(); if (!b) return ''; return [b.chan ? 'Chưa bế quan được: ' + b.chan + '.' : `Bế quan tại ${b.ten}: ${so(b.tuViNam, 1)} tu vi mỗi năm, tối đa ${nam(b.namToiDa)}.`, b.doYen ? `Độ yên: ${b.doYen}.` : ''].filter(Boolean); },
  dongLichLuyen(c) { const x = goi('progress/lich_luyen', 'lichLuyen', c.nv), m = goi('progress/lich_luyen', 'lichLuyenToiDa', c.nv.canhGioi), n = goi('progress/lich_luyen', 'namLichLuyenCon', c.nv); return x === undefined ? '' : `Lịch luyện: ${so(x, 1)}/${so(m, 0)}${n ? `, đủ cho chừng ${nam(n)} bế quan` : ''}.`; },
  dongDiHoa(c) { const f = c.nv.fire; return f?.id ? `Ngươi đang có ${ten(f.id)}${f.refined ? ', đã luyện hóa' : ', chưa luyện hóa'}.` : 'Ngươi chưa có dị hỏa.'; },
  dongBanMenh(c) { const n = c.nv.natal; return n?.item ? `Bản mệnh của ngươi: ${ten(n.item)}.` : 'Ngươi chưa có bản mệnh pháp bảo.'; },
  dongChiSo(c) { const s = c.nv.chiSo ?? {}; return 'Chỉ số gốc của ngươi: ' + Object.entries(s).filter(([k]) => k !== 'tam_ma').map(([k, v]) => `${tenCS(k)} ${so(v, 0)}`).join(', ') + '.'; },
  dongKinhMach(c) { const k = c.kinhMach(); if (!k) return ''; const m = (k.manh ?? []).filter(x => x?.item), d = m.filter(x => !x.thong); return d.length ? `Có ${d.length} món đang KHÔNG chạy: ${d.map(x => x.item.ten).join(', ')}.` : m.length ? `Cả ${m.length} món trên lưới của ngươi đều đang chạy.` : 'Lưới kinh mạch của ngươi đang trống.'; },
  dongLuotMo(c) { const n = goi('character/kinh_mach', 'luotMo', c.nv), t = (c.nv.kinhMach?.trangThai ?? []), tac = t.filter(x => x === 'tac').length, ton = t.filter(x => x === 'ton').length; return `Ngươi còn ${n ?? '?'} lượt mở ô${tac ? `, ${tac} ô tắc` : ''}${ton ? `, ${ton} ô tổn` : ''}.`; },
  dongThuong(c) { const t = c.nv.thuongThe ?? 0; return t ? `Ngươi đang bị thương: ${im(() => L('kernel/labels').TEN_THUONG_THE[t]) ?? 'bậc ' + t}. Chữa trước đã.` : 'Ngươi đang lành lặn.'; },
  dongLinhLuc(c) { const k = c.kinhMach(); return k?.linhLuc ? `Ngươi có ${so(k.linhLuc, 1)} linh lực mỗi lượt${k.linhLucToiDa ? `, chứa tối đa ${so(k.linhLucToiDa, 0)}` : ''}.` : ''; },
  dongTien(c) { return `Ngươi có ${so(c.nv.linhThach, 0)} linh thạch${c.nv.congHien ? ` và ${so(c.nv.congHien, 0)} cống hiến` : ''}.`; },
  dongTong(c) { const t = c.run.tongMon; if (!t) return 'Ngươi chưa vào tông môn nào.'; const n = im(() => c.ctx.world.info(t.slot).ten) ?? 'tông môn'; return `Ngươi là ${im(() => L('balance/sect').CAP_BAC[t.capBac]) ?? 'đệ tử'} của ${n}.`; },
  dongThangBac(c) { if (!c.run.tongMon) return 'Ngươi chưa vào tông môn nào.'; const t = goi('progress/tong_mon', 'thieuDeThangCap', c.ctx); return [c.dongTong(), Array.isArray(t) ? (t.length ? 'Để thăng bậc còn thiếu: ' + t.join('; ') + '.' : 'Ngươi đủ điều kiện thăng bậc, về tông xin thăng.') : ''].filter(Boolean); },
  dongVangNui(c) { const n = goi('progress/tong_mon', 'yearsUntilExpelled', c.ctx); return typeof n === 'number' ? `Còn ${nam(n)} nữa là bị trục xuất nếu không về tông.` : c.dongTong(); },
  dongBiCanh(c) { return c.run.realmTrip ? 'Ngươi đang ở trong bí cảnh: phải ra bằng cửa ra mới giữ được đồ gom.' : `Ngươi đang ở ${tenCG(c.nv.canhGioi)}, chọn bí cảnh ghi cảnh giới này.`; },
  dongNguLinh(c) { const f = c.nv.familiars ?? []; return f.length ? `Ngươi nuôi ${f.length} con: ${f.slice(0, 4).map(x => `${x.name ?? ten(x.template)} (${tenCG(x.realm)})`).join(', ')}.${c.nv.petSlot || c.nv.familiarSlots?.some?.(Boolean) ? '' : ' Chưa đeo con nào ra trận.'}` : 'Ngươi chưa có ngự linh nào.'; },
  dongLuanHoi(c) { return `Đây là kiếp thứ ${c.run.kiep ?? '?'} của ngươi.`; },
  dongDoKho(c) { const m = c.run.difficulty, t = m && L('balance/difficulty')?.DIFFICULTY_LABELS?.[m]; return t ? `Kiếp này ở độ khó ${t}.` : ''; },
  dongDiLai(c) { const s = tocDi(c), p = trangBi(c, 'di_lai'); return s ? `Ngươi đang đi ×${so(s.toc)}${p ? `, mang ${p.ten} (×${so(p.di_lai)})${s.toc > p.di_lai ? ', món này không làm ngươi nhanh hơn vì cảnh giới đã nhanh hơn nó' : ''}` : ''}.` : ''; },
  dongTiThi(c) { const m = im(() => TT.mods.map(x => x.name || x.id), []); return m.length ? `Mod đang bật: ${m.join(', ')}. Mod nào đổi luật chơi thì Tỉ thí bị khóa; Mèo Bổ Túc không đổi luật.` : ''; },
  dongNghe(c) { const n = c.nv.nghe ?? {}, k = Object.keys(n); return k.length ? 'Nghề của ngươi: ' + k.map(x => `${tenNghe(x)} bậc ${tenBac(x, n[x].bac)}`).join(', ') + '.' : 'Ngươi chưa có nghề nào.'; },
  dongMotNghe(c, id) { const t = c.nv.nghe?.[id]; return t ? `Ngươi đang là ${tenBac(id, t.bac)}, kinh nghiệm ${so(t.kinhNghiem ?? 0, 0)}${bacKe(t.bac) ? '/' + bacKe(t.bac).kinhNghiem : ''}.` : `Ngươi chưa vào nghề ${tenNghe(id).toLowerCase()}.`; },
  dongChoLuyen(c) { const v = goi('progress/craft_base', 'localVenue', c.ctx), b = goi('progress/craft_base', 'craftPlaceBlock', c.ctx); return b ? 'Nơi ngươi đứng chưa luyện được: ' + b + '.' : v ? `Nơi ngươi đứng: ${v.ten}, ${v.diem === 0 ? 'chỗ luyện tốt' : v.diem > 0 ? 'chỗ luyện rất tốt' : 'chỗ luyện kém, dễ hỏng hơn'}.` : ''; },
  bangBacNghe(c) { const b = L('balance/crafting')?.BAC_NGHE; return Array.isArray(b) ? [['Bậc', 'Kinh nghiệm', 'Cảnh giới cần'], ...b.map((x, i) => ['Bậc ' + (i + 1), so(x.kinhNghiem, 0), tenCG(x.canhGioi)])] : []; },
  dongKhaoHach(c) { return dsNghe().filter(n => c.nv.nghe?.[n]).map(n => { const b = goi('progress/craft_exam', 'examBlockers', c.ctx, n) ?? []; return `${tenNghe(n)}: ${b.length ? b.join('; ') : 'đủ điều kiện, đi thi được rồi'}.`; }); },
  dongTamDac(c) { return (goi('progress/craft_insight', 'craftPace', c.nv) ?? []).map(x => x.text); },
  dongLuyenHong(c) { return c.dongChoLuyen(); },
  dongBiPhuong(c) { const d = c.nv.donPhuong ?? []; return d.length ? `Ngươi đã học ${d.length} bí phương: ${d.slice(0, 6).map(x => im(() => TT.content.items.get(TT.content.donPhuong.get(x).ra).ten) ?? x).join(', ')}${d.length > 6 ? '…' : ''}` : 'Ngươi chưa học bí phương nào.'; },
  dongDungCu(c) { const a = dsNghe().map(n => [n, trangBi(c, n)]).filter(x => x[1]); return a.length ? 'Đang đeo: ' + a.map(([, i]) => `${i.ten} (${tenPham(i.pham_cap)})`).join(', ') + '.' : 'Ngươi chưa đeo dụng cụ nghề nào.'; },
  dongVanGioi(c) { return [c.dongHeThong(), c.dongBangKinhMach()].filter(Boolean); },
  dongBangKinhMach(c) { const b = c.nv.kinhMach?.bang; return b ? `Ngươi đang xem bảng ${tenCG(b.cur ?? 0)}, đã mở ${new Set([...Object.keys(b.ds ?? {}), String(b.cur ?? 0)]).size} bảng.` : ''; },
  dongHeThong(c) {
    const f = c.run.flags ?? {}; if (!f.ht_bat) return 'Ngươi chưa liên kết Hệ Thống.';
    const n = im(() => Math.floor(c.run.nam)), d = f.ht_nam_diem_danh; return `Hệ Thống đã liên kết, có ${so(f.ht_diem ?? 0, 0)} điểm.${typeof d === 'number' && n > Math.floor(d) ? ' Năm nay chưa điểm danh.' : ''}`;
  },
  dongGioi(c) { const e = im(() => [...TT.content.encounters.values()].filter(x => x.id.startsWith('ev.' + MOD_VG + '_vao')), []); return e.length ? `Mod đang có ${e.length} cửa vào các giới: ${e.slice(0, 6).map(x => x.ten).join(', ')}${e.length > 6 ? '…' : ''}` : ''; },
  npcMod(c) { return im(() => [...TT.content.npc.values()].filter(x => x.id.includes(MOD_VG)).map(x => x.ten), []); },
  // thứ dùng chung, nhớ lại trong một lượt hỏi
  beQuan(c) { return goi('progress/be_quan', 'chuanBiBeQuan', c.ctx); },
  dotPha(c) { return goi('progress/dot_pha', 'chuanBiDotPha', c.ctx); },
  kinhMach(c) { return goi('character/kinh_mach', 'tinhKinhMach', c.nv, TT.content); },
};
const CAN_NV = k => !['canhGioi', 'bangCanhGioi', 'tiLeGoc', 'bangBacNghe', 'npcMod', 'dongGioi', 'dongTiThi'].includes(k);
const RONG = { canhGioi: [], bangCanhGioi: [], bangBacNghe: [], npcMod: [], tiLeGoc: 'xem ở màn Đột phá' };
// Gương đọc: gọi hàm nào hỏng hoặc chưa có nhân vật thì trả về rỗng, không kéo sập câu trả lời.
function taoC() {
  const c = { ctx: null, run: null, nv: null }, nho = new Map();
  c.ctx = im(() => TT.phase === 'ready' ? TT.game.readCtx() : null, null) ?? null; c.run = c.ctx?.run ?? null; c.nv = c.run?.nhanVat ?? null;
  for (const [k, f] of Object.entries(DOC)) c[k] = (...a) => {
    const khoa = k + '|' + a.join('|'); if (nho.has(khoa)) return nho.get(khoa);
    let v = RONG[k] ?? ''; if (c.nv || !CAN_NV(k)) { try { v = f(c, ...a) ?? v; } catch (e) { LOI_DOC.set(k, String(e?.message ?? e)); } }
    nho.set(khoa, v); return v;
  };
  return c;
}
const LOI_DOC = new Map();
const dsNghe = () => L('progress/luyen_che')?.DS_NGHE ?? ['luyen_dan', 'che_phu', 'luyen_bao', 'tran_phap'];
const dfNghe = id => L('progress/luyen_che')?.NGHE?.[id];
const tenNghe = id => dfNghe(id)?.ten ?? KT.find(e => e.nghe === id)?.ten?.replace('Nghề ', '') ?? id;
const tenBac = (id, b) => dfNghe(id)?.tenBac?.[b] ?? 'bậc ' + (b + 1);
const bacKe = b => L('balance/crafting')?.BAC_NGHE?.[b + 1];
const trangBi = (c, o) => { const id = c?.nv?.trangBi?.[o]; return id ? im(() => TT.content.items.get(id)) : undefined; };
const tocDi = (c, thay) => {                                    // tốc độ đi: hỏi thẳng game, hỏng thì tự tính theo cảnh giới và phương tiện
  if (!c?.nv) return null;
  const nv = thay === undefined ? c.nv : { ...c.nv, trangBi: { ...(c.nv.trangBi ?? {}), di_lai: thay } };
  const p = goi('world/travel', 'travelProfile', nv, TT.content); if (p?.speed) return { toc: p.speed, he: p.timeFactor ?? 1 };
  const r = c.canhGioi()[c.nv.canhGioi]?.tocDoDiLai ?? 1, i = TT.content.items.get(nv.trangBi?.di_lai);
  return { toc: Math.max(r, i && (i.canh_gioi ?? 0) <= c.nv.canhGioi ? i.di_lai ?? 0 : 0), he: 1 };
};
