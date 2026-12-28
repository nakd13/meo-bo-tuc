// ===== Hai câu hay hỏi mà phải nhìn đúng nhân vật mới trả lời được: tăng một chỉ số bằng cách nào, nâng cấp linh thú đang nuôi ra sao =====
const LOI_CS = { khi_van: 'thêm lượt rơi đồ, hái thuốc dễ gặp cây tốt, chợ có món quý', can_cot: 'thêm khí huyết và hồi máu', ngo_tinh: 'tu nhanh, dễ ngộ đạo', than_thuc: 'khống chế dính hơn, đeo được nhiều linh thú hơn, luyện đan tốt hơn', than_phap: 'ra đòn trước, đi đường nhanh', dao_tam: 'thêm tỉ lệ đột phá, tâm ma tích chậm' };
const CS_KD = Object.entries(LOI_CS).map(([k]) => [k, boDau(TEN_CS[k])]);
// "tăng khí vận kiểu gì", "làm sao để tăng ngộ tính", "khí vận là gì" → mã chỉ số; câu có thêm ý khác thì thôi
function csTrong(cau) {
  const s = chuan(cau), ten = CS_KD.map(x => x[1]).join('|'), hoi = 'kieu gi|kieu nao|bang gi|bang cach nao|cach nao|the nao|nhu the nao|lam sao|ra sao|sao|o dau|vinh vien|cho nhanh|nhanh|len|di|vay|nhi|a|duoc khong|gi|cho ta|cho toi|cua ta|cua toi|cua minh|day|bay gio';
  const m = new RegExp(`^(?:(?:lam sao|lam the nao|lam cach nao|cach|co cach nao|bang cach nao|the nao|muon|can|nen|de|ta|toi|minh|giup|chi|co the|phai) )*(?:tang|them|nang|cong|kiem|cay|cai thien|nang cao|nang cap) (?:(?:diem|chi so|them|cao) )*(${ten})(?: (?:${hoi}))*$`).exec(s)
    ?? new RegExp(`^(?:chi so )?(${ten})(?: (?:cua ta|cua toi))? (?:la gi|de lam gi|dung de lam gi|dung lam gi|co tac dung gi|tac dung gi|thap qua|thap|tang)(?: (?:${hoi}))*$`).exec(s);
  return m ? CS_KD.find(x => x[1] === m[1])[0] : null;
}
// Tên dễ hiểu của các loại phúc phận hay gặp; loại lạ thì gọi theo nơi gặp
const TEN_PHUC = { giang_ho: 'Việc giang hồ (hộ vệ, trừ yêu, đấu kiếm)', thon_tran: 'Chuyện ở thôn, trấn, thành', hoang_da: 'Chuyện ngoài hoang dã', phong_tho: 'Chuyện lạ từng vùng', nhan_mach: 'Chuyện với người quen', hiep_nghia: 'Việc hiệp nghĩa' };
const noiCS = e => { const n = [].concat(e.tags?.noi ?? []); return n.includes('moi_noi') ? 'nhiều nơi' : vungSK(e) || (n.includes('thanh_tri') ? 'thành trấn' : 'trên đường'); };
// Những lựa chọn cộng thẳng chỉ số trong một sự kiện: [{ chu, cong, thu, nhom }]
function choCongCS(e, k) {
  const ra = [], chon = [e.choices, ...Object.values(e.scenes ?? {}).map(x => x?.choices)].flat().filter(Boolean);
  for (const x of chon) for (const [ds, kt] of [[x.effects, null], [x.success, x.check?.chi_so]]) {
    if (!Array.isArray(ds)) continue; const g = ds.find(y => y && (y[k] > 0 || y.stat?.[k] > 0)); if (!g) continue;
    ra.push({ chu: String(x.text ?? ''), cong: g[k] > 0 ? g[k] : g.stat[k], thu: kt, danh: ds.some(y => y?.combat), phuc: ds.find(y => y?.phuc_phan && y.phuc_phan.nhom === /"phuc\.([a-z_]+)"/.exec(JSON.stringify(g.if ?? ''))?.[1])?.phuc_phan ?? null });
  }
  return ra;
}
function traTangCS(c, k) {
  const ten = TEN_CS[k], cg = c.nv.canhGioi, nay = c.nv.chiSo?.[k], duoc = i => (i.dung ?? []).reduce((a, d) => a + (d.stat?.[k] > 0 ? d.stat[k] : d[k] > 0 ? d[k] : 0), 0);
  const uong = [...TT.content.items.values()].filter(i => duoc(i) > 0).map(i => ({ i, v: duoc(i), l: deLay(c, i) })).sort((a, b) => quaCG(c, a.i) - quaCG(c, b.i) || a.l.muc - b.l.muc || b.v - a.v);
  const lap = im(() => chonTheo(c, { nhom: 'do_deo', tenNhom: 'công pháp, pháp khí', tc: 'cs_' + k }), null), tot = lap?.co[0] ?? lap?.gan[0];
  // Chuyện gặp trên đường, gộp theo loại phúc phận vì game giới hạn số lần theo loại
  const N = new Map(); let motLan = [];
  for (const e of TT.content.encounters.values()) {
    const t = e.tags ?? {}, noi = [].concat(t.noi ?? []); if (!noi.length || noi.includes('bi_canh') || t.bi_canh || !((e.weight ?? 1) > 0) || e.bien_co || e.qua_cua || e.nhan_mach || e.treo_thuong || t.canh_gioi && (cg < t.canh_gioi[0] || cg > t.canh_gioi[1])) continue;
    const a = choCongCS(e, k).sort((p, q) => (!!p.thu + !!p.danh) - (!!q.thu + !!q.danh)); if (!a.length) continue;
    const mot = e.limits?.per_life || e.limits?.moi_run, x = { e, a: a[0], noi, w: e.weight ?? 1 };
    if (a[0].phuc?.nhom) { const n = a[0].phuc.nhom; (N.get(n) ?? N.set(n, { cfg: a[0].phuc, sk: [] }).get(n)).sk.push(x); } else if (mot && !c.run.history?.[e.id]) motLan.push(x);
  }
  const sap = a => a.sort((p, q) => (!!p.a.thu + !!p.a.danh) - (!!q.a.thu + !!q.a.danh) || q.w - p.w), ke = x => `"${x.e.ten}" (${noiCS(x.e)})${heLo() ? `, chọn "${chuTen(x.a.chu)}"` : ''}: +${so(x.a.cong)}${x.a.thu ? `, phải qua thử ${TEN_CS[x.a.thu] ?? 'thách'}` : x.a.danh ? ', phải thắng trận' : ''}`;
  const viec = [...N].map(([n, g]) => { const s = goi('kernel/effects', 'phucPhanTrangThai', c.run, n, g.cfg), con = s ? Math.max(0, (s.tran ?? 0) - (s.thanh ?? 0)) : null, dem = new Map(); for (const x of g.sk) for (const y of x.noi) dem.set(y, (dem.get(y) ?? 0) + 1); return { n, s, con, g, noi: tenNoiChon([...dem].sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => x[0])) || 'nhiều nơi' }; }).filter(x => x.noi || x.g.sk.length)
    .sort((a, b) => (b.con ?? 1) - (a.con ?? 1) || b.g.sk.length - a.g.sk.length).slice(0, 5).map(x => ({ ten: `${TEN_PHUC[x.n.replace(/^[a-z]+_(?=giang_ho|thon_tran|hoang_da|phong_tho|nhan_mach)/, '')] ?? 'Chuyện gặp ở ' + x.noi}: ${x.con === 0 ? 'cảnh giới này đã nhận đủ' : x.con ? `còn nhận được ${x.g.cfg.ti_le_thanh ? 'tối đa ' : ''}${x.con} lần ở cảnh giới này${x.g.cfg.ti_le_thanh ? ', càng về sau càng khó trúng' : ''}` : 'nhận có giới hạn'}`, xong: x.con === 0 ? true : null, ghi: x.con === 0 ? 'Lên cảnh giới mới thì đếm lại từ đầu' : 'Ví dụ ' + sap(x.g.sk).slice(0, 2).map(ke).join('; ') }));
  motLan = sap(motLan).slice(0, 3); if (motLan.length) viec.push({ ten: 'Chuyện chỉ gặp một lần trong kiếp', xong: null, ghi: 'Ví dụ ' + motLan.map(ke).join('; ') });
  const van = (L('character/natalRunes')?.INNER_STATS ?? []).find(x => x[2] === k);
  const kl = [`${hoaDau(ten)} của ngươi đang là ${so(nay ?? 0)}, giúp ${LOI_CS[k]}.`, uong.length ? `Tăng vĩnh viễn: dùng ${lietKe(uong.slice(0, 2).map(x => x.i.ten))}${viec.length ? ', hoặc nhờ chuyện gặp trên đường' : ''}.` : viec.length ? `Không có đan hay vật nào uống vào mà tăng. Tăng vĩnh viễn chỉ nhờ chuyện gặp trên đường.` : '', tot ? `Tăng thêm khi lắp vào kinh mạch: ${tot.i.ten} (${lap.T.viet(tot.v, tot.i)}), ${tot.l.cau}.` : ''];
  return tuVan(`Tăng ${ten} bằng cách nào`, kl, { uuTien: 1, viec, nhom: [{ ten: 'Dùng một lần, tăng vĩnh viễn', mon: uong.slice(0, 5).map(x => dong1(x.i, [`+${so(x.v)}`, quaCG(c, x.i) ? `cần ${tenCG(x.i.canh_gioi)}` : '', x.l.cau])) }, ...(lap?.nhom ?? []).map(n => ({ ten: 'Lắp vào kinh mạch, ' + n.ten.charAt(0).toLowerCase() + n.ten.slice(1), mon: n.mon.slice(0, 3) }))],
    ghi: [van ? `Có bản mệnh pháp bảo thì khắc văn ${van[1]} cũng thêm ${ten}.` : '', heLo() ? '' : 'Bật Hé lộ trên đầu bảng để mèo chỉ rõ nên chọn câu nào.', 'Món lắp chỉ tính khi còn nằm trên kinh mạch, gỡ ra là mất.'], lien: ['chi_so', 'kinh_mach'] });
}
// --- Nâng cấp linh thú đang nuôi ---
const RE_THU = /\b(linh thu|ngu linh|thu cung|pet|con thu|thu nuoi|linh sung|khoi loi|con dang nuoi)\b/, RE_NANG = /\b(nang cap|nang|tan giai|tien hoa|len cap|len giai|len bac|len canh gioi|binh canh|manh hon|manh len|huyet mach|tu chat|dot pha|tang cap|phat trien|khong lon|khong len)\b/;
function thuTrong(cau, c) {                                     // [con] cần nói tới, hoặc null nếu không phải câu này
  const s = chuan(cau), a = c.nv.familiars ?? []; if (!RE_NANG.test(s) || /\b(la gi|bat|ap trung|mua|dai)\b/.test(s)) return null;
  const rieng = a.filter(f => s.includes(chuan(tenThu(f)))); return rieng.length ? rieng : RE_THU.test(s) || /\btan giai\b/.test(s) ? a : null;
}
const tenThu = f => goi('familiar/familiar', 'familiarName', TT.content, f) ?? TT.content.enemies.get(f.template)?.ten ?? 'linh thú';
function traNangThu(c, a) {
  if (!a.length) return tuVan('Nâng cấp linh thú', 'Ngươi chưa nuôi con nào.', { uuTien: 1, lien: ['ngu_linh', 'ap_trung'], hoi: ['nên nuôi linh thú nào'] });
  const C = TT.content, nv = c.nv, tui = id => nv.tuiDo?.[id] ?? 0, viec = [], nhom = [], kl = []; let thieuDau = null;
  for (const f of a.slice(0, 4)) {
    const ten = tenThu(f), giai = goi('familiar/familiar', 'familiarRankLabel', C, f) ?? '', huyet = goi('familiar/familiar', 'aptitudeLabel', f) ?? '', dau = a.length > 1 ? ten + ': ' : '';
    if (a.length > 1) viec.push({ ten: `${ten} (${[giai, huyet].filter(Boolean).join(', ')})`, xong: null, ghi: '' });
    // huyết mạch
    const p = goi('familiar/refine', 'refinePlan', C, nv, f), diem = goi('familiar/refine', 'refinePoints', f) ?? 0, can = goi('familiar/refine', 'refineThreshold', f, C) ?? 0;
    if (can > 0 && p?.items > 0) viec.push({ ten: `${dau}nạp huyết mạch ngay được ${p.items} phần`, xong: null, ghi: `đang ${diem}/${can} điểm, túi có ${lietKe(p.plan.map(([id, n]) => `${n} ${C.items.get(id)?.ten ?? id}`))}${p.stones ? `, tốn thêm ${so(p.stones)} linh thạch` : ''}. Đủ điểm thì tư chất lên một bậc` });
    else if (can > 0) viec.push({ ten: `${dau}huyết mạch ${diem}/${can} điểm`, xong: false, ghi: p?.error ?? '' });
    else if (p?.error) viec.push({ ten: `${dau}huyết mạch`, xong: null, ghi: p.error });
    // cấp
    const day = goi('familiar/growth', 'isBottleneck', f), nguong = goi('familiar/growth', 'stageThreshold', f);
    if (!day) { viec.push({ ten: `${dau}chưa tới bình cảnh`, xong: false, ghi: `tu vi ${so(f.exp ?? 0, 1)}/${so(nguong ?? 0, 1)} của tầng này. Cho ăn ở tab Dưỡng để lên nhanh, đầy đại viên mãn mới tấn giai được` }); kl.push(`${ten} chưa đầy tu vi, cứ cho ăn tiếp.`); continue; }
    if ((f.realm ?? 0) >= nv.canhGioi) { viec.push({ ten: `${dau}chờ ngươi lên cảnh giới`, xong: false, ghi: 'linh thú không được cao cảnh giới hơn chủ' }); kl.push(`${ten} phải chờ ngươi đột phá trước.`); continue; }
    if (f.kind === 'linh_thu' && !f.transformed && goi('familiar/transform', 'needsTransform', f)) { viec.push({ ten: `${dau}phải độ kiếp hóa hình`, xong: null, ghi: 'mở tab Tấn giai của nó để xem điều kiện' }); kl.push(`${ten} đã tới lúc độ kiếp hóa hình.`); continue; }
    const nhanh = goi('familiar/growth', 'evolveBranches', C, f) ?? [], ds = nhanh.length ? nhanh : [null];
    for (const b of ds) {
      const sang = b && C.enemies.get(b.id), lieu = b ? goi('familiar/growth', 'evolveMaterials', C, nv, f, b) ?? b.lieu ?? {} : {}, r = goi('familiar/growth', 'evolvedRealm', C, nv, f, b?.id) ?? f.realm + 1, da = goi('familiar/familiar', 'ritualStone', r) ?? 0, tl = goi('familiar/growth', 'evolveChance', C, f, b?.id, 0);
      const thieu = Object.entries(lieu).filter(([id, n]) => tui(id) < n), phu = (goi('familiar/growth', 'evolveAuxOptions', C, f, r) ?? []).map(id => C.items.get(id)).filter(Boolean), max = hang('familiar.EVOLVE_AUX_MAX', 2), them = hang('familiar.EVOLVE_AUX_BONUS', .1), coPhu = phu.filter(i => tui(i.id) > 0 && !(i.id in lieu)).sort((x, y) => (x.gia ?? 0) - (y.gia ?? 0));
      const tenMon = id => C.items.get(id)?.ten ?? id, duTien = (nv.linhThach ?? 0) >= da, xong = !thieu.length && duTien; thieuDau ??= thieu[0]?.[0];
      kl.push(xong ? `${ten} tấn giai được ngay${sang ? ' thành ' + sang.ten : ''}.` : `${ten} đã tới bình cảnh, muốn thành ${sang?.ten ?? 'giai mới'} còn thiếu ${lietKe([...thieu.map(([id, n]) => `${n - tui(id)} ${tenMon(id)}`), ...(duTien ? [] : [`${so(da - nv.linhThach, 0)} linh thạch`])])}.`);
      viec.push({ ten: `${dau}tấn giai${sang ? ' thành ' + sang.ten : ''}`, xong, ghi: `tỉ lệ ${pt(tl ?? 0)}, tốn ${so(da)} linh thạch. ${coPhu.length ? `Bỏ thêm ${max} phụ liệu thì lên ${pt(Math.min(1, (tl ?? 0) + max * them))}, trong túi rẻ nhất là ${lietKe(coPhu.slice(0, 2).map(i => i.ten))}` : phu.length ? `Mỗi phụ liệu thêm ${pt(them)}, tối đa ${max}: ${lietKe(phu.slice(0, 3).map(i => i.ten), 'hoặc')}` : ''}` });
      nhom.push({ ten: `Nguyên liệu để ${ten} thành ${sang?.ten ?? 'giai mới'}`, mon: Object.entries(lieu).map(([id, n]) => { const i = C.items.get(id); if (!i) return null; const ng = tui(id) >= n ? '' : (nguonMon(c, id) ?? []).slice(0, 2).join(' ') || deLay(c, i).cau; return dong1(i, [`có ${so(tui(id))}/${so(n)}`, ng]); }).filter(Boolean) });
    }
  }
  return tuVan(a.length === 1 ? `Nâng cấp ${tenThu(a[0])}` : 'Nâng cấp linh thú đang nuôi', kl, { uuTien: 1, monNho: thieuDau, viec, nhom, ghi: ['Mở Ngự linh (phím P), chọn con, vào tab Tấn giai. Hỏng thì mất nguyên liệu và 30% tu vi, con vẫn còn.'.replace('30%', pt(hang('familiar.EVOLVE_FAIL_EXP_LOSS', .3)))], lien: ['ap_trung', 'ngu_linh'], hoi: ['nên nuôi linh thú nào'] });
}
// Trả câu đã hiểu riêng, hoặc null để đi đường cũ
function hoiRieng(cau) {
  const c = taoC(); if (!c.nv) return null; const n = nguoiHoi(cau, c); if (n) return { ...n, uuTien: true }; const k = csTrong(cau); if (k) return traTangCS(c, k); const a = thuTrong(cau, c); return a ? traNangThu(c, a) : null;
}
