// ===== Xếp hạng chung: mọi bài của não, thẻ tính theo nhân vật và thẻ tên riêng cùng chấm một thang rồi mới chọn =====
// Dữ liệu TB_CACH_HOI, TB_CAU, TB_TINH, TB_THE, TB_W, TB_NGUONG do tam/K1/sinh.mjs ghi ra tệp 62. Đổi bài hay thêm câu mẫu thì chạy lại sinh.mjs.
const tbDac = s => { const t = tach(s), r = []; for (let i = 0; i < t.length; i++) { r.push(['k' + t[i].k, 1, t[i].k]); if (t[i].d) r.push(['d' + t[i].d, .7, t[i].k]); if (i) r.push(['b' + t[i - 1].k + ' ' + t[i].k, .8, t[i].k, t[i - 1].k]); } return r; };
let TB_MUC = null, TB_TEN = null; const TB_NHO = { cau: null, ten: null };   // tên món, tên địch vừa bóc cho đúng câu này, khỏi bóc lại
// Lập mục mất chừng 125 ms trên máy bàn, điện thoại yếu tới cả giây: làm từng mẩu lúc máy rảnh (tbLapDan). Hỏi sớm quá thì làm nốt phần còn lại một lượt
let TB_DO = null;
function tbLapMuc() { const khoa = dangDung().length; if (TB_MUC?.khoa === khoa) return TB_MUC; if (TB_DO?.khoa !== khoa) TB_DO = { khoa, g: tbLap(khoa) }; let z; do z = TB_DO.g.next(); while (!z.done); TB_DO = null; return TB_MUC; }
function tbLapDan() {
  const khoa = dangDung().length; if (TB_MUC?.khoa === khoa) return; if (TB_DO?.khoa !== khoa) TB_DO = { khoa, g: tbLap(khoa) };
  const het = performance.now() + 6; let z; do z = TB_DO.g.next(); while (!z.done && performance.now() < het); if (z.done) { TB_DO = null; return; }
  const tiep = () => im(tbLapDan); typeof requestIdleCallback === 'function' ? requestIdleCallback(tiep, { timeout: 400 }) : setTimeout(tiep, 30);
}
function* tbLap(khoa) {
  let dem = 0; const cua = new Map(); const nhet = (id, cau, w) => { if (cua.has(id)) cua.get(id).push([cau, w]); };
  for (const e of dangDung()) cua.set(e.id, [[e.ten, 1], ...e.tu.split(';').map(t => [t, 1])]); for (const [id, ten1, q] of TB_TINH) cua.set(id, [[ten1, 1], [q.replace('{ke}', 'cảnh giới kế'), 1]]);
  for (const [id, a] of Object.entries(TB_CACH_HOI)) for (const x of a) nhet(id, x, 1); for (const [q, n] of TB_CAU) n.split('|').forEach((id, i) => nhet(id, q, i ? .6 : 1));
  const df = new Map(), P = [], idx = new Map(), tam = new Map(), tn = new Map(), nb = cua.size;
  for (const [id, ds] of cua) { const co = new Set(); for (const [c, w] of ds) { if (++dem % 8 === 0) yield; const d = tbDac(c); if (!d.length) continue; P.push({ id, d, w }); for (const x of d) co.add(x[0]); } for (const x of co) df.set(x, (df.get(x) ?? 0) + 1); }
  const W = d => { const v = new Map(); for (const [x, w, a, b] of d) { const n = NHE.has(a) && (b === undefined || NHE.has(b)) ? .3 : NHE.has(a) || b !== undefined && NHE.has(b) ? .6 : 1; v.set(x, Math.max(v.get(x) ?? 0, Math.log(1 + nb / ((df.get(x) ?? 0) + .5)) * w * n)); } return v; };
  for (let i = 0; i < P.length; i++) { if (i % 8 === 0) yield; const p = P[i], v = W(p.d); let s = 0, sk = 0; for (const [x, w] of v) { s += w * w; if (x[0] !== 'd') sk += w * w; } p.n = Math.sqrt(s); p.nk = Math.sqrt(sk); p.d = null; const c = tam.get(p.id) ?? tam.set(p.id, new Map()).get(p.id); for (const [x, w] of v) { (idx.get(x) ?? idx.set(x, []).get(x)).push([i, w]); c.set(x, (c.get(x) ?? 0) + w / p.n * p.w); } }
  for (const [id, c] of tam) { if (++dem % 4 === 0) yield; let s = 0; for (const [x, w] of c) { const y = Math.sqrt(w); c.set(x, y); s += w; } tn.set(id, Math.sqrt(s)); }
  return TB_MUC = { khoa, P, idx, W, tam, tn, ids: [...cua.keys()] };
}
function tbTim(M, cau) {
  const v = M.W(tbDac(cau)); let s = 0; for (const w of v.values()) s += w * w; const nq = Math.sqrt(s) || 1, coD = [...v.keys()].some(x => x[0] === 'd'), diem = new Map(), r = new Map();
  for (const [x, w] of v) for (const [i, w2] of M.idx.get(x) ?? []) diem.set(i, (diem.get(i) ?? 0) + w * w2);
  for (const [i, z] of diem) { const p = M.P[i]; (r.get(p.id) ?? r.set(p.id, { a: [] }).get(p.id)).a.push(z / (nq * (coD ? p.n : p.nk)) * p.w); }
  const tong = [...v].reduce((a, [x, w]) => a + (x[0] === 'k' ? w : 0), 0) || 1;
  for (const [id, o] of r) { const a = o.a.sort((x, y) => y - x), c = M.tam.get(id); let t = 0, ph = 0; for (const [x, w] of v) { const y = c.get(x); if (y) { t += w * y; if (x[0] === 'k') ph += w; } } r.set(id, { max: a[0], tb3: (a[0] + (a[1] ?? 0) + (a[2] ?? 0)) / 3, tam: t / (nq * M.tn.get(id)), phu: ph / tong }); }
  return r;
}
// Thẻ đang hiện là bài nào
function tbMa(tieu, cau) {
  TB_TEN ??= new Map(KT.map(e => [chuan(e.ten), e.id])); const k = chuan(tieu), b = TB_TEN.get(k.replace(/dao huu/g, 'nguoi')) ?? TB_TEN.get(k); if (b) return [b];
  for (const [re, m] of TB_THE) if (re.test(tieu)) return m.split('|');
  const q = ' ' + chuan(cau) + ' ', w = k.split(' '); return w.filter(x => q.includes(' ' + x + ' ')).length >= Math.max(1, Math.ceil(w.length * .75)) ? ['TEN', ...(TB_NGHIA[k] && TB_LA.test(q) ? [TB_NGHIA[k]] : [])] : [];
}
const TB_LA = /\b(la gi|la sao|nghia la|la the nao|la cai gi|khac)\b/;
const TB_RIENG = /\b(toi|minh|ta|tui|em|nen|bay gio|gio|luc nay|hien tai)\b/, TB_LAGI = /\b(la gi|la sao|nghia la|la cai gi|la the nao|khac nhau|khac gi)\b/, TB_SAO = /\b(sao|vi sao|tai sao|hoai|mai|khong duoc|toan|chua)\b/, TB_ODAU = /\b(o dau|cho nao|mua|kiem|tim|lay|ban)\b/, TB_NAO = /\b(nao|nen|chon|hop)\b/, TB_HOITEN = /\b(o dau|cho nao|mua|ban|gia|la gi|la sao|la ai|dung|tac dung|de lam gi|kiem|lay|co|thi sao)\b/, TB_CG = /\b(luyen khi|truc co|ket dan|kim dan|nguyen anh|hoa than)\b/, TB_LEN = /\b(len|toi|dat|dot pha|mai|xung kich|phan tram|ti le)\b/;
const tbTenThe = id => KT.find(e => e.id === id)?.ten ?? TB_TINH.find(x => x[0] === id)?.[1] ?? '';
// the: [{ tieu, phu, goi: [chữ nút] }] máy cũ định trả; nao: đầu đề thẻ của não. Trả [{ id, p }] xếp giảm dần
function tbXep(cau, the, n) {
  const nao = n?.the?.[0]?.tieu, nh = !!nao && the[0]?.tieu === nao, M = tbLapMuc(), s = chuan(cau), r = tbTim(M, cau), P = [...the.map(t => tbMa(t.tieu, cau)), ...the.flatMap(t => t.goi.filter(h => !/cách trả lời khác/.test(h)).map(h => tbMa(h, '\u0000')))], c0 = the.length ? P[0] : [], phu = new Set(P.slice(1).flat()), nm0 = new Set(nao ? tbMa(nao, cau) : []), cd = new Map((timChuDe(cau, dangDung()) ?? []).slice(0, 12).map(z => [z.id, z.diem])), U = [];
  const co = re => (re.test(s) ? 1 : 0), rieng = co(TB_RIENG), la = co(TB_LAGI), sao = co(TB_SAO), od = co(TB_ODAU), na = co(TB_NAO), cgl = TB_CG.test(s) && TB_LEN.test(s), chac = the.length && !/có lẽ|đoán|gần giống/i.test(the[0].phu);
  for (const id of M.ids) { const o = r.get(id), z = cd.get(id) ?? 0, cu = c0.indexOf(id); if (!o && !z && cu < 0) continue; const t = id.startsWith('t_') ? 1 : 0, tn = chuan(tbTenThe(id));
    U.push({ id, tam: o?.tam ?? 0, f: [o?.max ?? 0, o?.tb3 ?? 0, o?.tam ?? 0, o?.phu ?? 0, cu === 0 ? 1 : cu > 0 ? .6 : 0, phu.has(id) ? 1 : 0, nm0.has(id) ? 1 : 0, z, t, t * rieng, la && /\bla gi\b/.test(tn) ? 1 : 0, sao && (/^toi/.test(tn) || /vi sao/.test(tn)) ? 1 : 0, od && /\b(o dau|kiem|mua|tim|ban)\b/.test(tn) ? 1 : 0, na && /\b(nao|nen|chon)\b/.test(tn) ? 1 : 0, 0, 0, 0, 0, 0, cu >= 0 && chac ? 1 : 0, cu === 0 && t ? 1 : 0, cgl ? id === 't_ke_hoach' ? 1 : id === 'dot_pha' ? .5 : 0 : 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, cu === 0 && t && nh && !n.ngo ? 1 : 0] }); }
  const coThe = c0.includes('TEN'), ds = (TB_NHO.cau === cau ? TB_NHO.ten : im(() => cacTen(cau), [])) ?? [], ten1 = ds.filter(e => !e.gan && e.ten.split(' ').length > 1).sort((a, b) => b.ten.length - a.ten.length)[0];
  if (coThe || ten1) { const nm = chuan(coThe ? the[0].tieu.replace(/ gần nhất ở đâu$/, '') : ten1.ten).split(' '), du = s.split(' ').filter(w => !NHE.has(w) && !nm.includes(w)).length; U.push({ id: 'TEN', ten: ten1, f: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, coThe ? 1 : 0, Math.min(du, 6) / 3, co(TB_HOITEN), Math.min(nm.length, 4) / 2, 0, 0, 0, coThe ? (/phẩm ·|· hệ |giá gốc/.test(the[0].phu) || ds.some(e => !e.gan) ? 1 : 0) : 1, du ? 0 : 1, 0, 0, 0, 0, 0, 0, 0, 0] }); }
  // thẻ cũ là thẻ tính riêng ngoài danh mục (xếp hạng món, so hai món, đánh con này được không…): cho nó tự đứng tranh
  if (the.length && !c0.length) { const t1 = the[0], q = s.split(' ').filter(w => !NHE.has(w)), tt = new Set(chuan(t1.tieu).split(' ')); U.push({ id: 'CU', f: [...new Array(24).fill(0), 1, nh && n.loai === 'xep_hang' ? 1 : 0, nh && n.loai === 'tu_van' ? 1 : 0, /^Bot suy xét/.test(t1.phu) ? 1 : 0, q.length ? q.filter(w => tt.has(w)).length / q.length : 0, /có lẽ|đoán|gần giống|gần đúng|Chưa trả lời/i.test(t1.phu) || nh && n.ngo ? 1 : 0, ds.some(e => !e.gan) ? 1 : 0, 0] }); }
  const z = U.map(u => u.f.reduce((a, v, i) => a + v * TB_W[i], 0)), m = Math.max(...z, -1e9), e = z.map(v => Math.exp(v - m)), t = e.reduce((a, b) => a + b, 0) || 1;
  return U.map((u, i) => ({ id: u.id, ten: u.ten, tam: u.tam ?? 0, p: e[i] / t })).sort((a, b) => b.p - a.p);
}
// Chọn cuối cùng. Trả null = giữ nguyên thẻ cũ; { bai } | { hoi } | { mon } = đổi thẻ; { hoiLai: [...] } = không chắc, đưa nút
const TB_GIU = /^(Không có chi|Chào |Mèo xin lỗi|Mèo )/, TB_RIENGTHE = /^(Xếp hạng |Nên dùng .* nào để |Ngọn lửa nào hợp|Nên học công thức nào|Xếp đồ sao cho|Bot chưa đủ số để nói|Mỗi món hơn một mặt|Giá của |Tăng .* bằng cách nào|(Công pháp|Pháp khí|Chiêu) hệ )/;   // thẻ xếp hạng, so sánh, chọn món theo việc: luật bắt câu của máy cũ rất sát, để nguyên
// thẻ cũ tính theo đúng nhân vật, bài mới cùng chuyện nhưng chung chung: giữ thẻ tính
const TB_CAP = { t_ke_hoach: 'dot_pha', t_dot_pha_chua: 'dot_pha bam_nham', t_bao_lau: 'dot_pha tho_nguyen lo_trinh', t_con_tho: 'tho_nguyen lo_trinh', t_tu_cham: 'tu_vi', t_vi_sao_ket: 'tu_vi dot_pha', t_hay_thua: 'chien_dau', t_nghe_nao: 'chon_nghe', t_san: 'san_yeu', t_cong_phap: 'chon_do', t_vu_khi: 'chon_do' };
// luật chung thêm ở lần 2 (viết sau khi nhìn câu trượt). Hỏi "… nhất" mà thẻ cũ đã xếp ra món nhất thì giữ; "trúc cơ xong làm gì" mà thẻ cũ là việc nên làm lúc này thì giữ; hỏi chọn "… nào" thì bài chung nhường thẻ tính theo nhân vật
const TB_NHAT = /(^|\s)nhất(?=[\s:]|$)/, TB_TRONG = /\b(luyen khi|truc co|ket dan|kim dan|nguyen anh|hoa than|bay gio|luc nay|hien tai|lam gi|lam j|lam chi|nen|can|phai|xong|roi|nua|tiep|theo|sau|khi|len|den|toi|truoc|gio|o|thi|ta|minh|em|tui|da|vua|moi|sap|a|day|nhi|vay|the)\b/g, TB_DOI = { vao_tong: 't_tong_nao', chon_nghe: 't_nghe_nao' }, TB_HOICHON = /\b(tong|phai|mon|nghe)( (?!the\b)\S+)? nao\b/;
const tbGiuThe = (cau, tieu, ma) => { const s = chuan(cau); return /\bnhat\b/.test(s) && TB_NHAT.test(tieu) && !/gần nhất/.test(tieu) || ma === 't_bay_gio' && /\blam (gi|j|chi)\b/.test(s) && !s.replace(TB_TRONG, '').trim(); };
// Hai chuyện hay hỏi mà tên cảnh giới hoặc chữ "đan" trong câu kéo sang thẻ khác: đầy tu vi mà không lên tầng; bị thương thì dùng đan gì
const TB_DAY = /\b(full|day|max|dinh|kich)( thanh| cay)?( het)? ?(tu ?vi|kinh nghiem|thanh)\b|\b(tu ?vi|kinh nghiem) (da |bi )?(full|day|max)\b/, TB_KHONGLEN = /\b(khong|ko|k|kg|hong|chua|chang|deo) (the |thay |chiu |duoc )?(len|tang|dot pha)\b/, TB_SANGCG = /\bvien man\b|\blen (duoc |noi )?(luyen khi|truc co|ket dan|kim dan|nguyen anh|hoa than)\b/, TB_THUONGDAN = /\b(bi|trong) (trong |nang )?thuong\b.*\b(dan|thuoc|uong)\b.*\b(gi|nao|j)\b/, TB_KHONGTA = /\b(linh thu|khoi loi|pet|thu cung|dao thuong|dich|quai)\b/;
function tbLuat(cau) { const s = chuan(cau); if (TB_KHONGTA.test(s)) return null; if (TB_DAY.test(s) && TB_KHONGLEN.test(s) && !TB_SANGCG.test(s)) return 'tu_vi_day'; return TB_THUONGDAN.test(s) ? 'thuong_the' : null; }
function tbChon(cau, r, n) {
  const the = (r?.the ?? []).map(t => ({ tieu: t.tieu ?? '', phu: t.phu ?? '', goi: (t.goi ?? []).map(g => g.hoi) })); if (the[0] && (TB_GIU.test(the[0].tieu) || TB_RIENGTHE.test(the[0].tieu))) return null;
  if (n?.uuTien && the[0] && the[0].tieu === n.the?.[0]?.tieu && !/^Vì sao đạo hữu kẹt/.test(the[0].tieu)) return null;   // luật bắt câu ở 59 rất sát và tính theo nhân vật (nơi gần nhất, thấy khó quá…); thẻ kẹt bắt rộng hơn nên vẫn cho tranh
  const lu = tbLuat(cau); if (lu) return { bai: lu, hay: null };
  const cu = the.length ? tbMa(the[0].tieu, cau) : []; if (the[0] && tbGiuThe(cau, the[0].tieu, cu[0])) return null;
  // hỏi đúng một món bằng tên ("trúc cơ đan mua ở đâu"): thẻ món của máy cũ là đúng nhất
  if (cu[0] === 'TEN' && /phẩm ·/.test(the[0].phu) && !/gần giống|đoán/.test(the[0].phu)) { const nm = chuan(the[0].tieu).split(' '); if (nm.length > 1 && chuan(cau).split(' ').every(w => nm.includes(w) || NHE.has(w) || TU_TRA.has(w))) return null; }
  const x = tbXep(cau, the, n), a = x[0]; if (!a) return null; const ke = tenCG(Math.min((taoC()?.nv?.canhGioi ?? 0) + 1, 5)).toLowerCase(), ma = id => { const t = TB_TINH.find(y => y[0] === id); return t ? { hoi: t[2].replace('{ke}', ke) } : { bai: id }; };
  if (TB_CAP[cu[0]]?.split(' ').includes(a.id)) return null; const doi = TB_DOI[a.id] ?? (TB_DOI[cu[0]] === a.id ? a.id : null); if (doi && a.p >= TB_NGUONG[0] && cu[0] !== doi && TB_HOICHON.test(chuan(cau)) && x.some(y => y.id === doi)) return { ...ma(doi), hay: null };
  const nut = bo => x.filter(y => y.id !== 'TEN' && y.id !== 'CU' && !bo.includes(y.id)).slice(0, 3).map(y => { const m = ma(y.id); return { ten: m.hoi ? hoaDau(m.hoi) + '?' : tbTenThe(y.id), ...m }; });
  if (a.p < TB_NGUONG[0]) { if (a.tam < .15 && (!the.length || r.loai === 'bi')) return null;   // câu chẳng dính gì tới game: để máy cũ nói "chưa trả lời được"
    const ds = nut([]); return ds.length < 2 ? null : { hoiLai: ds, p: a.p }; }
  const hay = a.p < TB_NGUONG[1] ? nut([a.id, ...cu.filter(() => cu.includes(a.id))]).slice(0, 2) : null;
  if (a.id === 'CU' || cu.includes(a.id)) return hay ? { giu: true, hay } : null; if (a.id === 'TEN') return a.ten?.loai === 'item' ? { mon: a.ten.x.id, hay } : null;
  return { ...ma(a.id), hay };
}
