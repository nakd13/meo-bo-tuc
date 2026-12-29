// ===== Những câu người chơi hay hỏi nhau: khó quá thì làm gì, mua phi thuyền, đan phá ải, phù dịch chuyển ở đâu, biên ải và lôi đài =====
// Giá, cấp bậc, nơi bán đều đọc từ dữ liệu game đang chạy, để game đổi số thì câu trả lời đổi theo.
const mienDau = t => t.replace(/[.\s]+$/, '');
let NHO_BAN = null;
function banO(id) {                                              // tên các tiệm có bán thẳng món này
  const E = TT.content.encounters; if (NHO_BAN?.E !== E || NHO_BAN.n !== E.size) { const m = new Map(); for (const e of E.values()) if (e.kind === 'cua_hang') for (const x of im(() => JSON.stringify(e.choices ?? []).matchAll(/"mua":(?:\{"id":)?"(item\.[a-z0-9_]+)"/g), [])) (m.get(x[1]) ?? m.set(x[1], new Set()).get(x[1])).add(e.ten); NHO_BAN = { E, n: E.size, m }; }
  return [...NHO_BAN.m.get(id) ?? []];
}
function doiKho(id) {                                            // đổi ở bảo khố tông: { gia, cap, bac }
  const x = im(() => TT.content.encounters.get('ev.bao_kho').choices.find(y => y.effects?.some(z => z.doi?.id === id))); if (!x) return null;
  const cap = +(/\d+/.exec(String(x.requires?.cap_bac ?? 0))?.[0] ?? 0); return { gia: x.effects.find(z => z.doi).doi.gia, cap, bac: im(() => L('balance/sect').CAP_BAC[cap]) ?? 'bậc ' + cap, dai: !!x.requires?.dai_tong };
}
const monCo = id => im(() => TT.content.items.get('item.' + id));
const layO = (i, c, goc = true) => {
  const b = banO(i.id), k = doiKho(i.id), t = c.run.tongMon, a = [];
  if (b.length) a.push(`mua ở ${lietKe(b.slice(0, 2), 'hoặc')}, giá gốc ${so(i.gia, 0)} linh thạch`);
  if (k) a.push(`đổi ở Bảo khố tông môn ${so(k.gia, 0)} cống hiến, cần từ ${k.bac}${k.dai ? ' của đại tông môn' : ''}${t && goc ? (t.capBac >= k.cap ? ` (ngươi đủ bậc, đang có ${so(c.nv.congHien ?? 0, 0)} cống hiến)` : ' (ngươi chưa đủ bậc)') : ''}`);
  return a.join('; ');
};
const danAi = () => [...TT.content.items.values()].filter(i => i.loai === 'dan_duoc' && i.dung?.some(d => d.pha_binh_canh)).map(i => ({ i, ...i.dung.find(d => d.pha_binh_canh).pha_binh_canh })).sort((a, b) => a.canh_gioi - b.canh_gioi);
const xeCo = () => [...TT.content.items.values()].filter(i => i.loai === 'phuong_tien' && i.di_lai > 0 && banO(i.id).length).sort((a, b) => a.di_lai - b.di_lai);
const tocCG = c => c.canhGioi()[c.nv.canhGioi]?.tocDoDiLai ?? 1;
const tocNay = c => Math.max(tocCG(c), ...Object.keys(c.nv.tuiDo ?? {}).filter(id => c.nv.tuiDo[id] > 0).map(id => TT.content.items.get(id)).filter(i => i?.di_lai && (i.canh_gioi ?? 0) <= c.nv.canhGioi).map(i => i.di_lai));
const dangChuong = c => { const k = goi('character/character', 'activeObstacle', c.nv); return k ? chuongLa(k)?.ten ?? 'đang hiện tên đỏ' : ''; };
const LOI_CHUONG = 'Có đạo chướng (tên đỏ cạnh thanh tu vi) thì phá chướng, đừng uống đan phá ải: qua ải bằng đan thì chướng tan nhưng mất lượt chọn ngộ.';

function traKho(c) {
  const cg = c.nv.canhGioi, viec = bayGio(c).slice(0, 4), b = [], dk = im(() => L('balance/difficulty').DIFFICULTY_LABELS[c.run.difficulty]) ?? '';
  b.push('Chỉ vào nơi viền xanh và vàng. Viền đỏ, viền tím để khi lên cảnh giới. Lành hết thương rồi mới đánh trận kế.');
  const d = danAi().find(x => x.canh_gioi === cg); if (d) { const o = layO(d.i, c); b.push(`Kẹt bình cảnh thì đừng ngồi mài. ${d.i.ten} phá ${pt(d.phan)} ải mỗi viên${o ? ', ' + o : ''}. ${LOI_CHUONG}`); }
  const nay = tocNay(c), xe = xeCo().filter(i => (i.canh_gioi ?? 0) <= cg && i.di_lai > nay).pop(); if (xe) b.push(`Đi đường đỡ tốn năm: ${xe.ten} đi ×${so(xe.di_lai)} (ngươi đang ×${so(nay)}), ${layO(xe, c)}.`);
  const qt = monCo('quy_tuc_phu'); if (qt && cg >= (qt.canh_gioi ?? 0)) b.push(`Mang sẵn vài tờ ${qt.ten} để về thành ngay: ${layO(qt, c)}.`);
  b.push('Thiếu tiền, thiếu tu vi: đi sự kiện ở trấn và thành trước, bế quan sau. Hỏi "quanh đây có gì" để biết chỗ nào còn kịp.');
  if (dk !== 'Tuyệt Mệnh') b.push(`Kiếp này hết đường thì ${cg < 2 ? 'đừng bấm bỏ kiếp khi chưa Trúc Cơ, cứ ngồi tới hết thọ rồi' : 'cứ'} sang kiếp mới. Ở Vong Xuyên, thẻ Khắc vào chân linh, mua lần lượt Hành trang, Thọ, Túc tuệ, Linh căn, mỗi thứ một nấc.`);
  if (dk && dk !== 'Thuận Thiên') b.push(`Kiếp này đang ở độ khó ${dk}. Kiếp sau chọn Thuận Thiên sẽ dễ hơn, đổi lại ít điểm luân hồi hơn.`);
  return tuVan('Thấy khó quá thì làm gì', viec.length ? 'Làm mấy việc này trước, xếp theo kiếp ngươi đang chơi:' : 'Kiếp này không có việc gì gấp. Mấy cách sau làm game dễ hơn:', { viec: viec.map(x => ({ ten: mienDau(x.viec), ghi: x.vi })), b, lien: ['tu_vi_day', 'chien_dau', 'luan_hoi', 'linh_thach'] });
}
function traXe(c) {
  const cg = c.nv.canhGioi, t = tocCG(c), ds = xeCo(); if (!ds.length) return null;
  const hon = ds.filter(i => i.di_lai > t && (i.canh_gioi ?? 0) <= cg).pop();
  return tuVan('Mua phương tiện đi lại ở đâu', hon ? `Hợp với ngươi lúc này là ${hon.ten}: đi ×${so(hon.di_lai)}, nhanh hơn mức ×${so(t)} của cảnh giới ngươi.` : `Lúc này đừng mua: cảnh giới của ngươi tự đi ×${so(t)}, các món tiệm bán dùng được đều không nhanh hơn.`, {
    nhom: [{ ten: 'Món có bán ở tiệm', mon: ds.map(i => ({ id: i.id, ten: i.ten, ghi: `đi ×${so(i.di_lai)}${i.canh_gioi ? ', cần ' + tenCG(i.canh_gioi) : ''}, ${layO(i, c)}${i.vuot_bien ? ', qua được biển' : ''}` })) }],
    ghi: ['Phương tiện và cảnh giới không cộng dồn, game lấy số lớn hơn.', 'Tiệm không phải lúc nào cũng có đủ hàng. Loại nhanh hơn nữa phải đánh lấy: hỏi "phương tiện nhanh nhất".'], lien: ['di_chuyen', 'tim_do'] });
}
function traDanAi(c) {
  const ds = danAi(); if (!ds.length) return null; const cg = c.nv.canhGioi, d = ds.find(x => x.canh_gioi === cg), ch = dangChuong(c), o = d && layO(d.i, c);
  return tuVan('Đan phá bình cảnh lấy ở đâu', [ch ? `Ngươi đang mắc đạo chướng "${ch}": phá chướng trước, khoan uống đan.` : '', d ? `Cảnh giới của ngươi dùng ${d.i.ten}, mỗi viên phá ${pt(d.phan)} ải${o ? ': ' + o : ''}.` : 'Cảnh giới này không có đan phá ải riêng.'], {
    nhom: [{ ten: 'Mỗi cảnh giới một loại, uống lệch không có tác dụng', mon: ds.map(x => ({ id: x.i.id, ten: x.i.ten, ghi: `cho ${tenCG(x.canh_gioi)}, phá ${pt(x.phan)} ải; ${layO(x.i, c, false) || 'tiệm và bảo khố không bán thẳng, xem ở Đại hội đấu giá'}` })) }],
    ghi: [LOI_CHUONG, 'Tiệm và bảo khố không phải lúc nào cũng có hàng, hụt thì lần sau ghé lại. Học luyện đan thì tự luyện được.'], lien: ['tu_vi_day', 'dao_chuong', 'luyen_dan'] });
}
function traPhuTele(c) {
  const q = monCo('quy_tuc_phu'), n = monCo('na_di_phu'); if (!q && !n) return null; const tam = i => i.dung?.find(d => d.dung_truyen_tong_phu)?.dung_truyen_tong_phu.tam;
  const dp = i => i && [...TT.content.donPhuong.values()].find(x => x.nghe === 'che_phu' && x.ra === i.id), biet = !!c.nv.nghe?.che_phu;
  const sl = im(() => dfNghe('che_phu').so) ?? [1, 3], ve = i => { const d = dp(i); if (!d) return ''; const von = (d.chu ?? []).reduce((a, x) => a + (TT.content.items.get(x.id)?.gia ?? 0) * x.so, 0) + (d.linh_thach ?? 0), n = d.so ?? sl; return `tự vẽ: ${(d.chu ?? []).map(x => `${x.so} ${ten(x.id)}`).join(', ')}${d.linh_thach ? ` và ${so(d.linh_thach, 0)} linh thạch` : ''}, cả thảy chừng ${so(von, 0)} linh thạch một mẻ ra ${n[0] === n[1] ? n[0] : `${n[0]} tới ${n[1]}`} tờ`; };
  const ds = [[n, 'tới một nơi ngươi từng đặt chân, không cần trận'], [q, 'về một truyền tống trận ngươi đã biết']].filter(x => x[0]), duoc = ds.some(x => dp(x[0]));
  return tuVan('Phù dịch chuyển: loại nào, lấy ở đâu', `Có hai loại, mua hay tự vẽ đều được.${biet || !duoc ? '' : ' Ngươi chưa học Chế phù, muốn tự vẽ thì học nghề đó trước.'}`, {
    nhom: [{ ten: 'Hai loại phù', mon: ds.map(([i, dung]) => ({ id: i.id, ten: i.ten, ghi: [`${dung}, trong tầm ${so(tam(i), 0)}${i.canh_gioi ? ', cần ' + tenCG(i.canh_gioi) : ''}`, layO(i, c), ve(i)].filter(Boolean).join('; ') })) }],
    b: duoc ? ['Học nghề Chế phù ở phù đường của Phường thị tu sĩ hoặc của tông môn.', `Học công thức: ${lietKe(ds.map(x => dp(x[0])?.ten).filter(Boolean), 'hoặc')}.`, 'Mua Chu Sa và Phù Chỉ, mang phù bút, rồi vẽ ở màn Luyện chế (L).'] : [],
    ghi: ['Mỗi lần đốt phù vẫn tốn thêm linh thạch theo đường xa và tu vi.', 'Đang bị truy đuổi hoặc trọng thương thì không dùng được.'], lien: ['che_phu', 'di_chuyen'] });
}
// Trận đánh có thưởng ở trấn, thành. Người chơi hay gọi tắt "đấu chứng", "biên ải", "lôi đài"
const DAU = { chung: [['vt_kd_chung_uoc', 'thắng thì được linh thạch và thêm chút tu vi']], ai: [['bc_tl_cg_bien_ai_cau_vien', 'đánh hai con yêu thú, thắng thì được linh thạch và danh vọng, không có tu vi'], ['vt_kd_tran_bien', 'lên tường một mùa thì được nhiều linh thạch, chút tu vi và danh vọng; mỗi nơi 3 năm một lần']],
  dai: [['loi_dai_treo_thuong', 'đặt cược, thắng liền ba người thì lấy cả hũ tiền, không chết người'], ['dau_truong_ngam', 'đặt cược đánh yêu thú, qua một con ăn gấp đôi, qua cả ba ăn gấp tám, nhưng đánh thật: đang trọng thương mà thua là chết'], ['loi_dai_danh_thay', 'đặt cọc rồi đánh thay thương hội ba trận; thắng cả ba thì công cao nhất, muốn chắc thì bấm Rút lui sau mỗi trận thắng; thua trận hai là mất cả cọc lẫn công']] };
function traDau(c, k) {
  const thuTu = k === 'dai' ? ['dai', 'chung', 'ai'] : k === 'ai' ? ['ai', 'chung', 'dai'] : ['chung', 'ai', 'dai'], cg = c.nv.canhGioi, quanh = thu('Quanh đây', () => dsQuanh(c), []) ?? [];
  const NOI = { tran: 'trấn', thanh: 'thành', kinh_do: 'kinh đô', thanh_tri: 'thành trấn' }, dong = [];
  for (const g of thuTu) for (const [id, thuong] of DAU[g]) {
    const e = TT.content.encounters.get('ev.' + id); if (!e) continue; const r = e.tags?.canh_gioi ?? [], hop = !r.length || cg >= r[0] && cg <= r[1], nuoc = [].concat(e.tags?.quoc_gia ?? []).map(x => im(() => (TT.content.quocGia.get('quoc_gia.' + x) ?? TT.content.quocGia.get(x)).ten) ?? (x === 'luong' ? 'Lương Quốc' : x));
    const gan = hop && quanh.filter(x => x.loai === 'su_kien' && x.ten === e.ten).map(x => ({ x, n: noiDi(c, x.slot) })).filter(y => !y.n?.chan && (y.x.con === null || y.n.nam < y.x.con)).sort((a, b) => a.n.nam - b.n.nam)[0];
    dong.push({ g, hop, e, t: { ten: e.ten, xong: hop ? undefined : false, ghi: `Ở ${lietKe([].concat(e.tags?.noi ?? []).map(x => NOI[x] ?? x))}${nuoc.length ? ' của ' + lietKe(nuoc) : ''}, dành cho ${r.length ? (r[0] === r[1] ? tenCG(r[0]) : `${tenCG(r[0])} tới ${tenCG(r[1])}`) : 'mọi cảnh giới'}; ${thuong}${gan ? `. Đang có ở ${im(() => c.ctx.world.info(gan.x.slot).ten) ?? 'gần đây'}, đi ${namDi(gan.n.nam)}` : ''}${hop ? '' : '. Ngươi không gặp được lúc này'}` } });
  }
  const chinh = dong.filter(x => x.g === k); if (!chinh.length) return null; const ok = chinh.some(x => x.hop), khac = dong.find(x => x.hop);
  return tuVan({ chung: 'Đấu chứng (Làm chứng đấu ước)', ai: 'Biên ải cầu viện', dai: 'Lôi đài và đấu trường' }[k], ok ? 'Cảnh giới của ngươi gặp được. Sự kiện hiện ngẫu nhiên, đi qua trấn và thành thì để ý dấu trên bản đồ.' : `Cảnh giới của ngươi không gặp được sự kiện này.${khac ? ` Lúc này nên tìm ${khac.e.ten}.` : ''}`, {
    viec: dong.map(x => x.t), ghi: ['Trận nào cũng có thể thua. Rê chuột hoặc giữ vào lựa chọn để xem game đoán thắng thua trước khi nhận.'], lien: ['su_kien', 'chien_dau', 'linh_thach'] });
}
// Chỉ nhận khi cả câu chỉ có chừng này chữ, để "luyện đan khó quá", "đổi độ khó" vẫn đi đường cũ
const CHU_KHO = new Set('game tro choi nay kiep kho khan qua lam lam sao phai the nao gi toi minh ta em tui to vay nhi a thi bay gio cho nen hoai met nan khong duoc cach co cuu giup voi di roi that su wa vai u ma sao cu thay cam rat ad meo oi day het biet bit ko k hk nua de hon bot tho troi muon vcl vl vai vay dien qua the nhe luon ghe that su'.split(' '));
function nguoiHoi(cau, c) {
  const moi1 = thu('Chỗ này có nguy hiểm không', () => traNguy(c, cau), null) ?? thu('Tông vào được lúc này', () => traTongGan(c, cau), null) ?? thu('Chữa thương lúc này', () => traChuaThuong(c, cau), null) ?? thu('Chọn câu nào', () => traCauChon(c, cau), null) ?? thu('Tăng túi đồ', () => traTuiDo(c, cau), null) ?? thu('Giải hỏa độc', () => traHoaDoc(c, cau), null) ?? thu('Lên tông chủ', () => traTongChu(c, cau), null) ?? thu('Thu tiền bảo kê', () => traBaoKe(c, cau), null) ?? thu('Bộ tu luyện', () => traBoTu(c, cau), null) ?? thu('Đồ hợp với kinh mạch', () => traDoHop(c, cau), null); if (moi1) return moi1;
  const gan = thu('Nơi gần nhất', () => traNoiGan(c, cau), null); if (gan) return gan;
  const ket = thu('Vì sao kẹt', () => hoiKet(cau) && traKet(c, cau), null); if (ket) return ket;
  const s = chuan(cau), w = s.split(' '), dau = String(cau).normalize('NFC').toLowerCase(), coDau = /[à-ỹđ]/i.test(dau), hoiMua = /\b(mua|ban|kiem|lay|doi|o dau|cho nao)\b/.test(s);
  if ((/\bkho\b/.test(s) && (!coDau || /khó/.test(dau)) || /\bde (hon|tho)\b/.test(s) && (!coDau || /dễ/.test(dau))) && w.length > 1 && w.every(x => CHU_KHO.has(x))) return traKho(c);
  if (/\bphu\b/.test(s) && !/dong phu|na di phu|quy tuc phu/.test(s) && /truyen tong|dich chuyen|\btele(port)?\b/.test(s)) return traPhuTele(c);
  if (/pha (binh canh|ai)\b/.test(s) && /\b(dan|thuoc|vien)\b/.test(s) && !/chuong/.test(s) && (hoiMua || /bao kho|tong mon/.test(s))) return traDanAi(c);
  if (hoiMua && !/\b(nhat|nao|ben thuyen|manh)\b/.test(s.replace('cho nao', '')) && (/phi thuyen|phi chu|thuyen bay|phuong tien|\bthuyen$|mua thuyen|doi canh|canh bay/.test(s) || /(^|\s)cánh(\s|$)/.test(dau))) return traXe(c);
  if (/\b(dau chung|dung chung|chung dau uoc)\b/.test(s)) return traDau(c, 'chung'); if (/\bbien ai\b/.test(s)) return traDau(c, 'ai'); if (/\b(loi dai|dau truong)\b/.test(s) && !/treo thuong|ngam|ho quoc|danh thay|tranh cho/.test(s)) return traDau(c, 'dai');
  return null;
}
