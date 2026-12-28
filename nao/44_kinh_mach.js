// ===== Kinh mạch: soi lưới, rồi thử xếp bằng chính hàm tính và hàm mô phỏng trận của game. Bản thử chạy trên bản sao, không đụng nhân vật. =====
const KM = 'character/kinh_mach';
const banSao = (c, manh) => ({ ...c.nv, kinhMach: { ...c.nv.kinhMach, manh } });
// Đánh thử một trận trên bản sao. Trả { thang, mau: phần khí huyết còn lại, hiep }
function kmDanhThu(c, nv, enemyId, lech = 0, them = {}) {
  const f = L('combat/autoCombat')?.tocChien; if (!f) return null;
  return im(() => { const k = f({ ...c.ctx, run: { ...c.run, nam: c.run.nam + lech * .37, nhanVat: structuredClone(nv), tran: undefined, active: undefined } }, { enemyId, ...them });
    return { thang: !!k.thang, mau: k.ketQua?.finalHpRatio ?? (k.thang ? 1 : 0), hiep: k.nHiep ?? k.ketQua?.hiep ?? 0, gay: k.stTa ?? 0, chiu: k.stDich ?? 0, thuong: k.ketQua?.thuongThe ?? 0 }; }, null);
}
// Bốn đối thủ ngang và hơn một bậc: đủ khác nhau để không chọn cách chỉ hợp một con
function doiThuMau(c) {
  const cg = c.nv.canhGioi, lay = (g, loai) => [...TT.content.enemies.values()].filter(e => e.canh_gioi === g && e.loai === loai && e.muc !== 'boss' && !e.overlord).sort((a, b) => a.id < b.id ? -1 : 1);
  const chon = a => a.length ? [a[a.length >> 2], a[(a.length * 3) >> 2]] : [];
  return [...new Set([...chon(lay(cg, 'yeu_thu')), ...chon(lay(cg, 'tu_si')), ...chon(lay(cg + 1, 'tu_si')), ...chon(lay(cg + 1, 'yeu_thu'))])].filter(Boolean).map(e => e.id);
}
function diemTran(c, nv, ds) {                                   // 1 = thắng đủ máu mọi trận; thua thì tính theo phần đã đánh được
  let s = 0, n = 0, thang = 0;
  for (const [i, id] of ds.entries()) { const k = kmDanhThu(c, nv, id, i); if (!k) continue; n++; if (k.thang) { thang++; s += 1 + k.mau + 1 / (2 + k.hiep); } else s += Math.min(.8, k.gay / Math.max(1, k.gay + k.chiu * 2)); }
  return n ? { diem: s / n, thang, n } : null;
}
// Điểm nhanh từ bảng chỉ số, để lọc hàng trăm cách trước khi cho đánh thử
function diemNhanh(c, nv, kieu) {
  const k = tinhLuoi(nv); if (!k) return -1;
  if (kieu === 'tu') return (goi('character/character', 'tocDoTuLuyen', nv, TT.content) ?? 0) + (k.linhLuc ?? 0) * .002;
  const s = goi('combat/sheet', 'playerSheet', nv, TT.content); if (!s) return -1;
  const ll = Math.max(1, s.spiritPerTurn ?? 1); let con = ll, st = 0;   // mỗi lượt tiêu vừa số linh lực hồi được, chiêu lời nhất trước
  for (const x of (s.skills ?? []).map(x => ({ ...x, gt: x.uy * (x.dang === 'cong' ? 1 : x.dang === 'khong_che' ? 1.15 : .8) * (1 + .12 * (x.effects?.length ?? 0)), ph: Math.max(.1, x.phi) / (1 + (x.hoi ?? 0)) })).sort((a, b) => b.gt / (b.ph * (1 + b.hoi)) - a.gt / (a.ph * (1 + a.hoi)))) { const n = Math.min(1 / (1 + (x.hoi ?? 0)), con / x.ph / (1 + (x.hoi ?? 0))); if (n <= 0) continue; st += x.gt * n; con -= n * x.phi; if (con <= 0) break; }
  return Math.log(1 + st) * 1.1 + Math.log(1 + s.maxHp) + .12 * (s.perks?.length ?? 0) - .03 * (k.diemNghich ?? 0);
}
const nhip = () => new Promise(r => setTimeout(r, 0));
// Tìm từng bước nhỏ: thêm một món, thay một món, hoặc dời một món. Dừng khi không còn bước nào khá hơn.
async function timCachXep(c, kieu, bao = () => { }, dung = () => false) {
  const N = c.nv, goc = N.kinhMach.manh.map(m => ({ ...m })), het = performance.now() + 25000, ds = doiThuMau(c);
  const tuiCo = Object.keys(N.tuiDo ?? {}).filter(id => { const i = TT.content.items.get(id); return i && goi(KM, 'laManh', i) && (i.canh_gioi ?? 0) <= N.canhGioi && conTrongTui(c, id) > 0; });
  const cham = kieu === 'tu' ? m => diemNhanh(c, banSao(c, m), 'tu') : m => diemTran(c, banSao(c, m), ds)?.diem ?? -1;
  let hay = goc, d0 = cham(goc), d = d0; const dau = d0, buoc = []; const them = kieu === 'tu' ? .004 : .015; let thu = 0;
  for (let v = 0; v < 6 && performance.now() < het && !dung(); v++) {
    const nv = banSao(c, hay), co = new Set(hay.map(m => m.item)), ung = [];
    const xet = async (manh, mota) => { thu++; if (thu % 12 === 0) { bao(`Đã thử ${thu} cách xếp…`); await nhip(); } ung.push({ manh, mota, n: diemNhanh(c, banSao(c, manh), kieu) }); };
    const n0 = diemNhanh(c, nv, kieu), cho = (nv2, id) => (goi(KM, 'validPlacements', nv2, TT.content, id, [0, 1, 2, 3]) ?? []);
    for (const id of tuiCo) { if (co.has(id) || performance.now() > het || dung()) continue;
      for (const p of cho(nv, id)) await xet([...hay, p], { loai: 'them', id, p });
      for (let i = 0; i < hay.length; i++) { const bo = hay.filter((_, j) => j !== i), nb = banSao(c, bo); for (const p of cho(nb, id)) await xet([...bo, p], { loai: 'thay', id, p, bo: hay[i].item }); } }
    for (let i = 0; i < hay.length && performance.now() < het && !dung(); i++) { const bo = hay.filter((_, j) => j !== i); for (const p of cho(banSao(c, bo), hay[i].item)) if (p.x !== hay[i].x || p.y !== hay[i].y || p.xoay !== hay[i].xoay) await xet(hay.map((m, j) => j === i ? { ...m, ...p } : m), { loai: 'doi', id: hay[i].item, p }); }
    ung.sort((a, b) => b.n - a.n); let nhat = null;
    for (const u of ung.filter(u => kieu !== 'tu' || u.n > n0).slice(0, kieu === 'tu' ? 3 : 24)) { const k = tinhLuoi(banSao(c, u.manh)); if (!k || (k.manh ?? []).some(x => x.item && !x.thong)) continue; const q = cham(u.manh); if (q > d + them && (!nhat || q > nhat.q)) nhat = { ...u, q }; await nhip(); }
    if (!nhat) break; hay = nhat.manh; d = nhat.q; buoc.push(nhat.mota); bao(`Tìm được ${buoc.length} bước tốt hơn, đang thử tiếp…`);
  }
  const s = m => { const x = banSao(c, m), k = tinhLuoi(x), t = goi('combat/sheet', 'playerSheet', x, TT.content), r = diemTran(c, x, ds); return { mau: t?.maxHp, pl: t?.spellPower, ll: t?.spiritPerTurn, tu: goi('character/character', 'tocDoTuLuyen', x, TT.content), thang: r?.thang, n: r?.n, k }; };
  return { goc, hay, buoc, thu, dau, d, truoc: s(goc), sau: s(hay), hetGio: performance.now() >= het };
}
const cauBuoc = b => b.loai === 'them' ? `Lắp thêm ${ten(b.id)}.` : b.loai === 'thay' ? `Gỡ ${ten(b.bo)}, lắp ${ten(b.id)} vào.` : `Dời ${ten(b.id)} sang chỗ hợp hơn.`;
const chuKy = a => a.map(m => `${m.item}@${m.x},${m.y},${m.xoay}`).sort().join('|');
// Xếp thật bằng lệnh của game. Sai bước nào thì xếp lại y như cũ.
let XEP_THIEU = 0;                                               // số ngự linh chưa ra trận lại được sau lần xếp gần nhất
const cauThieu = () => XEP_THIEU ? ` Có ${XEP_THIEU} ngự linh đã về nghỉ vì lưới đổi, mở bảng Ngự linh cho ra trận lại.` : '';
function xepThat(dich) {
  const G = TT.game, dang = () => TT.state().run.nhanVat.kinhMach.manh, goc = dang().map(m => ({ item: m.item, x: m.x, y: m.y, xoay: m.xoay }));
  const lam = d => { const giu = new Set(d.map(m => chuKy([m]))); for (let i = dang().length - 1; i >= 0; i--) if (!giu.has(chuKy([dang()[i]]))) im(() => G.goManh(i)); for (const m of d) if (!dang().some(x => chuKy([x]) === chuKy([m]))) im(() => G.datManh({ item: m.item, x: m.x, y: m.y, xoay: m.xoay })); return chuKy(dang()) === chuKy(d); };
  // Gỡ tâm pháp ngự linh thì game cho con đang ra trận về nghỉ, lắp lại nó không tự ra. Cho đúng những con đó ra lại.
  const doi = () => (TT.state().run.nhanVat.familiarSlots ?? []).filter(Boolean), con = doi(), raLai = () => { for (const id of con) if (!doi().includes(id)) im(() => G.familiarAct(x => { const f = x.run.nhanVat.familiars?.find(y => y.id === id); return f && L('familiar/slots')?.equipFamiliar?.(x, f); })); XEP_THIEU = con.filter(id => !doi().includes(id)).length; };
  XEP_THIEU = 0; const lamCon = d => { const kq = lam(d); raLai(); return kq; };
  if (lamCon(dich)) return ''; return lamCon(goc) ? 'Game không cho xếp như vậy lúc này, đã trả lưới về như cũ.' : 'Chưa xếp lại được hết. Mở bảng Nhân vật để xem lưới.';
}
let KM_KQ = null, KM_DUNG = false, KM_CHAY = false, KM_HOAN = null;
TAB_THEM.push({ id: 'km', ten: 'Kinh mạch', thu_tu: 45, ve(h, { V, mo, ve, c }) {
  if (!c.nv) { h.append(el('p', '', 'Vào một kiếp rồi mở lại mục này.')); return; }
  const k = c.kinhMach(), hoi = goi('combat/sheet', 'playerSheet', c.nv, TT.content)?.spiritPerTurn ?? k?.linhLuc; if (!k) { h.append(el('p', '', 'Chưa đọc được lưới kinh mạch trong bản game này.')); return; }
  const m = (k.manh ?? []).filter(x => x?.item), hong = m.filter(x => !x.thong), chieu = k.chieu ?? [], phi = chieu.reduce((s, x) => s + x.phi / (1 + (x.hoi ?? 0)), 0), tt = c.nv.kinhMach.trangThai ?? [], tac = tt.filter(x => x === 'tac').length, ton = tt.filter(x => x === 'ton').length;
  h.append(V.chu('Lưới kinh mạch là chỗ lắp công pháp và pháp khí. Món phải nối về đan điền ở giữa mới có tác dụng.', 'mbt-mo'));
  h.append(el('div', 'mbt-h', 'Lưới của ngươi'), ds('ul', [hong.length ? `${lietKe(hong.map(x => x.item.ten))} chưa nối về đan điền, đang không có tác dụng.` : `Cả ${m.length} món đều đang có tác dụng.`,
    hoi > 1e4 ? 'Linh lực dùng không hết nhờ đồ hoặc mod, nên cứ lắp chiêu mạnh nhất, không cần lo tốn.' : `Mỗi lượt đánh hồi ${so(hoi, 1)} linh lực, dùng hết các chiêu cần chừng ${so(phi, 1)}. ${phi > hoi * 1.15 ? 'Chiêu tốn hơn mức hồi, nên thêm tâm pháp hoặc bớt chiêu đắt.' : hoi > phi * 1.6 ? 'Linh lực đang dư, lắp thêm được chiêu mạnh hơn.' : 'Mức này vừa đẹp.'}`,
    k.diemNghich > 0 ? `Có ${so(k.diemNghich, 0)} điểm nghịch vì ${im(() => lietKe(k.discordPairs.map(([a, b]) => `${k.manh[a].item.ten} khắc ${k.manh[b].item.ten}`)), 'có món khắc hệ nằm cạnh nhau')}. Mỗi điểm làm giảm tỉ lệ đột phá.` : 'Không có món nào khắc nhau.',
    tac ? `Có ${tac} ô bị tắc. Dùng Thông Mạch Đan để mở.` : '', ton ? `Có ${ton} ô bị tổn. Dùng Tục Mạch Cao để chữa.` : ''].filter(Boolean), V));
  h.append(el('div', 'mbt-nut', V.nut('Cách xếp', () => mo('kinh_mach'), 'flat')));
  h.append(el('div', 'mbt-h', 'Để mèo thử xếp'), V.chu('Mèo lấy đồ trong túi và trên lưới, thử nhiều cách trên bản sao rồi cho đánh thử với vài đối thủ ngang và hơn ngươi một cảnh giới. Lưới thật chỉ đổi khi ngươi đồng ý.', 'mbt-mo'));
  const tin = el('p', 'mbt-mo', KM_CHAY ? 'Đang thử…' : ''), chay = async kieu => {
    if (KM_CHAY) return; KM_CHAY = true; KM_DUNG = false; KM_KQ = null; tin.textContent = 'Đang thử…';
    try { KM_KQ = { kieu, nam: c.run.seed, ck: chuKy(c.nv.kinhMach.manh), ...(await timCachXep(taoC(), kieu, t => { tin.textContent = t; }, () => KM_DUNG)) }; } catch (e) { ghi('thử xếp', String(e?.stack ?? e)); KM_KQ = { loi: String(e?.message ?? e) }; }
    KM_CHAY = false; if (tin.isConnected) ve();
  };
  h.append(el('div', 'mbt-nut', V.nut('Xếp để đánh mạnh hơn', () => chay('danh'), 'primary'), V.nut('Xếp để tu nhanh hơn', () => chay('tu')), V.nut('Dừng', () => { KM_DUNG = true; }, 'flat')), tin);
  if (KM_HOAN && KM_HOAN.seed === c.run.seed && KM_HOAN.sau === chuKy(c.nv.kinhMach.manh)) h.append(el('div', 'mbt-nut', V.nut('Trả lưới về như trước khi mèo xếp', () => { const l = xepThat(KM_HOAN.manh); if (!l) KM_HOAN = null; MOD.ui.toast((l || 'Đã trả lại lưới cũ.') + cauThieu()); KM_KQ = null; ve(); }, 'flat')));
  const q = KM_KQ; if (!q || (q.nam !== undefined && q.nam !== c.run.seed)) return; const kh = el('section', 'mbt-khoi'); h.append(kh);
  if (q.loi) { kh.append(V.chu('Lần thử này bị lỗi, lưới của ngươi không bị đổi gì. ' + q.loi)); return; }
  if (!q.buoc.length) { kh.append(el('div', 'mbt-ten', 'Lưới hiện tại đã tốt'), V.chu(`Mèo thử ${so(q.thu, 0)} cách với đồ ngươi đang có mà không thấy cách nào khá hơn rõ. Muốn mạnh hơn thì kiếm món mới.`)); return; }
  kh.append(el('div', 'mbt-ten', q.kieu === 'tu' ? 'Có cách tu nhanh hơn' : 'Có cách đánh mạnh hơn'), ds('ol', q.buoc.map(cauBuoc), V));
  const A = q.truoc, B = q.sau, d = (a, b) => a && b && Math.abs(b / a - 1) > .0005 ? ` (${b >= a ? '+' : '−'}${pt(Math.abs(b / a - 1))})` : ''; kh.append(bang([['', 'Bây giờ', 'Sau khi xếp'], ['Đánh thử thắng', `${A.thang}/${A.n}`, `${B.thang}/${B.n}`], ['Khí huyết', so(A.mau, 0), so(B.mau, 0) + d(A.mau, B.mau)], ['Pháp lực', so(A.pl, 0), so(B.pl, 0) + d(A.pl, B.pl)], ['Linh lực mỗi lượt', ...(A.ll > 1e4 && B.ll > 1e4 ? ['dùng không hết', 'dùng không hết'] : [so(A.ll, 1), so(B.ll, 1) + d(A.ll, B.ll)])], ['Tốc độ tu luyện', '×' + so(A.tu), '×' + so(B.tu) + d(A.tu, B.tu)]]));
  kh.append(V.chu(`Món mới lắp lúc đầu chỉ mạnh bằng một nửa rồi tăng dần: Hoàng, Huyền phẩm chưa tới 1 năm là đủ sức, Địa phẩm chừng 4 năm, Thiên phẩm 6 tới 8 năm. Đừng thay cả bộ ngay trước trận lớn. Kết quả là ước tính từ ${so(q.thu, 0)} cách đã thử.`, 'mbt-mo'));
  if (q.ck !== chuKy(c.nv.kinhMach.manh)) { kh.append(V.chu('Lưới của ngươi đã đổi từ lúc thử, bấm thử lại.', 'mbt-chua')); return; }
  kh.append(el('div', 'mbt-nut', V.nut('Xếp giúp ta', async () => {
    if (!await MOD.ui.confirm({ title: 'Đổi lưới kinh mạch?', text: q.buoc.map(cauBuoc).join(' ') + ' Món gỡ ra sẽ nằm trong túi.', ok: 'Xếp' })) return;
    const cu = TT.state().run.nhanVat.kinhMach.manh.map(x => ({ item: x.item, x: x.x, y: x.y, xoay: x.xoay })), l = xepThat(q.hay.map(x => ({ item: x.item, x: x.x, y: x.y, xoay: x.xoay })));
    if (!l) KM_HOAN = { seed: c.run.seed, manh: cu, sau: chuKy(TT.state().run.nhanVat.kinhMach.manh) }; MOD.ui.toast((l || 'Đã xếp xong. Không ưng thì bấm nút trả lại.') + cauThieu()); KM_KQ = null; ve();
  }, 'primary')));
} });
