/* Mèo Bổ Túc: bộ hỏi đáp và lớp học nghề chạy trong máy. Không đổi luật chơi; chỉ trừ linh thạch khi người chơi tự mua hay trả vé hỏi mèo.
   Tệp này được ghép từ thư mục src bằng dung.mjs, đừng sửa thẳng main.js. */
(() => {
'use strict';
const ID = 'meo_bo_tuc', PB = '2.0.0', KHO = 'mod:' + ID + ':';
const KT = [];                 // kho kiến thức
const TINH_TRANG = [];         // từng phần của mod: đang chạy hay đã tự tắt
// Chỗ cắm cho các phần thêm. Mỗi phần nằm một tệp, hỏng thì chỉ phần đó tắt.
const TAB_THEM = [];           // { id, ten, thu_tu, ve(h, { V, mo, ve, c }) } : một tab trong bảng. ve() vẽ lại, mo(id) mở bài, mo('mon:<id>') mở câu trả lời về món
const SOI_THEM = [];           // { ten, soi(c) -> [{ muc: 1|2|3, viec, vi, bai?, nut?: { ten, lam } }] } : thêm việc vào 'Bây giờ'
const KHOI_DONG = [];          // { ten, chay(tt, mod) } : chạy một lần lúc mod sẵn sàng
let TT = null, MOD = null;     // tt và mod do game đưa vào
const ghi = (...a) => { try { MOD?.log?.(...a); } catch { } };
// Mỗi phần chạy trong hàng rào riêng: phần nào hỏng thì chỉ phần đó tắt.
const thu = (ten, f, thay) => {
  const o = TINH_TRANG.find(x => x.ten === ten) ?? (TINH_TRANG.push({ ten, ok: true }), TINH_TRANG[TINH_TRANG.length - 1]);
  try { const r = f(); o.ok = true; o.loi = ''; return r; }
  catch (e) { if (o.ok) ghi('Phần "' + ten + '" lỗi:', String(e?.stack || e)); o.ok = false; o.loi = String(e?.message || e); return thay; }
};
const im = (f, thay) => { try { const r = f(); return r === undefined || (typeof r === 'number' && Number.isNaN(r)) ? thay : r; } catch { return thay; } };
const L = m => TT?.core?.[m];                                  // mô-đun lõi, có thể vắng
const goi = (m, f, ...a) => { const h = L(m)?.[f]; if (typeof h !== 'function') return undefined; return im(() => h(...a)); };
const hang = (duong, mac) => {                                 // 'crafting.CRAFT_FIRE.on.exp' -> số đang chạy
  const [m, k, ...r] = duong.split('.'); let v = im(() => L('balance/' + m)?.[k]);
  for (const x of r) v = v?.[x];
  return v === undefined ? mac : v;
};
const so = (n, le = 2) => typeof n !== 'number' || !Number.isFinite(n) ? String(n ?? '?')
  : (() => { const l = Math.abs(n) >= 100 ? 0 : le; const [a, b] = String(+n.toFixed(l)).split('.'); return a.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (b ? ',' + b : ''); })();
const pt = n => so(n * 100, 1) + '%';
const kho = {
  doc: (k, mac) => im(() => { const s = localStorage.getItem(KHO + k); return s === null ? mac : JSON.parse(s); }, mac),
  ghi: (k, v) => im(() => localStorage.setItem(KHO + k, JSON.stringify(v))),
};
const hoaDau = s => s ? s[0].toUpperCase() + s.slice(1) : s;
// ===== Hiểu câu hỏi: bỏ dấu, chữ tắt, sai nhẹ, rồi so với các cách hỏi trong kho =====
const boDau = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
const DAU_MOI = { 'oà': 'òa', 'oá': 'óa', 'oả': 'ỏa', 'oã': 'õa', 'oạ': 'ọa', 'oè': 'òe', 'oé': 'óe', 'oẻ': 'ỏe', 'oẽ': 'õe', 'oẹ': 'ọe', 'uỳ': 'ùy', 'uý': 'úy', 'uỷ': 'ủy', 'uỹ': 'ũy', 'uỵ': 'ụy' };   // hoả và hỏa là một
const sach = s => String(s ?? '').normalize('NFC').toLowerCase().replace(/(?<!q)(oà|oá|oả|oã|oạ|oè|oé|oẻ|oẽ|oẹ|uỳ|uý|uỷ|uỹ|uỵ)(?![\p{L}])/gu, x => DAU_MOI[x]).replace(/[^\p{L}\p{N}%]+/gu, ' ').trim();
const TAT = { ko: 'khong', k: 'khong', kg: 'khong', hok: 'khong', hong: 'hong', khg: 'khong', dc: 'duoc', dk: 'duoc', đc: 'được', đk: 'được', dcg: 'duoc', lm: 'lam', j: 'gi', gj: 'gi', bit: 'biet', bik: 'biet',
  lt: 'linh thach', bc: 'binh canh', dp: 'dot pha', đp: 'đột phá', tm: 'tam ma', cp: 'cong phap', pk: 'phap khi', cg: 'canh gioi', tv: 'tu vi', ll: 'linh luc', nv: 'nhan vat', ntn: 'nhu the nao', vs: 'voi', r: 'roi',
  mk: 'minh', mik: 'minh', t: 'ta', bn: 'bao nhieu', bnhieu: 'bao nhieu', nhiu: 'nhieu', bh: 'bay gio', h: 'gio', z: 'vay', v: 'vay', zay: 'vay', wa: 'qua', qa: 'qua', trc: 'truoc', ms: 'moi', nc: 'nuoc', sd: 'su dung', lv: 'canh gioi', lvl: 'canh gioi', level: 'canh gioi', exp: 'kinh nghiem', kn: 'kinh nghiem', kc: 'kiem',
  mana: 'linh luc', mp: 'linh luc', hp: 'mau', dmg: 'sat thuong', dame: 'sat thuong', skill: 'chieu', pet: 'linh thu', map: 'ban do', gold: 'linh thach', vang: 'vang', shop: 'tiem', craft: 'luyen che', giup: 'giup', tk: 'truc co', kd: 'ket dan', na: 'nguyen anh', ht: 'hoa than', nangcap: 'nang cap', dotpha: 'dot pha', tuvi: 'tu vi', tamma: 'tam ma', linhthach: 'linh thach',
  lk: 'luyen khi', tc: 'truc co', ltt: 'linh thach', bq: 'be quan', dh: 'di hoa', lc: 'linh can', tl: 'ti le', sk: 'su kien', vk: 'vu khi', tb: 'trang bi', nl: 'nguyen lieu', bp: 'bi phuong', km: 'kinh mach', kl: 'khoi loi', tltn: 'tu luyen the nao', tn: 'the nao', tnao: 'the nao', st: 'sat thuong', atk: 'sat thuong', def: 'phong thu', heal: 'hoi mau', cc: 'khong che', stun: 'choang', aoe: 'danh lan', drop: 'roi', loot: 'roi', build: 'build do', noob: 'nguoi moi', newbie: 'nguoi moi', tanthu: 'tan thu', farm: 'cay', solo: 'danh', win: 'thang', lose: 'thua', nhieu: 'nhieu', buff: 'tang', luyendan: 'luyen dan', congphap: 'cong phap', phapkhi: 'phap khi', linhcan: 'linh can', bequan: 'be quan', trucco: 'truc co', ketdan: 'ket dan', nguyenanh: 'nguyen anh', mn: 'moi nguoi', bxh: 'xep hang', auto: 'tu dong', quest: 'nhiem vu', item: 'mon', items: 'mon', trum: 'boss', ji: 'gi', zi: 'gi', zay: 'vay', hem: 'khong', khum: 'khong', kh: 'khong', hông: 'không', hk: 'khong', đg: 'dang', ntnao: 'nhu the nao', sao: 'sao' };
const NHE = new Set('la thi o cua cho ta toi minh nay vay the nao gi sao lam co khong duoc a di ma va hay hoac de tui em anh ban nguoi ai do kia roi nua voi can muon phai nen thi moi cai mot nhung cac bi cho voi nhi nhe ha he dang se da con chi biet hoi xin nhu trong khi luc bao nhieu qua tac dung cach kieu cho nao luc bang biet hieu xem xai dung chut may cung lai duoc het them nhat tot vi tai toi tu nhien hoi luon'.split(' '));
// Trả về mảng chữ: {k: không dấu, d: có dấu nếu người chơi gõ dấu}
function tach(s) {
  const ra = [];
  for (const w of sach(s).split(/\s+/)) {
    if (!w) continue;
    const t = Object.hasOwn(TAT, w) ? TAT[w] : '';
    if (t) for (const x of t.split(' ')) ra.push({ k: boDau(x), d: '' });
    else { const k = boDau(w); ra.push({ k, d: k === w ? '' : w }); }
  }
  return ra;
}
const chuan = s => tach(s).map(x => x.k).join(' ');
function lech(a, b, max) {                                      // số lỗi gõ, dừng sớm khi vượt max; đảo hai chữ kề tính một lỗi
  if (a === b) return 0; if (Math.abs(a.length - b.length) > max) return max + 1;
  let p2 = null, p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const c = [i]; let nho = i;
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
      c.push(v); if (v < nho) nho = v;
    }
    if (nho > max) return max + 1; p2 = p; p = c;
  }
  return p[b.length];
}
let CHI_MUC = null;
function lapChiMuc(ds) {
  const idf = new Map(), idd = new Map(), muc = [];
  for (const e of ds) {
    const cum = (e.ten + ';' + e.tu).split(';').map(x => tach(x)).filter(x => x.length);
    const vb = new Set(tach([typeof e.kl === 'string' ? e.kl : '', ...(e.b ?? []), typeof e.vi === 'string' ? e.vi : ''].join(' ').replace(/\[\[.*?\]\]/g, ' ')).map(x => x.k));
    const von = new Set(cum.flat().map(x => x.k));
    for (const w of von) idf.set(w, (idf.get(w) ?? 0) + 1);
    const dv = new Set(cum.flatMap(c => c.slice(1).map((x, i) => c[i].k + ' ' + x.k))); for (const d of dv) idd.set(d, (idd.get(d) ?? 0) + 1);
    muc.push({ e, cum, von, vb });
  }
  const N = ds.length, W = w => { const n = idf.get(w) ?? 0; const g = Math.log(1 + N / (n + .5)); return NHE.has(w) ? g * .22 : g; };
  for (const m of muc) for (const c of m.cum) { c.w = c.map(x => W(x.k)); c.tong = c.w.reduce((a, b) => a + b, 0); c.doi = new Set(c.slice(1).map((x, i) => c[i].k + ' ' + x.k)); }
  // cặp chữ hiếm (ít bài dùng) nói lên chủ đề rõ hơn cặp chữ hay gặp
  const WD = (a, b) => { const n = idd.get(a + ' ' + b) ?? 0; return n ? Math.log(1 + N / (n + .5)) * (NHE.has(a) && NHE.has(b) ? .15 : NHE.has(a) || NHE.has(b) ? .5 : 1) : (W(a) + W(b)) / 3; };
  return { muc, idf, W, WD, N };
}
// Sửa chữ gõ sai về chữ gần nhất có trong kho
function suaChu(q, cm) {
  const ra = [];
  for (const x of q) {
    if (cm.idf.has(x.k) || x.k.length < 4 || NHE.has(x.k)) {
      ra.push({ ...x, he: 1 }); continue;
    }
    // hai chữ viết liền: "dotpha"
    let doi = null; for (let i = 2; i <= x.k.length - 2; i++) if (cm.idf.has(x.k.slice(0, i)) && cm.idf.has(x.k.slice(i))) { const d = cm.W(x.k.slice(0, i)) + cm.W(x.k.slice(i)); if (!doi || d > doi.d) doi = { d, a: x.k.slice(0, i), b: x.k.slice(i) }; }
    if (doi && x.k.length >= 6) { ra.push({ k: doi.a, d: '', he: .9 }, { k: doi.b, d: '', he: .9 }); continue; }
    const max = x.k.length >= 7 ? 2 : 1; let tot = null;
    for (const w of cm.idf.keys()) { if (w.length < 3) continue; const l = lech(x.k, w, max); if (l <= max && (!tot || l < tot.l || (l === tot.l && w[0] === x.k[0] && tot.w[0] !== x.k[0]))) tot = { w, l }; }
    ra.push(tot ? { k: tot.w, d: '', he: tot.l === 1 ? .8 : .65 } : { ...x, he: 1, la: true });
  }
  return ra;
}
function timChuDe(cau, ds, { them = [] } = {}) {
  CHI_MUC ??= lapChiMuc(KT);
  const cm = CHI_MUC, dang = new Set(ds.map(e => e.id)), q = suaChu(tach(cau), cm);
  if (!q.length) return [];
  const wq = q.map(x => (x.la ? 3 : cm.W(x.k)) * x.he), tq = wq.reduce((a, b) => a + b, 0) || 1, ket = [];
  const doiQ = q.slice(1).map((x, i) => q[i].k + ' ' + x.k), dq = doiQ.map((_, i) => cm.WD(q[i].k, q[i + 1].k)), tdq = dq.reduce((a, b) => a + b, 0) || 1;
  for (const m of cm.muc) {
    if (!dang.has(m.e.id)) continue;
    let tot = 0, nhi = 0;
    for (const c of m.cum) {
      let tr = 0; const dung = new Set();
      for (let i = 0; i < q.length; i++) {
        const j = c.findIndex((y, jj) => y.k === q[i].k && !dung.has(jj)); if (j < 0) continue; dung.add(j);
        const dau = q[i].d && c[j].d && q[i].d !== c[j].d ? .55 : 1; tr += Math.min(wq[i], c.w[j]) * dau;
      }
      if (!tr) continue;
      const f = 2 * tr / (tq + c.tong), phu = tr / Math.min(tq, c.tong);
      let d = 0; doiQ.forEach((x, i) => { if (c.doi.has(x)) d += dq[i]; });
      const diem = .5 * f + .15 * phu * Math.min(1, c.tong / 4) + .35 * (doiQ.length ? d / tdq : f);
      if (diem > tot) { nhi = tot; tot = diem; } else if (diem > nhi) nhi = diem;
    }
    const cv = q.reduce((a, x, i) => a + (m.von.has(x.k) ? wq[i] : m.vb.has(x.k) ? wq[i] * .35 : 0), 0) / tq;
    const diem = .68 * tot + .07 * nhi + .25 * cv; if (diem > .05) ket.push({ id: m.e.id, e: m.e, diem });
  }
  const la = q.reduce((a, x, i) => a + (x.la && !NHE.has(x.k) ? wq[i] : 0), 0) / tq; if (la > .25) for (const k of ket) k.diem *= 1 - .6 * la;   // chữ lạ chiếm phần lớn câu thì đừng đoán bừa
  for (const [id, d] of them) { const k = ket.find(x => x.id === id); if (k) k.diem += d; }
  return ket.sort((a, b) => b.diem - a.diem);
}
// Kho kiến thức: tu luyện. Số trong [[mô-đun.HẰNG|kiểu|số dự phòng]] được đọc từ game lúc chạy.
KT.push(
{ id: 'nhap_mon', nhom: 'Mới chơi', ten: 'Mới chơi thì nên làm gì đầu tiên',
  tu: 'Mới chơi: làm gì đầu tiên; mới chơi làm gì trước; mới vào game không biết làm gì; người mới bắt đầu từ đâu; tân thủ; hướng dẫn cơ bản; newbie; cách chơi; chơi sao; nhập môn; những năm đầu; vừa tạo nhân vật; phàm nhân làm gì; bước đầu tiên; kiếp đầu nên làm gì; lộ trình cho người mới',
  kl: 'Lắp một công pháp chạm đan điền, làm thuê lấy tiền, rồi đi sự kiện xen với bế quan.',
  b: ['Mở Nhân vật (phím K), tab Kinh mạch · Túi đồ. Kéo công pháp vào ô sát đan điền (ô 丹). Không có công pháp nào chạy (nằm đúng chỗ nên có tác dụng) thì tu chỉ được [[cultivation.NO_TECHNIQUE_SPEED|%|50%]] tốc độ.',
    'Túi trống thì vào thôn, trấn chọn Làm thuê: nửa năm được chừng 18 linh thạch. Có tiền thì mua công pháp rẻ ở Thư viện và vài viên Hồi Xuân Đan.',
    'Ghé các nơi viền xanh để gặp sự kiện. Lịch luyện đầy thì bấm Bế quan (B), cạn thì đi tiếp.',
    'Lên Luyện Khí thì xin vào một tông môn, vì bảo khố dễ có Trúc Cơ Đan hơn chợ.',
    'Tới Luyện Khí Đại viên mãn: phá bình cảnh, chữa hết thương, tìm chỗ tốt rồi mới bấm Đột phá (D).'],
  vi: 'Tu vi đến từ sự kiện và từ bế quan. Bế quan lại đốt lịch luyện, mà lịch luyện chỉ có khi ra ngoài đi và đánh. Hai việc phải đi cùng nhau.',
  lien: ['tu_vi', 'kinh_mach', 'linh_thach', 'vao_tong', 'chon_nghe'] },

{ id: 'giao_dien', nhom: 'Mới chơi', ten: 'Cách xem màu viền bản đồ và dùng phím tắt',
  tu: 'Màn hình, phím tắt, màu viền bản đồ; viền màu trên bản đồ là gì; viền tím viền đỏ viền xanh viền vàng; màu nơi chốn; phím tắt; bấm phím nào; mở túi đồ phím gì; tự động đánh; auto đánh; bật auto; tốc chiến ở đâu; nút ở đâu; giao diện; xem linh khí trên bản đồ; màn hình có gì; mở bảng nhân vật; đổi thứ tự chiêu tự đánh; tắt gợi ý; bật gợi ý người mới; cỡ chữ',
  kl: 'Xanh là an toàn, vàng là ngang sức, đỏ là nguy hiểm, tím là tử địa: đừng vào.',
  b: ['Phím mở bảng: K nhân vật và túi, M bản đồ, N nhân mạch, P ngự linh, T thế cục, B bế quan, D đột phá, L luyện chế, H chữa thương.',
    'Trong trận: phím số ra chiêu, Q quyền cước, E dùng đan phù, Space kết lượt.',
    'Nút Auto ở góc dưới màn trận. Bánh răng cạnh nó để tích chiêu được dùng và kéo đổi thứ tự.',
    'Bản đồ (M), tab Lớp, bật Linh khí: chỗ đậm tu nhanh hơn chỗ loãng.',
    'Lỡ tắt Gợi ý người mới: Cấu hình, tab Trò chơi, bật lại.'],
  vi: 'Màu viền so sức nơi đó với sức ngươi, nên lên cảnh giới thì viền cũng đổi theo.',
  lien: ['nhap_mon', 'linh_khi', 'chien_dau'] },

{ id: 'canh_gioi', nhom: 'Tu luyện', ten: 'Có những cảnh giới nào, thọ và tu vi từng bậc',
  tu: 'Các cảnh giới, thọ và tu vi; có mấy cảnh giới; các cảnh giới tu luyện; thứ tự cảnh giới; sau trúc cơ là gì; sau nguyên anh là gì; trúc cơ sống bao nhiêu năm; thọ từng cảnh giới; tuổi thọ theo cảnh giới; tu vi cần bao nhiêu để lên; cảnh giới cao nhất; tiểu cảnh giới; sơ kỳ trung kỳ hậu kỳ đại viên mãn; luyện khí trúc cơ kết đan nguyên anh hóa thần; bậc tu luyện; danh sách cảnh giới; cần bao nhiêu tu vi',
  kl: c => { const r = c.canhGioi(); return r.length ? `Game đang có ${r.length} cảnh giới, mỗi cảnh giới chia 4 tầng: Sơ kỳ, Trung kỳ, Hậu kỳ, Đại viên mãn.` : 'Mỗi cảnh giới chia 4 tầng: Sơ kỳ, Trung kỳ, Hậu kỳ, Đại viên mãn.' },
  bang: c => c.bangCanhGioi(),
  b: ['Đầy tu vi ở Đại viên mãn thì đột phá sang cảnh giới kế. Từ Trúc Cơ, mỗi lần đột phá có tỉ lệ hỏng.',
    'Tu vi của tầng sau nhiều hơn tầng trước [[cultivation.MINOR_REALM_STEP|%|35%]] so với mức gốc.',
    'Mỗi tầng nhỏ được một lượt mở ô kinh mạch đang tắc.'],
  vi: 'Cảnh giới quyết định thọ, sức và nơi vào được. Bảng trên đọc thẳng từ game đang chạy, gồm cả phần mod thêm vào.',
  lien: ['dot_pha', 'tho_nguyen', 'tu_vi_day', 'vg_canh_gioi'] },

{ id: 'tu_vi', nhom: 'Tu luyện', ten: 'Cách tăng tu vi nhanh hơn',
  tu: 'Tu luyện chậm, tăng tu vi cho nhanh; tu luyện chậm quá; tăng tu vi nhanh; cách lên tu vi nhanh nhất; tu mãi không lên; tốc độ tu luyện; cày tu vi; tu vi tăng chậm; tu vi lấy từ đâu; làm sao tu nhanh; tu hoài không đầy; tăng tốc độ tu luyện; lên cấp nhanh; lên level nhanh; thanh tu vi nhích chậm; exp chậm',
  kl: 'Ngồi nơi linh khí dày, đủ lịch luyện, hết thương, có công pháp cùng hệ và uống đan tu luyện.',
  tt: c => c.dongTuVi(),
  b: ['Mở Bế quan (B) đọc hai số: tu vi mỗi năm và lịch luyện đủ mấy năm. Lịch luyện cạn thì chỉ còn nửa tốc độ, đứng dậy đi đánh.',
    'Đổi chỗ ngồi: tông môn, động phủ, linh mạch. Linh khí Dồi dào ×1,25, Rất loãng ×0,7.',
    'Chữa hết thương thế: mỗi bậc làm tu chậm [[cultivation.WOUND_SPEED_PENALTY|%|15%]].',
    'Uống đan tu luyện hoặc yêu đan lúc bế quan, mỗi lần tối đa [[cultivation.SO_DAN_BE_QUAN|n|2]] loại.',
    'Lắp tâm pháp cùng hệ linh căn, đè lên huyệt (ô có chấm vàng, món nằm trên đó mạnh gấp đôi). Nâng ngộ tính: mỗi điểm nhanh thêm chừng 1%.',
    'Có đạo lữ thì song tu, [[path.DUAL_COOLDOWN|n|5]] năm một lần.'],
  vi: 'Linh căn và phẩm (chất lượng của lần đột phá, có bốn mức Hạ, Trung, Thượng, Hoàn Mỹ) của cảnh giới đang đứng nhân thẳng vào tốc độ, nên ra Hạ phẩm là tu chậm suốt cả cảnh giới đó. Tâm ma từ 70 cũng làm tu chậm.',
  lien: ['be_quan', 'lich_luyen', 'linh_khi', 'linh_can', 'dao_lu'] },

{ id: 'tu_vi_day', nhom: 'Tu luyện', ten: 'Vì sao tu vi đầy mà không lên cảnh giới',
  tu: 'Tu vi đầy mà không lên: bình cảnh; đầy kinh nghiệm mà không lên cấp; thanh tu vi đầy cây; đầy cây rồi; tu vi max không lên; tu vi đầy mà không lên; đầy tu vi không lên tầng; đầy thanh không lên cấp; bình cảnh là gì; kẹt bình cảnh; phá bình cảnh; vướng ải; phá ải bằng gì; chạm ải; thanh bình cảnh; xung quan đan; đan phá bình cảnh; đan phá ải; tắc tu vi; tu vi không tăng nữa; full tu vi không lên; mắc kẹt ở luyện khí; mắc kẹt đại viên mãn; yêu tài phá ải; đứng im không lên cảnh giới; nhập thế đời phàm',
  kl: 'Đang chạm bình cảnh. Ngừng bế quan, ra ngoài tìm cơ duyên, hoặc uống đan phá ải.',
  tt: c => c.dongBinhCanh(),
  b: ['Có đan phá ải thì uống: một viên phá 30 tới 50% ải. Luyện Khí dùng Xung Quan Đan.',
    'Đi các sự kiện: đang kẹt ải thì sự kiện cơ duyên ra nhiều gấp [[cultivation.CO_DUYEN_WEIGHT_AT_GATE|n|3]], và có thêm lựa chọn chỉ hiện lúc này. Giải trận pháp, phá cơ quan được gấp đôi sự kiện thường.',
    'Thấy một cái tên đỏ cạnh thanh tu vi là đạo chướng: phá được nó thì ải vỡ ngay.',
    'Từ Trúc Cơ, đánh yêu thú và ma tu cùng cảnh giới để lấy yêu tài phá ải.',
    'Sắp ngồi dài thì tích sẵn đan ở khung Phá bình cảnh trong màn Bế quan.'],
  vi: 'Lúc chạm ải, tu vi kiếm được chỉ thấm vào ải một phần nhỏ (Thuận Thiên 30%, Trung Đạo 20%, Nghịch Thiên 10%, Tuyệt Mệnh 8%), nên ngồi mài rất tốn thọ. Luyện Khí có một ải ở đỉnh; từ Trúc Cơ có ba ải mỗi cảnh giới. Tới Đại viên mãn đầy tu vi thì đi đột phá, không còn ải.',
  lien: ['dao_chuong', 'dot_pha', 'su_kien', 'tho_nguyen'] },

{ id: 'dao_chuong', nhom: 'Tu luyện', ten: 'Đạo chướng (tên đỏ cạnh thanh tu vi) là gì, cách phá',
  tu: 'Đạo chướng (tên đỏ cạnh thanh tu vi) và ngộ; chữ đỏ cạnh thanh tu vi; tên màu đỏ là gì; đạo chướng là gì; sát chướng; ngã chướng; trần chướng; tử chướng; tham chướng; tình chướng; danh chướng; tri kiến chướng; phá chướng; đạo chướng tham; đạo chướng sát phá thế nào; chọn ngộ nào; được chọn một ngộ; chướng tham phải làm gì; dính chướng',
  kl: 'Mỗi ải lớn sinh một đạo chướng. Làm đúng việc của nó thì ải vỡ ngay và được chọn một ngộ giữ tới hết kiếp.',
  tt: c => c.dongDaoChuong(),
  b: ['Sát: thắng một kẻ ngang hoặc hơn cảnh giới rồi tha cho đi.',
    'Ngã: thua một trận mà còn sống. Nhớ lành thương trước, và chọn đối thủ không hơn mình hai cảnh giới.',
    'Trần: đặt chân tới một nước chưa từng tới trong kiếp này.',
    'Tử: thắng một trận khi khí huyết còn dưới [[obstacle.OBSTACLE_WIN_HP|%|20%]].',
    'Tham, Tình, Danh, Tri kiến: phải gặp đúng sự kiện của nó. Cứ đi ngoài; đủ [[obstacle.OBSTACLE_WAIT_YEARS|n|5]] năm chưa gặp thì game đặt một sự kiện gần chỗ ngươi và đánh dấu trên bản đồ.'],
  vi: 'Chướng hay ra theo cách ngươi chơi: ôm nhiều linh thạch dễ gặp Tham, chưa rời quê dễ gặp Trần. Mài hết ải mà không phá chướng vẫn qua, chỉ mất phần ngộ.',
  lien: ['tu_vi_day', 'tam_ma', 'su_kien'] },

{ id: 'dot_pha', nhom: 'Tu luyện', ten: 'Cách chuẩn bị và tăng tỉ lệ đột phá',
  tu: 'Đột phá: chuẩn bị và tăng tỉ lệ; tăng phần trăm lên cấp; tỉ lệ lên cấp; tăng phần trăm thành công khi lên cảnh giới; tăng tỉ lệ đột phá; tỉ lệ đột phá thấp; chuẩn bị gì để đột phá; lên trúc cơ cần gì; lên kết đan cần gì; lên nguyên anh cần gì; lên hóa thần cần gì; đột phá chỗ nào; ngồi đâu đột phá; trúc cơ đan; kết kim đan; dưỡng anh đan; xung kích; khi nào nên đột phá; bí quyết đột phá; hộ pháp đột phá; thiêu đốt thọ nguyên; độ kiếp; lên cảnh giới mới; cần đan gì để đột phá; nút đột phá không bấm được; tăng phần trăm đột phá; lên kim đan; mượn linh mạch',
  kl: 'Đại viên mãn đầy tu vi, hết thương, tâm ma thấp, ngồi động phủ hoặc tông môn, uống hai viên đan khác loại, có người hộ pháp.',
  tt: c => c.dongDotPha(),
  b: ['Bấm Đột phá (D) để xem từng dòng cộng trừ. Bấm Thôi thì không mất gì, nên cứ mở ra xem trước.',
    'Chữa hết thương: mỗi bậc thương trừ [[breakthrough.INJURY_PENALTY|%|10%]]. Mỗi điểm tâm ma hay hỏa độc trừ 1%.',
    'Chọn chỗ: động phủ +10% khi lên Trúc Cơ (cảnh giới cao còn +5%), sư môn [[breakthrough.SECT_HOME_BONUS|%|5%]], tránh ngồi giữa thành.',
    'Uống tối đa [[breakthrough.SO_DAN_TOI_DA|n|2]] viên khác loại: Trúc Cơ Đan +15%, Kết Kim Đan +12%, Dưỡng Anh Đan +9%, Thanh Tâm Đan +3%.',
    'Nhờ người hộ pháp [[breakthrough.GUARDIAN_BONUS|%|5%]]. Gỡ điểm nghịch trên lưới kinh mạch: mỗi điểm trừ [[breakthrough.BACKLASH_PER_POINT|%|3%]].',
    'Từ Kết Đan: đứng ở tông mình hoặc kinh đô thì trả linh thạch mượn linh mạch, tính như linh khí Dồi dào.',
    'Đang theo nghề luyện chế thì lên bậc nghề trước khi đột phá, để được chọn tâm đắc.'],
  vi: c => 'Tỉ lệ gốc: ' + c.tiLeGoc() + '. Từ Kết Đan, bình cảnh nuốt bớt phần cộng từ đan, chỗ ngồi, hộ pháp. Thất bại thì nạp lại save vẫn thất bại, chỉ nâng tỉ lệ mới đổi được.',
  lien: ['pham_dot_pha', 'dot_pha_hong', 'tran_tam_ma', 'tam_dac', 'ngo_dao'] },

{ id: 'pham_dot_pha', nhom: 'Tu luyện', ten: 'Cách đột phá ra phẩm cao (Thượng, Hoàn Mỹ)',
  tu: 'Đột phá ra phẩm thấp, làm sao lên Hoàn Mỹ; đột phá toàn hạ phẩm; lần nào cũng ra hạ phẩm; 100% vẫn ra hạ phẩm; ra hoàn mỹ; phẩm hoàn mỹ; hạ phẩm trung phẩm thượng phẩm; phẩm đột phá; phẩm chất đột phá thấp; nâng phẩm đột phá; thiên nguyên quả; tử phủ linh quả; thiên lôi đan; vật nâng phẩm; cầu phẩm; kim đan phẩm mấy; trúc cơ phẩm thấp; muốn trúc cơ hoàn mỹ; phẩm chất nếu thành; đạo cơ xấu',
  kl: 'Phẩm là chất lượng của lần đột phá, có bốn mức: Hạ, Trung, Thượng, Hoàn Mỹ. Phẩm tính riêng với tỉ lệ thành. Muốn phẩm cao: đủ Đại viên mãn, phá hết bình cảnh, dùng vật nâng phẩm và đan đột phá hạng Thượng.',
  b: ['Đừng xung kích sớm. Chưa Đại viên mãn đầy tu vi, hoặc chưa phá hết bình cảnh Luyện Khí, là tụt một bậc phẩm.',
    'Dành một trong hai chỗ đan cho vật nâng phẩm: Thiên Nguyên Quả (tới Nguyên Anh), Tử Phủ Linh Quả (tới Hóa Thần), Thiên Lôi Đan. Chủ yếu mua ở Đại hội đấu giá.',
    'Dùng đan đột phá hạng Thượng, ghi đúng cảnh giới: thêm [[crafting.QUALITY_GRADE_UP|%|10%]] cơ hội lên một bậc mỗi viên. Luyện đan sư tự làm được viên này cho Trúc Cơ Đan.',
    'Thiêu đốt thọ nguyên thì dừng ở nấc 1: nấc 2 tụt một bậc phẩm.',
    'Đọc dòng "Phẩm chất nếu thành" ở cuối màn Đột phá trước khi bấm. Đổi đan thì dòng này đổi theo.'],
  vi: 'Ai cũng bắt đầu từ Trung, cộng bậc của linh căn và của vật nâng phẩm, rồi may rủi: 30% lên, 10% xuống. Phẩm gieo theo tháng, nên nghỉ lệch một tháng là gieo lại.',
  lien: ['trung_ket', 'dot_pha', 'hang_do', 'tim_do'] },

{ id: 'dot_pha_hong', nhom: 'Tu luyện', ten: 'Đột phá thất bại thì mất gì',
  tu: 'đột phá thất bại thì sao; đột phá hỏng mất gì; nạp lại save đột phá vẫn thất bại; load save vẫn tạch; tẩu hỏa nhập ma; đột phá chết không; tạch đột phá; trượt đột phá; rớt đột phá; đạo cơ chấn tổn; đột phá thất bại tu vi về 0; hồi phục sau đột phá; thử lại đột phá; reset save; phá ải xịt; đột phá xịt',
  kl: 'Nhẹ thì mất 20% tu vi. Vừa thì tu vi tan hết hoặc tụt một tầng, bị thương và tắc một ô kinh mạch. Nặng thì tẩu hỏa: tu vi về 0, căn cốt −5, bị thương nặng, tổn kinh mạch. Từ Nguyên Anh có thể chết.',
  b: ['Lành thương rồi mới thử: đang mang thương mà cố đột phá thì có thể chết ở mọi cảnh giới.',
    'Tẩu hỏa chỉ có khi lên Kết Đan trở lên. Chết chỉ có khi lên Nguyên Anh trở lên, hoặc đang mang thương.',
    'Lần sau bị trừ thêm 5 tới 10%. Dùng đan chữa đạo cơ, rồi nâng các khoản cộng trước khi thử lại.',
    'Ô kinh mạch bị hỏng: ô tổn dùng Tục Mạch Cao trước, ô tắc dùng Thông Mạch Đan.'],
  vi: 'Thành bại theo một chuỗi số gieo sẵn, lưu trong save. Nạp lại rồi bấm y như cũ thì kết quả y như cũ. Muốn đổi thì phải nâng tỉ lệ cao hơn.',
  lien: ['dot_pha', 'o_tac', 'tam_ma', 'thuong_the'] },

{ id: 'trung_ket', nhom: 'Tu luyện', ten: 'Cách sửa khi đột phá ra phẩm thấp',
  tu: 'Lỡ ra phẩm thấp: ôn dưỡng và trùng kết; lỡ ra phẩm thấp sửa được không; sửa phẩm; trùng kết là gì; ôn dưỡng; uẩn đan lộ; cố cơ đan; uẩn anh liên; uẩn thần đăng; phá đan trùng kết; phá cơ trùng kết; nâng phẩm kim đan; đổi phẩm đột phá; làm lại đột phá; cứu phẩm thấp; kết đan lại; trúc cơ lại; phá anh trùng kết',
  kl: 'Sửa được, nhưng chỉ sửa phẩm (chất lượng của lần đột phá, có bốn mức Hạ, Trung, Thượng, Hoàn Mỹ) của cảnh giới đang đứng. Ôn dưỡng thì chắc ăn tới Thượng; trùng kết có cửa Hoàn Mỹ nhưng phải tu lại cả cảnh giới.',
  tt: c => c.dongPham(),
  b: ['Ôn dưỡng: lên một bậc, cao nhất tới Thượng. Trúc Cơ dùng Cố Cơ Đan, Kết Đan dùng Uẩn Đan Lộ, Nguyên Anh dùng Uẩn Anh Liên, Hóa Thần dùng Uẩn Thần Đăng. Đổi ở bảo khố tông khi đủ chức, hoặc mua ở Đại hội đấu giá.',
    'Trùng kết: tới Đại viên mãn đầy tu vi, bấm Đột phá, sang tab trùng kết. Về Sơ kỳ với tu vi 0, bị thương nhẹ.',
    'Trùng kết dùng được [[breakthrough.MAX_REFORGE_PILLS|n|2]] vật nâng phẩm và được cộng sẵn một bậc.',
    'Đã định trùng kết thì đừng ôn dưỡng trước, vì phẩm tính lại từ đầu.'],
  vi: 'Trùng kết có rủi ro tẩu hỏa 10% (Trúc Cơ, Kết Đan) hoặc 15% (Nguyên Anh, Hóa Thần); dính thì phẩm về Hạ. Từ Nguyên Anh một phần ba số đó là chết. Mỗi cách chỉ dùng một lần cho mỗi cảnh giới.',
  lien: ['pham_dot_pha', 'len_bac_tong', 'tim_do'] },

{ id: 'ngo_dao', nhom: 'Tu luyện', ten: 'Vì sao lên Hóa Thần báo "Chưa ngộ đạo"',
  tu: 'Lên Hóa Thần báo "Chưa ngộ đạo"; chưa ngộ đạo; hóa thần báo chưa ngộ đạo; ngộ đạo là gì; ngộ đạo bao lâu; ngộ đạo ở đâu; làm sao ngộ đạo; không đột phá hóa thần được; ngộ đạo trà; nguyên anh đại viên mãn không lên được',
  kl: 'Bế quan tiếp ở đúng Nguyên Anh Đại viên mãn. Chỉ ngồi tu ở tầng này mới ngộ đạo.',
  b: ['Mỗi năm ngồi có [[breakthrough.NGO_DAO_MOI_NAM|%|2%]] cơ hội, nhân thêm theo ngộ tính (100 ngộ tính là gấp đôi). Trung bình 25 tới 50 năm.',
    'Tăng ngộ tính bằng đồ trên kinh mạch: phần này có tính.',
    'Nên tới Đại viên mãn khi thọ còn dư cỡ trăm năm.'],
  vi: 'Ngộ Đạo Trà không giúp ngộ đạo. Nó cộng tỉ lệ lên Hóa Thần, để dành uống lúc xung kích.',
  lien: ['dot_pha', 'chi_so', 'tho_nguyen'] },

{ id: 'tam_ma', nhom: 'Tu luyện', ten: 'Tâm ma là gì, cách giảm tâm ma',
  tu: 'Tâm ma cao, nghiệp, cách giảm; tâm ma cao; giảm tâm ma; hạ tâm ma; tâm ma tăng hoài; lên chùa mà tâm ma không giảm; tâm ma là gì; nghiệp là gì; xóa nghiệp; tâm ma từ đâu ra; khổ tu sám hối; tĩnh tâm ở chùa; trảm tâm ma; thanh tâm đan; đan giảm tâm ma; cổ tự; sư phụ áp chế tâm ma; hết tâm ma; tâm ma trừ đột phá; giết người nhiều bị sao; tẩy tâm ma; nghiệp chướng',
  kl: 'Mỗi điểm tâm ma trừ 1% đột phá. Xem có "nghiệp" không: có thì sám hối trước, hết nghiệp rồi mới nhờ sư phụ, lên chùa, uống đan.',
  tt: c => c.dongTamMa(),
  b: ['Rê chuột vào dòng Tâm ma ở bảng Nhân vật, tìm câu "Trong đó nghiệp…".',
    'Có nghiệp: vào Cổ tự trong thành hoặc Thiền đường tông Phật, chọn Khổ tu sám hối [[path.PENANCE_YEARS|n|3]] năm. Mỗi lần gỡ [[path.PENANCE_SHARE|%|30%]] nghiệp, ít nhất [[path.PENANCE_KARMA|n|10]]. Hành thiện, tha kẻ thua cũng gỡ dần.',
    'Hết nghiệp: nhờ sư phụ áp chế (giảm một nửa, mỗi đại cảnh giới một lần), rồi tĩnh tâm ở chùa ([[path.TEMPLE_COOLDOWN|n|10]] năm một lần), uống Thanh Tâm Đan.',
    'Từ Nguyên Anh, tâm ma từ [[path.SLAY_DEMON_MIN|n|20]]: Bế quan, chọn Trảm tâm ma. Thắng là sạch cả hai.',
    'Bớt kết liễu người không đáng chết. Chọn Tha mạng.'],
  vi: 'Nghiệp là phần tâm ma do tay mình gây ra, nên chùa và đan không gỡ được. Dùng dồn một loại đan thì lần sau yếu đi: đổi loại, hoặc chờ vài năm.',
  lien: ['tran_tam_ma', 'ta_tu', 'dot_pha'] },

{ id: 'tran_tam_ma', nhom: 'Tu luyện', ten: 'Cách thắng trận tâm ma khi lên Nguyên Anh, Hóa Thần',
  tu: 'Trận tâm ma khi lên Nguyên Anh, Hóa Thần; trận tâm ma; đánh tâm ma lúc lên nguyên anh; đánh với chính mình; thua trận tâm ma; tâm ma mạnh quá đánh không lại; đột phá phải đánh tâm ma; bỏ chạy khỏi tâm ma; trấn hồn đan; vấn tâm đan; làm yếu tâm ma; boss tâm ma; tâm ma lúc đột phá',
  kl: 'Tâm ma mạnh theo chính ngươi. Hạ tâm ma xuống thấp trước, uống đan làm yếu nó và nhờ người hộ pháp.',
  b: ['Hạ điểm tâm ma: ở mức 0 nó bằng 75% sức ngươi, mức 25 là ngang sức, cao nhất 130%.',
    'Uống lúc xung kích: Dưỡng Anh Đan bớt 10, Trấn Hồn Đan bớt 30 (lên Nguyên Anh), Vấn Tâm Đan bớt 40 (lên Hóa Thần).',
    'Có người hộ pháp bớt [[breakthrough.TAM_MA_HO_PHAP|n|10]]. Công pháp có kháng tâm ma cũng bớt thêm.',
    'Thắng thì tâm ma giảm một nửa và lần đột phá đó thêm 5%.'],
  vi: 'Thua hay bỏ chạy là đột phá hỏng; bỏ chạy thì hậu quả nhẹ hơn. Đan làm yếu trận đấu không làm mất phần trừ tỉ lệ. Tà tu không phải đánh trận này.',
  lien: ['tam_ma', 'dot_pha', 'chien_dau'] },

{ id: 'ta_tu', nhom: 'Tu luyện', ten: 'Tà tu là gì, cách theo hoặc bỏ tà đạo',
  tu: 'Tà tu, ma niệm, đổi đạo; làm người ác được gì; chơi ác hay chơi hiền; làm kẻ xấu; theo phe ác; làm ác mất gì; đi đường ác; làm tà tu thế nào; trở thành ma tu; tu ma; ma niệm là gì; đổi sang tà đạo; nhập ma; đang chính đạo muốn sang tà; về lại chính đạo; quy chính; trần khống ma; tà tu lợi gì; tu ma có bị trừ đột phá không; bản tâm; mất kiểm soát; bao nhiêu đồ tà thì thành tà; tà công; ma niệm vượt trần; luyện ma công',
  kl: 'Lưới kinh mạch có từ một phần ba số ô là món tà, rồi tu đủ số năm, thì thành tà tu.',
  b: ['Số năm để đổi đạo: Luyện Khí 5, Trúc Cơ 10, Kết Đan 20, Nguyên Anh 40, Hóa Thần 60. Đổi lưới về giữa chừng là mất hết số năm đã dồn.',
    'Giữ ma niệm dưới trần khống ma: [[path.CONTROL_BASE|n|30]] + [[path.CONTROL_PER_REALM|n|10]] × đại cảnh giới + bản tâm.',
    'Ma niệm sát trần: bế quan có tích Trấn ma niệm, hoặc tha kẻ ngang cảnh giới.',
    'Muốn về chính: bỏ món tà cho dưới một phần ba, tu đủ số năm.'],
  vi: 'Trong trần thì ma niệm có lợi: chiêu tà mạnh hơn, tu nhanh hơn, không phải đánh trận tâm ma. Vượt trần thì mỗi điểm trừ [[path.OVER_CAP_RATE|%|2%]] đột phá và dễ mất kiểm soát trong trận. Chùa, sư phụ, sám hối không giúp được tà tu.',
  lien: ['ma_khi', 'tam_ma', 'phai_tu'] },

{ id: 'ma_khi', nhom: 'Tu luyện', ten: 'Cách mang đồ tà mà không bị lộ',
  tu: 'Mang đồ tà bị lộ: ma khí và liễm tức; vào thành bị phát hiện đồ tà; lộ ma khí; ma khí là gì; liễm tức; ẩn tức; bị nhận ra là ma tu; giấu đồ tà; tà tu vào thành; bị lính gác đuổi; bị trừ ma; che ma khí; dòng ma khí đỏ; mang đồ ma vào tông',
  kl: 'Ma khí cao hơn liễm tức thì vào thành dễ bị nhận ra. Tháo món tà, hoặc lắp món có ẩn tức, trước khi vào.',
  tt: c => c.dongMaKhi(),
  b: ['Xem dòng Ma khí · Liễm tức ngay dưới lưới kinh mạch. Dòng đỏ là dễ lộ.',
    'Rê chuột lên nơi định tới để xem nguy cơ trước khi đi. Thôn thấp nhất; kinh đô, tông chính đạo và chùa cao nhất.',
    'Tháo món tà thì ma khí hạ ngay.'],
  vi: 'Bị nhận ra thì nơi đó nhớ mặt [[path.EXPOSED_YEARS|n|10]] năm. Lộ ngay trong tông chính đạo của mình thì bị trục xuất.',
  lien: ['ta_tu', 'mon_quy', 'thu_oan'] },

{ id: 'y_canh', nhom: 'Tu luyện', ten: 'Ý cảnh là gì, cách nuôi ý cảnh',
  tu: 'Ý cảnh là gì, nuôi thế nào; ý cảnh là gì; ý cảnh tăng thế nào; nuôi ý cảnh; kiếm ý; đao ý; sát ý; muốn kiếm ý mà ra sát ý; đổi ý cảnh; từ bi ý; thể ý; ngự ý; hỏa ý; lôi ý; ý cảnh lên bậc; sơ hiện tiểu thành đại thành viên mãn; tích ý; ngộ ý; điểm ý cảnh; xem ý cảnh ở đâu',
  kl: 'Ý cảnh là điểm tích theo chiêu ngươi hay đánh. Ví dụ hay dùng chiêu kiếm thì được Kiếm ý, và chiêu kiếm mạnh thêm. Từ Kết Đan mới có tác dụng.',
  tt: c => c.dongYCanh(),
  b: ['Cho chiêu đúng ý ra nhiều nhất trong trận: mỗi trận thắng +2 điểm, tính 10 trận đầu mỗi năm.',
    'Gặp sự kiện ngộ ý thì nhận, một lần được 10 tới 70 điểm.',
    'Muốn giữ Kiếm ý hay hệ ý thì đừng lần nào cũng Kết liễu: mỗi lần kết liễu Sát ý +3, dễ vượt lên. Chọn Phế tu vi thì không cộng ý nào.',
    'Bốn bậc cần 100, 300, 700, 1.500 điểm.'],
  vi: 'Chỉ ý nhiều điểm nhất có tác dụng. Trước khi lên Nguyên Anh nên chốt ý đúng, vì ra Hoàn Mỹ thì dị anh theo ý đang có.',
  lien: ['nhanh_y', 'binh_khi', 'pham_dot_pha'] },

{ id: 'nhanh_y', nhom: 'Tu luyện', ten: 'Cách chọn nhánh ý cảnh khi lên Nguyên Anh',
  tu: 'Nhánh ý và dị anh; chọn nhánh ý nào; nhánh ý cảnh; dị anh là gì; kiếm anh; tẩy ý; đổi nhánh ý; kiếm ý phá thế; kiếm linh hóa hình; bạo nộ; kim cang bất hoại; cuồng đao; bạt đao; thống ngự; nhân linh hợp kích; đại thành chọn nhánh; hai nhánh nên lấy cái nào; dị tượng nguyên anh',
  kl: 'Ý cảnh là điểm tích theo loại chiêu ngươi hay đánh. Khi ý cảnh đạt bậc Đại thành và đã lên Nguyên Anh thì chọn một trong hai nhánh để nó mạnh thêm. Chọn theo đồ đang mặc, và đọc kỹ phần phải đánh đổi.',
  b: ['Bấm dòng Ý cảnh ở bảng Nhân vật để xem hai nhánh.',
    'Kiếm: đánh toàn chiêu kiếm thì lấy Kiếm ý phá thế; dùng xen chiêu khác hoặc nuôi con thì lấy Kiếm linh hóa hình.',
    'Đao: Cuồng đao trừ hồi máu; Bạt đao mạnh ở nhát đầu. Thể tu: Bạo nộ khóa chiêu pháp bảo; Kim cang bất hoại thiên về đỡ đòn.',
    'Nuôi thú: Thống ngự cho cả đàn, Nhân linh hợp kích khi chủ hay ra chiêu.'],
  vi: 'Chọn rồi không đổi được, trừ khi gặp cơ duyên tẩy ý (hiếm). Sát ý, Từ bi, Ngũ hành ý không có nhánh. Dị anh là phần thưởng khi đột phá lên Nguyên Anh đạt phẩm Hoàn Mỹ (mức chất lượng cao nhất), làm chiêu đúng loại mạnh ×1,15.',
  lien: ['y_canh', 'pham_dot_pha'] },

{ id: 'linh_can', nhom: 'Tu luyện', ten: 'Linh căn là gì, loại nào tốt',
  tu: 'Linh căn; linh căn nào tốt nhất; tạp linh căn có chơi được không; linh căn là gì; thiên linh căn; song linh căn; biến dị linh căn; vô linh căn; phế linh căn; ngũ hành linh căn; đổi linh căn; linh căn kém; linh căn lôi; tăng linh căn; tư chất kém; căn cơ xấu',
  kl: 'Thiên và Biến dị là nhanh nhất (×1,3). Song ×1, Tạp ×0,8, Vô ×0,5. Tạp vẫn chơi tốt, chỉ tu chậm hơn.',
  tt: c => c.dongLinhCan(),
  b: ['Chọn công pháp và pháp khí cùng hệ với linh căn: ô kinh mạch tô theo linh căn, món cùng hệ mạnh ×1,3.',
    'Linh căn yếu thì bù bằng chỗ ngồi, đan tu luyện, tông môn và ngộ tính.',
    'Luyện đan, luyện bảo hợp người có hệ Hỏa. Chế phù, trận pháp hợp khi món cùng hệ linh căn.',
    'Muốn kiếp sau khá hơn: mua Linh căn ở Bến Vong Xuyên trước.'],
  vi: 'Linh căn nhân vào tốc độ tu, tỉ lệ đột phá và phẩm (chất lượng của lần đột phá, có bốn mức Hạ, Trung, Thượng, Hoàn Mỹ). Biến dị ngang Thiên linh căn.',
  lien: ['the_chat', 'tu_vi', 'luan_hoi', 'chon_do'] },

{ id: 'the_chat', nhom: 'Tu luyện', ten: 'Thể chất là gì, loại nào hợp lối chơi nào',
  tu: 'Thể chất; thể chất đặc biệt; có thể chất hiếm; đổi thể chất; thể chất cho gì; thể chất nào mạnh; thể chất là gì; hoang cổ thánh thể; phàm thể; bệnh thể; tử lôi thể; kiếm cốt; phật cốt; thú tâm thể; thể chất hợp nghề; bách thảo thể; đổi thể chất; thể chất của ta; xem thể chất',
  kl: 'Thể chất định hình lưới kinh mạch, vị trí huyệt (ô làm món nằm trên đó mạnh gấp đôi) và cho vài nét riêng. Không có cái nhất, chỉ có cái hợp lối chơi.',
  tt: c => c.dongTheChat(),
  b: ['Thể chất theo hệ (Tử Lôi, Thanh Phong, Nhược Thủy, Trường Sinh, Canh Kim, Hậu Thổ): đánh đúng hệ đó.',
    'Cần máu dày: Hoang Cổ thánh thể, Huyền Vũ thể, Thiết cốt.',
    'Nuôi thú, trùng: Thú Tâm thể. Nuôi thi, hồn: Âm Hồn thể.',
    'Gõ tên thể chất vào ô tìm để đọc đúng dòng game ghi.'],
  vi: 'Số huyệt và chỗ huyệt khác nhau theo thể chất, mà đè lên huyệt là món mạnh gấp đôi. Vì vậy xếp lưới phải theo thể chất.',
  lien: ['linh_can', 'kinh_mach'] },

{ id: 'tho_nguyen', nhom: 'Tu luyện', ten: 'Cách tăng thọ khi sắp hết tuổi',
  tu: 'Sắp hết thọ, tăng thọ; sắp hết thọ; tăng tuổi thọ; thọ nguyên là gì; hết thọ thì sao; già quá rồi; sắp chết già; kéo dài tuổi thọ; đan thọ; diên niên; còn mấy năm sống; tăng thọ bằng cách nào; tọa hóa; sống lâu hơn; hết tuổi; cạn thọ',
  kl: 'Lên cảnh giới là cách tăng thọ lớn nhất. Đan và quả diên niên chỉ thêm vài năm, dùng lặp thì yếu đi.',
  tt: c => c.dongTho(),
  b: ['Còn vài năm cuối: cứ thử đột phá. Chỉ cần qua thì thiêu đốt thọ nguyên nấc 2 và hạ mức Cầu phẩm (chịu ra chất lượng thấp hơn) để lấy tỉ lệ.',
    'Vào tiệm hoặc quán trà, tab Dò hỏi, bấm mục hỏi thứ tăng thọ. Game sẽ ghim nơi có.',
    'Tránh việc đốt thọ: huyết độn, thiêu đốt, luyện hóa dị hỏa phẩm cao mà thua.',
    'Bớt bế quan khi lịch luyện cạn, vì ngồi nửa tốc độ là phí thọ.'],
  vi: 'Hết thọ là hết kiếp và đổi ra điểm luân hồi. Kiếp sau mua mục Thọ để có thêm phần trăm thọ gốc.',
  lien: ['canh_gioi', 'dot_pha', 'luan_hoi', 'tim_do'] },

{ id: 'linh_khi', nhom: 'Tu luyện', ten: 'Linh khí là gì, cách chọn chỗ tu luyện',
  tu: 'Linh khí, chọn chỗ tu; ngồi ở đâu tu nhanh; linh khí loãng; chỗ tu tốt; linh khí là gì; linh khí dồi dào; linh mạch ở đâu; tìm linh mạch; nơi tu luyện tốt nhất; tăng linh khí; tụ linh trận; cấp nền; linh địa; chỗ bế quan tốt; mật độ linh khí',
  kl: 'Tu ở nơi linh khí dày: tông môn, kinh đô, linh mạch, động phủ có Tụ linh trận.',
  tt: c => c.dongLinhKhi(),
  b: ['Bản đồ (M), tab Lớp, bật Linh khí để thấy vùng đậm nhạt.',
    'Ngồi trong tông môn của mình: bậc càng cao tu càng nhanh, tới ×1,5 ở Trưởng lão.',
    'Có động phủ thì đặt trận bàn Tụ linh ở trận nhãn.',
    'Ở hoang dã linh khí bị chặn ở mức Trung bình, trừ khi bày trận.'],
  vi: 'Game lấy cấp nền của nơi đó trừ cảnh giới của ngươi. Vì vậy chỗ từng dày sẽ thành loãng khi ngươi lên cao: Rất loãng ×0,7, Loãng ×0,85, Trung bình ×1, Dồi dào ×1,25.',
  lien: ['be_quan', 'dong_phu', 'vao_tong'] },

{ id: 'be_quan', nhom: 'Tu luyện', ten: 'Cách bế quan cho hiệu quả',
  tu: 'Bế quan cho hiệu quả; bế quan bao nhiêu năm; bế quan là gì; đan tu luyện dùng thế nào; tụ khí đan; bế quan bị quấy; bế quan ở đâu; khi nào nên bế quan; nút bế quan; uống đan khi bế quan; yêu đan dùng làm gì; bế quan bị ngắt; ngồi bao lâu; bế quan hiệu quả; nhập định; đang bế quan bị đánh',
  kl: 'Ngồi vừa hết lịch luyện thì đứng dậy. Uống đan tu luyện, ngồi trong tông hoặc động phủ để khỏi bị quấy.',
  tt: c => c.dongBeQuan(),
  b: ['Bấm Bế quan (B). Chọn số năm không vượt số năm lịch luyện còn đủ.',
    'Tích tối đa [[cultivation.SO_DAN_BE_QUAN|n|2]] loại đan ở khung đan. Đan tu luyện và yêu đan chỉ có tác dụng lúc bế quan.',
    'Sắp chạm bình cảnh thì tích đan phá ải ở khung Phá bình cảnh, tới ải tự dùng.',
    'Ngồi ngoài hoang dễ bị quấy: bày trận, hoặc về tông.'],
  vi: 'Hết lịch luyện thì bế quan chỉ còn nửa tốc độ, ngồi tiếp là đốt thọ. Uống lặp một loại đan thì yếu dần, đổi loại sẽ thấm như mới.',
  lien: ['lich_luyen', 'linh_khi', 'tu_vi_day', 'tran_phap'] },

{ id: 'lich_luyen', nhom: 'Tu luyện', ten: 'Lịch luyện là gì, cách hồi khi cạn',
  tu: 'Lịch luyện cạn, ngưng trệ; lịch luyện là gì; lịch luyện hết; tăng lịch luyện; ngưng trệ là gì; bế quan chỉ còn nửa tốc độ; hồi lịch luyện; lịch luyện tối đa; cạn lịch luyện; bị ngưng trệ; tốc độ tu giảm một nửa',
  kl: 'Lịch luyện là vốn để bế quan. Cạn thì ra ngoài đánh trận, đi xa cho đầy lại.',
  tt: c => c.dongLichLuyen(),
  b: ['Thắng trận thường +[[cultivation.LICH_LUYEN_TRAN.thuong|n|2]], tinh anh +[[cultivation.LICH_LUYEN_TRAN.tinh_anh|n|6]], boss +[[cultivation.LICH_LUYEN_TRAN.boss|n|10]], thua +[[cultivation.LICH_LUYEN_TRAN.thua|n|1]]. Đi xa cũng được một ít.',
    'Đầy thì về ngồi ngay, vì có trần: Luyện Khí 20, Trúc Cơ 25, Kết Đan 30, Nguyên Anh 35, Hóa Thần 40.',
    'Muốn nhanh thì tìm tinh anh và boss vừa sức.'],
  vi: 'Cảnh giới càng cao, mỗi trận cho càng ít lịch luyện. Hết lịch luyện thì bế quan chỉ còn [[cultivation.HE_SO_NGUNG_TRE_BE_QUAN|%|50%]].',
  lien: ['be_quan', 'tu_vi', 'chien_dau'] },

{ id: 'di_hoa', nhom: 'Tu luyện', ten: 'Dị hỏa là gì, cách dùng và giải hỏa độc',
  tu: 'Dị hỏa và hỏa độc; hỏa độc trong người; giải hỏa độc; hỏa độc cao; nhặt được dị hỏa thì làm gì; dị hỏa là gì; luyện hóa dị hỏa; hỏa độc; hỏa độc trừ đột phá; giảm hỏa độc; thôn phệ lửa; dưỡng hỏa; dị hỏa ở đâu; kiếm dị hỏa; đổi dị hỏa; hỏa linh; dung hỏa; dị hỏa không có tác dụng trong trận; lửa lên bậc; huyền băng diễm; băng phách đan; hàn tủy đan; địa tâm hỏa; ngọn lửa; nuốt lửa',
  kl: 'Chỉ đeo thì dị hỏa giúp luyện chế. Phải luyện hóa (đánh thắng hỏa linh) thì chiêu cùng hệ mới mạnh lên.',
  tt: c => c.dongDiHoa(),
  b: ['Chọn lửa cùng hệ chiêu chính. Lửa khắc linh căn chỉ còn nửa tác dụng.',
    'Bấm ô Dị hỏa ở hàng Trang bị, chọn lửa, bấm Luyện hóa. Nên ở cảnh giới cao hơn mức hợp với phẩm (bậc quý) của lửa một bậc, đứng nơi cùng hệ lửa và uống đan khắc hệ.',
    'Nuôi bậc: bấm Dưỡng hỏa, đốt nguyên liệu cùng hệ. Đánh trận không làm lửa lên bậc.',
    'Có ngọn thứ hai: Thôn phệ. Đừng làm trong vài năm trước đột phá, vì thành cũng tích [[fire.FIRE_TOXIN_DEVOUR_WIN|n|15]] hỏa độc.',
    'Hỏa độc: bế quan ở nơi hệ Băng, Thủy, hoặc uống Băng Phách Đan, Hàn Tủy Đan.'],
  vi: 'Mỗi điểm hỏa độc trừ 1% đột phá, tự tan [[fire.FIRE_TOXIN_DECAY|n|0,3]] điểm mỗi năm, từ Nguyên Anh còn chậm hơn. Tiệm không bán dị hỏa; tìm ở sự kiện ngoài hoang hoặc dò hỏi đúng tên.',
  lien: ['dot_pha', 'luyen_dan', 'luyen_bao'] },

{ id: 'ban_menh', nhom: 'Tu luyện', ten: 'Bản mệnh pháp bảo là gì, cách nuôi',
  tu: 'Bản mệnh pháp bảo; vũ khí ruột; vũ khí gắn với mình; nuôi vũ khí lớn theo mình; pháp bảo nuôi; bản mệnh pháp bảo; luyện bản mệnh; tế luyện bản mệnh; khắc văn bản mệnh; văn bản mệnh; tâm huyết bản mệnh; nuốt pháp khí; huyết luyện; kim chung; hộ thể văn; chọn món làm bản mệnh; bản mệnh bị hỏng; bản mệnh lên tầng; đổi bản mệnh; bản mệnh là gì',
  kl: 'Từ Trúc Cơ, chọn một pháp khí tế luyện thành bản mệnh. Nó lớn theo ngươi, không chiếm ô kinh mạch.',
  tt: c => c.dongBanMenh(),
  b: ['Chọn món có phẩm (bậc quý) từ Hoàng tới Tiên, hệ trùng hệ đầu của linh căn (+[[natal.NATAL_AFFINITY_BONUS|%|10%]]), có văn bẩm sinh đúng lối đánh.',
    'Nuôi tâm huyết: thắng trận (tối đa [[natal.NATAL_EXP_WIN_YEAR_CAP|n|6]] mỗi năm), bế quan, đột phá +[[natal.NATAL_EXP_BREAKTHROUGH|n|10]]. Các mốc: 30, 90, 200.',
    'Khắc văn: văn mới chỉ ngộ khi cho bản mệnh nuốt pháp khí, tối đa [[natal.NATAL_DEVOUR_PER_YEAR|n|5]] món mỗi năm.',
    'Vừa đánh vừa cần đỡ: món công khắc Kim Chung và Hộ Thể.'],
  vi: 'Bản mệnh nhân sức ×1,5 tới ×1,8 theo tâm huyết, nên thường là món mạnh nhất người ngươi. Pháp khí thừa đừng bán hết, để dành cho nó nuốt.',
  lien: ['kinh_mach', 'chon_do', 'nang_cap'] },

{ id: 'chi_so', nhom: 'Tu luyện', ten: 'Các chỉ số nhân vật dùng để làm gì',
  tu: 'Các chỉ số để làm gì; ngộ tính để làm gì; tăng căn cốt; khí vận có tác dụng gì; thần thức để làm gì; thân pháp; đạo tâm; chỉ số nào quan trọng; tăng ngộ tính; tăng thần thức; tăng khí vận; căn cốt là gì; cộng chỉ số; chỉ số nhân vật; tăng chỉ số vĩnh viễn; đạo tâm dùng làm gì; may mắn; phúc phận',
  kl: 'Căn cốt cho máu, ngộ tính cho tốc độ tu, thần thức cho khống chế và nuôi con, thân pháp cho tốc, khí vận cho đồ rơi, đạo tâm cho đột phá.',
  tt: c => c.dongChiSo(),
  b: ['Căn cốt: khí huyết và hồi máu. Đan, thể tu cần.',
    'Ngộ tính: tu nhanh, lĩnh ngộ món nhanh, dễ ngộ đạo.',
    'Thần thức: khống chế dính hơn, đeo được nhiều con ngự linh, nhìn ra hàng giả. Đan sư cần.',
    'Thân pháp: ra đòn trước, đi đường nhanh. Khí vận: thêm lượt rơi đồ, hái thuốc, chợ có món quý.',
    'Đạo tâm: thêm tỉ lệ đột phá, tâm ma tích chậm.',
    'Tăng bằng: đồ trên kinh mạch, sự kiện ở miếu, trà lâu, thỉnh giáo, đan tăng chỉ số.'],
  vi: 'Chỉ số càng cao càng ít lời thêm: 100 điểm tính như 69, 200 điểm như 110. Mỗi đại cảnh giới chỉ nhận được một lượng phúc phận nhất định từ miếu, trà lâu.',
  lien: ['kinh_mach', 'su_kien', 'tu_vi'] },
);
// Kho kiến thức: kinh mạch, đồ, chiến đấu.
KT.push(
{ id: 'kinh_mach', nhom: 'Kinh mạch và đồ', ten: 'Cách xếp công pháp, pháp khí vào kinh mạch',
  tu: 'Xếp kinh mạch cho chạy và cho mạnh; ô vàng ô xanh; màu ô trong bảng kinh mạch; ô màu khác nhau; gắn công pháp không có tác dụng; xếp kinh mạch sao cho mạnh; kinh mạch là gì; huyệt trên lưới để làm gì; món bị xám không chạy; đứt mạch; món đồ không chạy; đan điền ở đâu; xoay món; màu ô kinh mạch; tương sinh tương khắc trên lưới; điểm nghịch; lắp công pháp; lắp pháp khí; đặt đồ vào lưới; món mới đặt yếu; thuần thục; đổi hệ ô; tẩy tủy đan; kinh lộ; trang bị đồ; mặc đồ không ăn; chấm vàng trên lưới; mang đồ vào mà không lên sức',
  kl: 'Đặt món sát cạnh ô đan điền (ô 丹), hoặc sát cạnh một công pháp đang chạy. "Chạy" nghĩa là món có tác dụng; món hiện sọc xám là không chạy, coi như chưa lắp.',
  tt: c => c.dongKinhMach(),
  b: ['Bấm K mở bảng Nhân vật, vào tab Kinh mạch · Túi đồ. Kéo món vào ô sát ô 丹. Chỉ chạm góc thì không tính.',
    'Công pháp đang chạy làm món nằm cạnh nó cũng chạy. Pháp khí và bảo vật thì không, nên đặt chúng ở ngoài rìa.',
    'Đè món mạnh nhất lên huyệt (ô có chấm vàng): sức món gấp đôi. Không cách nào khác tăng nhiều bằng.',
    'Đặt món cùng hệ lên ô cùng màu ×1,3, ô xám ×1,08, ô khác hệ ×0,85.',
    'Xếp món hệ sinh ra nó ở cạnh: mỗi món +[[cultivation.SINH_KHAC_SINH_BONUS|%|15%]]. Dời món khắc ra xa.',
    'Giữ món lâu: mới đặt chỉ được một nửa sức, đủ năm mới đủ sức.'],
  vi: 'Các hệ số nhân với nhau, nên cùng một món đặt đúng chỗ có thể mạnh gấp ba. Hai món khắc nhau nằm kề sinh điểm nghịch, trừ đột phá và dễ bị phản phệ trong trận.',
  lien: ['o_tac', 'chon_do', 'khac_he', 'vg_kinh_mach'] },

{ id: 'o_tac', nhom: 'Kinh mạch và đồ', ten: 'Cách mở ô kinh mạch bị tắc, bị tổn',
  tu: 'Ô kinh mạch bị tắc, bị tổn; ô bị khóa; ô khóa; mở khóa ô; mấy ô bị khóa; ô có dấu x; ô kinh mạch tắc; ô bị tổn; thông mạch đan; tục mạch cao; mở ô kinh mạch; ô gạch đỏ; ô có tia sét; lượt mở ô; quán mạch đan; thiên mạch đan; tái mạch cao; ngọc tủy cao; mở thêm ô; chữa kinh mạch; ô không đặt được; khai mạch; nút thông',
  kl: 'Dấu ✕ là ô tắc, uống Thông Mạch Đan. Gạch đỏ có tia sét là ô tổn, bôi Tục Mạch Cao trước rồi mới thông.',
  tt: c => c.dongLuotMo(),
  b: ['Mỗi tầng nhỏ mới lên được một lượt mở ô, ô nào cũng mở được. Bấm nút Thông rồi bấm ô viền sáng nằm cạnh ô đã thông.',
    'Ô thuộc cảnh giới cao cần thuốc cao: Thông Mạch Đan, rồi Quán Mạch Đan, rồi Thiên Mạch Đan. Cao chữa: Tục Mạch, Tái Mạch, Ngọc Tủy.',
    'Tìm thuốc: đặt hàng ở tiệm, đổi ở bảo khố tông, đấu giá, hoặc tự luyện.'],
  vi: 'Hồi Xuân Đan chữa thương thế chứ không chữa ô. Vừa lên đại cảnh giới mà thấy nhiều dấu ✕ là bình thường, không phải bị thương.',
  lien: ['kinh_mach', 'dot_pha_hong', 'tim_do'] },

{ id: 'chon_do', nhom: 'Kinh mạch và đồ', ten: 'Cách chọn công pháp, pháp khí hợp với mình',
  tu: 'Chọn công pháp, pháp khí, phẩm nào hợp; nên mặc đồ phẩm gì; đồ hoàng phẩm còn dùng được không; chọn công pháp; công pháp nào tốt; pháp khí nào mạnh; phẩm hợp cảnh giới; đồ cũ yếu; huyền phẩm địa phẩm thiên phẩm; phàm hoàng huyền địa thiên tiên thần; thay đồ khi nào; tâm pháp đấu pháp khác nhau; build đồ; đồ nào hợp với ta; công pháp hệ lôi; bộ đồ mạnh; phẩm cấp đồ; đồ nghịch thiên; món nào nên giữ; gợi ý build',
  kl: 'Lấy món cùng hệ linh căn và có phẩm hợp cảnh giới. Phẩm là bậc quý của món, từ thấp lên cao: Phàm, Hoàng, Huyền, Địa, Thiên, Tiên, Thần. Luyện Khí hợp Huyền phẩm, Trúc Cơ hợp Địa, Kết Đan hợp Thiên, Nguyên Anh hợp Tiên, Hóa Thần hợp Thần.',
  b: ['Một tâm pháp sinh linh lực, một món gây trạng thái, một món ăn trạng thái đó, một món đỡ hoặc hồi.',
    'Đồ thấp hơn cảnh giới: chiêu bị chặn sức, nhưng chỉ số bị động và linh lực vẫn đủ. Đồ cũ hơn 2 cảnh giới thì hiệu ứng còn nửa tỉ lệ.',
    'Xem mũi tên trên món: đỏ là hạng Hạ, xanh là hạng Thượng.',
    'Gom 2 tới 3 món cùng bộ để có thưởng bộ. Bản mệnh cũng tính là một món.',
    'Nhiều Pháp lực quá thì bị nén: rê chuột dòng Pháp lực, nếu báo vượt sức chứa thì đổi sang tâm pháp cho linh lực.'],
  vi: 'Tâm pháp cho linh lực và chỉ số, đấu pháp và pháp khí cho chiêu, bảo vật cho chỉ số. Thiếu tâm pháp thì đánh vài lượt là cạn linh lực.',
  lien: ['kinh_mach', 'binh_khi', 'phai_tu', 'hang_do'] },

{ id: 'thuong_the', nhom: 'Chiến đấu', ten: 'Cách chữa thương, khi nào thì chết',
  tu: 'Bị thương, chữa thương, khi nào chết; máu tụt; hồi máu kiểu gì; còn ít máu; máu không đầy; bơm máu; bị thương chữa sao; chữa thương; thương thế; trọng thương có chết không; thương nặng; hồi xuân đan; dưỡng thương; bị thương không lành; khi nào chết; thua trận có chết không; sắp chết; chữa lành vết thương; nút chữa; hồi máu ngoài trận; đang thương mà đánh tiếp; bị đánh trọng thương; chết thì sao; mất máu',
  kl: 'Bấm Chữa (H) trước khi đi tiếp. Đang thương nặng trở lên mà thua thêm một trận là chết.',
  tt: c => c.dongThuong(),
  b: ['Uống Hồi Xuân Đan (giá gốc 20): chữa một bậc. Luôn mang vài viên; cảnh giới cao thì dùng đan có phẩm (bậc quý) cao hơn.',
    'Vào Y quán, hoặc nghỉ cho tự lành: nhẹ 6 tháng, nặng một năm rưỡi, trọng thương ba năm rưỡi.',
    'Đừng đánh kẻ hơn mình từ hai đại cảnh giới: thua là chết dù đang lành.'],
  vi: 'Mỗi bậc thương làm mất 20% khí huyết lúc vào trận, tu chậm 15%, đột phá trừ 10%. Thắng mà khí huyết từng tụt dưới 60% cũng bị thương nhẹ.',
  lien: ['bo_chay', 'dot_pha_hong', 'luyen_dan'] },

{ id: 'linh_luc', nhom: 'Chiến đấu', ten: 'Vì sao hết linh lực giữa trận',
  tu: 'Hết linh lực giữa trận; hết linh lực; đánh vài lượt là cạn linh lực; cạn mana; hết mana; tăng linh lực; hồi linh lực; không đủ linh lực ra chiêu; linh lực là gì; linh lực mỗi lượt; đan hồi linh lực; hết nội lực; chiêu mờ không bấm được; tăng linh lực tối đa; tụt linh lực',
  kl: 'Thiếu tâm pháp sinh linh lực. Lắp thêm một tâm pháp chạm đan điền, đè lên huyệt (ô có chấm vàng) nếu được.',
  tt: c => c.dongLinhLuc(),
  b: ['So linh lực hồi mỗi lượt với giá chiêu: hồi 3 mà tiêu 6 thì cạn là đúng.',
    'Kiểm lưới: tâm pháp bị sọc xám là đứt mạch, không cho linh lực.',
    'Bớt một chiêu đắt, thay bằng chiêu rẻ. Xen Quyền cước (Q), không tốn linh lực.',
    'Mang đan hồi linh lực cho trận boss. Uống dồn trong một trận thì viên sau yếu dần.'],
  vi: 'Chỉ tâm pháp, và bảo vật có tụ linh, mới sinh linh lực. Pháp khí và đấu pháp chỉ tiêu. Linh lực mỗi lượt còn quyết định chứa được bao nhiêu Pháp lực.',
  lien: ['kinh_mach', 'chon_do', 'chien_dau', 'vg_tu_linh'] },

{ id: 'chien_dau', nhom: 'Chiến đấu', ten: 'Vì sao đánh không đau, cách đánh mạnh hơn',
  tu: 'Đánh yếu, đánh không đau; chém không mất máu; chém nó có mấy máu; gây ít sát thương; đánh như gãi ngứa; đánh ra ít máu; đánh yếu quá; đánh không đau; tăng sức mạnh; tăng sát thương; cách đánh nhau; chiến đấu thế nào; đánh hoài không chết; sao thua hoài; mạnh lên bằng cách nào; tăng chiến lực; sát thương thấp; uy áp; pháp lực; đánh kẻ cao hơn cảnh giới; vượt cấp; thua trận hoài; hộ thể; yếu hơn địch; tăng lực chiến; so sức trước trận; dự kiến',
  kl: 'Thường do món đặt sai ô, món quá cũ, hoặc đánh kẻ cao cảnh giới. Xem lại lưới trước khi mua đồ mới.',
  b: ['Món chính phải chạy (nối được về đan điền nên có tác dụng), đè lên huyệt (ô có chấm vàng) và cùng màu ô. Riêng huyệt đã làm nó mạnh gấp đôi.',
    'Thay những món có phẩm (bậc quý) thấp hơn mức hợp với cảnh giới. Đừng dồn mỗi Pháp lực, phần vượt sức chứa chỉ tính một phần ba.',
    'Đánh chiêu khắc hệ địch. Gắn Phá giáp trước, đánh mạnh sau.',
    'Nuôi bản mệnh, luyện hóa một ngọn dị hỏa cùng hệ, đeo một con linh thú.',
    'Trước trận đọc bảng Dự kiến. Ghi khó thắng thì bấm Bỏ chạy lúc chưa giao chiến.'],
  vi: 'Trong trận không có chí mạng hay né ngẫu nhiên; cùng chiêu cùng địch thì cùng con số. Nhật ký trận ghi kèm phép tính, đọc là biết hệ số nào kéo xuống. Từ Nguyên Anh, uy áp phạt nặng bên thấp cảnh giới.',
  lien: ['kinh_mach', 'chon_do', 'khac_he', 'danh_boss', 'linh_luc'] },

{ id: 'khac_he', nhom: 'Chiến đấu', ten: 'Ngũ hành là gì, hệ nào khắc hệ nào',
  tu: 'Ngũ hành: hệ nào khắc hệ nào; hệ nào khắc hệ nào; hỏa khắc gì; ngũ hành tương khắc; ngũ hành tương sinh; bảng khắc hệ; khắc hệ là gì; kim khắc mộc; thủy khắc hỏa; lôi khắc gì; băng khắc gì; hệ của địch; bị khắc hệ; vô sắc; mộc sinh hỏa; sinh khắc; khắc chế thuộc tính; phong khắc gì; ám khắc gì',
  kl: 'Kim khắc Mộc, Mộc khắc Thổ, Thổ khắc Thủy, Thủy khắc Hỏa, Hỏa khắc Kim.',
  b: ['Tương sinh: Kim sinh Thủy, Thủy sinh Mộc, Mộc sinh Hỏa, Hỏa sinh Thổ, Thổ sinh Kim.',
    'Lôi và Phong cùng nhóm Mộc. Băng và Ám cùng nhóm Thủy.',
    'Chiêu khắc hệ địch thì đau hơn, bị hệ địch khắc lại thì yếu đi. Hệ của địch ghi trên thẻ.',
    'Vô sắc không khắc ai và không bị ai khắc, uy ×[[cultivation.VO_SAC_UY_HE_SO|n|1,28]] (trừ món thể tu, ma tu).'],
  vi: 'Trên lưới kinh mạch cũng theo vòng này: đặt món hệ sinh cạnh món được sinh. Địch nhiều linh căn thì tính gộp từng hệ.',
  lien: ['kinh_mach', 'chien_dau', 'linh_can'] },

{ id: 'hieu_ung', nhom: 'Chiến đấu', ten: 'Các hiệu ứng trong trận là gì, cách chống khống chế',
  tu: 'Hiệu ứng, khống chế, thuẫn, hộ thể; hộ thể là gì; bị khống chế hoài; đóng băng địch thế nào; hàn khí; thuẫn là gì; hộ thuẫn; tịnh hóa; phá giáp; xuất huyết; trúng độc; thiêu đốt; tuyệt hồi; lôi ấn; tàn ảnh; tụ thế; chậm chiêu; kháng khống chế; bị trói; hiệu ứng không dính; bị mất lượt; giải độc; ấn; choáng; dẫn bạo; hiệu ứng xấu',
  kl: 'Khống chế dính theo thần thức và chênh cảnh giới. Bị trói hoài thì mang món kháng, chiêu Tịnh hóa, hoặc con đỡ đòn.',
  b: ['Đóng băng: gắn Hàn khí tới tầng thứ 3. Boss không đóng băng được.',
    'Phá giáp làm địch chịu đau hơn; Tuyệt hồi cắt hồi máu; Phá thuẫn cho địch thuẫn dày.',
    'Hộ thể giảm sát thương trực tiếp, tối đa gần 60%. Hộ thuẫn là lớp máu tạm, tan sau một hai lượt.',
    'Trong trận không có đan giải độc: muốn gỡ độc phải có chiêu Tịnh hóa.',
    'Gõ tên một hiệu ứng vào ô tìm để đọc giải nghĩa của game.'],
  vi: 'Địch hơn một đại cảnh giới thì tỉ lệ dính còn một nửa, hơn ba thì miễn hẳn. Với boss, khống chế chỉ mất nhiều nhất một lượt.',
  lien: ['chien_dau', 'danh_boss', 'chi_so'] },

{ id: 'danh_boss', nhom: 'Chiến đấu', ten: 'Cách đánh boss và trùm',
  tu: 'Đánh boss, trùm; đánh mãi không qua con boss; boss khó quá; trùm canh dị bảo; cách đánh boss; boss dùng chiêu gì; tên hiệu boss; mang gì đánh boss; thua boss; boss hồi máu; boss thuẫn dày; đánh trùm; boss khống chế; dị bảo ở đâu; trận nhãn của boss; tinh anh; con trùm cuối; không hạ nổi đầu lĩnh',
  kl: 'Đọc tên hiệu để biết lối đánh của nó, mang món khắc lại, chữa hết thương, có đan máu và đan linh lực.',
  b: ['Dồn một đòn nặng (Nhất Kích, Phá Thiên, Đoạn Nhạc…): luôn có thuẫn, giữ chiêu trói cho lượt đó.',
    'Khống chế (Tỏa Hồn, Định Phong, Tù Long…): kháng khống chế, có con đánh đỡ.',
    'Thủ vững (Bất Động, Thiết Bích, Bàn Thạch…): Phá thuẫn, Phá giáp, đập trận nhãn.',
    'Hồi máu (Trường Sinh, Bất Diệt…): Tuyệt hồi và dồn sát thương nhanh. Độc, đốt (Thực Cốt, Hủ Tâm…): Tịnh hóa.',
    'Vài lượt mà không phá nổi thuẫn, hoặc nó hồi nhanh hơn mình đánh: lui sớm.'],
  vi: 'Trùm nặng hơn boss: đi 4 bước mỗi lượt, luôn bày trận, đủ bản mệnh, dị hỏa. Mỗi trùm canh dị bảo chỉ có một lượt rồi đóng 120 năm, chưa đủ sức thì đừng ghé.',
  lien: ['hieu_ung', 'bo_chay', 'chien_dau'] },

{ id: 'bo_chay', nhom: 'Chiến đấu', ten: 'Cách bỏ chạy khỏi trận đánh',
  tu: 'Bỏ chạy, thoát thân; chạy trốn khỏi trận; sao không bỏ chạy được; bỏ chạy; thoát thân; huyết độn; phù độn thổ; bị truy đuổi; chạy khỏi boss; ném đồ bỏ chạy; rút lui; đang đánh muốn chạy; bị đuổi giết; trốn thoát; đánh không lại muốn chuồn',
  kl: 'Rẻ nhất là lui ở lời kể, trước khi giao chiến. Vào trận rồi thì dùng phù độn, ném đồ, hoặc huyết độn đốt thọ.',
  b: ['Xem Dự kiến, thấy khó thắng thì bấm Bỏ chạy ngay ở bảng đó.',
    'Mang sẵn phù độn thổ khi đi xa. Có boss trên sân thì phù này vô dụng.',
    'Yêu thú, quỷ, thi không tham đồ: chỉ huyết độn được.',
    'Khí huyết dưới 30% thì giá thoát gấp đôi, dưới 10% gấp ba: muốn chạy thì chạy sớm.'],
  vi: 'Địch hơn từ ba đại cảnh giới thì không cách nào thoát. Giao chiến rồi mới huyết độn thì mang thêm một bậc thương.',
  lien: ['danh_boss', 'thuong_the', 'che_phu'] },

{ id: 'binh_khi', nhom: 'Chiến đấu', ten: 'Kiếm, đao, trọng binh, ám khí khác nhau thế nào',
  tu: 'Kiếm, đao, trọng binh, ám khí khác nhau; kiếm với đao cái nào hơn; ám khí chơi sao; kiếm tu; đao tu; trọng binh; chùy; kiếm thế; đao bá; trọng chấn; tẩm độc; nên dùng vũ khí gì; vũ khí nào mạnh; thương côn; cung; châm; kiếm khí; thể tu quyền cước; chơi kiếm; luyện thể; loại binh khí',
  kl: 'Kiếm đánh nhiều chiêu ra kiếm khí; đao càng mất máu càng đau; trọng binh phá thuẫn; ám khí dễ dính hiệu ứng.',
  b: ['Kiếm: mỗi chiêu +1 Kiếm thế, đủ 4 tự bồi một nhát. Mang nhiều thanh khác nhau, thủ món gỡ khống chế.',
    'Đao: còn 30% máu thì +30% uy. Hợp thể tu, cần gan.',
    'Trọng binh (chùy, côn, thương, kích): Phá thuẫn ×1,5. Gắn Phá giáp trước rồi nện.',
    'Ám khí (châm, tiêu, cung): tỉ lệ hiệu ứng ×1,3, đi với độc, Hàn khí, khống chế.'],
  vi: 'Nét binh khí đi theo loại, hệ gì cũng áp. Ấn, chung, đỉnh, phiên, hồ lô không phải binh khí nên không có nét này.',
  lien: ['y_canh', 'phai_tu', 'chon_do'] },

{ id: 'phai_tu', nhom: 'Chiến đấu', ten: 'Các lối tu Nho, Huyết, Phù, Trận, Hợp hoan khác nhau thế nào',
  tu: 'Các phái: Nho, Huyết, Phù, Trận, Hợp hoan; nho tu chơi thế nào; huyết tu; phù tu; trận tu; hợp hoan; độc tu; phái nào mạnh; nên theo phái nào; bộ món; set đồ; giới ngôn; chính khí; huyết nguyên; tế huyết; ném phù; nhạc tu; thích khách; phật tu; lối chơi nào mạnh; đổi phái; theo môn phái nào hợp; thi tu; quỷ tu; ma tu đánh thế nào; bộ món phù tu',
  kl: 'Chọn phái theo tông vào được và hệ linh căn. Huyết tu mạnh đánh đơn, Nho tu khắc tà, Phù tu dồn đòn, Trận tu đánh dài.',
  b: ['Nho tu: đặt luật lên địch (Cấm hồi, Cấm thuẫn, Cấm tà). Khai Mông Thư là món nhập môn. Sống tử tế thì Chính khí mạnh.',
    'Huyết tu: chồng 3 tầng xuất huyết rồi cho nổ, hút máu thành huyết nguyên. Phải thành tà tu.',
    'Phù tu: gắn ấn phù rồi ném phù công. Mỗi lượt tối đa 10 tờ, tính chung với đan. Hợp người học chế phù.',
    'Trận tu: bày trận trước, đánh sau, giữ trận nhãn. Hợp người học trận pháp.',
    'Hợp hoan: song tu nhanh gấp đôi, nhưng đó là tu vi mượn; muốn bỏ thì bỏ ngay sau khi đột phá.'],
  vi: 'Gom 2 món cùng bộ là có thưởng, 3 món thì mạnh hẳn. Đồ phái lấy dễ nhất ở bảo khố và Tàng Kinh Các của tông đúng phái.',
  lien: ['vao_tong', 'ta_tu', 'che_phu', 'tran_phap', 'binh_khi'] },
);
// Kho kiến thức: kinh tế, tông môn, bí cảnh, ngự linh, quan hệ, luân hồi.
KT.push(
{ id: 'linh_thach', nhom: 'Kiếm sống', ten: 'Cách kiếm linh thạch (tiền trong game)',
  tu: 'Kiếm linh thạch; không kiếm được linh thạch; hết tiền; kiếm linh thạch ở đâu; kiếm tiền nhanh; nghèo quá; cày tiền; làm giàu; thiếu linh thạch; không đủ tiền mua đan; làm thuê; treo thưởng; farm linh thạch; đánh con gì ra tiền; cách làm giàu; tiền đâu ra; buôn bán kiếm lời; đặc sản; cháy túi; rỗng túi',
  kl: 'Yếu thì làm thuê và treo thưởng. Khá hơn thì săn tinh anh, boss vừa sức và bán đồ đúng chỗ. Có nghề thì bán đan, phù.',
  tt: c => c.dongTien(),
  b: ['Phàm Nhân, Luyện Khí: Làm thuê ở thôn, trấn, nửa năm 18 tới 28 linh thạch.',
    'Bảng treo thưởng ở thôn, trấn, thành: mỗi năm đổi việc. Nhận rồi bỏ là mất danh vọng.',
    'Săn: giá trị đồ rơi mỗi trận tăng gần ba lần theo mỗi cảnh giới; tinh anh gấp hơn hai lần quái thường, boss gấp sáu.',
    'Buôn đặc sản: mua ở nước gốc 60% giá, bán nước khác 120%, bên kia biển 150%. Mỗi nơi chỉ mua 6 món một loại.',
    'Chế phù hoặc luyện đan: tới tay nghề Trung, Thượng thì bán đều lời. Trận bàn, pháp khí lúc đầu chỉ hòa vốn.',
    'Trong tông: bổng lộc hằng năm, nhớ ghé nhận.'],
  vi: 'Bán dồn một loại trong một nước thì giá tụt rất nhanh. Chia hàng ra nhiều loại, nhiều nước.',
  lien: ['ban_do', 'chon_nghe', 'len_bac_tong', 'nghe_phu'] },

{ id: 'ban_do', nhom: 'Kiếm sống', ten: 'Cách bán đồ được giá',
  tu: 'Bán đồ được giá; bán đồ sao cho lời; bán được giá cao; bán ở đâu lời; bán hớ; bán lỗ; bán đồ ở đâu được giá; tiệm không thu đồ nữa; bán pháp khí ở đâu; bán đan; bị ép giá; giá thu tụt; tiệm hết tiền; ký gửi đấu giá; bán lại đồ; bán nhầm đồ; mua lại đồ đã bán; bán đồ hiếm; thanh lý đồ; bán nhanh; đồ thừa làm gì; bán rẻ quá; đồ dư trong túi',
  kl: 'Đồ vặt bán ở tiệm đúng nghề (60%). Đồ khá, đồ quý đem đấu giá.',
  b: ['Đan bán y quán, đan phường; pháp khí bán lò rèn. Tiệm trái nghề chỉ trả 45%.',
    'Đấu giá hành ở thành, Đấu giá lâu ở kinh đô: 50 tới 85%, gặp khách giàu trên 100%. Hội lấy [[economy.AUCTION_FEE.house|%|15%]].',
    'Đồ thừa cảnh giới cao: đổi ở quỷ thị, tính 70%.',
    'Tiệm báo không thu: hoặc hết vốn, hoặc nước đó đã ngập loại hàng này. Sang nước khác, hoặc chờ hai năm.',
    'Bán nhầm thì mua lại được trong một năm, tiệm giữ 4 món gần nhất.'],
  vi: 'Vốn tiệm có hạn: thôn 200, trấn 1.000, thành 6.000, kinh đô 20.000 linh thạch. Đồ đắt phải đem lên nơi lớn. Món có phẩm (bậc quý) càng cao thì bán vài món là giá tụt.',
  lien: ['linh_thach', 'quy_thi', 'hang_do'] },

{ id: 'tim_do', nhom: 'Kiếm sống', ten: 'Cách tìm mua một món đang cần',
  tu: 'Tìm món mình cần: dò hỏi, đặt hàng, đấu giá; lùng khắp chợ không có; tìm hoài không thấy bán; không chỗ nào bán; kiếm một cuốn công pháp; mua trúc cơ đan ở đâu; không thấy món cần mua; đặt hàng ở tiệm; đấu giá hội; đại hội đấu giá; tìm đồ ở đâu; mua công pháp ở đâu; dò hỏi; mua đan ở đâu; kiếm món này ở đâu; tiệm không có bán; tìm vật phẩm; kiếm đồ hiếm; mua đồ ở đâu; phường thị; hàng hiếm; thư viện; kiếm pháp khí; mua pháp khí; hỏi chỗ bán',
  kl: 'Vào tiệm, phường thị hoặc quán trà, mở tab Dò hỏi, gõ tên món: game ghim nơi có lên bản đồ. Không có trên kệ thì Đặt hàng.',
  b: ['Gõ đúng tên món vào ô tìm của Mèo Bổ Túc cũng thấy nguồn kiếm.',
    'Đặt hàng: trả cọc 30%, chờ nửa năm tới 3 năm tùy phẩm (bậc quý của món), đặt tối đa 3 đơn. Đan đột phá chờ lâu hơn.',
    'Đan đột phá: bảo khố tông là nơi ổn nhất, rồi tới phường thị tu sĩ.',
    'Vật nâng phẩm, thuốc kinh mạch bậc cao: Đại hội đấu giá. Mỗi kỳ chỉ có 20 tới 30% là có hàng, thấy thì mua.',
    'Món tiên phẩm trở lên: kinh đô, đại tông, quỷ thị.'],
  vi: 'Nơi càng lớn càng nhiều hàng. Dị hỏa không tiệm nào bán. Từ Địa phẩm, năm đó tiệm không có mối thì sang năm hỏi lại.',
  lien: ['quy_thi', 'len_bac_tong', 'bi_phuong', 'nguyen_lieu'] },

{ id: 'quy_thi', nhom: 'Kiếm sống', ten: 'Quỷ thị (chợ đen) là gì, cách đổi đồ ở đó',
  tu: 'Quỷ thị (chợ đen); quỷ thị; chợ đen; chợ đen đổi đồ; chợ đêm; quỷ thị ở đâu; quỷ thị khi nào mở; đổi đồ lấy đồ; hàng giả; mua phải đồ giả; hỏi tìm quỷ thị; chợ đeo mặt nạ; mua nhầm hàng dỏm',
  kl: 'Chợ đen chỉ đổi đồ lấy đồ, không nhận linh thạch. Hợp để đổi đồ thừa cảnh giới cao.',
  b: ['Họp ở kinh đô, thành lớn 25 tới 50 năm một kỳ, thành tà phái 15 tới 30 năm. Nghe tin thì bản đồ hiện dấu.',
    'Đồ ngươi bỏ vào khay tính 70% giá gốc. Đủ 90% giá món kia là đổi được. Đưa dư không được trả lại.',
    'Kệ không có thì sang tab Hỏi tìm, mỗi kỳ 2 lần. Mỗi kỳ đổi tối đa 3 món.',
    'Bấm vào món xem có dòng Hàng giả không: khoảng 12% là giả.'],
  vi: 'Thần thức cao mới nhìn ra hàng giả. Đổi nhầm thì mất hết đồ đưa vào.',
  lien: ['ban_do', 'tim_do', 'chi_so'] },

{ id: 'vao_tong', nhom: 'Tông môn', ten: 'Cách vào tông môn',
  tu: 'Vào tông môn; xin vào tông môn; vào tông thế nào; linh căn kém có vào tông được không; gia nhập tông môn; tuyển đồ đại hội; khảo hạch linh căn; bái sư; có nên vào tông; tông nào tốt; tán tu; chọn tông môn; tông môn từ chối; muốn làm đệ tử; tông môn ẩn; tìm tông tà phái; dâng lễ vào tông; môn phái nhận người; gia nhập bang phái; vào môn phái nào',
  kl: 'Kiếp đầu nên vào: dễ có đan đột phá, chỗ tu tốt, ít bị quấy. Chọn tông cùng hệ linh căn.',
  tt: c => c.dongTong(),
  b: ['Phàm Nhân, Luyện Khí có Song, Biến dị, Thiên linh căn: tới cổng, Xin khảo hạch linh căn.',
    'Linh căn kém: chờ Tuyển đồ đại hội (8 tới 15 năm một kỳ), thử căn cốt hoặc ngộ tính. Hoặc dâng lễ 50 tới 150 linh thạch để vào làm Tạp dịch.',
    'Trúc Cơ, Kết Đan: ở cổng, Thỉnh một trận, thắng là vào Ngoại môn.',
    'Nguyên Anh: xưng danh ở cổng, qua xét duyệt làm Trưởng lão.',
    'Vào rồi thì bái sư: sư phụ áp chế tâm ma, tiến cử, hộ pháp.'],
  vi: 'Đại tông chỉ nhận qua đại hội tuyển đồ hoặc người cảnh giới cao. Tông đang thù ngươi thì không nhận. Đang ở tông khác thì rời trước.',
  lien: ['len_bac_tong', 'mon_quy', 'phai_tu'] },

{ id: 'len_bac_tong', nhom: 'Tông môn', ten: 'Cách thăng bậc trong tông môn',
  tu: 'Thăng bậc tông, cống hiến, công tích, bảo khố; ở tông lâu mà không thăng bậc; công tích kiếm sao; cống hiến dùng làm gì; lên nội môn; lên chân truyền; lên trưởng lão; thăng cấp tông môn; kiếm cống hiến; bảo khố; đại bỉ; nhiệm vụ tông môn; điện nhiệm vụ; bổng lộc; tàng kinh các; khảo hạch thăng bậc tông; đổi đồ bằng cống hiến; chấp sự đường; mãi vẫn ngoại môn; làm nhiệm vụ cho tông',
  kl: 'Thường là thiếu công tích. Làm nhiệm vụ và giao đơn của tông mới có công tích; nộp đồ, quyên tiền chỉ được cống hiến.',
  tt: c => c.dongThangBac(),
  b: ['Vào Điện nhiệm vụ nhận việc, và giao đơn ở Bảo khố.',
    'Mốc: Ngoại môn 30 công tích, Nội môn 200 (Trúc Cơ), Chân truyền 800 (Kết Đan), Trưởng lão 4.000. Môn phái nhỏ chỉ cần một nửa.',
    'Đủ thì vào Chấp sự đường xin khảo hạch, thắng một trận. Thua thì [[sect.PROMOTION_RETRY_YEARS|n|2]] năm sau thi lại.',
    'Lên Chân truyền còn cần từng đứng đầu nội môn đại bỉ, hoặc sư phụ tiến cử (hảo cảm từ 85).',
    'Để dành cống hiến cho đan đột phá: Trúc Cơ Đan 200, Kết Kim Đan 700, Dưỡng Anh Đan 2.500 (chưa trừ phần giảm theo bậc).',
    'Có nghề luyện chế thì đơn của tông hay hỏi đúng món mình làm được, đồ hạng Thượng được trả nhiều hơn.'],
  vi: 'Cống hiến tiêu là mất. Công tích thì không mất, và chỉ công tích mới tính thăng bậc.',
  lien: ['vao_tong', 'mon_quy', 'nhan_mach', 'khao_hach'] },

{ id: 'mon_quy', nhom: 'Tông môn', ten: 'Cách rời tông môn, phạm luật tông thì bị gì',
  tu: 'Môn quy, án phạt, hạn về núi, rời tông; phạm môn quy; muốn rời tông môn; bị trục xuất; phản môn; bỏ tông; xin xuống núi; vắng núi quá lâu; hạn về tông; chuộc tội; chấp pháp; diện bích; bị giáng bậc; bị phạt trong tông; đổi tông môn; tông truy nã ta; bỏ sư môn; quên về núi; bị đuổi khỏi tông',
  kl: 'Muốn rời thì vào Chấp sự đường, chọn Bàn chuyện rời tông, trả cống hiến để đi êm. Lẻn đi là phản môn, bị truy bắt.',
  tt: c => c.dongVangNui(),
  b: ['Xin xuống núi cần cống hiến: Tạp dịch 50, Ngoại môn 100, Nội môn 300, Chân truyền 800, Trưởng lão 2.000. Phần còn lại cũng về 0.',
    'Có án: vào Chấp pháp đường chuộc tội bằng cống hiến. Tội phai dần theo năm.',
    'Về núi đúng hạn: Ngoại môn 20 năm nhắc, 30 năm xóa tên; Nội môn 30 và 50; Chân truyền 60 và 100. Từ Kết Đan hạn dài gấp 2, Nguyên Anh gấp 4.',
    'Tông nào cũng cấm hại đồng môn, trộm của tông, bỏ việc tông giao. Chính đạo cấm giết bừa, cướp, thải bổ. Ma tông cấm tha địch và bỏ chạy.'],
  vi: 'Tổng tội 10 là bị xét án, 35 diện bích, 50 giáng bậc, 70 trục xuất, 90 truy nã.',
  lien: ['len_bac_tong', 'ma_khi', 'thu_oan'] },

{ id: 'lap_tong', nhom: 'Tông môn', ten: 'Cách tự lập tông môn hoặc gia tộc',
  tu: 'Tự lập tông môn, lập gia tộc; mở bang hội; lập bang; tự mở môn phái; làm bang chủ; lập guild; tự dựng tông; lập tông môn riêng; mở tông môn; tự lập môn phái; khai sơn lập phái; làm chưởng môn; lập gia tộc; mua phủ; đứng đầu tông; quản lý tông môn; làm tông chủ; kho tông; tuyên chiến; tự làm bang chủ; chư hầu',
  kl: 'Cần Nguyên Anh, đã rời tông cũ, và đứng ở núi hoặc sơn cốc có linh mạch (hoặc phế tích một tông đã sập).',
  b: ['Rời tông êm trước: còn là đệ tử thì không lập được.',
    'Khai sơn ở đất hoang có linh mạch, nâng động phủ của mình thành sơn môn, hoặc dựng lại trên phế tích. Dựng từ phế tích rẻ nhất, đất hoang đắt nhất.',
    'Rủ sẵn bằng hữu, đồ đệ theo: người theo cộng uy danh lúc mở.',
    'Lập nhà: mua phủ ở thôn trấn khi đủ cảnh giới và linh thạch.',
    'Mở rồi thì lo kho tông, chức vụ, tuyển người ở màn quản lý.'],
  vi: 'Điều kiện chính xác hiện ngay trong lựa chọn khi ngươi đứng đúng chỗ; nút mờ sẽ ghi còn thiếu gì. Chỉ kiếp có Thế giới sống mới lập được.',
  lien: ['dong_phu', 'nhan_mach', 'the_cuc'] },

{ id: 'bi_canh', nhom: 'Đi đây đó', ten: 'Bí cảnh là gì, cách vào và ra an toàn',
  tu: 'Vào bí cảnh; vào bí cảnh bằng cách nào; vào bí cảnh cần gì; điều kiện vào bí cảnh; dungeon; phó bản; bí cảnh nào hợp cảnh giới; vào bí cảnh mang gì; hết ngày trong bí cảnh; bí cảnh là gì; bí cảnh khi nào mở; ra khỏi bí cảnh; chết trong bí cảnh; vạn thú cốc; thiên cơ các; kẹt trong bí cảnh; chờ bí cảnh mở; boss khu lõi; túi gom; vạn dược viên; vương lăng; bí cảnh ở đâu; đi phó bản; dungeon',
  kl: 'Mỗi kỳ chỉ vào một lần. Vào lúc lành thương, có đan, viền không đỏ, và quay ra khi còn 4 ngày.',
  tt: c => c.dongBiCanh(),
  b: ['Rê chuột lên bí cảnh trên bản đồ: thẻ ghi cảnh giới vào được và bao lâu nữa mở.',
    'Tới sớm thì Ngồi đợi, nhưng nhớ tính thọ. Đa số 65 tới 130 năm mới mở một kỳ.',
    'Trong đó: đi khu dễ trước. Khu lõi có boss giữ đồ quý nhất, thắng nó hay được cơ duyên phá bình cảnh.',
    'Đồ nhặt nằm trong túi gom. Phải ra được mới là của mình, chết bên trong là mất hết.'],
  vi: 'Hết hạn mà chưa ra: phần lớn bị đẩy ra, nặng thêm một bậc thương và có thể rơi đồ. Thử Luyện Tháp, Hồng Hoang Cốc thì kẹt lại.',
  lien: ['trieu_khu', 'thuong_the', 'su_kien', 'vg_bi_canh'] },

{ id: 'trieu_khu', nhom: 'Đi đây đó', ten: 'Triều Khư (bí cảnh dưới đáy biển) là gì, cách vào',
  tu: 'Triều Khư: đại bí cảnh đáy biển; triều khư khi nào mở; triều khư; vào triều khư; vĩnh triều hải; xuống đáy biển; nước rút; đại bí cảnh; tháp thời lậu; trung châu chìm; thủy triều rút; bí cảnh dưới biển',
  kl: 'Xem bảng Thế cục (T): có dòng Sắp mở trước 2 tới 4 năm. Tới bờ biển được đánh dấu, chọn Xuống đáy biển.',
  b: ['Từ Luyện Khí là vào được. Đợt đầu mở khoảng năm 15 tới 45 của kiếp.',
    'Mỗi đợt mở nửa năm tới hai năm, xuống một lần.',
    'Có 40 ngày khi triều rút nông, 55 ngày khi rút sâu. 8 ngày cuối nước ngập dần: lên bờ trước đó.'],
  vi: 'Không kịp lên thì hoặc lặn lên (thêm hai bậc thương, rơi đồ), hoặc kẹt 20 tới 60 năm.',
  lien: ['bi_canh', 'the_cuc'] },

{ id: 'vo_nhai_uyen', nhom: 'Đi đây đó', ten: 'Vô Nhai Uyên (vực leo từng tầng) là gì, cách vào',
  tu: 'Vô Nhai Uyên: leo tầng; vô nhai uyên; leo tháp; tháp vô tận; vực vô nhai; tầng thủ quan; vô nhai uyên mở khi nào; hư cảnh; xếp hạng tầng; vực sâu; đánh tháp; tầng 40 dị bảo',
  kl: 'Mở sau [[tower.TOWER_OPEN_AFTER_YEARS|n|250]] năm kể từ đầu kiếp. Địch bắt đầu từ Nguyên Anh, nên tầm Nguyên Anh hẵng xuống.',
  b: ['Cứ [[tower.TOWER_FLOORS_PER_STAGE|n|4]] tầng có một thủ quan. Qua lần đầu được điểm luân hồi: 8 điểm tới tầng 16, 16 điểm tới tầng 32, rồi 24 điểm.',
    'Từ tầng [[tower.TOWER_RELIC_FROM_FLOOR|n|40]], thủ quan có cơ hội nhỏ ra dị bảo.',
    'Mỗi tầng qua được hồi một ít khí huyết. Thấy đuối thì nổi lên ở tầng cho phép.'],
  vi: 'Càng xuống sâu địch càng được nhân sức. Đây là chỗ gom điểm luân hồi cuối kiếp.',
  lien: ['luan_hoi', 'danh_boss'] },

{ id: 'ngu_linh', nhom: 'Ngự linh', ten: 'Cách bắt và nuôi linh thú, khôi lỗi, trùng',
  tu: 'Nuôi con ngự linh: thú, trùng, khôi, thi, hồn; bắt thú làm đệ; nuôi linh thú; ngự linh là gì; ngự lực là gì; thu phục yêu thú; đệ đánh cùng; thu thú phù; khôi lỗi; cổ trùng; thi khôi; quỷ hồn; ngự thú; kết khế; đeo được mấy con; con ngự linh không ra trận; nuôi trùng; pet; thú cưng; nuôi đệ; luyện thi; chôn thi; oán hồn; trùng vương; thân thiết linh thú; bắt pet',
  kl: 'Ai cũng đeo được một linh thú: bắt bằng Thu Thú Phù hoặc ấp trứng. Muốn cả đàn thì cần tâm pháp đúng loại lắp trên kinh mạch và đang chạy (có tác dụng).',
  tt: c => c.dongNguLinh(),
  b: ['Bắt: đánh nó gần chết, dứt điểm bằng Thu Thú Phù hoặc chiêu bắt. Nó không được cao cảnh giới hơn ngươi.',
    'Mở Ngự linh (P), tab Tất cả, chọn con, bấm Kết khế. Chưa kết khế thì không ra trận.',
    'Ngự lực có 23 + thần thức chia 4. Vượt thì con cuối hàng nằm nhà. Trên sân tối đa 5 con.',
    'Mỗi tháng Tương tác và cho ăn để tăng thân thiết.',
    'Khôi lỗi lắp bộ phận; thi đem chôn cho lớn; hồn ăn oán hồn; trùng cho ăn và nuốt đồng loại.'],
  vi: 'Linh thú đánh khỏe nhất khi so từng con. Ngự thú, trùng, khôi, thi, hồn yếu hơn nhưng ra cả đàn và được tâm pháp nhân thêm.',
  lien: ['ap_trung', 'chi_so', 'nghe_phu'] },

{ id: 'ap_trung', nhom: 'Ngự linh', ten: 'Cách ấp trứng và cho linh thú tiến hóa',
  tu: 'Ấp trứng, nâng huyết mạch, tiến hóa; ấp trứng; nâng huyết mạch thú; tiến hóa thú; trứng linh thú; kiếm trứng ở đâu; thú lên cấp; phản tổ; thánh huyết; thôn phệ dòng; dòng xấu; đổi chiêu cho thú; thú không lớn; hóa hình; dị huyết chân huyết; ấp trứng ở đâu; tấn giai; nở trứng; lai tạo thú; tẩy dòng',
  kl: 'Ngự linh (P), tab Ấp · Luyện. Mỗi lần ấp lắp đủ 2 liệu phụ, có phẩm (bậc quý) không thấp hơn trứng, để rút huyết mạch tốt.',
  b: ['Trứng: Chợ đêm thú cổ ở thành, kinh đô; hoặc hạ loài nuôi được (thường 3%, tinh anh 10%, boss 35%).',
    'Giữ con có dòng Thôn phệ làm con chính, con có dòng Huyết mạch làm mồi. Thả con huyết thấp không có dòng tốt.',
    'Nâng huyết mạch bằng cách cho ăn: 4, 6, rồi 10 món. Bậc cao hơn nữa chỉ có khi tiến hóa.',
    'Tới đại viên mãn thì Tấn giai. Mỗi liệu phụ +10% tỉ lệ. Hỏng thì mất liệu, con vẫn còn.'],
  vi: 'Con tự lớn 4 năm một tầng nhỏ và không vượt được cảnh giới của ngươi. Để dành yêu đan phẩm thấp, tiến hóa cần tới.',
  lien: ['ngu_linh'] },

{ id: 'luan_hoi', nhom: 'Luân hồi', ten: 'Chết thì mất gì, cách dùng điểm luân hồi',
  tu: 'Chết, luân hồi, tiêu điểm vào đâu; điểm luân hồi mua gì; chết rồi có mất hết không; luân hồi là gì; chết thì sao; kiếp sau giữ gì; bến vong xuyên; khắc vào chân linh; nên đầu tư gì; tán công; đầu thai; kiếp mới; tích điểm luân hồi; túc tuệ; bất diệt; chơi lại từ đầu; thiên mệnh; xuất thân; kiếm nhiều điểm luân hồi; game over; hết kiếp; bảo lục; reset nhân vật',
  kl: 'Mua trước: Linh căn, Thọ, Thiên tư, Hành trang nấc rẻ. Rồi dồn vào Túc tuệ (tu nhanh thêm 10% mỗi nấc).',
  tt: c => c.dongLuanHoi(),
  b: ['Ở màn mở đầu kiếp mới, bấm Vong Xuyên, thẻ Khắc vào chân linh. Đa số mua một lần, dùng mọi kiếp.',
    'Thứ tự: Linh căn nấc 1 (15 điểm), Thọ và Thiên tư nấc 1 (10 mỗi món), Hành trang (5), Linh căn nấc 2 (40).',
    'Muốn nhiều điểm: lên cảnh giới càng cao càng tốt (mỗi đại cảnh giới gấp đôi), đột phá đạt phẩm Thượng và Hoàn Mỹ (hai mức chất lượng cao nhất), thành tựu lần đầu.',
    'Kiếp xấu cũng ráng lên Trúc Cơ rồi hãy bỏ, chưa tới thì mất phần điểm cảnh giới.'],
  vi: 'Mất: linh thạch, đồ thường, nghề, tâm đắc. Giữ: món đã khắc, thành tựu, Bảo lục, ghi chú bản đồ, một món Nghịch Thiên bất diệt.',
  lien: ['tho_nguyen', 'vo_nhai_uyen', 'do_kho'] },

{ id: 'do_kho', nhom: 'Mới chơi', ten: 'Các độ khó khác nhau thế nào',
  tu: 'Độ khó khác nhau thế nào; nghịch thiên khác gì trung đạo; độ khó; đổi độ khó; thuận thiên; tuyệt mệnh; nên chọn độ khó nào; chế độ dễ; chế độ khó; khó quá muốn giảm; hardcore; trung đạo là gì; chơi mức nào',
  kl: 'Mới chơi thì Thuận Thiên hoặc Trung Đạo. Nghịch Thiên và Tuyệt Mệnh làm địch mạnh hơn, đột phá khó hơn, đồ rơi ít hơn.',
  tt: c => c.dongDoKho(),
  b: ['Thuận Thiên: phá bình cảnh nhanh, ít chết, nhưng điểm luân hồi ×0,75.',
    'Trung Đạo: mức chuẩn, số trong cẩm nang phần lớn tính theo mức này.',
    'Nghịch Thiên: máu và sức địch ×1,25, đột phá −8%, tu chậm còn ×0,75, điểm ×1,25.',
    'Tuyệt Mệnh: ×1,35, đột phá −10%, không có điểm luân hồi.'],
  vi: 'Cùng một món thuốc, độ khó cao cũng chữa được ít hơn.',
  lien: ['luan_hoi', 'nhap_mon'] },

{ id: 'nhan_mach', nhom: 'Người và đời', ten: 'Cách kết bạn, bái sư, nhận đồ đệ',
  tu: 'Hảo cảm, bằng hữu, sư phụ, đồ đệ, quà; làm sao bái sư; tìm thầy; nhận đồ đệ; có sư phụ; nhờ ai dạy; tăng hảo cảm npc; tặng quà gì cho sư phụ; hảo cảm; kết bằng hữu; kết nghĩa; nhận đồ đệ; sư phụ ghét; quà tặng; mời đồng hành; làm quen npc; nhân mạch; sở thích quà; bạn bè; rủ đi cùng; thu đồ đệ; tri kỷ; tặng đồ npc không thích; nhờ hộ pháp; thân thiết với người; dạy đồ đệ',
  kl: 'Tặng quà đúng sở thích theo phái, giúp việc họ nhờ, đi cùng. Hảo cảm từ [[social.BEFRIEND_MIN_AFFINITY|n|60]] và quen [[social.BEFRIEND_MIN_YEARS|n|5]] năm thì kết bằng hữu được.',
  b: ['Mở Nhân mạch (N), chọn người, xem dòng thích gì.',
    'Mỗi năm quà chỉ cộng tối đa [[social.GIFT_AFFINITY_PER_YEAR|n|20]] hảo cảm, nên rải ra nhiều năm.',
    'Đồng hành tối đa [[social.COMPANION_MAX|n|2]] người. Đạo lữ và người thân dễ nhận lời hơn.',
    'Đồ đệ: từ Trúc Cơ, hảo cảm từ [[disciple.DISCIPLE_ACCEPT_AFFINITY|n|40]]. Thiên tài đòi ngươi có danh tiếng.',
    'Cần người hộ pháp đột phá thì giữ hảo cảm với sư phụ, đạo lữ, bằng hữu.'],
  vi: 'Người thân thiết thì cứu ngươi giữa trận, hộ pháp, dạy công pháp. Tặng họ đan thọ, đồ tốt thì họ sống lâu và đánh khỏe hơn.',
  lien: ['dao_lu', 'thu_oan', 'len_bac_tong'] },

{ id: 'dao_lu', nhom: 'Người và đời', ten: 'Đạo lữ (vợ chồng) là gì, cách kết đạo lữ',
  tu: 'Đạo lữ, song tu; cưới vợ; song tu có lợi gì; đạo lữ là gì; tìm đạo lữ; kết đạo lữ; lấy chồng; tỏ tình; cầu hôn; song tu ở đâu; song tu thế nào; nhiều đạo lữ; đạo lữ ghen; vợ bỏ đi; kết hôn; yêu đương; thải bổ; người yêu; tán gái; bạn đời',
  kl: 'Nâng hảo cảm thật cao, rồi gặp mặt chọn Ngỏ ý kết làm đạo lữ. Có đạo lữ thì song tu được thêm tu vi.',
  b: ['Mở Nhân mạch, chọn người, tặng quà và giúp đỡ cho tới khi hiện lựa chọn Ngỏ ý.',
    'Song tu [[path.DUAL_COOLDOWN|n|5]] năm một lần, được chừng [[path.DUAL_GAIN|%|5%]] tu vi. Có món hợp hoan đang thông thì gấp đôi, nhưng là tu vi mượn.',
    'Bế quan, đột phá gần đạo lữ: người ấy hộ pháp được.',
    'Cưới thêm người khi còn đạo lữ thì người cũ có thể giận, bỏ đi, thậm chí thành thù.'],
  vi: 'Đạo lữ mất thì tâm ma +[[social.TAM_MA_MAT_DAO_LU|n|15]]. Đưa đồ tốt, đan thọ cho họ.',
  lien: ['con_cai', 'nhan_mach', 'tu_vi'] },

{ id: 'con_cai', nhom: 'Người và đời', ten: 'Cách sinh con và nuôi con tu luyện',
  tu: 'Con cái: sinh, nuôi, giúp tu luyện; bao giờ có em bé; vợ có bầu; sinh em bé; mang thai; đẻ con; vợ chồng có con; sinh con; con không lên cảnh giới; cầu tự; nuôi con; con nuôi; nhận con nuôi; dạy con tu luyện; gửi con vào tông; muốn có con; cháu chắt; truyền công cho con; con cái linh căn gì; mãi không có con; có bầu; con trai con gái; thiện đường',
  kl: 'Có đạo lữ khác giới ở cùng chỗ thì chọn Cầu tự, mỗi lần nửa năm. Cầu sớm: cảnh giới càng cao tỉ lệ càng thấp.',
  b: ['Tỉ lệ mỗi lần: Phàm Nhân, Luyện Khí 60%, Trúc Cơ 35%, Kết Đan 18%, Nguyên Anh 8%, Hóa Thần 3%. Hụt thì lần sau cộng thêm 3%. Cùng một người thì 5 năm mới cầu một lần.',
    'Chưa có đạo lữ: nhận con nuôi ở Thiện đường trong thành, kinh đô, tối đa [[family.ADOPT_MAX|n|3]] đứa.',
    'Con 6 tuổi trắc linh căn, 12 tuổi bắt đầu tu, từ 12 tới 30 tuổi gửi vào tông được.',
    'Con kẹt cảnh giới: truyền công, tặng đan tu vi và đan đột phá, về hộ pháp khi nó gửi thư (+15%).'],
  vi: 'Con theo linh căn cha mẹ. Con tư chất thường rất khó tự qua Trúc Cơ, gần như phải có ngươi giúp.',
  lien: ['dao_lu', 'nhan_mach'] },

{ id: 'thu_oan', nhom: 'Người và đời', ten: 'Cách gỡ thù oán và lệnh truy nã',
  tu: 'Thù oán, truy nã, danh vọng; bị truy nã; kẻ thù tới báo thù; danh vọng; giải thù; giảm hòa; bị treo thưởng; tru ma lệnh; bị săn lùng; kẻ thù; tử thù; danh tiếng xấu; bị thành cấm vào; giết người bị trả thù; hết truy nã; xóa truy nã; ân oán; bị cả nước truy lùng; tăng danh vọng; hòa giải; đắc tội',
  kl: 'Tránh vùng của bên đang thù, chờ thời gian cho phai, hoặc gặp sự kiện giải thù rồi bồi thường.',
  b: ['Xem bảng Nhân mạch (N) để biết ai thù, thế lực nào thù mức nào.',
    'Bị một nước truy nã thì sang nước khác. Lệnh truy nã có hạn, thường [[social.COUNTRY_WANTED_YEARS|n|30]] năm.',
    'Không muốn thêm thù: chọn Tha mạng thay vì Kết liễu, nhất là người có tên. Người thân của họ có thể tìm tới.',
    'Danh vọng tăng khi làm treo thưởng, giúp người, thắng đại bỉ; tụt khi bỏ việc đã nhận, cướp, hại người.',
    'Tru Ma Lệnh có khi diệt nhiều thế lực chính đạo; phai dần theo năm.'],
  vi: 'Kẻ yếu hơn thì treo thưởng thuê người, kẻ mạnh thì tự tới. Có người đồng hành và lành thương thì đỡ sợ bị chặn đường.',
  lien: ['nhan_mach', 'mon_quy', 'bo_chay'] },

{ id: 'dong_phu', nhom: 'Đi đây đó', ten: 'Động phủ (nhà riêng) là gì, cách lập',
  tu: 'Động phủ, linh điền, sơn trang; lập động phủ ở đâu; trồng linh dược; linh điền; động phủ là gì; xây động phủ; sơn trang; ao cá; mất trộm động phủ; kho đồ động phủ; trận nhãn động phủ; nhà riêng; trồng cây; gieo hạt; động phủ bị trộm; có nhà ở; cất đồ ở đâu; làm nhà; chuồng linh cầm; ủ rượu',
  kl: 'Ra đất hoang chọn Khai phủ (nửa năm), hoặc phế tích, hang ở linh địa sơn thủy. Có kho, linh điền, trận nhãn và chỗ đột phá tốt.',
  b: ['Phế tích và linh địa sơn thủy tu tốt hơn đất trống (×1,15 và ×1,25).',
    'Số động phủ tối đa tăng theo cảnh giới: Luyện Khí 1, Trúc Cơ 2, Kết Đan 3, Nguyên Anh 4.',
    'Đặt trận bàn vào trận nhãn: Tụ linh cho tu nhanh, Mê trận chống trộm. Trận tốn phí duy trì.',
    'Mở Sơn trang: gieo linh dược vào linh điền, thả ao cá, nuôi linh cầm, ủ rượu, sao trà.',
    'Đồ để kho lâu không về thì có thể bị trộm.'],
  vi: 'Linh điền là nguồn nguyên liệu đều cho luyện đan. Bỏ động phủ là mất cả kho lẫn linh điền, nên lấy đồ ra trước.',
  lien: ['linh_khi', 'nguyen_lieu', 'tran_phap', 'lap_tong'] },

{ id: 'di_chuyen', nhom: 'Đi đây đó', ten: 'Cách đi đường nhanh hơn và qua biển',
  tu: 'Đi lại, truyền tống, qua biển; đi đường lâu quá; truyền tống trận; qua biển bằng gì; đi nhanh hơn; ngựa phi kiếm; giày đi nhanh; sang nước khác; bay; tốc độ di chuyển; đi thuyền; vượt biển; phí vào thành; dịch chuyển; truy phong ngoa; đi xa tốn nhiều năm; phương tiện; teleport; mất mấy năm mới tới',
  kl: 'Tốc độ đi lấy số lớn hơn giữa cảnh giới và phương tiện, không cộng dồn. Đi xa thì dùng Truyền tống trận ở thành, kinh đô, tông môn.',
  tt: c => c.dongDiLai(),
  b: ['Hỏi "giày chạy nhanh nhất" hoặc "phương tiện nhanh nhất" để xem món nào thật sự nhanh hơn ngươi lúc này.',
    'Truyền tống tốn linh thạch theo đường xa. Hai đầu đều phải có trận. Đang bị truy đuổi hay trọng thương thì không dùng được.',
    'Qua Vĩnh Triều Hải khi chưa đủ cảnh giới thì đi thuyền ở bến.',
    'Gom nhiều việc gần nhau vào một chuyến. Rê chuột thấy dòng đỏ báo đất cao thì đi vòng. Thân pháp cao cũng rút ngắn đường.'],
  vi: 'Lên cảnh giới là đi nhanh hẳn: Trúc Cơ ×[[travel.REALM_TRAVEL_SPEED.2|n|1,6]], Kết Đan ×[[travel.REALM_TRAVEL_SPEED.3|n|2,5]], Nguyên Anh ×[[travel.REALM_TRAVEL_SPEED.4|n|10]], Hóa Thần ×[[travel.REALM_TRAVEL_SPEED.5|n|24]]. Giày rẻ như Truy Phong Ngoa chỉ có ích tới Luyện Khí.',
  lien: ['giao_dien', 'dong_phu'] },

{ id: 'su_kien', nhom: 'Đi đây đó', ten: 'Sự kiện và cơ duyên là gì, cách tìm',
  tu: 'Sự kiện, cơ duyên, chuỗi truyện; chuyện lạ hiện ra; gặp ông lão bí ẩn; chuyện đang dở; làm tiếp hay bỏ; chọn dòng nào; gặp chuyện trên đường; gặp cơ duyên ở đâu; sự kiện ở đâu; cơ duyên; chuỗi truyện; kỳ ngộ; tìm cơ duyên; làm sao gặp sự kiện; mối duyên; đi đâu có sự kiện; nhiệm vụ; quest; kiểm tra chỉ số thất bại; sự kiện hiếm; cốt truyện; nhiệm vụ tiếp theo ở đâu',
  kl: 'Đi các nơi viền xanh, vàng và để ý dấu trên bản đồ. Đang chạm bình cảnh thì cơ duyên ra nhiều gấp ba.',
  b: ['Sự kiện trước mắt có hạn, tiệm thì lúc nào ghé cũng được: đi sự kiện trước.',
    'Chuỗi đang theo xem ở bảng Ghi chú của bản đồ. Bước sau tự hiện khi tới lúc.',
    'Lựa chọn cần chỉ số ghi sẵn tỉ lệ. Kém thì chọn đường khác, hoặc lắp đồ cộng chỉ số đó rồi quay lại.',
    'Vào quán trà nghe tin, xem bảng Thế cục (T) để biết việc lớn.'],
  vi: 'Tỉ lệ qua kiểm tra là 50%, cộng 3% cho mỗi điểm hơn độ khó, nằm trong 5 tới 95%.',
  lien: ['tu_vi_day', 'chi_so', 'the_cuc'] },

{ id: 'the_cuc', nhom: 'Người và đời', ten: 'Thế cục (việc lớn trong thiên hạ) là gì, cách xem',
  tu: 'Thế cục: chiến tranh, thú triều, thịnh hội; chính với ma đánh nhau to; hai phe đánh nhau; chiến tranh; đại chiến; các phe sắp đánh; đại chiến chính ma; thế cục là gì; thú triều; chiến tranh; vạn tông đại hội; minh chủ; xem tin tức; tông bị vây; huyết nguyệt; hội chợ; việc lớn thiên hạ; tông bị đánh; đại hội tỉ võ; chuyện gì đang xảy ra; chính ma đại chiến',
  kl: 'Bấm T để xem việc lớn đang và sắp xảy ra, có hạn bao lâu, ở đâu.',
  b: ['Đại chiến chính ma chừng 80 năm một lần. Tông mình có thể bị vây: về giữ núi được công lớn, bỏ mặc bị trừ công tích.',
    'Vạn Tông Đại Hội: giải nhất có vật nâng phẩm (tăng chất lượng lần đột phá) và đan đột phá. Thấy trước chừng [[grand_tournament.GRAND_TOURNAMENT_NOTICE|n|2]] năm.',
    'Thú triều: linh dược đắt lên. Chiến tranh: đan và pháp khí đắt lên, là lúc bán.',
    'Yếu hơn vùng đang loạn thì đi chỗ khác.'],
  vi: 'Thế cục đổi giá hàng, đổi độ nguy hiểm và mở sự kiện riêng, nên xem trước khi đi xa.',
  lien: ['su_kien', 'len_bac_tong', 'trieu_khu'] },

{ id: 'ti_thi', nhom: 'Mới chơi', ten: 'Cách tỉ thí với người chơi khác',
  tu: 'Tỉ thí với người chơi khác; tỉ thí với bạn; sao tỉ thí bị khóa; đánh với người chơi khác; pvp; luận đạo online; đấu với bạn bè; mã phòng tỉ thí; tỉ thí không nối được; chơi chung với bạn; đấu mạng; tạo phòng đấu; mod khóa tỉ thí',
  kl: 'Mở Tỉ thí, tạo phòng rồi gửi mã cho bạn, hoặc dán mã của bạn vào. Có mod đổi luật thì Tỉ thí bị khóa.',
  tt: c => c.dongTiThi(),
  b: ['Bị khóa: vào Cấu hình, Mods, tắt mod đổi luật rồi tải lại. Mod chỉ thêm giao diện như Mèo Bổ Túc thì không khóa.',
    'Kiếp đã mở bảng Dev thì cũng bị khóa.',
    'Không nối được: dùng wifi, tránh cả hai cùng dùng 4G. Mỗi mã chỉ dùng cho một người.'],
  vi: 'Đồ đã dùng, thương thế, thọ nguyên trong Tỉ thí không tính vào kiếp thật.',
  lien: ['luu_game', 'chien_dau'] },

{ id: 'luu_game', nhom: 'Mới chơi', ten: 'Cách lưu game, sao lưu và cài mod',
  tu: 'Lưu game, sao lưu, cài mod; sao lưu save; lưu game thế nào; xuất save; chuyển save sang máy khác; mất save; cài mod; tắt mod; mod lỗi; thiếu mod; khôi phục save; file vkt; backup; nhập save; game tải lại liên tục; gỡ mod; đổi máy; game cập nhật hỏng mod; save bị lỗi',
  kl: 'Vào Cấu hình xuất save ra tệp trước mỗi lần cài hay gỡ mod.',
  b: ['Cài mod: Cấu hình, Mods, Cài mod, chọn tệp .zip.',
    'Báo "Thiếu mod" hoặc tải lại liên tục: bấm "Bỏ phần của mod, vào tiếp", rồi vào Cấu hình, Mods, Backup save để khôi phục.',
    'Đổi máy: xuất tệp save ở máy cũ, nhập ở máy mới, cài lại đủ mod.',
    'Gỡ mod thêm vật phẩm, cảnh giới giữa kiếp thì đồ của mod đó mất tác dụng, nên sao lưu trước.'],
  vi: 'Mod chạy với toàn quyền trên trang và save, nên chỉ cài mod của người ngươi tin.',
  lien: ['ti_thi', 'vg_tong'] },
);
KT.push({ id: 've_hoi_meo', nhom: 'Giang hồ', ten: 'Vé hỏi mèo là gì, cách mua', tu: 'Vé hỏi mèo; vé hỏi mèo; mua vé hỏi mèo; giá vé hỏi mèo; trả nợ vé; nợ vé hỏi mèo; vé bị khóa; tắt thu phí hỏi mèo; sao phải mua vé mới xem được nơi',
  kl: 'Vé mua một lần bằng linh thạch, dùng hết kiếp. Chỉ cần vé với món hiếm, tức món không tiệm nào bán: vé cho biết đúng nơi ở kiếp này, thời gian đi và tỉ lệ từng lựa chọn. Món tiệm có bán thì xem miễn phí.',
  b: ['Mua ngay dưới câu trả lời về một món, hoặc ở tab Khác.', 'Chưa đủ tiền thì lấy trước, trả sau: giá cao hơn 20% và có hạn. Trả sớm lúc nào cũng được.', 'Quá hạn thì phần của vé tạm khóa, trả đủ là mở lại. Không thêm lãi, không tự trừ tiền.', 'Không thích thì tắt "Thu phí hỏi mèo" ở tab Khác, mọi thứ thành miễn phí.'],
  vi: 'Giá tính theo cảnh giới lúc mua. Cách chơi, học nghề, xếp hạng món và "bây giờ nên làm gì" luôn miễn phí.', lien: [] });
// Kho kiến thức: nghề luyện chế.
KT.push(
{ id: 'chon_nghe', nhom: 'Nghề', ten: 'Nên học nghề nào trước',
  tu: 'nghề nào nên học trước; nên luyện đan hay chế phù; nghề nào kiếm tiền nhất; nghề nào dễ; nghề nào tốt nhất; chọn nghề; mấy nghề; các nghề trong game; học được mấy nghề; nghề nào hợp với ta; nghề nào lời; nên theo nghề gì; học hai nghề cùng lúc được không; nghề nào ngon; có những nghề gì',
  kl: 'Mới học thì chọn luyện đan hoặc chế phù: vốn rẻ, bán đều có lời. Trận pháp và luyện bảo lúc đầu chỉ hòa vốn.',
  tt: c => c.dongNghe(),
  b: ['Luyện đan: tự có đan chữa thương, tu luyện, đột phá, phá bình cảnh. Hợp linh căn có Hỏa, thần thức cao.',
    'Chế phù: ra 3 tờ một mẻ, dùng ngay trong trận. Hợp khi phù cùng hệ linh căn.',
    'Luyện bảo: tự làm và nâng pháp khí lên hạng Thượng, việc thợ không nhận. Hợp linh căn có Hỏa.',
    'Trận pháp: bế quan, đột phá ngoài trời ít bị quấy, đánh dài hơi.',
    'Theo hai nghề được, nhưng nên lên bậc một nghề trước để kịp nhận tâm đắc.'],
  vi: 'Học càng sớm càng lời: tâm đắc nghề chỉ nhận lúc đột phá, lỡ lần nào là mất lần đó. Mở tab Học nghề để xem từng bước theo nhân vật của ngươi.',
  lien: ['vao_nghe', 'luyen_dan', 'che_phu', 'luyen_bao', 'tran_phap', 'tam_dac'] },

{ id: 'vao_nghe', nhom: 'Nghề', ten: 'Cách bắt đầu học một nghề',
  tu: 'Bắt đầu một nghề, luyện ở đâu; luyện tay nghề ở chỗ nào; học tay nghề; bắt đầu làm nghề; học nghề ở đâu; luyện chế ở đâu; bắt đầu nghề thế nào; mở nghề; cách vào nghề; nút luyện chế; luyện chế không bấm được; muốn học nghề; thuê lò; chỗ luyện chế; làm sao luyện đồ; chế tạo đồ; craft; nơi luyện tốt; sao không luyện được; chưa có nghề; xin học nghề; phím l',
  kl: 'Học một bí phương là vào nghề. Rồi cần dụng cụ (lò, đỉnh, bút), nguyên liệu và một chỗ luyện.',
  tt: c => c.dongChoLuyen(),
  b: ['Xin chép bí phương đầu tiên: đan ở Y quán, luyện bảo ở Lò rèn, phù và trận ở Phường thị tu sĩ hoặc tông môn.',
    'Mua dụng cụ rẻ nhất: chừng 12 tới 18 linh thạch, đeo vào hàng Trang bị.',
    'Bấm Luyện chế (L), chọn bí phương, xem tỉ lệ hỏng, chọn lửa nhỏ cho mẻ đầu.',
    'Chỗ luyện: sơn môn và phường thị tu sĩ tốt nhất, rồi động phủ và lò cho thuê. Ngoài hoang dễ hỏng và bị để ý.'],
  vi: 'Màn luyện chế ghi sẵn lý do khi nút bị mờ. Thương thế nặng thì không luyện được.',
  lien: ['chon_nghe', 'lo_but', 'bi_phuong', 'luyen_hong', 'khao_hach'] },

{ id: 'luyen_dan', nhom: 'Nghề', ten: 'Cách học nghề Luyện đan', nghe: 'luyen_dan',
  tu: 'Nghề Luyện đan; đan; đan dược; luyện đan; muốn thành luyện đan sư; luyện đan sư; công thức đan đầu tiên; đan đầu tiên nên luyện; học luyện đan; đan sư; luyện hồi xuân đan; cách luyện đan; luyện đan cần gì; nghề đan; tự làm đan; nấu thuốc; luyện thuốc; luyện trúc cơ đan; điều chế đan dược; bào chế thuốc',
  kl: 'Xin chép đơn ở Y quán, mua đan lô, luyện Hồi Xuân Đan hoặc Kim Sang Dược bằng lửa nhỏ, rồi tăng dần.',
  tt: c => c.dongMotNghe('luyen_dan'),
  b: ['Vào Y quán, chọn dòng xin chép đơn. Hồi Xuân Đan vừa rẻ vừa luôn dùng tới.',
    'Mua Đan lô đất nung, đeo vào ô dụng cụ.',
    'Mua hoặc hái đúng linh dược, bấm Luyện chế (L).',
    'Đủ kinh nghiệm thì khảo hạch ở Y quán, Phường thị tu sĩ hoặc đan phòng tông môn.',
    'Luyện món khó nhất trong tay nghề, vì món quá dễ không cho kinh nghiệm.'],
  vi: 'Chỉ số chính là thần thức. Linh căn có Hỏa và dị hỏa đang đeo làm mẻ ít hỏng hơn. Hơn một nửa số đan luyện được không bán ở tiệm thường, nên nghề này đáng giá lâu dài.',
  lien: ['vao_nghe', 'khao_hach', 'nguyen_lieu', 'luyen_hong', 'di_hoa'] },

{ id: 'che_phu', nhom: 'Nghề', ten: 'Cách học nghề Chế phù', nghe: 'che_phu',
  tu: 'Nghề Chế phù; chế phù; vẽ phù thế nào; học chế phù; phù sư; phù bút; vẽ bùa; nghề phù; phù đầu tiên; chế phù cần gì; làm bùa; chu sa phù chỉ; hỏa đạn phù; tự làm phù; phù lục; học vẽ bùa ở đâu',
  kl: 'Học một phù ở Phường thị tu sĩ, mua Trúc Hào Bút, dùng Chu Sa và Phù Chỉ vẽ Hỏa Đạn Phù.',
  tt: c => c.dongMotNghe('che_phu'),
  b: ['Tìm phù đường ở Phường thị tu sĩ hoặc gian phù trong tông môn.',
    'Mua phù bút, đeo vào ô dụng cụ.',
    'Vẽ Hỏa Đạn Phù hoặc Thần Hành Phù. Mỗi mẻ thường ra 3 tờ, giữ vài tờ dùng, còn lại bán.',
    'Khảo hạch ở phù đường của Phường thị tu sĩ hoặc tông môn.',
    'Trong trận dùng phù không mất lượt, tối đa 10 tờ mỗi lượt.'],
  vi: 'Chế phù không cần lò lửa: dị hỏa không giúp, nhưng món cùng hệ linh căn thì ít hỏng.',
  lien: ['vao_nghe', 'khao_hach', 'phai_tu', 'luyen_hong'] },

{ id: 'luyen_bao', nhom: 'Nghề', ten: 'Cách học nghề Luyện bảo', nghe: 'luyen_bao',
  tu: 'Nghề Luyện bảo; luyện bảo; rèn kiếm; nghề luyện bảo làm gì trước; luyện khí sư; rèn pháp khí; luyện bảo sư; học rèn; tự làm vũ khí; thợ rèn; luyện khí đồ; rèn đồ; luyện bảo cần gì; thiết kiếm; nghề rèn; đúc kiếm; chế tạo pháp khí; làm vũ khí',
  kl: 'Vào Lò rèn xin chép bản vẽ Thiết Kiếm, mua Thạch đỉnh, đem Thiết Khoáng ra luyện.',
  tt: c => c.dongMotNghe('luyen_bao'),
  b: ['Lò rèn: chọn dòng xin thợ chép bản vẽ.',
    'Mua Thạch đỉnh, đeo vào ô dụng cụ. Thuê lò tại chỗ nếu chưa có động phủ.',
    'Rèn Thiết Kiếm. Món đầu chỉ hòa vốn, coi như học phí.',
    'Khảo hạch ở Lò rèn, khí phòng Phường thị hoặc tông môn.',
    'Có tay nghề rồi: mở ngăn Nâng cấp để nâng túi trữ vật và pháp khí đang dùng.'],
  vi: 'Lời thật của nghề nằm ở nâng pháp khí lên hạng Thượng (mỗi chỉ số +6 tới 15%), việc thợ không nhận. Linh căn có Hỏa và dị hỏa giúp ít hỏng.',
  lien: ['vao_nghe', 'nang_cap', 'khao_hach', 'di_hoa'] },

{ id: 'tran_phap', nhom: 'Nghề', ten: 'Cách học nghề Trận pháp', nghe: 'tran_phap',
  tu: 'Nghề Trận pháp; trận pháp; trận bàn dùng sao; học trận pháp; trận pháp sư; bày trận; trận nhãn; trận bút; thu lại trận bàn; tụ linh trận; mê trận; trận sư; nghề trận; tránh bị quấy khi bế quan; đặt trận; trận đồ; mất trận bàn; trận kỳ; khắc trận',
  kl: 'Học trận đồ ở Phường thị tu sĩ hoặc Trận các tông môn, mua Thiết Khắc Bút, khắc trận bàn đầu tiên từ Đào Mộc Phôi.',
  tt: c => c.dongMotNghe('tran_phap'),
  b: ['Học Tụ Linh hoặc Liễm Tức trận đồ trước: đặt khi bế quan là thấy lợi ngay.',
    'Mua trận bút, đeo vào ô dụng cụ.',
    'Khảo hạch chỉ có ở Phường thị tu sĩ hoặc Trận các tông môn.',
    'Trong trận: bày xong giữ trận nhãn. Thắng mà trận nhãn còn thì trận bàn về lại túi.',
    'Bế quan, đột phá ngoài trời: tay nghề tới phẩm (bậc quý) của trận bàn thì thu lại được.'],
  vi: 'Người mua trận bàn về dùng ngoài trời thì mất, người có nghề thu lại được. Vì vậy nghề này lời ở chỗ đỡ tốn.',
  lien: ['vao_nghe', 'be_quan', 'dong_phu', 'phai_tu'] },

{ id: 'khao_hach', nhom: 'Nghề', ten: 'Cách thi lên bậc nghề (khảo hạch)',
  tu: 'Khảo hạch, lên bậc nghề, kinh nghiệm nghề; thi lên đan sư ở đâu; kinh nghiệm nghề không tăng; khảo hạch rớt; lên bậc nghề; khảo hạch nghề; thi nghề ở đâu; cần bao nhiêu kinh nghiệm nghề; đã chín chờ khảo hạch; nghề không lên cấp; lên đại sư; thi lại nghề; lệ phí khảo hạch; tăng kinh nghiệm nghề; đề thi khảo hạch; thi đậu; luyện hoài không lên bậc; tông sư; bậc nghề',
  kl: 'Bậc nghề không tự lên. Đủ kinh nghiệm và cảnh giới thì tới nơi thi, luyện đề bài ra hạng Trung trở lên là đỗ.',
  tt: c => c.dongKhaoHach(),
  bang: c => c.bangBacNghe(),
  b: ['Nơi thi: đan ở Y quán; luyện bảo ở Lò rèn; cả bốn nghề ở Phường thị tu sĩ và tông môn.',
    'Chọn lửa nhỏ khi thi: dễ đỗ nhất. Rớt thì [[crafting.NAM_CHO_THI_LAI|n|3]] năm sau mới thi lại nghề đó.',
    'Kinh nghiệm đứng yên: hoặc món đang luyện quá dễ, hoặc đã đủ và đang chờ thi. Luyện món khó nhất trong tay nghề.',
    'Đủ số mẻ hạng Thượng của món khó nhất thì tới thi là đỗ luôn, khỏi luyện đề.',
    'Hai bậc cuối phải đạt hai mẻ liền.'],
  vi: 'Kinh nghiệm mỗi mẻ bằng phẩm của món (bậc quý: Phàm là 1, Hoàng là 2, cứ thế lên) × kết quả (hỏng 0,5; Hạ 1; Trung 2; Thượng 3). Lửa nhỏ chỉ được [[crafting.CRAFT_FIRE.on.exp|%|75%]].',
  lien: ['tam_dac', 'luyen_hong', 'vao_nghe'] },

{ id: 'tam_dac', nhom: 'Nghề', ten: 'Tâm đắc nghề là gì, cách nhận',
  tu: 'Tâm đắc nghề; tâm đắc là gì; lỡ đột phá mất tâm đắc; tâm đắc nghề; chọn tâm đắc nào; nút chọn tâm đắc; tâm đắc vững tay; không có tâm đắc; bù tâm đắc; phá cách; chưa được chọn tâm đắc; nghề theo kịp cảnh giới; tâm đắc luyện đan; được mấy tâm đắc',
  kl: 'Mỗi lần đột phá thành công từ Trúc Cơ, nghề nào theo kịp cảnh giới được chọn một tâm đắc. Lỡ là mất hẳn.',
  tt: c => c.dongTamDac(),
  b: ['Trước khi bấm Đột phá, xem dòng nghề nào đã kịp, nghề nào chưa.',
    'Theo kịp nghĩa là tới đúng bậc, hoặc kém một bậc nhưng đã đủ kinh nghiệm chờ thi.',
    'Nhận rồi thì mở bảng Nhân vật, dòng Nghề, bấm Chọn tâm đắc. Không hết hạn, nhưng chọn rồi không đổi được.',
    'Hay hỏng mẻ thì lấy Vững tay: hệ số hỏng ×[[crafting.INSIGHT_EFFECT.steadyFail|n|0,8]] và không bao giờ hỏng nặng.'],
  vi: 'Số tâm đắc quyết định luyện ra hạng Thượng tới phẩm (bậc quý) nào. Vì vậy hãy lên bậc nghề trước, đột phá sau. Đột phá thất bại thì chưa mất gì.',
  lien: ['khao_hach', 'dot_pha', 'hang_do'] },

{ id: 'luyen_hong', nhom: 'Nghề', ten: 'Vì sao luyện hay hỏng, cách giảm tỉ lệ hỏng',
  tu: 'Luyện hay hỏng: giảm tỉ lệ hỏng, chọn lửa; luyện đan toàn hỏng; tỉ lệ hỏng cao; giảm tỉ lệ hỏng; nên dùng văn hỏa hay vũ hỏa; lửa nhỏ lửa vừa lửa lớn; luyện hay hỏng; hỏng nặng; hỏa hầu; nổ lò; luyện thất bại; phụ liệu; dẫn dược; cháy đan; mẻ hỏng; làm sao luyện thành công; xịt lò; toàn ra đồ hỏng; luyện mãi không thành; nổ lò liên tục; nổ mấy lò liền; xót nguyên liệu',
  kl: 'Dùng lửa nhỏ, luyện món thấp hơn tay nghề một phẩm (bậc quý của món), lò cùng phẩm trở lên, chỗ luyện tốt.',
  tt: c => c.dongLuyenHong(),
  b: ['Lửa nhỏ: hỏng ×[[crafting.CRAFT_FIRE.on.fail|n|0,7]] và không bao giờ hỏng nặng, nhưng ít ra hạng Thượng. Lửa lớn: hỏng ×[[crafting.CRAFT_FIRE.lieu.fail|n|1,4]], hạng Thượng ×[[crafting.CRAFT_FIRE.lieu.high|n|1,5]].',
    'Tỉ lệ hỏng gốc: vượt tay nghề [[crafting.CRAFT_FAIL_BASE.over|%|65%]], đúng tầm [[crafting.CRAFT_FAIL_BASE.cap|%|35%]], dưới một phẩm [[crafting.CRAFT_FAIL_BASE.below1|%|22%]].',
    'Lò, bút tốt hơn món thì hỏng ×[[crafting.CRAFT_TOOL_FAIL.above|n|0,8]]. Chữa hết thương trước khi luyện.',
    'Phụ liệu tốt hơn yêu cầu mỗi phẩm ×[[crafting.CRAFT_SIDE_FAIL|n|0,92]]. Dẫn dược cùng hệ giúp, khắc hệ thì hại nặng.',
    'Mở ngăn Tỉ lệ hỏng ở màn luyện chế để xem từng hệ số.'],
  vi: 'Từ 0.3.5 cảnh giới cao không làm mẻ dễ thành hơn. Cách chắc nhất là lên bậc nghề. Hỏng thường thì mỗi phần chủ liệu còn một nửa cơ hội dùng lại.',
  lien: ['khao_hach', 'lo_but', 'hang_do', 'tam_dac'] },

{ id: 'hang_do', nhom: 'Nghề', ten: 'Hạng Hạ, Trung, Thượng của món đồ là gì',
  tu: 'Hạng Hạ, Trung, Thượng của đồ; thượng phẩm với hạ phẩm khác gì; chênh nhau giữa các hạng; đan hạ phẩm; đan thượng phẩm; mũi tên đỏ trên món đồ; hạng thượng là gì; mũi tên xanh; hạng hạ hạng trung; phẩm chất đồ luyện; đan hạng thượng; pháp khí hạng thượng; đồ hạng hạ có dùng được không; luyện ra hạng thượng; mũi tên trên đồ; đan bị mũi tên; hạng của đồ; đồ có mũi tên',
  kl: 'Mũi tên đỏ là hạng Hạ (kém hơn), mũi tên xanh là hạng Thượng (tốt hơn). Không có mũi tên là hạng Trung, mức thường.',
  b: ['Đan hồi phục, đan tu luyện: Hạ ×[[crafting.QUALITY_MULT.pill.low|n|0,85]], Thượng ×[[crafting.QUALITY_MULT.pill.high|n|1,2]].',
    'Đan đột phá hạng Thượng: thêm cơ hội tăng một mức phẩm (chất lượng của lần đột phá). Đan chữa thương hạng Thượng chữa thêm một bậc.',
    'Nhìn mũi tên trước khi mua: ở thôn, trấn một nửa hàng là hạng Hạ. Đặt hàng thì luôn được hạng Trung.',
    'Pháp khí hạng Hạ: nhờ thợ nâng lên Trung. Lên Thượng thì phải tự luyện bảo.'],
  vi: 'Muốn ra hạng Thượng phẩm cao thì cần tâm đắc nghề. Chưa có tâm đắc nào thì chỉ tới Huyền phẩm.',
  lien: ['tam_dac', 'luyen_hong', 'nang_cap'] },

{ id: 'bi_phuong', nhom: 'Nghề', ten: 'Cách kiếm bí phương (công thức luyện chế)',
  tu: 'Kiếm bí phương, đan phương, trận đồ; kiếm đan phương ở đâu; bí phương cao cấp; mua bí phương; đan phương; bản vẽ; trận đồ; phù phương; học công thức mới; công thức luyện; không có công thức; chưa học bí phương; công thức trúc cơ đan; bí phương tiên phẩm; học thêm món mới; hết công thức để luyện; recipe',
  kl: 'Phường thị tu sĩ ở thành lớn bán bí phương đúng nghề mà ngươi chưa học, mỗi năm đổi một lần.',
  tt: c => c.dongBiPhuong(),
  b: ['Bí phương thấp: xin chép ở Y quán, Lò rèn, hoặc học trong tông môn.',
    'Bí phương Tiên, Thần phẩm: Đại hội đấu giá và đấu giá lễ hội.',
    'Phù Thần phẩm: đánh tán tu Hóa Thần cùng hệ.',
    'Món cao hơn tay nghề từ hai phẩm (bậc quý của món) trở lên thì chưa học được.'],
  vi: 'Gõ tên món thành phẩm vào ô tìm sẽ thấy nguyên liệu và nơi có bí phương, nếu game có ghi.',
  lien: ['nguyen_lieu', 'khao_hach', 'tim_do'] },

{ id: 'lo_but', nhom: 'Nghề', ten: 'Cách chọn lò, đỉnh, bút cho nghề',
  tu: 'Lò, đỉnh, bút: dụng cụ nghề; mua lò luyện đan; đan lô; đỉnh luyện bảo; bút vẽ phù; dụng cụ nghề; lò nào tốt; đổi lò; thiếu dụng cụ; lò xịn; mua đỉnh ở đâu; mua bút ở đâu; thuê lò hay mua; chưa có lò; lò phẩm thấp',
  kl: 'Mỗi nghề một dụng cụ: đan lô, phù bút, đỉnh, trận bút. Lò không được kém món quá một phẩm (bậc quý).',
  tt: c => c.dongDungCu(),
  b: ['Mua ở Phường thị tu sĩ, Lò rèn, Y quán. Loại rẻ nhất chừng 12 tới 18 linh thạch.',
    'Đeo vào hàng Trang bị dưới lưới kinh mạch, không chiếm ô kinh mạch.',
    'Lên bậc nghề thì đổi lò theo: lò cùng phẩm món hỏng ×[[crafting.CRAFT_TOOL_FAIL.equal|n|0,9]], tốt hơn ×[[crafting.CRAFT_TOOL_FAIL.above|n|0,8]].',
    'Chưa có lò tốt thì luyện ở sơn môn hoặc thuê lò ở phường thị.'],
  vi: 'Dụng cụ tự luyện được bằng nghề luyện bảo. Dụng cụ không chia hạng Hạ, Trung, Thượng.',
  lien: ['vao_nghe', 'luyen_hong'] },

{ id: 'nguyen_lieu', nhom: 'Nghề', ten: 'Cách kiếm nguyên liệu để luyện chế',
  tu: 'Kiếm nguyên liệu, linh dược, khoáng; thiếu nguyên liệu; hái thuốc ở đâu; kiếm linh dược; đào khoáng; yêu tài ở đâu; nguyên liệu luyện đan; mua nguyên liệu; linh thảo; quặng; kiếm yêu đan; không đủ nguyên liệu; hết thuốc để luyện; mỏ khoáng; tìm dược liệu; trồng thuốc; linh mộc; chu sa mua ở đâu',
  kl: 'Mua ở tiệm đúng nghề, hái ngoài hoang, săn yêu thú, và trồng ở linh điền.',
  b: ['Gõ tên nguyên liệu vào ô tìm: có danh sách nơi kiếm theo game.',
    'Hái thuốc: đi rừng, núi, đầm. Khí vận cao dễ gặp cây tốt. Mỗi chỗ có mùa, hái rồi phải chờ.',
    'Khoáng: khoáng mạch, lò rèn. Yêu tài: săn yêu thú cùng hệ.',
    'Có động phủ thì gieo linh dược vào linh điền để có đều.',
    'Hỏi đúng tên ở tab Dò hỏi, hoặc Đặt hàng.'],
  vi: 'Trước khi bán linh dược, xem mình có bí phương nào cần nó không.',
  lien: ['dong_phu', 'tim_do', 'luyen_dan'] },

{ id: 'nang_cap', nhom: 'Nghề', ten: 'Cách nâng cấp pháp khí và túi trữ vật',
  tu: 'Nâng pháp khí, nâng túi trữ vật, phân giải; nâng cấp túi trữ vật; phân giải pháp khí; nâng cấp pháp khí; túi đầy; thêm ô túi; túi trữ vật; nâng đồ lên hạng thượng; nâng vũ khí; hết chỗ chứa đồ; cường hóa đồ; mở rộng túi; đập đồ; tháo đồ lấy nguyên liệu; túi chật; cường hóa vũ khí; tăng ô hành trang',
  kl: 'Mở Luyện bảo, ngăn Nâng cấp. Không biết nghề thì thuê thợ ở Lò rèn.',
  b: ['Túi trữ vật nâng được 2 lần, chắc thành. Đây là món nên nâng đầu tiên.',
    'Pháp khí hạng Hạ lên Trung: chắc thành, thợ làm được.',
    'Hạng Trung lên Thượng: chỉ tự làm, cần tay nghề tới phẩm (bậc quý) của món đó và đủ tâm đắc. Hỏng thì mất nguyên liệu, món còn nguyên.',
    'Phân giải: mỗi phần chủ liệu có [[crafting.DISMANTLE_KEEP|%|50%]] lấy lại được. Bán thường lời hơn.'],
  vi: 'Không nâng được đồ Nghịch Thiên, đồ trấn phái, đồ mượn và bản mệnh.',
  lien: ['luyen_bao', 'hang_do', 'ban_menh'] },

{ id: 'nghe_phu', nhom: 'Nghề', ten: 'Câu cá, đàn sáo, ủ rượu, làm thuê được gì',
  tu: 'Nghề phụ: câu cá, đàn sáo, ủ rượu, làm thuê; câu cá để làm gì; làm thuê được bao nhiêu; đàn sáo; ủ rượu; sao trà; nhạc cụ; diễn tấu; nuôi cá; nghề phụ; câu cá ở đâu; đánh đàn; chơi đàn kiếm tiền; linh cầm; đánh cờ; trò chơi nhỏ; mini game; nghề làm vườn; áp tải; hợp tấu; sòng bạc; thả diều',
  kl: 'Không có bậc nghề, nhưng cho tiền lẻ, nguyên liệu, cá giống, hảo cảm và chỉ số.',
  b: ['Câu cá: chọn ở nơi có nước. Cá câu được thả làm giống trong ao Sơn trang.',
    'Đàn sáo: mua nhạc cụ bậc 1 ở tiệm tạp hóa, tập trong túi đồ, đi diễn ở tửu lâu, hội hoa đăng. Hợp tấu tăng hảo cảm.',
    'Ủ rượu, sao trà: ở Sơn trang của động phủ, bỏ linh dược vào rồi chờ.',
    'Làm thuê: chỉ Phàm Nhân, Luyện Khí nhận được, nửa năm 18 tới 28 linh thạch.'],
  vi: 'Mấy trò này có giới hạn mỗi năm. Bỏ bê Sơn trang cũng không bị phạt.',
  lien: ['linh_thach', 'dong_phu', 'ngu_linh', 'chon_nghe'] },
);
// Bài riêng cho mod Vạn Giới Cảnh Tổng Hợp. Chỉ hiện khi mod đó đang bật.
KT.push(...[
{ id: 'vg_tong', ten: 'Mod Vạn Giới Cảnh có gì, nên dùng gì trước',
  tu: 'Vạn Giới Cảnh có gì, dùng theo thứ tự nào; mod vạn giới có gì; vạn giới cảnh; mod nâng cấp có gì; mod vạn giới cảnh tổng hợp; hướng dẫn mod nâng cấp; dùng mod nâng cấp thế nào; mod thêm gì; mod này chơi sao; tính năng mod vạn giới; mới cài mod nâng cấp làm gì trước',
  kl: c => { const n = c.canhGioi().length; return `Mod nối dài đường tu lên ${n || 'nhiều'} cảnh giới, thêm nhiều bảng kinh mạch, Hệ Thống, Tụ Linh Các, yêu đan, bí cảnh và nhân vật mới.` },
  tt: c => c.dongVanGioi(),
  b: ['Bấm nút Mod trong game, mở "Hệ Thống" và bấm liên kết. Điểm danh mỗi năm.',
    'Mở "Tụ Linh Các", nhận sách đúng tầm cảnh giới rồi lắp vào kinh mạch.',
    'Mở "Hư Không Giới" nhận nhẫn chứa đồ.',
    'Tới Hóa Thần Đại viên mãn thì tìm đan phá cảnh để lên tiếp.'],
  vi: 'Mod cập nhật mà đổi tên hay đổi số thì bài này có thể lệch. Bảng trong mod là số đúng nhất.',
  lien: ['vg_canh_gioi', 'vg_he_thong', 'vg_tu_linh', 'vg_kinh_mach'] },
{ id: 'vg_canh_gioi', ten: 'Sau Hóa Thần còn những cảnh giới nào',
  tu: 'Cảnh giới sau Hóa Thần; sau hóa thần còn cảnh giới gì; luyện hư; hợp thể; đại thừa; cảnh giới mod; lên luyện hư; 46 cảnh giới; tiên giới thần giới; vô hạn chi nguyên; qua hóa thần làm gì; lên tiên; cảnh giới cao nhất của mod; hóa thần đại viên mãn rồi sao nữa; chân tiên; phi thăng',
  kl: c => { const r = c.canhGioi().map(x => x.ten); return r.length > 6 ? `Sau ${r[5]} là ${r.slice(6, 10).join(', ')}… cuối cùng là ${r[r.length - 1]}.` : 'Bản game đang chạy chưa thấy cảnh giới nào sau Hóa Thần.' },
  bang: c => c.bangCanhGioi(),
  b: ['Lên cảnh giới mới vẫn như cũ: Đại viên mãn đầy tu vi rồi Đột phá.',
    'Kiếm đan phá cảnh của đúng cảnh giới sắp lên để cộng thêm tỉ lệ.',
    'Vào bí cảnh giới tương ứng để săn đồ và yêu đan cùng tầm.'],
  vi: 'Mỗi cảnh giới mới mở thêm một bảng kinh mạch, nên càng lên cao càng có chỗ lắp đồ.',
  lien: ['vg_yeu_dan', 'vg_kinh_mach', 'vg_bi_canh', 'canh_gioi'] },
{ id: 'vg_kinh_mach', ten: 'Cách dùng nhiều bảng kinh mạch',
  tu: 'Nhiều bảng kinh mạch; đổi bảng kinh mạch; nhiều bảng kinh mạch; bảng kinh mạch thứ hai; bảng 2; nút bảng; thêm bảng kinh mạch; chuyển bảng; các bảng có cộng dồn không; mở bảng mới; kinh mạch trống trơn sau khi đổi bảng; đồ biến mất khỏi lưới; bảng kinh mạch khác',
  kl: 'Mỗi cảnh giới đã tới mở một bảng. Sức của mọi bảng cộng dồn, không chỉ bảng đang xem.',
  tt: c => c.dongBangKinhMach(),
  b: ['Nhân vật (K), tab Kinh mạch, bấm nút "Bảng …" để đổi bảng đang xem và xếp đồ.',
    'Mỗi bảng cần món riêng: một món chỉ nằm ở một bảng.',
    'Lắp đầy bảng thấp bằng đồ cũ thay vì bán.',
    'Đổi bảng mà thấy lưới trống là đang xem bảng khác, đồ vẫn còn ở bảng cũ.'],
  vi: 'Ở mỗi bảng, món vẫn phải nối về đan điền thì mới chạy, tức là mới có tác dụng.',
  lien: ['kinh_mach', 'vg_tu_linh', 'chon_do'] },
{ id: 'vg_he_thong', ten: 'Bảng Hệ Thống là gì, cách kiếm điểm',
  tu: 'Hệ Thống: điểm danh, nhiệm vụ, đổi thưởng; hệ thống điểm danh; rút thưởng hệ thống; điểm hệ thống; hệ thống là gì; liên kết hệ thống; kiếm điểm hệ thống; cửa hàng hệ thống; điểm danh; nhiệm vụ hệ thống; gacha; mở hệ thống ở đâu; đổi điểm lấy gì; quay thưởng; điểm danh hằng năm',
  kl: 'Bấm nút Mod, mở Hệ Thống, bấm liên kết. Điểm danh mỗi năm rồi nhận nhiệm vụ khổ tu, đột phá, tích phú.',
  tt: c => c.dongHeThong(),
  b: ['Điểm danh: mỗi năm trong game một lần.',
    'Khổ tu tính theo số năm sống, Đột phá tính theo cảnh giới mới, Tích phú tính theo linh thạch đang có.',
    'Đổi điểm: linh thạch khi túng, đan đột phá khi sắp lên cảnh giới, thọ khi sắp hết tuổi.',
    'Rút thưởng tốn điểm và may rủi, dư điểm hãy rút.'],
  vi: 'Giá và điểm thưởng ghi ngay trong bảng Hệ Thống; bảng đó là số đúng nhất.',
  lien: ['vg_tu_linh', 'linh_thach', 'tho_nguyen'] },
{ id: 'vg_tu_linh', ten: 'Tụ Linh Các là gì, cách nhận sách tăng linh lực',
  tu: 'Tụ Linh Các và Vạn Mạch Thông Thiên Đan; tụ linh quyết lấy ở đâu; tụ linh các; sách tụ linh; vạn mạch thông thiên đan; thông thiên đan; tăng linh lực bằng mod; mở hết ô kinh mạch; sách tăng linh lực tối đa; giảm phí chiêu; bộ tụ linh; mở toàn bộ huyệt mạch; thông hết các ô tắc',
  kl: 'Bấm nút Mod, mở Tụ Linh Các. Mỗi tầm có ba quyển: hồi linh lực, tăng linh lực tối đa, giảm phí chiêu.',
  b: ['Nhận quyển đúng tầm cảnh giới, lắp vào kinh mạch chạm đan điền hoặc chạm một công pháp đang chạy (đang có tác dụng).',
    'Thiếu linh lực giữa trận: lắp quyển hồi linh lực trước.',
    'Chiêu đắt quá: thêm quyển giảm phí chiêu.',
    'Vạn Mạch Thông Thiên Đan mở mọi ô đang tắc. Để dành sau khi vừa lên đại cảnh giới.'],
  vi: 'Sách chỉ có tác dụng khi nối được về đan điền, y như mọi công pháp khác.',
  lien: ['linh_luc', 'vg_kinh_mach', 'o_tac'] },
{ id: 'vg_yeu_dan', ten: 'Cách kiếm yêu đan và đan phá cảnh của mod',
  tu: 'Yêu đan và đan phá cảnh của mod; yêu đan trong bản mod; yêu đan từ con thú; yêu đan của mod dùng làm gì; yêu đan luyện hư; đan phá cảnh; phá cảnh đan ở đâu; yêu đan mod; đan đột phá luyện hư; đan lên hợp thể; kiếm đan phá cảnh; yêu đan cảnh giới cao; đánh con gì ra đan phá cảnh; quái nào rơi đan luyện hư; nguyên liệu lên luyện hư',
  kl: 'Yêu đan dùng khi bế quan để thêm tu vi. Đan phá cảnh dùng lúc đột phá để thêm tỉ lệ. Cả hai rơi từ quái.',
  b: ['Lên cảnh giới nào thì săn quái của cảnh giới ngay trước đó để lấy đan phá cảnh.',
    'Đan phá cảnh lên Luyện Hư dễ rơi nhất từ các hung thú lớn như Cửu Anh, Cùng Kỳ, Thao Thiết, Đào Ngột.',
    'Yêu đan uống lúc bế quan, đừng uống lúc đang kẹt bình cảnh.',
    'Gõ tên món vào ô tìm để thấy nó rơi từ đâu theo game đang chạy.'],
  vi: 'Các món này do mod thêm. Tên và nơi rơi xem lại ở phần tra cứu cho chắc.',
  lien: ['vg_canh_gioi', 'vg_bi_canh', 'be_quan', 'dot_pha'] },
{ id: 'vg_bi_canh', ten: 'Phi Thăng Đài là gì, cách vào các giới',
  tu: 'Phi Thăng Đài và các giới; phi thăng đài ở đâu; bí cảnh mod; vào linh giới; linh giới; tiên giới vào sao; các giới; bí cảnh vạn giới; lên tiên giới; thần giới; không thấy phi thăng đài; map mới; săn đồ cảnh giới cao ở đâu; cửa lên giới khác',
  kl: 'Phi Thăng Đài là sự kiện trong thành, trấn, tông môn, động phủ. Đủ cảnh giới của giới nào thì cửa của giới đó mới hiện.',
  tt: c => c.dongGioi(),
  b: ['Đủ cảnh giới thì ghé thành hoặc về tông, xem danh sách sự kiện.',
    'Không thấy: chưa đủ cảnh giới, hoặc đứng nơi hoang dã. Đổi sang thành, trấn.',
    'Vào như bí cảnh thường: có hạn ngày, đồ nằm trong túi gom, phải ra được mới giữ.'],
  vi: 'Quái trong giới đúng tầm cảnh giới, nên đây là chỗ lấy yêu đan, đan phá cảnh và trang bị cao.',
  lien: ['bi_canh', 'vg_yeu_dan', 'vg_npc'] },
{ id: 'vg_npc', ten: 'Mod có thêm nhân vật và thế lực nào',
  tu: 'Nhân vật và thế lực mới của mod; thế lực mới bản vạn giới; phe mới của mod; người mới bản vạn giới; cổ trần sa là ai; npc mod; nhân vật mới; tìm nhân vật mod; thế lực mới; npc vạn giới; gặp npc mod ở đâu; người mới trong mod; npc mạnh nhất',
  kl: c => { const n = c.npcMod(); return n.length ? `Mod đang thêm ${n.length} nhân vật, ví dụ: ${n.slice(0, 5).join(', ')}.` : 'Chưa đọc được danh sách nhân vật của mod.' },
  b: ['Gõ tên nhân vật vào ô tìm để xem họ là ai, cảnh giới nào.',
    'Kết giao như người thường: quà đúng sở thích, giúp việc.',
    'Người cảnh giới cao hơn ngươi nhiều thì đừng gây sự.'],
  vi: 'Danh sách này đọc từ game đang chạy nên đổi theo bản mod.',
  lien: ['nhan_mach', 'vg_bi_canh'] },
{ id: 'vg_nhan', ten: 'Nhẫn Hư Không Giới là gì, cách nhận',
  tu: 'Nhẫn Hư Không Giới; nhẫn hư không giới; hư không giới; nhẫn trữ vật; thêm ô chứa đồ mod; nhẫn chứa đồ; nhẫn không gian; nhận nhẫn ở đâu; túi 500 ô; nhẫn của mod',
  kl: 'Bấm nút Mod, mở Hư Không Giới để nhận nhẫn. Đeo vào là có thêm rất nhiều ô túi.',
  b: ['Nhận xong mở túi, đeo nhẫn vào ô trữ vật.',
    'Đã có túi trữ vật khác trong ô đó thì thay ra.',
    'Đừng bán hay tháo khi túi đang đầy.'],
  vi: 'Số ô thêm ghi trên thẻ nhẫn. Có nhẫn này rồi thì không cần tốn tiền nâng túi thường.',
  lien: ['nang_cap', 'vg_tong'] },
].map(e => ({ nhom: 'Mod Vạn Giới Cảnh', khi: 'canh_gioi_van_gioi', ...e })));
// Kho kiến thức bổ sung cho bản 2.0. Số đọc lúc chạy qua [[...]]; số chép tay đã đối chiếu mã game 0.3.5n và cẩm nang.
const boDaCo = c => im(() => { const co = new Set([...manhLuoi(c).map(x => x.i.id), ...Object.keys(c.nv.tuiDo ?? {}).filter(i => c.nv.tuiDo[i] > 0)]), lap = dangLap(c); return [...TT.content.itemSets.values()].map(b => ({ b, co: b.mon.filter(i => co.has(i)), lap: b.mon.filter(i => lap.has(i)) })).filter(x => x.co.length).sort((a, b) => b.lap.length - a.lap.length || b.co.length / b.b.mon.length - a.co.length / a.b.mon.length); }, []) ?? [];
KT.push(
{ id: 'di_bao', nhom: 'Sức mạnh', ten: 'Dị bảo (món Nghịch Thiên) là gì, kiếm ở đâu',
  tu: 'Dị bảo là gì; dị bảo kiếm ở đâu; đồ nghịch thiên; phẩm nghịch thiên; món nghịch thiên; dị bảo là sao; săn dị bảo; làm sao có dị bảo; trùm canh dị bảo; dị bảo rơi ở đâu',
  kl: 'Dị bảo là món phẩm Nghịch Thiên, bậc quý nhất. Không tiệm nào bán. Có ba chỗ ra: sự kiện ở một nơi cố định, boss, và Vô Nhai Uyên.',
  tt: c => { const n = im(() => L('progress/relics').allRelics(TT.content).length), k = im(() => L('progress/relics').relicsKnown(c.ctx.meta, c.run).size); return n ? [`Bản game này có ${n} dị bảo${typeof k === 'number' ? `, Bảo lục của ngươi đã ghi ${k}` : ''}.`] : []; },
  b: ['Sự kiện riêng: mỗi món có một nơi cố định và khoảng cảnh giới riêng. Nơi đó ngươi chưa ghé càng lâu thì càng dễ gặp, chờ đủ [[encounter.RELIC_WAIT_GUARANTEE|n|300]] năm thì chắc chắn gặp.',
    'Gặp rồi thường phải thắng trùm hoặc qua kiểm tra chỉ số, sau đó còn một lần may rủi mới lấy được món. Mỗi nơi chỉ có một lượt, hỏng thì chờ 120 năm. Chưa đủ sức thì đừng ghé.',
    'Boss: thắng mỗi con trong nhóm giữ báu vật có chừng 2% rơi một dị bảo bất kỳ (độ khó Trung Đạo).',
    'Vô Nhai Uyên: từ tầng [[tower.TOWER_RELIC_FROM_FLOOR|n|40]], lần đầu phá mỗi tầng có thủ quan được [[tower.TOWER_RELIC_CHANCE|%|1,5%]], càng sâu càng tăng, tối đa [[tower.TOWER_RELIC_MAX|%|5%]].',
    'Muốn biết một món cụ thể ở đâu thì gõ tên món vào ô hỏi.'],
  vi: 'Bảo lục là cuốn sổ ghi dị bảo ngươi từng cầm, giữ qua mọi kiếp. Mỗi món mới ghi vào được 5 điểm luân hồi. Chưa có món nào trong Bảo lục thì lần đầu dễ được gấp đôi.',
  lien: ['danh_boss', 'thanh_tuu', 'vo_nhai_uyen', 'tim_do'] },

{ id: 'hang_dich', nhom: 'Sức mạnh', ten: 'Lâu la, tinh anh, boss, trùm khác nhau thế nào',
  tu: 'Tinh anh với boss khác gì nhau; tinh anh là gì; lâu la là gì; trùm là gì; trùm khác boss chỗ nào; hạng địch; quái tinh anh; dấu son cạnh tên địch; elite; hạng quái; phân loại kẻ địch',
  kl: 'Kẻ địch có bốn hạng, từ yếu tới mạnh: lâu la, thường, tinh anh, boss. Trùm là hạng nặng nhất trong boss. Tinh anh và boss có ấn son cạnh tên, trùm có thêm chữ Trùm.',
  bang: () => { const B = hang('loot.LOOT_BUDGET', {}), J = hang('loot.LOOT_JACKPOT_CHANCE', {}), g = k => typeof B?.[k] === 'number' && B.thuong ? `×${so(B[k] / B.thuong)}` : '?', j = k => typeof J?.[k] === 'number' ? pt(J[k]) : '?'; return [['Hạng', 'Đồ rơi so với địch thường', 'Trúng món đúng phẩm'], ...[['Lâu la', 'lau_la'], ['Thường', 'thuong'], ['Tinh anh', 'tinh_anh'], ['Boss', 'boss']].map(([t, k]) => [t, g(k), j(k)])]; },
  b: ['Tinh anh: mạnh hơn địch thường cùng cảnh giới, đáng đánh nhất khi ngươi đã vững.',
    'Boss: đánh ba bước mỗi lượt. Tu sĩ boss từ Kết Đan có bản mệnh, đan, phù như người chơi. Khống chế boss khó hơn và mỗi lần chỉ giữ được 1 lượt.',
    'Trùm: đánh [[combat.ENEMY_OVERLORD.actions|n|4]] bước mỗi lượt và trận nào cũng bày trận pháp. Trùm yêu thú có máu và uy nhân [[combat.ENEMY_OVERLORD.beastHp|n|1,5]].',
    'Trước trận đọc dòng Dự kiến trên màn. Thấy "khó thắng" thì chọn Lui ra ngay, vào trận rồi mới chạy thì tốn hơn.'],
  vi: 'Từ Trúc Cơ trở lên, tỉ lệ trúng món đúng phẩm trong bảng chỉ còn một nửa. Đồ quý vẫn đến từ tinh anh và boss nhiều hơn là cày địch thường.',
  lien: ['danh_boss', 'san_yeu', 'uy_ap', 'bo_chay'] },

{ id: 'san_yeu', nhom: 'Kiếm sống', ten: 'Cách săn yêu thú, chọn con vừa sức',
  tu: 'Cách săn yêu thú; truy tìm yêu thú; săn quái thế nào; lần theo dấu yêu thú; con đầu đàn; chỗ này săn cạn rồi; yêu thú quanh đây đã bị săn cạn; tìm con thú muốn đánh',
  kl: 'Ra nơi hoang dã, bấm Truy tìm rồi chọn đúng loài muốn săn. Trong thành, thôn, tông thì không săn được.',
  b: ['Hỏi mèo "giờ đi săn con nào vừa sức" để có danh sách con đánh được lúc này, kèm nơi ở.',
    'Tới đúng vùng đất của nó, bấm Truy tìm. Mỗi lần mất 1 tới [[encounter.TARGET_HUNT_MAX_MONTHS|n|2]] tháng.',
    'Tìm con đầu đàn thì mất gấp [[encounter.TARGET_HUNT_APEX_FACTOR|n|2]] thời gian, đổi lại đồ rơi tốt hơn.',
    'Một nơi săn được chừng [[encounter.HUNTS_PER_SLOT|n|3]] lần là cạn. Sang nơi khác, vài năm sau quay lại.',
    'Lành thương và mang đan hồi máu trước khi đi.'],
  vi: 'Đồ rơi tính theo cảnh giới và hạng của con vật. Săn con cùng cảnh giới, vừa sức thì lời hơn săn nhiều con yếu.',
  lien: ['linh_thach', 'hang_dich', 'nguyen_lieu', 'ngu_linh'] },

{ id: 'uy_ap', nhom: 'Sức mạnh', ten: 'Uy áp là gì, chênh cảnh giới thì thiệt bao nhiêu',
  tu: 'Uy áp là gì; vượt cấp đánh; đánh vượt cảnh giới; bị uy áp; vượt cấp có được không; đánh người hơn một cảnh giới',
  kl: 'Uy áp là phần lợi của người có cảnh giới cao hơn: đánh đau hơn và ăn đòn nhẹ hơn. Hơn càng xa thì chênh càng nhiều.',
  bang: c => { const f = L('combat/tables')?.uyAp, R = c.canhGioi(), v = c.nv ? c.nv.canhGioi * 4 + (c.nv.tieuCanhGioi ?? 0) : 8; if (typeof f !== 'function') return []; return [['Địch ở', 'Ngươi đánh nó', 'Nó đánh ngươi'], ...[-4, -1, 0, 1, 2, 4].map(d => v + d).filter(x => x >= 0 && x < R.length * 4 && x < 24).map(x => [tenCG(x >> 2, x % 4), `×${so(im(() => f(v, x), 1))}`, `×${so(im(() => f(x, v), 1))}`])]; },
  b: ['Địch hơn một tầng nhỏ: vẫn đánh được nếu đồ tốt.',
    'Địch hơn một cảnh giới: chỉ đánh khi thật cần, hiệu ứng khống chế lên nó cũng giảm một nửa.',
    'Địch hơn từ hai cảnh giới: đừng đánh. Thua có thể chết, hơn ba cảnh giới thì không chạy thoát được.'],
  vi: 'Uy áp nhân thẳng vào sát thương hai phía, nên lên được một tầng nhỏ có khi lợi hơn mua một món đồ.',
  lien: ['hang_dich', 'chien_dau', 'khac_he', 'bo_chay'] },

{ id: 'phap_luc', nhom: 'Sức mạnh', ten: 'Pháp lực là gì, vì sao cộng nhiều mà ít mạnh thêm',
  tu: 'Pháp lực là gì; sức chứa pháp lực; pháp lực khác linh lực thế nào; cộng pháp lực mà không mạnh; pháp lực bị nén; phần vượt; cộng khí huyết nhiều quá; giới hạn chỉ số từ đồ; pháp lực gốc',
  kl: 'Pháp lực làm mọi chiêu mạnh lên theo phần trăm. Linh lực là thứ để trả khi ra chiêu. Pháp lực cộng quá sức chứa thì phần dư chỉ còn ăn một phần ba.',
  tt: c => im(() => { const p = goi('balance/combat', 'spellPower', c.nv.canhGioi, c.nv.tieuCanhGioi), ll = c.kinhMach()?.linhLuc; return [p ? `Pháp lực gốc của ngươi ở ${tenCG(c.nv.canhGioi, c.nv.tieuCanhGioi)}: ${so(p, 1)}.` : '', ll ? `Linh lực mỗi lượt của ngươi: ${so(ll, 1)}.` : ''].filter(Boolean); }, []),
  b: ['Sức chứa pháp lực ngang chuẩn cảnh giới là [[combat.PHAP_LUC_CAPACITY|%|50%]]. Linh lực mỗi lượt càng cao thì sức chứa càng lớn.',
    'Muốn cộng nhiều pháp lực thì lắp thêm tâm pháp sinh linh lực đi kèm.',
    'Khí huyết từ đồ cũng có mức: quá +200% (thể tu +300%) thì phần dư bị nén. Tới đó chuyển sang hộ thể, thuẫn, hồi máu.',
    'Món phẩm thấp bị chặn sức khi ngươi lên cảnh giới cao, có cộng thêm pháp lực cũng không cứu được. Thay món đó.'],
  vi: 'Kẻ địch cũng chịu đúng luật này. Dị hỏa, ý cảnh nhân sau cùng nên không bị sức chứa chặn.',
  lien: ['linh_luc', 'chien_dau', 'kinh_mach', 'chon_do'] },

{ id: 'bo_mon', nhom: 'Sức mạnh', ten: 'Bộ món là gì, cách gom đủ bộ',
  tu: 'Bộ món là gì; gom đủ bộ; thưởng bộ; đủ bộ được gì; mặc đủ set; đồ theo bộ; ghép bộ; bộ hai món; bộ ba món',
  kl: 'Bộ món là vài công pháp, pháp khí cùng một nhóm. Lắp từ 2 món cùng bộ trên kinh mạch thì được thưởng, đủ bộ thì thưởng lớn hơn.',
  tt: c => boDaCo(c).slice(0, 3).map(x => `${x.b.ten}: ngươi có ${lietKe(x.co.map(ten))}${x.lap.length ? ` (đang lắp ${x.lap.length})` : ''}, còn thiếu ${lietKe(x.b.mon.filter(i => !x.co.includes(i)).map(ten)) || 'không món nào'}.`),
  b: ['Bấm vào món, đọc phần tên bộ để biết các món còn lại.',
    'Lắp các món cùng bộ lên kinh mạch và để chúng nối thông về đan điền. Để trong túi thì không tính.',
    'Gõ tên từng món còn thiếu vào ô hỏi để biết lấy ở đâu.'],
  vi: 'Phần thưởng thường là một ít chỉ số và làm một chiêu trong bộ mạnh thêm. Đừng bỏ món mạnh hơn hẳn chỉ để cho đủ bộ.',
  lien: ['kinh_mach', 'chon_do', 'tim_do'] },

{ id: 'danh_theo_he', nhom: 'Sức mạnh', ten: 'Cách đánh của từng hệ linh căn',
  tu: 'Cách đánh từng hệ; lối chơi theo hệ; hệ này đánh kiểu gì; lối chơi hệ lôi; đòn nào đi với đòn nào',
  kl: 'Tìm một món gắn trạng thái lên địch và một món đánh mạnh thêm nhờ trạng thái đó. Hai món nên cùng hệ với linh căn của ngươi.',
  tt: c => { const h = heTa(c); return h.length ? [`Linh căn của ngươi hệ ${lietKe(h.map(tenHe))}, xem dòng đó trong bảng.`] : []; },
  bang: () => [['Hệ', 'Lối đánh', 'Món tiêu biểu'], ['Kim', 'Gắn Phá giáp rồi đập mạnh', 'Phá Giáp Toản, Bạch Hổ Đao'], ['Mộc', 'Chồng độc rồi cho độc nổ một lượt', 'Thanh Tùng Châm Quyết'], ['Thủy', 'Gắn ấn nước, chịu đòn rồi trả', 'Tỏa Long Thủ, Hóa Long Trượng'], ['Hỏa', 'Thiêu cả bầy rồi cho nổ', 'Ly Hỏa Hoàn Đao, Hỏa Lân Trượng'], ['Thổ', 'Dựng thuẫn, dồn thế rồi đánh lan', 'Hậu Thổ Thuẫn, Bôn Thạch Quyền'], ['Lôi', 'Đặt Lôi ấn rồi kích cho nổ', 'Tử Điện Thoa, Dẫn Kiếp Lôi Kỳ'], ['Băng', 'Chồng Hàn khí rồi đập vỡ', 'Hàn Vụ Chưởng, Huyền Băng Chỉ'], ['Phong', 'Né đòn rồi đánh trả', 'Mê Tung Bộ, Lưu Vân Quyết'], ['Ám', 'Đánh úp từng kẻ, chặn hồi máu', 'Dạ Tức Quyết, Âm Triều Chưởng']],
  b: ['Đọc dòng nét trên món. Câu kiểu "khi có chuyện này thì được cái kia" cho biết nên ghép với món nào.',
    'Đánh boss thì chọn kiểu Phá giáp rồi đập: boss không đóng băng được nên hệ Băng thiệt hơn.',
    'Hỏi mèo "linh căn lôi nên dùng công pháp nào" (thay bằng hệ của ngươi) để có tên món lấy được lúc này.'],
  vi: 'Đòn nổ và đòn đập ăn hết trạng thái đang có trên địch, nên phải gắn lại từ đầu mới đánh lần nữa.',
  lien: ['khac_he', 'hieu_ung', 'chon_do', 'linh_can'] },

{ id: 'doi_pham', nhom: 'Tu luyện', ten: 'Nhập thế sống đời phàm là gì, được lợi gì',
  tu: 'Nhập thế sống đời phàm là sao; đời phàm là gì; nhập thế là gì; sống đời người thường; phong ấn tu vi sống như phàm nhân; làm nông dân tiều phu; đời phàm được gì; có nên nhập thế không; đời phàm chọn nghề gì',
  kl: 'Nhập thế là phong ấn tu vi để sống vài năm như người thường. Hết đời phàm thì được cộng chỉ số vĩnh viễn và phá bớt bình cảnh.',
  tt: c => { const s = im(() => goi('mortal_life/index', 'mortalLifeBlock', c.ctx)); return c.nv && typeof s === 'string' && s ? [`Ngươi chưa nhập thế được lúc này: ${s.charAt(0).toLowerCase() + s.slice(1)}.`] : []; },
  b: ['Điều kiện: từ Trúc Cơ, đang kẹt bình cảnh ở đỉnh cảnh giới, và đứng ở thôn hoặc trấn. Lúc đó có khi gặp dịp Nhập thế.',
    'Chọn sống ngắn ([[mortal_life.MORTAL_TURNS_SHORT|n|4]] chặng) hay trọn đời ([[mortal_life.MORTAL_TURNS_FULL|n|10]] chặng, mỗi chặng vài năm). Trọn đời được thưởng gấp đôi.',
    'Nghề quyết định chỉ số được cộng: nông phu, tiều phu cho căn cốt; ngư phủ, thợ rèn cho thần thức; thầy đồ cho ngộ tính; thầy thuốc cho đạo tâm; buôn bán cho khí vận; tiểu nhị cho thân pháp.',
    'Giữ kế sinh nhai, tình thân và lòng yên ổn đều cao. Mục nào cao thì được thêm khí vận, đạo tâm; lòng bất an quá thì dính tâm ma.'],
  vi: 'Mỗi cảnh giới chỉ nhập thế được một lần, cả kiếp tối đa [[mortal_life.MORTAL_LIFE_MAX|n|2]] lần. Năm sống đời phàm vẫn tính vào tuổi, nên sắp hết thọ thì đừng chọn trọn đời.',
  lien: ['tu_vi_day', 'chi_so', 'tho_nguyen'] },

{ id: 'kiem_tra', nhom: 'Mới chơi', ten: 'Cách game tính thành bại khi chọn trong sự kiện',
  tu: 'Kiểm tra chỉ số trong sự kiện; vì sao chọn mà hay hụt; tỉ lệ thành công của lựa chọn; lựa chọn ghi khó dễ là sao; vừa sức là bao nhiêu phần trăm; thành công có giá; hiện phần trăm lựa chọn',
  kl: 'Mỗi lựa chọn so một chỉ số của ngươi với độ khó. Ngang nhau là 50%, mỗi điểm chênh cộng hoặc trừ 3%.',
  tt: c => c.nv ? [`Thần thức của ngươi là ${so(im(() => goi('character/stats', 'chiSo', c.nv, 'than_thuc', TT.content)) ?? c.nv.chiSo?.than_thuc, 0)}. Từ 40 thì game ghi rõ phần trăm, từ 15 thì ghi dễ, vừa sức hoặc khó.`] : [],
  b: ['Thấp nhất là 5%, cao nhất thường là 95%, nên không có gì chắc hẳn.',
    'Cảnh giới cũng tính: hơn một cảnh giới bằng 15 điểm chỉ số, hơn một tầng nhỏ bằng 4 điểm.',
    'Chữ "dễ" là từ 70%, "vừa sức" là từ 40%, "khó" là dưới 40%.',
    'Hụt sát nút thì có khi vẫn thành nhưng phải trả giá, như mất máu hoặc mất đồ.'],
  vi: 'Vì vậy nên chọn cách dùng chỉ số cao nhất của mình, dù lời kể nghe kém oai hơn.',
  lien: ['chi_so', 'su_kien', 'nhap_mon'] },

{ id: 'treo_thuong', nhom: 'Kiếm sống', ten: 'Bảng treo thưởng là gì, cách nhận việc',
  tu: 'Bảng treo thưởng là gì; nhận treo thưởng ở đâu; nhận việc trong thành; bỏ việc treo thưởng thì sao; quá hạn treo thưởng',
  kl: 'Vào thôn, trấn hoặc thành, mở Bảng treo thưởng ở mục Thường nhật rồi nhận việc. Xong việc được linh thạch và danh vọng.',
  b: ['Mỗi bảng có 2 tới 3 việc, đổi mới mỗi năm.',
    'Nhận cùng lúc tối đa [[encounter.BOUNTY_MAX_TAKEN|n|3]] việc. Hạn thường là [[encounter.BOUNTY_DEFAULT_DEADLINE|n|3]] năm.',
    'Xem đường đi trước khi nhận. Việc ở xa có khi ăn hết hạn.',
    'Còn yếu thì tránh việc phải đánh người.'],
  vi: 'Nhận rồi bỏ, hoặc để quá hạn, là mất danh vọng. Không chắc làm được thì đừng nhận.',
  lien: ['linh_thach', 'san_yeu', 'danh_hieu'] },

{ id: 'dac_san', nhom: 'Kiếm sống', ten: 'Cách buôn đặc sản kiếm lời',
  tu: 'Đặc sản là gì; buôn đặc sản; mua đặc sản ở đâu; bán đặc sản ở đâu; buôn chuyến; buôn hàng giữa các nước; thương nhân',
  kl: 'Đặc sản là hàng riêng của từng nước: mua ở nước gốc giá rẻ, đem sang nước khác bán được gấp đôi, qua bên kia biển càng cao.',
  tt: c => { const g = im(() => hang('economy.DAC_SAN_GOC', .6)), x = hang('economy.DAC_SAN_XA', 2), k = hang('economy.DAC_SAN_KHAC_THO', 2.5), b = hang('economy.TY_LE_BAN', .6); return [`Mua ở nước gốc ${pt(g)} giá gốc. Bán ở nước khác ${pt(x * b)}, bên kia biển ${pt(k * b)}.`]; },
  bang: () => { const N = new Map(); for (const i of TT.content.items.values()) if (i.xuat_xu) (N.get(i.xuat_xu) ?? N.set(i.xuat_xu, []).get(i.xuat_xu)).push(i); return N.size ? [['Nước', 'Đặc sản (giá gốc)'], ...[...N].map(([n, a]) => [im(() => TT.content.quocGia.get(n)?.ten) ?? im(() => L('kernel/labels').TEN_QUOC_GIA[n]) ?? '?', a.sort((p, q) => (p.gia ?? 0) - (q.gia ?? 0)).map(i => `${i.ten} (${so(i.gia ?? 0)})`).join(', ')])].filter(r => r[0] !== '?') : []; },
  b: ['Nhân tiện đi xa thì mua theo vài món. Đừng đi chỉ để buôn, vì đi đường cũng tốn năm.',
    'Mỗi nơi chỉ mua được ít món mỗi loại, nên mua nhiều loại.',
    'Chia ra bán ở vài nước. Dồn một chỗ thì giá tụt.'],
  vi: 'Buôn đặc sản hợp nhất với người đi lại nhanh và có túi rộng.',
  lien: ['ban_do', 'linh_thach', 'di_chuyen'] },

{ id: 'danh_hieu', nhom: 'Người và đời', ten: 'Danh vọng và danh hiệu là gì, cách kiếm',
  tu: 'Danh vọng là gì; danh hiệu là gì; kiếm danh hiệu; tăng danh vọng với nước; danh vọng cao được gì; bậc danh vọng; thân thiện tôn kính; giá rẻ nhờ danh vọng; biệt hiệu',
  kl: 'Danh vọng là một nơi hay một thế lực quý ngươi tới đâu. Danh hiệu là biệt hiệu nhận được khi làm một việc đủ nhiều lần.',
  bang: () => { const T1 = L('character/danh_vong')?.TEN_BAC_DANH_VONG, R = hang('social.REPUTATION_RANK', null); return T1 && R ? [['Bậc danh vọng', 'Mức điểm'], [T1.tu_thu, `${so(R.enemy)} trở xuống`], [T1.lanh_nhat, `${so(R.enemy)} tới ${so(R.cold)}`], [T1.trung_lap, `${so(R.cold)} tới ${so(R.friendly)}`], [T1.than_thien, `${so(R.friendly)} tới ${so(R.revered)}`], [T1.ton_kinh, `${so(R.revered)} trở lên`]] : []; },
  b: ['Danh vọng tăng khi làm treo thưởng, giúp người, thắng đại bỉ. Tụt khi bỏ việc đã nhận, cướp, hại người của họ.',
    'Danh vọng cao thì mua rẻ hơn và người ở đó dễ thân. Tới Tử thù thì bị cấm cửa, bị săn.',
    'Danh hiệu riêng đến từ chuyện đời thường: câu được cá hiếm, thắng cao thủ cờ, chơi với trẻ con, làm việc vặt giỏi, thắng bạc.',
    'Đứng đầu một tông hay một nhà thì tông, nhà đó cũng có danh hiệu riêng, cho cả thế lực được lợi.'],
  vi: 'Mỗi nước và mỗi yêu tộc tính danh vọng riêng, nên bị ghét ở nơi này vẫn sống yên ở nơi khác.',
  lien: ['thu_oan', 'nhan_mach', 'treo_thuong'] },

{ id: 'thien_menh', nhom: 'Luân hồi', ten: 'Thiên mệnh và xuất thân là gì, có nên mua không',
  tu: 'Thiên mệnh là gì; thiên mệnh có nên mua không; có nên mua thiên mệnh; xuất thân là gì; chọn xuất thân; mua xuất thân; chọn linh căn kiếp sau; định một hệ; quyền thiên mệnh',
  kl: 'Thiên mệnh là quyền tự chọn khi sinh ra kiếp mới: chọn nước, xuất thân, hệ linh căn, phẩm linh căn, thể chất. Mới chơi thì để sau, mua Thiên tư, Thọ, Túc tuệ trước.',
  bang: () => { const a = [...(TT.content.moKhoa?.values?.() ?? [])].filter(x => /^Thiên mệnh/.test(x.ten)); return a.length ? [['Quyền', 'Giá (điểm luân hồi)'], ...a.map(x => [x.ten.replace(/^Thiên mệnh: ?/, ''), so((x.nac ?? x.cap ?? [])[0]?.gia ?? Object.values(x).find(Array.isArray)?.[0]?.gia)])] : []; },
  b: ['Mở Bến Vong Xuyên lúc hết kiếp để mua. Một số quyền chỉ mở sau vài kiếp hoặc sau khi từng lên Kết Đan.',
    'Kiếp nào bật quyền Thiên mệnh thì kiếp đó không được nhân 1,2 điểm luân hồi. Vì vậy chỉ bật khi thật cần.',
    'Mua một xuất thân thì xuất thân đó mới vào danh sách rút. Muốn chắc ra nó thì cần thêm quyền chọn xuất thân.'],
  vi: 'Xuất thân là hoàn cảnh lúc sinh: con nhà nông, con cháu thế gia, tán tu… Nó quyết định đồ ban đầu, người thân và vài chuỗi chuyện riêng.',
  lien: ['luan_hoi', 'linh_can', 'the_chat', 'do_kho'] },

{ id: 'thanh_tuu', nhom: 'Luân hồi', ten: 'Thành tựu và Bảo lục là gì, được lợi gì',
  tu: 'Thành tựu là gì; thành tựu được gì; bảo lục là gì; làm thành tựu; xem thành tựu ở đâu; thành tựu cho bao nhiêu điểm; achievement; gom đủ bảo lục',
  kl: 'Thành tựu là mốc làm được lần đầu, đổi ra điểm luân hồi. Bảo lục là sổ ghi các dị bảo ngươi từng cầm. Cả hai giữ qua mọi kiếp.',
  tt: () => { const n = im(() => TT.content.thanhTuu.size); return n ? [`Bản game này có ${n} thành tựu.`] : []; },
  b: ['Lần đầu lên Trúc Cơ được 10 điểm, Kết Đan 20, Nguyên Anh 40, Hóa Thần 80.',
    'Mỗi dị bảo lần đầu cầm được 5 điểm.',
    'Từ Bảo lục chọn được một món bất diệt mang sang kiếp sau. Mua mục Bảo vật theo hồn ở Bến Vong Xuyên thì mang được nhiều hơn.'],
  vi: 'Độ khó Tuyệt Mệnh không cho điểm luân hồi. Kiếp xấu cũng nên ráng lên Trúc Cơ rồi hãy bỏ, vì bỏ trước đó thì mất phần điểm cảnh giới.',
  lien: ['luan_hoi', 'di_bao', 'thien_menh'] },

{ id: 'tong_an', nhom: 'Tông môn', ten: 'Vì sao có tông môn không hiện trên bản đồ',
  tu: 'Tông môn ẩn; tông ẩn là gì; không thấy tông trên bản đồ; kiếp trước có tông này kiếp này không thấy; tìm tông tà ở đâu; ma tông ở đâu; tìm tông độc, quỷ, thi, hợp hoan',
  kl: 'Vài tông tà, ma ở nơi hoang vắng ẩn sẵn trên bản đồ. Phải nghe tin hoặc có người quen mời thì tông mới hiện ra.',
  b: ['Muốn tìm thì ở quanh vùng đó mà đợi tin Tông môn tuyển đồ. Mỗi tông tuyển 8 tới 15 năm một kỳ, ở quá xa thì tin không tới.',
    'Nghe tin rồi thì đi tới ngay. Hết việc mà chưa ghé là tông lại ẩn.',
    'Ghé một lần thì tới hết kiếp đều thấy khi ở trong tầm đi. Sang kiếp mới thì ẩn lại từ đầu.'],
  vi: 'Tông bị diệt thật thì để lại phế tích ở chỗ cũ, kiếp sau vẫn còn nguyên.',
  lien: ['vao_tong', 'ta_tu', 'ma_khi'] },

{ id: 'noi_nghiep', nhom: 'Người và đời', ten: 'Cách giữ đồ đệ và chọn người nối nghiệp',
  tu: 'Đồ đệ phản bội; đồ đệ bỏ đi; giữ đồ đệ; người nối nghiệp; truyền thừa là gì; truyền lại cho đời sau; chết rồi tông ai giữ; chọn người kế vị; đồ đệ báo thù cho mình; lập người thừa kế',
  kl: 'Giữ hảo cảm của đồ đệ trên [[disciple.DISCIPLE_BETRAY_AFFINITY|n|30]] thì họ không phản. Đứng đầu tông hay gia tộc thì chọn sẵn người nối nghiệp, ngươi mất họ lên thay.',
  b: ['Nhận đồ đệ: ngươi từ Trúc Cơ, hảo cảm từ [[disciple.DISCIPLE_ACCEPT_AFFINITY|n|40]], và họ thấp hơn ngươi ít nhất một cảnh giới.',
    'Tặng họ công pháp, pháp khí, đan. Họ ra trận dùng ngay món ngươi tặng.',
    'Họ sắp đột phá thì gửi thư chờ ngươi về hộ pháp. Có ngươi thì dễ thành hơn.',
    'Hảo cảm từ [[disciple.DISCIPLE_AVENGE_AFFINITY|n|70]] thì họ có khi tự đi báo thù cho ngươi.',
    'Đứng đầu một thế lực: vào màn quản lý chọn người kế vị. Không chọn thì game tự lấy người trong nhà, trong tông.'],
  vi: 'Hảo cảm xuống dưới mức đó thì đồ đệ có thể bỏ đi, nặng thì phản lại.',
  lien: ['nhan_mach', 'lap_tong', 'con_cai'] },

{ id: 'gia_toc', nhom: 'Người và đời', ten: 'Sinh trong gia tộc thì được gì, cách nhờ nhà giúp',
  tu: 'Gia tộc là gì; sinh trong gia tộc; con cháu thế gia được gì; bổng gia tộc; đồ gia truyền; khố phòng là gì; mua đồ trong khố phòng; cha mẹ anh em; tranh ngôi gia chủ; khách khanh của nhà',
  kl: 'Sinh trong thế gia thì hằng năm có bổng, tới Trúc Cơ được nhận đồ gia truyền, và gặp nguy có khi được nhà cứu.',
  b: ['Về phủ của nhà để nhận bổng và nói chuyện với người thân.',
    'Khố phòng là kho bán đồ trong phủ, chỉ mở cho người nhà và khách khanh, mười năm đổi hàng một lần.',
    'Lên Trúc Cơ thì về nhà nhận đồ gia truyền.',
    'Muốn đứng đầu thì xin lập làm người kế, hoặc tranh ngôi Gia Chủ. Làm hại nhà thì bị từ mặt.'],
  vi: 'Xuất thân khác cũng có cha mẹ, anh em hoặc người nuôi dạy, chỉ là không có phủ và bổng.',
  lien: ['lap_tong', 'noi_nghiep', 'thien_menh'] },

{ id: 'loai_de', nhom: 'Ngự linh', ten: 'Sáu loại ngự linh khác nhau thế nào, nên nuôi loại nào',
  tu: 'Sáu loại đệ; có mấy loại ngự linh; loại ngự linh nào mạnh; ngự thú khác linh thú; cổ trùng khác khôi lỗi; thi khôi là gì; quỷ hồn là gì; khôi lỗi là gì; cổ trùng là gì; nên nuôi loại nào; các loại đệ',
  kl: 'Mới chơi thì nuôi linh thú, vì ai cũng dùng được và một con đã khỏe. Năm loại kia cần tâm pháp đúng loại, nhưng ra trận được cả đàn.',
  bang: () => [['Loại', 'Lấy từ đâu', 'Lớn lên nhờ'], ['Linh thú', 'ấp trứng, bắt', 'cho ăn, chơi cùng, đánh trận'], ['Ngự thú', 'bắt thú hoang', 'đánh trận, tiến hóa'], ['Cổ trùng', 'trứng trùng, bắt', 'cho ăn, nuốt đồng loại'], ['Khôi lỗi', 'tự luyện', 'lắp bộ phận tốt hơn'], ['Thi khôi', 'luyện từ xác', 'chôn ở nơi âm khí'], ['Quỷ hồn', 'thu hồn, luyện', 'ăn oán hồn']],
  b: ['Linh thú, ngự thú, cổ trùng là loài sống: tự lớn và tiến hóa được.',
    'Khôi lỗi, thi khôi, quỷ hồn là đồ luyện: lớn chậm, nhưng từ Trúc Cơ mỗi cảnh giới có thêm ô chiêu.',
    'Hỏi mèo "nên nuôi con gì" để có tên con hợp với linh căn của ngươi.'],
  vi: 'Thi khôi và quỷ hồn thuộc lối tà, mang ra ngoài dễ bị nghi.',
  lien: ['ngu_linh', 'ap_trung', 'ma_khi'] },

{ id: 'moi_035', nhom: 'Mới chơi', ten: 'Bản 0.3.5 có gì mới so với bản trước',
  tu: 'Bản mới có gì; 0.3.5 có gì mới; phiên bản mới; update mới; game đổi những gì; nghỉ lâu quay lại; patch note',
  kl: 'Bản 0.3.5 làm lại bốn nghề luyện đan, chế phù, luyện bảo, trận pháp. Đồ tự luyện chia ba hạng và khó hơn trước.',
  tt: () => TT?.gameVersion ? [`Ngươi đang chơi bản ${TT.gameVersion}.`] : [],
  b: ['Đồ có ba hạng Hạ, Trung, Thượng. Hạng Trung mạnh bằng đồ cũ. Mũi tên đỏ trên món là hạng Hạ, mũi tên xanh là hạng Thượng.',
    'Cảnh giới cao không còn làm luyện dễ hơn. Chỉ tính bậc nghề, chỉ số, lò, lửa và nơi luyện.',
    'Lên bậc nghề rồi mới đột phá: mỗi lần đột phá, nghề nào theo kịp cảnh giới thì được thêm một tâm đắc.',
    'Túi trữ vật nâng được 2 lần, chắc thành. Không biết nghề thì thuê thợ ở lò rèn.',
    'Trận bàn dùng trong trận mà thắng, trận nhãn chưa vỡ, thì thu lại được.'],
  vi: 'Kiếp đang chơi vẫn chơi tiếp được: đồ cũ tính là hạng Trung, bậc nghề và bí phương giữ nguyên.',
  lien: ['hang_do', 'tam_dac', 'khao_hach', 'nang_cap'] },
);
// ===== Lộ Trình, thiên kiếp, quyết đấu, Đại Kiếp của mod Vạn Giới Cảnh từ bản 3. Chỉ hiện khi mod đang bật có các phần này. =====
// Con số dưới đây chép theo luật của mod 3.1/3.2; tiến độ thì đọc từ save (run.flags lt_*), nên mod đổi luật thì bài có thể lệch.
const LT = {
  PHU: 'item.canh_gioi_van_gioi_lt_phu',
  co: () => im(() => coMod(MOD_VG) && TT.content.items.has(LT.PHU), false),
  CUA: [5, 9, 20, 29, 39, 44],                                    // cảnh giới cuối mỗi giới: phải hạ tướng trấn giới
  DOT: [0, 1, 2, 2, 2, 4, 3, 3, 3, 4, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 3, 3, 3, 3, 3, 3, 3, 3, 4, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 3, 3, 3, 3, 4],
  DK: [['Huyết Nguyệt Thú Triều', 3], ['Ma Uyên Xâm Thế', 6], ['Phong Thần Sát Kiếp', 10], ['Tiên Ma Đại Chiến', 15], ['Chư Thần Hoàng Hôn', 21], ['Khai Thiên Lượng Kiếp', 30], ['Vô Lượng Chung Kiếp', 40], ['Vạn Giới Thời Không Chi Kiếp', 44]],
  TRAN_DK: [5, 5, 6, 6, 7, 8, 9, 10],
  muc: r => r < 6 ? [5, 20, 60, 200, 500, 1000][r] : 300 * (r - 1),
  canTran: r => r < 6 ? 3 : r < 21 ? 5 : r < 40 ? 7 : 10,
  canDau: r => r < 21 ? 1 : r < 40 ? 2 : 3,
  tenR: (c, r) => c.canhGioi()[r]?.ten ?? 'cảnh giới kế',
};
// Đọc tiến độ từ save. Trả null nếu không có nhân vật hoặc mod không có Lộ Trình.
function ltTienDo(c) {
  if (!c.nv || !LT.co()) return null;
  const nv = c.nv, f = c.run.flags ?? {}, r = nv.canhGioi, n = k => Number(f[k]) || 0, dem = k => n('lt_canh') === r + 1 ? n(k) : 0, cuoi = c.canhGioi().length - 1;
  const can = goi('kernel/realms', 'tuViCan', r, nv.tieuCanhGioi), dinh = (L('kernel/realms')?.TIEU_CANH_GIOI?.length ?? 4) - 1, vien = r > 0 && nv.tieuCanhGioi >= dinh && can > 0 && nv.tuVi >= can;
  const viec = r < 1 || r >= cuoi ? [] : [
    { ten: 'Trảm địch', co: Math.min(dem('lt_tran'), LT.canTran(r)), can: LT.canTran(r) },
    { ten: 'Quyết đấu', co: Math.min(dem('lt_dau'), LT.canDau(r)), can: LT.canDau(r) },
    { ten: 'Hộ Kiếp Trận', co: Math.min(dem('lt_phap'), 1), can: 1, gia: 4 * LT.muc(r) },
    ...(LT.CUA.includes(r) ? [{ ten: 'Hạ tướng trấn giới', co: Math.min(dem('lt_tuong'), 1), can: 1 }] : []),
    ...(r === cuoi - 1 ? [{ ten: 'Vượt Đại Kiếp cuối', co: n('lt_dk_xong') >> 7 & 1, can: 1 }] : []),
  ];
  const xong = n('lt_dk_xong'), k = n('lt_dk') - 1, du7 = (xong & 127) === 127;
  return { r, cuoi, vien, viec, thieu: viec.filter(x => x.co < x.can), kiep: n('lt_kiep') === r + 1, dot: LT.DOT[r] ?? 3, phu: Number(nv.tuiDo?.[LT.PHU]) || 0, thu: !!n('lt_thu'),
    dk: LT.DK[k] ? { k, ten: LT.DK[k][0], hoi: n('lt_dk_hoi'), cd: n('lt_dk_cd'), kk: n('lt_dk_kk'), tran: Math.max(0, Math.min(LT.TRAN_DK[k], n('lt_t_tran') - n('lt_dk_moc'))), canTran: LT.TRAN_DK[k] } : null,
    xong, mo: LT.DK.map(([ten, tu], i) => ({ i, ten, tu, qua: !!(xong & (1 << i)), mo: r >= tu && (i < 7 || du7) })), kimLuan: Number(nv.vgKimLuan) || 0 };
}
const ltCau = x => `${x.ten}${x.can > 1 ? ` ${x.co}/${x.can}` : ''}${x.gia ? ` (${so(x.gia, 0)} linh thạch)` : ''}`;
KT.push(...[
{ id: 'vg_lo_trinh', ten: 'Lộ Trình: việc phải xong mới được đột phá',
  tu: 'lộ trình; lộ trình tu luyện; lộ trình chưa đủ; nhiệm vụ chính của mod; không đột phá được vì lộ trình; trảm địch; hộ kiếp trận; bày trận hộ kiếp; thí luyện; trấn giới; tướng trấn giới; điều kiện đột phá mod vạn giới; việc phụ lộ trình; kết giao; tàng kinh; du ngoạn; trừ hại; vượt cấp; nghịch thiên; bảng lộ trình',
  kl: c => { const t = ltTienDo(c); if (!t || !t.viec.length) return 'Mod Vạn Giới bản mới thêm bảng Lộ Trình: mỗi cảnh giới có vài việc chính, xong hết mới được xung kích lên cảnh giới sau.';
    return `Ở ${LT.tenR(c, t.r)}, muốn xung kích lên ${LT.tenR(c, t.r + 1)} phải xong: tu vi viên mãn, ${lietKe(t.viec.map(x => x.ten === 'Trảm địch' ? `thắng ${x.can} trận với địch không kém ngươi quá một đại cảnh giới` : x.ten === 'Quyết đấu' ? `thắng ${x.can} trận quyết đấu` : x.ten === 'Hộ Kiếp Trận' ? `nộp ${so(x.gia, 0)} linh thạch bày Hộ Kiếp Trận` : x.ten.toLowerCase()))}.`; },
  tt: c => { const t = ltTienDo(c); if (!t || !t.viec.length) return []; return [t.thieu.length ? `Ngươi còn thiếu: ${lietKe(t.thieu.map(ltCau))}.` : 'Ngươi đã xong hết việc chính của cảnh giới này.', t.vien ? 'Tu vi đã viên mãn.' : 'Tu vi chưa viên mãn, cứ làm dần các việc kia trong lúc tu.']; },
  b: ['Bấm nút Mod trong game, mở "Lộ Trình". Tab Lộ trình có nút cho từng việc.',
    'Trảm địch: bấm "Thí luyện" (mỗi năm một lần) hoặc cứ đi săn. Trận nào thắng địch cùng cảnh giới hoặc kém một bậc đều được tính.',
    'Quyết đấu: bấm "Tìm đấu" (mỗi năm một lần) hoặc nhận chiến thư. Chọn Luận bàn là an toàn nhất.',
    'Hộ Kiếp Trận: bấm "Bày trận", trả linh thạch một lần cho mỗi cảnh giới.',
    'Xong việc nào thì bấm "Nhận" lấy thưởng. Quên nhận thì lúc lên cảnh giới mod tự trao.',
    'Đủ hết thì bế quan tới viên mãn rồi xung kích như thường. Xung kích xong còn phải qua thiên kiếp.'],
  vi: 'Bộ đếm tính lại từ đầu mỗi khi lên một đại cảnh giới. Tab "Việc phụ" làm lúc nào cũng được và không chặn đột phá. Số ở đây mèo tính theo bản mod 3.1 và 3.2, bảng Lộ Trình trong mod là số đúng nhất.',
  lien: ['vg_thien_kiep', 'vg_quyet_dau', 'vg_dai_kiep', 'dot_pha'] },
{ id: 'vg_thien_kiep', ten: 'Thiên kiếp: xung kích xong còn phải độ kiếp',
  tu: 'thiên kiếp; độ kiếp; thiên kiếp giáng lâm; ngự kiếp phù; mây kiếp; kiếp lôi; thua thiên kiếp; đột phá xong chưa lên cảnh giới; bình cảnh vỡ mà chưa lên; mấy đợt kiếp; đợt thiên kiếp; lấy ngự kiếp phù ở đâu; thiên đạo hóa thân',
  kl: c => { const t = ltTienDo(c); return `Từ Luyện Khí trở lên, xung kích thành công thì chưa lên ngay: phải đánh qua thiên kiếp, qua rồi mới thật sự lên cảnh giới.${!t || t.r < 1 || t.r >= t.cuoi ? '' : t.r === t.cuoi - 1 ? ` Riêng lần lên ${LT.tenR(c, t.cuoi)} thì không có thiên kiếp: đã qua Đại Kiếp cuối là lên thẳng.` : ` Từ ${LT.tenR(c, t.r)} lên ${LT.tenR(c, t.r + 1)} là ${t.dot} đợt.`}`; },
  tt: c => { const t = ltTienDo(c); if (!t) return []; return [t.kiep ? (t.vien ? 'Thiên kiếp đang chờ ngươi. Mở Mod, Lộ Trình, bấm Độ kiếp.' : 'Thiên kiếp đang chờ, nhưng tu vi đã hao. Tu đầy lại rồi mới độ kiếp được.') : '', `Ngươi có ${so(t.phu, 0)} Ngự Kiếp Phù.`, [1, 3, 4].includes(t.r) && t.viec.some(x => x.ten === 'Hộ Kiếp Trận') ? 'Ở cảnh giới này, bày Hộ Kiếp Trận rồi bấm Nhận là được một lá Ngự Kiếp Phù.' : ''].filter(Boolean); },
  b: ['Khi hộp "Thiên kiếp giáng lâm" hiện, bấm "Độ kiếp". Bấm "Để sau" thì vào Mod, Lộ Trình bấm sau cũng được.',
    'Trước khi vào: chữa hết thương, lắp chiêu mạnh nhất. Mục Sao lưu của mèo tự cất một bản ngay trước lúc độ kiếp.',
    'Mỗi lá Ngự Kiếp Phù bỏ qua một đợt. Đợt cuối luôn phải tự đỡ, nên chỉ đốt phù khi ngươi chắc thắng được đợt cuối.',
    'Thua hoặc bỏ chạy: bị thương và mất 25% tu vi. Dưỡng thương, tu đầy lại rồi độ lần nữa, không phải xung kích lại. Nhưng lần sau đánh lại từ đợt 1, và phù đã đốt thì không được trả.',
    'Thắng: lên cảnh giới, phẩm chất đột phá giữ như lúc phá quan, kèm một khoản linh thạch.'],
  vi: 'Ngự Kiếp Phù có từ: thưởng việc Hộ Kiếp Trận ở Luyện Khí, Kết Đan và Nguyên Anh (cảnh giới khác thì thưởng đan phá cảnh), nhiệm vụ Quyết đấu, việc phụ "Danh chấn tứ phương" và "Kết giao", thắng Sinh tử trạng, và 3 lá sau mỗi Đại Kiếp. Số đợt: cảnh giới thấp 1 tới 2 đợt, về sau 3 đợt, cảnh giới cuối mỗi giới 4 đợt.',
  lien: ['vg_lo_trinh', 'vg_dai_kiep', 'dot_pha'] },
{ id: 'vg_quyet_dau', ten: 'Quyết đấu và chiến thư',
  tu: 'quyết đấu; chiến thư; luận bàn; đặt cược quyết đấu; sinh tử trạng; tìm người quyết đấu; ứng chiến; từ chối chiến thư; lôi đài; thách đấu; có người gửi chiến thư; danh chấn tứ phương; bất bại',
  kl: c => { const t = ltTienDo(c); return `Quyết đấu là đánh tay đôi với một tu sĩ cùng cảnh giới.${t && t.r > 0 && t.r < t.cuoi ? ` Ở ${LT.tenR(c, t.r)} cần thắng ${LT.canDau(t.r)} trận để đủ Lộ Trình.` : ''}`; },
  tt: c => { const t = ltTienDo(c); if (!t || t.r < 1) return []; const m = LT.muc(t.r); return [t.thu ? 'Đang có một chiến thư chờ ngươi trả lời.' : '', `Ở cảnh giới của ngươi: Luận bàn thắng được ${so(m, 0)} linh thạch, Đặt cược ăn thua ${so(3 * m, 0)}, Sinh tử trạng thắng được ${so(5 * m, 0)} và một Ngự Kiếp Phù.`].filter(Boolean); },
  b: ['Mở Mod, Lộ Trình, tab Đấu, bấm "Tìm người quyết đấu" (mỗi năm một lần). Thỉnh thoảng chiến thư cũng tự tới.',
    'Luận bàn: thua chỉ bị thương. Chọn kiểu này khi chỉ cần đủ nhiệm vụ.',
    'Đặt cược: thua thì mất linh thạch cược.',
    'Sinh tử trạng: địch hạng tinh anh, thua có thể mất mạng. Chỉ chọn khi ngươi thắng chắc.',
    'Từ chối chiến thư không mất gì.'],
  vi: 'Thắng liền nhiều trận thì việc phụ "Bất bại" thưởng công pháp, cứ ba trận thắng thì "Danh chấn tứ phương" thưởng một Ngự Kiếp Phù.',
  lien: ['vg_lo_trinh', 'vg_thien_kiep'] },
{ id: 'vg_dai_kiep', ten: 'Đại Kiếp: thưởng lớn, thua một trận là hết kiếp chơi',
  tu: 'đại kiếp; gánh kiếp; có nên gánh kiếp; huyết nguyệt thú triều; ma uyên xâm thế; phong thần sát kiếp; tiên ma đại chiến; chư thần hoàng hôn; khai thiên lượng kiếp; vô lượng chung kiếp; vạn giới thời không chi kiếp; công đức; kiếp khí; công đức kim luân; kim luân; bảo vật độc nhất; trấn kiếp khí; tích lực; giữ trận; quyết chiến đại kiếp; tám đại kiếp',
  kl: 'Đại Kiếp là nhiệm vụ lớn năm hồi, thưởng rất lớn. Nhưng thua, bỏ chạy hay nhận thua một trận trong đó là hết kiếp chơi, vào luân hồi. Chưa vào trận thì vẫn dừng được.',
  tt: c => { const t = ltTienDo(c); if (!t) return []; const d = t.dk; return [d ? `Ngươi đang gánh ${d.ten}: xong ${d.hoi}/5 hồi, công đức ${d.cd}, kiếp khí ${d.kk}/3.${d.hoi === 1 ? ` Hồi 2 cần thắng ${d.canTran} trận bất kỳ, đã được ${d.tran}.` : ''}` : '', t.kimLuan ? `Công Đức Kim Luân ${t.kimLuan} vòng: +${5 * t.kimLuan}% khí huyết và sức đánh, +${t.kimLuan}% tỉ lệ đột phá.` : ''].filter(Boolean); },
  bang: c => { const t = ltTienDo(c); return [['Đại Kiếp', 'Mở từ', 'Của ngươi'], ...LT.DK.map(([ten, tu], i) => [ten, LT.tenR(c, tu) + (i === 7 ? ', sau bảy kiếp trước' : ''), !t ? '' : t.mo[i].qua ? 'đã qua' : t.dk?.k === i ? 'đang gánh' : t.mo[i].mo ? 'gánh được' : 'chưa tới'])]; },
  b: ['Chỉ gánh khi ngươi thắng dễ quái tinh anh cùng cảnh giới. Kiếp sau khó hơn kiếp trước nhiều.',
    'Hồi 1 Điềm báo là chọn lời. Giúp người thì chắc chắn được 1 công đức. Dùng thần thức là phép thử: đậu được 2, trượt thì không được gì.',
    'Hồi 2 Tích lực: thắng đủ số trận bất kỳ (5 tới 10 trận tùy kiếp), bấm Thí luyện hoặc đi săn.',
    'Hồi 3 Giữ trận và hồi 5 Quyết chiến là đánh thật, nhiều trận liền. Trước mỗi hồi này hãy chữa thương; mèo tự cất một bản lưu lúc ngươi bước vào. Thắng hồi 3 được 1 công đức. "Đứng chắn phía trước mọi người" được thêm 1 nhưng địch chiếm ưu thế.',
    'Hồi 4 Lựa chọn: làm điều thiện được 2 công đức. Làm điều ác được linh thạch nhưng kiếp khí nặng thêm 2.',
    'Hạ trùm xong còn một lựa chọn: "Hóa giải kiếp khí" được 2 công đức, "Hút lấy kiếp khí" được linh thạch mà không có công đức.',
    'Bấm "Tạm lui" thì không thua nhưng kiếp khí nặng thêm 1. Kiếp khí tới 3 thì trùm cuối mạnh hẳn lên: bấm "Trấn kiếp khí" trả linh thạch để hạ bớt.',
    'Công đức từ 6 trở lên thì thưởng gấp đôi và lên hai tiểu cảnh giới thay vì một. Đường chắc chắn là hồi 1 giúp người, thắng hồi 3, hồi 4 làm điều thiện, cuối cùng Hóa giải: vừa đủ 6, không dư điểm nào.'],
  vi: 'Qua một kiếp được: một vòng Công Đức Kim Luân (+5% khí huyết và sức đánh, +1% tỉ lệ đột phá, giữ tới hết kiếp chơi), một pháp bảo và một công pháp độc nhất (chiêu và linh lực gấp đôi đồ cùng phẩm, tự lớn theo cảnh giới, không bán được), linh thạch và 3 Ngự Kiếp Phù. Công đức của các kiếp được cộng dồn: ở kiếp thứ tám đổi 10 điểm để bỏ qua một đợt, 4 điểm để lành hết thương. Kiếp thứ tám chỉ mở khi qua đủ bảy kiếp trước và là điều kiện để lên cảnh giới cuối.',
  lien: ['vg_lo_trinh', 'vg_thien_kiep', 'vg_quyet_dau'] },
].map(e => ({ nhom: 'Mod Vạn Giới Cảnh', khi: 'canh_gioi_van_gioi', neu: () => LT.co(), ...e })));
SOI_THEM.push({ ten: 'Lộ Trình của Vạn Giới', soi(c) {
  const t = ltTienDo(c), ra = []; if (!t) return ra;
  if (t.kiep) ra.push({ muc: 1, khoa: 'lt:kiep:' + t.r, viec: `Thiên kiếp lên ${LT.tenR(c, t.r + 1)} đang chờ: ${t.dot} đợt.`, vi: t.vien ? `Mở Mod, Lộ Trình, bấm Độ kiếp. Ngươi có ${so(t.phu, 0)} Ngự Kiếp Phù, mỗi lá bỏ qua một đợt, trừ đợt cuối.` : 'Tu vi đã hao sau lần thua. Tu đầy lại rồi mới độ kiếp được.', bai: 'vg_thien_kiep' });
  else if (t.thieu.length && t.vien && im(() => { const d = c.dotPha(); return !!d && !d.chan; }, false)) { /* mod không còn chặn (móc của nó đã tắt): đừng bắt người chơi làm việc không cần */ }
  else if (t.thieu.length) ra.push(t.vien ? { muc: 2, khoa: 'lt:thieu:' + t.r, viec: `Chưa xung kích được lên ${LT.tenR(c, t.r + 1)}: còn thiếu ${lietKe(t.thieu.map(ltCau))}.`, vi: 'Mod Vạn Giới chặn đột phá cho tới khi xong việc chính trong bảng Lộ Trình.', bai: 'vg_lo_trinh' }
    : { muc: 3, viec: `Làm dần việc Lộ Trình để lúc đầy tu vi khỏi kẹt: ${lietKe(t.thieu.map(ltCau))}.`, vi: 'Xong hết mới được xung kích cảnh giới sau.', bai: 'vg_lo_trinh' });
  if (t.thu) ra.push({ muc: 2, khoa: 'lt:thu:' + (c.run.flags?.lt_thu_nam ?? ''), viec: 'Có chiến thư chờ ngươi trả lời.', vi: 'Mở Mod, Lộ Trình, tab Đấu. Thắng thì tính vào việc Quyết đấu, từ chối không mất gì.', bai: 'vg_quyet_dau' });
  if (t.dk) ra.push({ muc: 2, khoa: `lt:dk:${t.dk.k}:${t.dk.hoi}`, viec: `Đang gánh ${t.dk.ten}, xong ${t.dk.hoi}/5 hồi.`, vi: (t.dk.hoi === 1 ? `Hồi 2 cần thắng ${t.dk.canTran} trận bất kỳ, đã được ${t.dk.tran}. ` : '') + (t.dk.kk >= 2 ? `Kiếp khí đã ${t.dk.kk}/3, nên trấn bớt trước trận cuối. ` : '') + 'Thua một trận trong Đại Kiếp là hết kiếp chơi.', bai: 'vg_dai_kiep', nut: { ten: 'Cất bản lưu', lam: () => moMeo('tab:luu') } });
  else { const m = t.mo.find(x => x.mo && !x.qua); if (m) ra.push({ muc: 3, viec: `${m.ten} đã mở cho ngươi gánh.`, vi: 'Thưởng lớn, nhưng thua một trận trong đó là hết kiếp chơi. Đọc kỹ rồi hãy gánh.', bai: 'vg_dai_kiep' }); }
  return ra;
} });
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
// ===== "Món X nhất": xếp hạng tính thẳng từ kho vật phẩm của game lúc hỏi =====
const RX = (r) => i => r.test(i.ten ?? '');
const NHOM = [ // [mã, tên hiện, cách nói thường (không dấu), lọc, tiêu chí mặc định, ô đang đeo]
  ['giay', 'giày', 'doi giay|giay|giầy|hai|doi hai|dep|doi dep|ngoa|ung|boot|giay dep', i => i.loai === 'phuong_tien' && /Ngoa|Hài|Lý$|Ủng/.test(i.ten), 'di_lai', 'di_lai'],
  ['canh', 'cánh bay', 'canh bay|doi canh|canh|si', i => i.loai === 'phuong_tien' && /Sí$|Dực$|Cánh/.test(i.ten), 'di_lai', 'di_lai'],
  ['thuyen', 'thuyền', 'phi chu|linh chu|thuyen bay|phi thuyen|thuyen|tau|chu', i => i.loai === 'phuong_tien' && /Chu$|Thuyền|Chu /.test(i.ten), 'di_lai', 'di_lai'],
  ['xe', 'đồ đi đường', 'phuong tien|do di duong|do di lai|mon di duong|do di chuyen|xe|vat cuoi|thu cuoi|toa ky|do bay|do de bay', i => i.loai === 'phuong_tien', 'di_lai', 'di_lai'],
  ['kiem', 'kiếm', 'phi kiem|thanh kiem|cay kiem|kiem', i => i.loai === 'phap_khi' && i.vu_khi === 'kiem', 'uy'],
  ['dao', 'đao', 'thanh dao|cay dao|dao', i => i.loai === 'phap_khi' && i.vu_khi === 'dao', 'uy'],
  ['cung', 'cung', 'cung ten|cay cung|cung|no', i => i.loai === 'phap_khi' && /Cung$|Nỏ/.test(i.ten), 'uy'],
  ['cham', 'châm', 'phi cham|cham|kim cham', i => i.loai === 'phap_khi' && /Châm$/.test(i.ten), 'uy'],
  ['thuong', 'thương', 'cay thuong|ngon thuong|truong thuong|giao mac|mau thuong', i => i.loai === 'phap_khi' && /(Thương|Mâu|Kích)$/.test(i.ten), 'uy'],
  ['bua', 'chùy', 'chuy|bua ta|cay bua|dai chuy', i => i.loai === 'phap_khi' && /(Chùy|Phủ)$/.test(i.ten), 'uy'],
  ['am_khi', 'ám khí', 'am khi|phi tieu|do nem', i => i.loai === 'phap_khi' && i.vu_khi === 'am_khi', 'uy'],
  ['trong_binh', 'trọng binh', 'trong binh|vu khi nang|binh khi nang', i => i.loai === 'phap_khi' && i.vu_khi === 'trong_binh', 'uy'],
  ['vu_khi', 'vũ khí', 'vu khi|binh khi|do danh', i => i.loai === 'phap_khi' && !!i.vu_khi, 'uy'],
  ['khien', 'khiên', 'khien|thuan|la chan', i => i.loai === 'phap_khi' && /Thuẫn$|Khiên|Thuẫn /.test(i.ten) && !/Phá Thuẫn/.test(i.ten), 'ho_the'],
  ['giap', 'áo giáp', 'ao giap|bo giap|giap|ao choang|phap y|phap bao|dao bao|ao', i => i.loai === 'phap_khi' && /(Giáp|Bào|Y)$/.test(i.ten), 'ho_the'],
  ['tui', 'túi trữ vật', 'tui tru vat|nhan tru vat|tui do|nhan chua do|tru vat|nhan khong gian|balo|ba lo|tui|nhan', i => i.loai === 'tru_vat', 'tru_vat', 'tru_vat'],
  ['lo', 'lò luyện đan', 'lo luyen dan|dan lo|lo dan|lo', i => i.dung_cu === 'luyen_dan', 'pham', 'luyen_dan'],
  ['dinh', 'đỉnh luyện bảo', 'dinh luyen bao|khi lo|lo ren|dinh', i => i.dung_cu === 'luyen_bao', 'pham', 'luyen_bao'],
  ['phu_but', 'phù bút', 'phu but|but ve phu|but ve bua|but phu', i => i.dung_cu === 'che_phu', 'pham', 'che_phu'],
  ['tran_but', 'trận bút', 'tran but|but khac tran|but tran', i => i.dung_cu === 'tran_phap', 'pham', 'tran_phap'],
  ['dung_cu', 'dụng cụ nghề', 'dung cu nghe|dung cu', i => i.loai === 'dung_cu', 'pham'],
  ['dau_phap', 'đấu pháp', 'dau phap|vo cong|chieu thuc|phap thuat', i => i.loai === 'cong_phap' && !!i.chieu, 'uy'],
  ['tam_phap', 'tâm pháp', 'tam phap|noi cong', i => i.loai === 'cong_phap' && !!i.linh_luc, 'toc_do'],
  ['cong_phap', 'công pháp', 'cong phap|bi kip|sach tu luyen|bi tich', i => i.loai === 'cong_phap', 'toc_do'],
  ['tran_ban', 'trận bàn', 'tran ban|tran phap|bo tran', i => i.loai === 'tran_ban', 'pham'],
  ['phu', 'phù', 'phu luc|phu chu|la phu|to phu|la bua|bua chu|bua|phu', i => i.loai === 'phu_luc', 'uy'],
  ['thuoc', 'đan và linh dược', 'thuoc|do uong|do an', i => i.loai === 'dan_duoc' || i.loai === 'linh_duoc', 'pham'],
  ['dan', 'đan dược', 'dan duoc|vien dan|linh dan|dan', i => i.loai === 'dan_duoc', 'pham'],
  ['linh_duoc', 'linh dược', 'linh duoc|linh thao|duoc lieu|thao duoc|cay thuoc', i => i.loai === 'linh_duoc', 'pham'],
  ['di_hoa', 'dị hỏa', 'di hoa|ngon lua|lua la', i => i.loai === 'di_hoa', 'pham', 'di_hoa'],
  ['trung', 'trứng linh thú', 'trung linh thu|trung thu|trung|linh thu|thu nuoi|ngu linh|sung vat', i => i.loai === 'trung_thu', 'pham'],
  ['yeu_tai', 'yêu tài', 'yeu tai|nguyen lieu yeu thu', i => i.loai === 'yeu_tai', 'gia'],
  ['nguyen_lieu', 'nguyên liệu', 'nguyen lieu|khoang|quang', i => i.loai === 'nguyen_lieu', 'gia'],
  ['bao_vat', 'pháp khí', 'phap khi|phap bao|bao vat|trang bi', i => i.loai === 'phap_khi', 'uy'],
];
const doi = (i, k) => (i.dung ?? []).reduce((a, d) => a + (typeof d[k] === 'number' ? d[k] : 0), 0);
const heVo = i => (i.he?.[0] ?? 'vo_sac') === 'vo_sac';
const heSoPham = (i, cg) => goi('character/pham', 'gradeMult', i, cg) ?? 1;
const biDong = k => ({ tinh: (i, cg) => (i.bi_dong?.[k] ?? 0) * heSoPham(i, cg), viet: v => '+' + pt(v) });
// Sức chiêu đúng cách game tính: uy × hệ số phẩm × pháp lực gốc (có trần theo phẩm). Đồ vượt cảnh giới thì tính ở cảnh giới của nó.
function uyLuc(i, cg, tieu) {
  if (i.loai === 'phu_luc') { const u = i.tran?.chieu?.uy; if (!u) return 0; return u * heSoPham(i, cg) * Math.min(1, tranPham(i) / phapLuc(cg, tieu)); }
  const u = i.chieu?.uy; if (!u) return 0;
  const the = (i.tag ?? []).some(t => (hang('cultivation.VO_SAC_UY_EXCLUDED_TAGS') ?? ['the', 'ma']).includes(t));
  return u * heSoPham(i, cg) * Math.min(1, tranPham(i) / phapLuc(cg, tieu)) * (goi('balance/cultivation', 'effectUyRefund', i.chieu) ?? 1) * (heVo(i) && !the ? hang('cultivation.VO_SAC_UY_HE_SO', 1) : 1);
}
const phapLuc = (cg, t) => goi('balance/combat', 'spellPower', cg, t ?? 0) ?? 1;
const tranPham = i => goi('character/pham', 'skillCap', i) ?? Infinity;
const TIEU = { // mã: tên cột, cách nói, cách tính, cách viết, loại hợp, tăng/giảm
  di_lai: { ten: 'Tốc độ đi', nhat: 'nhanh nhất', noi: 'chay nhanh|di nhanh|bay nhanh|di le|di mau|chay mau|chay le|bay le|bay mau|di chuyen nhanh|di duong nhanh|di lai nhanh|toc do di|toc do chay|toc do bay|nhanh|le|mau le|toc do', tinh: i => i.di_lai ?? 0, viet: v => '×' + so(v), hop: ['xe'] },
  toc_do: { ten: 'Tốc độ tu luyện', nhat: 'giúp tu nhanh nhất', noi: 'tu luyen nhanh|tu nhanh|tu le|tu luyen le|tu mau|toc do tu luyen|toc do tu|tang tu vi|nhieu tu vi|len cap nhanh|tu luyen', ...biDong('toc_do'), hop: ['cong_phap'] },
  tu_dan: { ten: 'Tốc độ tu khi uống', nhat: 'giúp bế quan nhanh nhất', tinh: i => i.tu_luyen?.toc_do ?? 0, viet: (v, i) => `+${pt(v)} trong ${so(i.tu_luyen.nam)} năm`, hop: ['dan'] },
  linh_luc: { ten: 'Linh lực mỗi lượt', nhat: 'cho nhiều linh lực nhất', noi: 'linh luc|hoi linh luc|noi luc', tinh: (i, cg) => (i.linh_luc ?? 0) * heSoPham(i, cg) * (heVo(i) ? hang('cultivation.VO_SAC_LINH_LUC_HE_SO', 1) : 1), viet: v => '+' + so(v), hop: ['cong_phap'] },
  linh_luc_dan: { ten: 'Hồi linh lực', nhat: 'hồi nhiều linh lực nhất', tinh: i => i.tran?.linh_luc ?? 0, viet: v => 'hồi ' + so(v), hop: ['dan'] },
  uy: { ten: 'Sức chiêu', nhat: 'mạnh nhất', noi: 'sat thuong|danh dau|ba dao|ba|khung|danh manh|ban manh|chem dau|uy luc|suc manh|dau nhat|manh|dau|bao phat|chem', tinh: uyLuc, viet: v => so(v * 100, 0) + '%', hop: ['vu_khi', 'dau_phap'] },
  khi_huyet: { ten: 'Khí huyết', nhat: 'tăng nhiều máu nhất', noi: 'khi huyet|tang mau|nhieu mau|cong mau|trau|mau', ...biDong('khi_huyet'), hop: ['do_deo'] },
  hoi_mau: { ten: 'Hồi khí huyết trong trận', nhat: 'hồi nhiều máu nhất', noi: 'hoi mau|bom mau|hoi khi huyet|hoi phuc|cuu mang', tinh: i => i.tran?.khi_huyet ?? 0, viet: v => 'hồi ' + pt(v), hop: ['dan'] },
  chua: { ten: 'Chữa thương thế', nhat: 'chữa thương tốt nhất', noi: 'chua thuong|tri thuong|chua lanh|chua vet thuong|tri lieu', tinh: i => doi(i, 'heal'), viet: v => `chữa ${so(v)} bậc`, hop: ['dan'] },
  ho_the: { ten: 'Hộ thể', nhat: 'thủ tốt nhất', noi: 'ho the|phong thu|thu cao|thu tot|thu|cung cap|chong chiu|do don|giam sat thuong|cung nhat|chiu don|ben', ...biDong('ho_the'), hop: ['do_deo'] },
  phap_luc: { ten: 'Pháp lực', nhat: 'tăng nhiều pháp lực nhất', noi: 'phap luc|suc danh', ...biDong('phap_luc'), hop: ['do_deo'] },
  tho: { ten: 'Thọ nguyên', nhat: 'tăng thọ nhiều nhất', noi: 'tang tho|tuoi tho|tho nguyen|keo dai tho|song lau|truong tho|tho', tinh: i => doi(i, 'tho_nguyen'), viet: v => `+${so(v)} năm`, hop: ['thuoc'] },
  dot_pha: { ten: 'Tỉ lệ đột phá', nhat: 'giúp đột phá nhiều nhất', noi: 'ti le dot pha|dot pha|len canh gioi|thang canh gioi|thang cap|len cap', tinh: (i, cg) => i.dot_pha ? i.dot_pha.ti_le ?? 0 : (i.bi_dong?.dot_pha ?? 0) * heSoPham(i, cg), viet: v => '+' + pt(v), hop: ['dan'] },
  binh_canh: { ten: 'Phá bình cảnh', nhat: 'phá bình cảnh tốt nhất', noi: 'pha binh canh|binh canh', tinh: i => Math.max(0, ...(i.dung ?? []).map(d => d.pha_binh_canh?.phan ?? 0)), viet: v => pt(v) + ' thanh', hop: ['dan'] },
  tam_ma: { ten: 'Giảm tâm ma', nhat: 'giảm tâm ma tốt nhất', noi: 'giam tam ma|xoa tam ma|ha tam ma|tru tam ma|tinh tam|tam ma', tinh: i => Math.max(0, -doi(i, 'tam_ma')), viet: v => '−' + so(v), hop: ['thuoc'] },
  khang_tam_ma: { ten: 'Kháng tâm ma', nhat: 'kháng tâm ma tốt nhất', noi: 'khang tam ma|chong tam ma', ...biDong('khang_tam_ma'), hop: ['do_deo'] },
  an_tuc: { ten: 'Ẩn tức', nhat: 'giấu khí tốt nhất', noi: 'an tuc|liem tuc|giau khi|che ma khi|an than|giau ma khi', tinh: (i, cg) => (i.bi_dong?.an_tuc ?? 0) * heSoPham(i, cg), viet: v => '+' + so(v), hop: ['do_deo'] },
  tru_vat: { ten: 'Số ô thêm', nhat: 'rộng nhất', noi: 'nhieu o|rong|chua nhieu|chua duoc nhieu|to nhat|lon nhat|nhieu cho|suc chua', tinh: i => i.tru_vat ?? i.tui ?? 0, viet: v => `+${so(v)} ô`, hop: ['tui'] },
  re: { ten: 'Giá gốc', nhat: 'rẻ nhất', noi: 're|gia thap|it tien|binh dan', tinh: i => i.gia ?? 0, viet: v => so(v) + ' linh thạch', giam: true },
  gia: { ten: 'Giá gốc', nhat: 'đáng giá nhất', noi: 'dat|gia cao|duoc gia|dat gia|gia tri|mac nhat|nhieu tien|ban loi|quy|hiem', tinh: i => i.gia ?? 0, viet: v => so(v) + ' linh thạch' },
  pham: { ten: 'Phẩm', nhat: 'tốt nhất', noi: 'pham cao|cap cao|pham cap', tinh: i => i.pham_cap ?? 0, viet: v => tenPham(v) },
};
for (const [k, t] of Object.entries(TEN_CS)) if (k !== 'tam_ma') TIEU['cs_' + k] = { ten: hoaDau(t), nhat: `tăng ${t} nhiều nhất`, noi: boDau(t), tinh: (i, cg) => (i.bi_dong?.chi_so?.[k] ?? 0) * heSoPham(i, cg) + (i.dung ?? []).reduce((a, d) => a + (d.stat?.[k] ?? 0), 0), viet: v => '+' + so(v), hop: ['do_deo', 'dan'] };
const LOC_HOP = { do_deo: i => i.loai === 'cong_phap' || i.loai === 'phap_khi' };
const locNhom = k => LOC_HOP[k] ?? NHOM.find(n => n[0] === k)?.[3];
const co = (s, cum) => cum.split('|').map(boDau).filter(x => (' ' + s + ' ').includes(' ' + x + ' ')).sort((a, b) => b.length - a.length)[0];
const NHAT = /\b(nhat|top \d+|top|xin|ba dao|vip|khung|hang dau|so mot|dinh cua chop|bang xep hang|xep hang)\b/, HON = /\b(hon|thay the|nang cap len)\b.*\b(do|mon|cai|thu)?\b.*\b(dang (mang|deo|dung|mac|cam|co|di)|hien tai|hien co|cua ta|nay)\b|\btot hon\b|\bnhanh hon\b|\bmanh hon\b|\bxin hon\b/;
const TA = /\b(ta|minh|toi|tui|em) (dung|xai|mang|deo|mac|di|cam)? ?duoc\b|\bdung duoc\b|\bxai duoc\b|hop (canh gioi|voi) (cua )?(ta|minh|toi|tui)?|\bcho (ta|minh|toi|tui)\b|\bluc nay\b|\bbay gio\b|\bhien gio\b|\bdung ngay\b|\bhien tai\b/;
const KHONG_PHAI = /\b(nghe|linh can|the chat|tong mon|mon phai|do kho|boss|npc|tong|phai) (nao|gi)\b|\bcach\b.*\b(nhanh|tot|hieu qua) nhat\b|kiem (tien|linh thach|duoc nhieu)|\bkiem (it|nhieu) (tien|linh thach)|\b(tu luyen|tu vi|tu|len cap|len canh gioi|dot pha)\b.*\b(sao|the nao|cach|o dau|cho nao)\b|\bo dau\b|\bcho nao\b|\bnoi nao\b/;
function hieuXepHang(cau) {
  // sửa chữ gõ sai theo từ vựng của bộ xếp hạng
  const tuVung = TU_VUNG ??= new Set([...NHOM.flatMap(n => n[2].split(/[| ]/).map(boDau)), ...Object.values(TIEU).flatMap(t => (t.noi ?? '').split(/[| ]/)), 'nhat', 'manh', 'duoc', 'dang', 'hon', 'xin']);
  CHI_MUC ??= lapChiMuc(KT);
  const goc = tach(cau), chu = goc.map(x => { if (tuVung.has(x.k) || CHI_MUC.idf.has(x.k) || x.k.length < 4) return x.k; let t = null; for (const w of tuVung) { if (w.length < 3 || lech(x.k, w, 1) > 1) continue; t = w; if (w[0] === x.k[0]) break; } return t ?? x.k; });
  const s = chu.join(' '), dau = ' ' + sach(cau) + ' ';
  const hon = HON.test(s), long = !NHAT.test(s) && !hon && /\b(nao|goi y|tim|kiem)\b/.test(s), nhat = NHAT.test(s) || long; if (!nhat && !hon) return null;
  if (KHONG_PHAI.test(s) && !/\b(mon|do|vien|cay|doi|loai) nao\b/.test(s)) return null;
  // nhóm món: chọn cách nói dài nhất; có dấu thì dấu phải khớp (đao khác đạo, cung khác cũng)
  const lechDau = { dao: /\s(đạo|dao|đảo)\s/, cung: /\scũng\s/, giay: /\s(giấy|giây)\s/, hai: /\shai\s/, canh: /\s(cảnh|canh)\s/, phu: /\s(phủ|phu|phụ)\s/, no: /\s(nó|no|nổ)\s/, dan: /\s(đàn|dân|dẫn|dàn)\s/, kiem: /\s(kiếm)\s(tiền|được|đâu)/, dinh: /\s(định|đính)\s/, chu: /\s(chữ|chủ|chú)\s/, si: /\s(sĩ|si|sỉ)\s/, nhan: /\s(nhân|nhận)\s/, tau: /\stẩu\s/, ao: /\sảo\s/, ung: /\sứng\s/, lo: /\s(lo|lỡ|lộ)\s/, quy: /\squy\s/, trung: /\s(trung|trúng|trùng)\s/, bua: /\sbữa\s/, dep: /\sđẹp\s/, tui: /\stui\s/, thuoc: /\sthuộc\s/, mau: /\s(mẫu|mầu|màu|mau)\s/, tho: /\s(thổ|thơ|thợ|thở)\s/, le: /\s(lễ|lệ)\s/, xe: /\sxẻ\s/ };
  const coDau = /[\u0080-\uffff]/.test(sach(cau));
  let nh = null;
  for (const n of NHOM) { const x = co(s, n[2]); if (!x) continue; if (coDau && !x.includes(' ') && lechDau[x]?.test(dau) && !new RegExp('\\s(' + ({ dao: 'đao', cung: 'cung', giay: 'giày|giầy', hai: 'hài', canh: 'cánh', phu: 'phù', dan: 'đan', no: 'nỏ', dinh: 'đỉnh', nhan: 'nhẫn', tau: 'tàu', ao: 'áo', ung: 'ủng', lo: 'lò', trung: 'trứng', bua: 'bùa', dep: 'dép', tui: 'túi', thuoc: 'thuốc', xe: 'xe' })[x] + ')\\s').test(dau)) continue; if (!nh || x.length > nh.x.length) nh = { n, x }; }
  if (nh && nh.x === 'dan' && /\bluyen dan\b/.test(s)) nh = NHOM.some(n => n[0] === 'lo' && co(s, n[2])) ? { n: NHOM.find(n => n[0] === 'lo'), x: 'lo luyen dan' } : nh;
  const boNhom = nh ? (' ' + s + ' ').replace(' ' + nh.x + ' ', ' ') : ' ' + s + ' ';
  let tc = null;
  for (const [k, t] of Object.entries(TIEU)) { if (!t.noi) continue; const x = co(boNhom.trim(), t.noi); if (!x) continue; if (coDau && !x.includes(' ') && lechDau[x]?.test(dau) && !(x === 'mau' && /\smáu\s/.test(dau)) && !(x === 'tho' && /\sthọ\s/.test(dau)) && !(x === 'le' && /\slẹ\s/.test(dau))) continue; if (!tc || x.length > tc.x.length) tc = { k, x }; }
  let k = tc?.k, g = nh?.n[0]; if (!k && /\blen (truc co|ket dan|kim dan|nguyen anh|hoa than)\b/.test(s) && (g === 'dan' || g === 'thuoc')) k = 'dot_pha';
  if (long && !(g && (k || /\b(tot|xin|ngon|vip|khung)\b/.test(s)))) return null;   // không có chữ "nhất" thì phải nói rõ cả nhóm lẫn tiêu chí
  if (!g && !k) return null;
  if (/\b(khoi loi|tong mon|mon phai|linh can|the chat|npc|boss|yeu thu|quai|ke dich)\b/.test(s) && !['phu', 'trung'].includes(g)) return null;
  if (k && /\blen (truc co|ket dan|kim dan|nguyen anh|hoa than|luyen khi)\b/.test(s) && (g === 'dan' || g === 'thuoc' || !g)) k = 'dot_pha';
  if (!g && k === 'uy' && !/\b(mon|do|vat|chieu|phep)\b/.test(s)) return null;
  // cùng một chữ nhưng nghĩa đổi theo nhóm
  const thuoc = g === 'dan' || g === 'thuoc' || g === 'linh_duoc', di = ['giay', 'canh', 'thuyen', 'xe'].includes(g);
  if (di && (!k || ['uy', 'toc_do'].includes(k))) k = 'di_lai';
  if (thuoc) { if (k === 'toc_do') k = 'tu_dan'; if (k === 'linh_luc') k = 'linh_luc_dan'; if (k === 'khi_huyet') k = 'hoi_mau'; if (k === 'khang_tam_ma') k = 'tam_ma'; if (k === 'di_lai' && /\btu\b/.test(s)) k = 'tu_dan'; }
  else if (['cong_phap', 'tam_phap'].includes(g)) { if (k === 'di_lai') k = 'toc_do'; if (k === 'tam_ma') k = 'khang_tam_ma'; if (k === 'hoi_mau') k = 'khi_huyet'; if (k === 'uy' && g === 'cong_phap') g = 'dau_phap'; }
  else if (k === 'tam_ma' && g) k = 'khang_tam_ma';
  if (!g && k === 'khi_huyet' && /\bdan\b|thuoc|uong/.test(s)) { g = 'dan'; k = 'hoi_mau'; }
  if (!g && k === 'di_lai' && !/\b(di|chay|bay|duong|di chuyen)\b/.test(s)) return null;
  if (['tui'].includes(g) && k === 'uy') k = 'tru_vat';
  k ??= nh.n[4]; g ??= TIEU[k].hop?.[0];
  if (!g || !locNhom(g)) return null;
  // lọc thêm: hệ, phẩm, cảnh giới nói trong câu
  const he = im(() => Object.entries(L('kernel/labels').TEN_HE).find(([, t]) => new RegExp('\\bhe ' + boDau(String(t)).toLowerCase() + '\\b').test(s))?.[0]);
  const pham = im(() => L('character/pham').PHAM.map((p, i) => [i + 1, boDau(p.ten).toLowerCase()]).find(([, t]) => s.includes(t))?.[0]);
  const cgs = im(() => L('kernel/realms').CANH_GIOI.map((r, i) => [i, boDau(r.ten).toLowerCase()]).filter(([, t]) => (' ' + s + ' ').includes(' ' + t + ' ')).pop()?.[0]);
  return { nhom: g, tenNhom: ({ do_deo: 'công pháp, pháp khí' })[g] ?? NHOM.find(n => n[0] === g)[1], o: NHOM.find(n => n[0] === g)?.[5], tc: k, hon, ta: hon || TA.test(s) || cgs !== undefined, he, pham, cg: cgs, len: k === 'dot_pha' && cgs !== undefined && /\b(len|thang)\b/.test(s), soMon: Math.min(10, +(s.match(/\btop (\d+)/)?.[1] ?? 5)) };
}
let TU_VUNG = null;
const hopCG = (i, y, cg, t) => {                                // nhân vật ở cảnh giới cg dùng ngay được không
  if ((i.canh_gioi ?? 0) > cg && !i.dot_pha && !i.tu_luyen) return false;
  if (y.tc === 'dot_pha' && i.dot_pha) { const d = i.dot_pha; if (d.canh_gioi_toi_da !== undefined && cg + 1 > d.canh_gioi_toi_da) return false; return (goi('progress/dot_pha', 'pillFitsRealm', d, cg + 1) ?? ((d.canh_gioi === undefined || d.canh_gioi === cg + 1) && (d.canh_gioi_toi_da === undefined || cg + 1 <= d.canh_gioi_toi_da))); }
  if (y.tc === 'tu_dan') return i.tu_luyen?.canh_gioi === undefined || i.tu_luyen.canh_gioi === cg;
  if (y.tc === 'binh_canh') return (i.dung ?? []).some(d => d.pha_binh_canh && (d.pha_binh_canh.canh_gioi ?? cg) === cg);
  return (i.canh_gioi ?? 0) <= cg;
};
function xepHang(y, c) {
  const T = TIEU[y.tc], loc = locNhom(y.nhom), cgT = c?.nv?.canhGioi, cg = y.len ? y.cg - 1 : y.cg ?? cgT ?? 0, tieu = y.cg === undefined ? c?.nv?.tieuCanhGioi ?? 0 : 0;
  const ds = [...TT.content.items.values()].filter(i => i.loai !== 'don_phuong' && loc(i) && (!y.he || (i.he ?? []).includes(y.he)) && (!y.pham || i.pham_cap === y.pham));
  const dinh = Math.max(cg, ...ds.map(i => i.canh_gioi ?? 0));
  const cham = (cs, r, t) => cs.map(i => ({ i, v: T.tinh(i, r, t) })).filter(x => x.v > 0).sort((a, b) => (T.giam ? a.v - b.v : b.v - a.v) || (b.i.pham_cap ?? 0) - (a.i.pham_cap ?? 0) || (a.i.gia ?? 0) - (b.i.gia ?? 0));
  const ta = cham(ds.filter(i => hopCG(i, y, cg)), cg, tieu), ca = cham(ds, dinh, 0);
  return { y, T, cg, ta, ca, coNV: !!c?.nv };
}
const HIEM = /chỉ có cơ duyên|Chưa ai nghe|tùy cơ duyên/;
const laTa = i => goi('combat/evilGear', 'isEvilGear', i) ?? (i.tag ?? []).some(t => t === 'ma' || t === 'ta');   // game kể cả đồ độc, quỷ, thi, hợp hoan
const nguonMon = (c, id) => { const r = c?.ctx ? goi('world/lookup', 'generalSources', c.ctx, id) : null; return Array.isArray(r) && r.length ? r.map(x => typeof x === 'string' ? x : x?.text).filter(Boolean) : null; };
const congThuc = id => im(() => { const d = [...TT.content.donPhuong.values()].find(x => x.ra === id); if (!d) return ''; const p = (d.phu ?? []).map(x => `${x.so ?? 1} ${(L('kernel/labels')?.TEN_LOAI_ITEM?.[x.loai] ?? x.loai ?? 'phụ liệu').toLowerCase()} ${x.pham ? tenPham(x.pham) + ' trở lên' : ''}`.trim()); return `${tenNghe(d.nghe)}: ${[...d.chu.map(x => `${x.so} ${ten(x.id)}`), ...p, d.linh_thach ? `${so(d.linh_thach)} linh thạch` : ''].filter(Boolean).join(', ')}`; }, '');
// Món đang mang cùng nhóm, để so hơn kém
function dangMang(r, c) {
  if (!c?.nv) return null; const y = r.y;
  if (y.o) { const i = trangBi(c, y.o); return i ? { i, v: r.T.tinh(i, r.cg, c.nv.tieuCanhGioi) } : null; }
  const loc = locNhom(y.nhom), tren = (c.nv.kinhMach?.manh ?? []).map(m => im(() => TT.content.items.get(m.item))).filter(i => i && loc(i)).map(i => ({ i, v: r.T.tinh(i, r.cg, c.nv.tieuCanhGioi) })).filter(x => x.v > 0);
  return tren.sort((a, b) => b.v - a.v)[0] ?? null;
}
function traLoiXepHang(y, c) {
  const r = xepHang(y, c), T = r.T, ta = r.ta[0], ca = r.ca[0]; if (!ca) return null;
  const mang = dangMang(r, c), diDuong = y.tc === 'di_lai', chan = c?.nv ? tocDi(c, undefined) : null, tocCG = c?.canhGioi()[r.cg]?.tocDoDiLai ?? 0;
  const theoCanh = ['dot_pha', 'tu_dan', 'binh_canh'].includes(y.tc) && y.nhom !== 'cong_phap' && y.nhom !== 'tam_phap' && y.nhom !== 'do_deo';
  const ten1 = x => `${x.i.ten} (${T.viet(x.v, x.i)})`, cgTen = tenCG(r.cg), ai = y.cg !== undefined ? `Ở ${cgTen}` : 'Ngươi', ghiChu = [], nguon = x => nguonMon(c, x.i.id), hiem = x => { const n = nguon(x); return !n || n.every(t => HIEM.test(t)); };
  let kl = [], nenMon = ta && !diDuong ? { id: ta.i.id, ten: ta.i.ten } : null;
  if (y.tc === 'dot_pha' && theoCanh) kl.push(ta ? `Để lên ${tenCG(r.cg + 1)}, ${ten1(ta)} giúp nhiều nhất.` : `Không thấy ${y.tenNhom} nào giúp lên ${tenCG(r.cg + 1)}.`);
  else if (theoCanh) kl.push(ta ? `${ai} nên dùng ${ten1(ta)}: ${T.nhat}.` : `Không có ${y.tenNhom} nào hợp ${cgTen}.`);
  else if (!r.coNV && y.cg === undefined) kl.push(`${hoaDau(y.tenNhom)} ${T.nhat}: ${ten1(ca)}, cần ${tenCG(ca.i.canh_gioi ?? 0)}.`);
  else if (diDuong) {
    if (['giay', 'canh', 'thuyen'].includes(y.nhom) || y.ta) kl.push(`${hoaDau(y.tenNhom)} nhanh nhất${y.ta && ta ? (y.cg !== undefined ? ` ở ${cgTen}` : ' ngươi dùng được') : ''} là ${ten1(y.ta && ta ? ta : ca)}.`);
    else kl.push(`${hoaDau(y.tenNhom)} nhanh nhất là ${ten1(ca)}, cần ${tenCG(ca.i.canh_gioi ?? 0)}.`);
    const hon = r.ta.filter(x => x.v > tocCG), nen = (hon.some(x => !hiem(x)) ? hon : xepHang({ ...y, nhom: 'xe', he: undefined, pham: undefined }, c).ta.filter(x => x.v > tocCG)), de = nen.find(x => !hiem(x)), kho = nen.find(hiem);
    if (!hon.length) kl.push(`Nhưng ${y.cg !== undefined ? '' : 'ngươi đang ở '}${cgTen} đã đi ×${so(tocCG)}, nên ${y.tenNhom} dùng được ở cảnh giới này không làm ${y.cg !== undefined ? 'người' : 'ngươi'} đi nhanh hơn.`);
    if (kho && (!de || kho.v > de.v)) { const dk = suKienCho(kho.i.id), t = `${ten1(kho)} đủ cảnh giới để dùng nhưng rất khó lấy: không bán, không chế được${dk ? `, chỉ có ở ${dk}` : ', chỉ gặp do cơ duyên'}.`; if (hon.includes(kho)) kl.push(hoaDau(t)); else ghiChu.push(t); }
    if (de && y.nhom !== 'xe' && de.i.id === (y.ta && ta ? ta : ca).i.id) kl.push(`Món này nhanh hơn cảnh giới ${pt(de.v / tocCG - 1)}, nên đáng mang.`);
    else if (de) { nenMon = { id: de.i.id, ten: de.i.ten }; const ct = congThuc(de.i.id), ng = (nguon(de) ?? []).filter(t => !/^Luyện từ/.test(t)).join(' '); kl.push(`Nhanh hơn được ngay: ${ten1(de)}, hơn hiện tại ${pt(de.v / Math.max(tocCG, mang && (mang.i.canh_gioi ?? 0) <= r.cg ? mang.v : 0) - 1)}.${ct ? ` Tự chế bằng nghề ${ct.replace(': ', ' thì cần ')}.` : ''}${ng ? ` ${ng}` : ''}`); }
    else if (!kho) kl.push('Hiện không có phương tiện nào ngươi dùng được mà nhanh hơn cảnh giới của ngươi.');
    ghiChu.push(`Tốc độ đi lấy số lớn hơn giữa cảnh giới (${cgTen} ×${so(tocCG)}) và phương tiện, không cộng dồn. Phương tiện chỉ chạy khi đủ cảnh giới của món.`);
    if (mang && mang.v <= tocCG) ghiChu.push(`${mang.i.ten} đang mang (×${so(mang.v)}) cũng không làm ngươi nhanh thêm.`);
    const danh = [...TT.content.items.values()].filter(i => i.loai === 'phap_khi' && (y.nhom === 'giay' ? /Ngoa$|Hài$/ : y.nhom === 'canh' ? /Sí$|Dực$/ : /^$/).test(i.ten)).map(i => i.ten);
    if (danh.length) ghiChu.push(`${danh.join(', ')} là pháp khí để đánh trận, không tăng tốc đi đường.`);
    const cao = xepHang({ ...y, nhom: 'xe' }, c).ca.filter(x => (x.i.canh_gioi ?? 0) > r.cg && x.v > (c.canhGioi()[x.i.canh_gioi]?.tocDoDiLai ?? 0)).slice(0, 3);
    if (cao.length) ghiChu.push(`Về sau: ${cao.reverse().map(x => `${ten1(x)} từ ${tenCG(x.i.canh_gioi)}`).join(', ')}.`);
  } else {
    if (ta) kl.push(`${y.cg !== undefined ? `Ở ${cgTen}` : `Ngươi (${cgTen})`} dùng được: ${ten1(ta)} là ${y.tenNhom} ${T.nhat}.`); else kl.push(`${ai} chưa dùng được ${y.tenNhom} nào loại này.`);
    if (ta && hiem(ta)) { const de = r.ta.slice(1).find(x => !hiem(x) && !(laTa(x.i) && c?.nv?.path === 'chinh')); kl.push(`Món đó chỉ gặp do cơ duyên.${de ? ` Dễ kiếm hơn: ${ten1(de)}.` : ''}`); }
    const heTa = c?.nv?.linhCan?.he ?? []; if (ta && !y.he && heTa.length && ['uy', 'toc_do', 'linh_luc'].includes(y.tc) && y.nhom !== 'phu' && !(ta.i.he ?? []).some(h => heTa.includes(h))) { const cung = r.ta.find(x => (x.i.he ?? []).some(h => heTa.includes(h)) && !hiem(x)) ?? r.ta.find(x => (x.i.he ?? []).some(h => heTa.includes(h))); if (cung) kl.push(`Cùng hệ ${heTa.map(tenHe).join(', ')} với linh căn của ngươi: ${ten1(cung)}.`); }
    if (!y.ta && ca.i.id !== ta?.i.id) kl.push((ca.i.canh_gioi ?? 0) > r.cg ? `Cả game thì ${ca.i.ten} đứng đầu, cần ${tenCG(ca.i.canh_gioi)}.` : `Lên tới cảnh giới cao nhất thì ${ca.i.ten} mới vượt lên đứng đầu, vì món này không bị trần phẩm chặn sức.`);
    if (mang && ta && !T.giam) kl.push(mang.i.id === ta.i.id ? 'Ngươi đang mang đúng món này rồi.' : mang.v >= ta.v ? `Ngươi đang mang ${ten1(mang)}, ngang hoặc hơn rồi.` : `Hơn ${ten1(mang)} ngươi đang mang${y.tc === 'pham' ? '' : ` ${pt(ta.v / mang.v - 1)}`}.`);
    if (y.tc === 'uy') ghiChu.push('So bằng sức một chiêu ở cảnh giới tương ứng, đã tính hệ số phẩm và trần phẩm. Chưa tính hệ linh căn, hồi chiêu, đánh lan và chỗ đặt trên kinh mạch: món cùng hệ thường lợi hơn món hơn vài phần trăm.');
    if (y.tc === 'toc_do') ghiChu.push('Đây là tốc độ tu luyện, khác với tốc độ đi đường. Cộng nhiều quyển thì phần sau ăn ít dần.');
    if (['re', 'gia'].includes(y.tc)) ghiChu.push('Đây là giá gốc. Giá mua bán thật đổi theo nơi, quan hệ và hạng của món.');
    if (y.tc === 'pham' && ['lo', 'dinh', 'phu_but', 'tran_but', 'dung_cu'].includes(y.nhom)) ghiChu.push('Dụng cụ phẩm càng cao thì mẻ càng ít hỏng. Hơn món đang luyện một phẩm là đủ lợi nhất.');
  }
  let bang = (theoCanh || y.ta ? r.ta : diDuong || T.giam ? r.ca : r.ta).slice(0, y.soMon); if (!bang.length) bang = r.ca.slice(0, y.soMon);
  if (y.hon && mang) { const h = bang.filter(x => x.v > (diDuong ? Math.max(mang.v, tocCG) : mang.v)); if (h.length) bang = h; else if (!diDuong) kl.unshift(`Không có ${y.tenNhom} nào ngươi dùng được mà hơn món đang mang.`); }
  const them = !theoCanh && !y.ta && !diDuong && !T.giam ? r.ca.filter(x => (x.i.canh_gioi ?? 0) > r.cg).slice(0, 3) : [];
  const dong = (x, i) => ({ hang: i + 1, id: x.i.id, ten: x.i.ten, so: T.viet(x.v, x.i), v: x.v, cg: tenCG(x.i.canh_gioi ?? 0), pham: tenPham(x.i.pham_cap), chuaNV: !r.coNV && y.cg === undefined, dungNgay: hopCG(x.i, y, r.cg), voIch: diDuong && x.v <= tocCG,
    hon: diDuong && r.coNV ? (hopCG(x.i, y, r.cg) ? (x.v > tocCG ? `nhanh hơn cảnh giới ${pt(x.v / tocCG - 1)}` : 'không nhanh hơn ngươi đang đi') : '') : mang && mang.v > 0 && y.tc !== 'pham' && !T.giam && hopCG(x.i, y, r.cg) ? (mang.i.id === x.i.id ? 'đang mang' : `${x.v >= mang.v ? 'hơn' : 'kém'} ${mang.i.ten} ${pt(Math.abs(x.v / mang.v - 1))}`) : '', ta: laTa(x.i), nguon: nguonMon(c, x.i.id), ct: congThuc(x.i.id) });
  return { y, nenMon, kl: kl.join(' '), kl1: kl.slice(0, diDuong ? 3 : 1).filter(t => !/Tự chế bằng/.test(t)).join(' '), kl2: kl.slice(diDuong ? 3 : 1).concat(diDuong ? kl.slice(0, 3).filter(t => /Tự chế bằng/.test(t)) : []).join(' '), cot: T.ten, bang: bang.map(dong), them: them.map(dong), ghiChu, dauTa: r.ta[0]?.i.ten, dauCa: ca.i.ten, r };
}
// Sự kiện nào cho món này và đòi gì (đọc từ dữ liệu sự kiện)
function suKienCho(id) {
  return im(() => { for (const e of TT.content.encounters.values()) { for (const ch of e.choices ?? []) { const s = JSON.stringify(ch); if (!s.includes('"add_item":"' + id + '"')) continue; const cg = +(String(ch.requires?.canh_gioi ?? '').match(/>=\s*(\d+)/)?.[1] ?? 0); return `sự kiện "${e.ten}"${cg ? `, cần ${tenCG(cg)}` : ''}${/relic_chance/.test(s) ? ', tỉ lệ thấp' : ''}`; } } return ''; }, '');
}
// ===== Chọn món cho đúng nhân vật đang chơi: nêu tên, nêu lý do, chia món lấy được ngay và món để về sau =====
// Khối 'tu_van': { ten, kl, viec: [{ ten, xong: true|false|null, ghi }], nhom: [{ ten, mon: [{ id, ten, ghi }] }], bang, b, ghi: [..], lien: [mã chủ đề], hoi: [câu nên hỏi tiếp] }
const tuVan = (ten, kl, x = {}) => ({ loai: 'tu_van', ten, kl: [].concat(kl).filter(Boolean).join(' '), viec: [], nhom: [], b: [], hoi: [], ...x, ghi: (x.ghi ?? []).filter(Boolean), nhom: (x.nhom ?? []).filter(n => n?.mon?.length), lien: (x.lien ?? []).map(i => KT.find(e => e.id === i)).filter(Boolean).map(e => ({ id: e.id, ten: e.ten })) });
const monId = id => im(() => TT.content.items.get(id));
const monTui = c => Object.entries(c.nv?.tuiDo ?? {}).filter(([, n]) => n > 0).map(([id, n]) => ({ id, n, i: monId(id) })).filter(x => x.i);
const heTa = c => c.nv?.linhCan?.he ?? [];
const cungHe = (c, i) => (i.he ?? []).some(h => heTa(c).includes(h));
const theoTa = c => !!c.nv?.path && c.nv.path !== 'chinh';
const quaCG = (c, i) => (i.canh_gioi ?? 0) > c.nv.canhGioi;
const tenHeTa = c => lietKe(heTa(c).map(tenHe));
const manhLuoi = c => (c.kinhMach()?.manh ?? []).map((m, vt) => ({ m, vt, i: m?.item })).filter(x => x.i);
const dangLap = c => new Set(manhLuoi(c).map(x => x.i.id));
const dangDung1 = (c, id) => dangLap(c).has(id) || Object.values(c.nv.trangBi ?? {}).includes(id) || c.nv.fire?.id === id || c.nv.natal?.item === id;
// Kiếm món này dễ tới đâu. 0: có rồi, 1: tự chế được, 2: tiệm có bán, 3: đấu giá hoặc tông mình, 5: khó. Không hỏi "tiệm nào gần đây" vì tính chậm.
const NHO_LAY = { n: '', m: new Map() };
function deLay(c, i) {
  const khoa = [c.run.id ?? '', c.run.nam, c.run.viTri, c.nv.linhThach, TT.content.items.size].join('|'); if (NHO_LAY.n !== khoa) { NHO_LAY.n = khoa; NHO_LAY.m.clear(); }
  if (NHO_LAY.m.has(i.id)) return NHO_LAY.m.get(i.id);
  const nv = c.nv, co = nv.tuiDo?.[i.id] ?? 0, gia = i.gia ?? 0, thieu = gia > (nv.linhThach ?? 0) ? `, còn thiếu ${so(gia - nv.linhThach, 0)}` : ''; let r;
  const dp = [...TT.content.donPhuong.values()].filter(x => x.ra === i.id), biet = dp.find(d => nv.donPhuong?.includes(d.id)), shop = goi('world/lookup', 'generalShops', c.ctx, i), tong = goi('world/lookup', 'sectLine', c.ctx, i);
  if (dangDung1(c, i.id)) r = { muc: 0, cau: 'ngươi đang dùng' };
  else if (co > 0) r = { muc: 0, cau: `có sẵn ${so(co, 0)} trong túi` };
  else if (biet) r = { muc: 1, cau: `tự chế được bằng nghề ${tenNghe(biet.nghe)}` };
  else if (shop?.shops?.length) r = { muc: 2, cau: `${lietKe(shop.shops.slice(0, 2), 'hoặc')} có lúc bán, giá gốc ${so(gia)} linh thạch${thieu}`, dat: !!thieu };
  else if (shop?.auctions?.length) r = { muc: 3, cau: `có lúc lên đấu giá ở ${shop.auctions[0]}, giá gốc ${so(gia)} linh thạch${thieu}`, dat: !!thieu };
  else if (tong?.text) r = { muc: 3, cau: 'đổi bằng cống hiến ở tông có món này' };
  else if (dp.length) r = { muc: 4, cau: `chế bằng nghề ${tenNghe(dp[0].nghe)}, ngươi chưa học bí phương` };
  else r = { muc: 5, cau: 'không bán, chỉ gặp do săn hoặc cơ duyên' };
  NHO_LAY.m.set(i.id, r); return r;
}
const dong1 = (i, ghi) => ({ id: i.id, ten: i.ten, ghi: [].concat(ghi).filter(Boolean).join(' · ') });
// --- Lưới kinh mạch: đặt thử món vào lưới bằng chính luật của game, trên bản sao ---
const sucLuoi = (k, nv) => {                                     // tu, đánh, chịu đòn của một lưới
  if (!k) return null; const b = k.biDong ?? {}; let ll = k.linhLuc ?? 0, danh = 0;   // mỗi lượt tung được nhiều chiêu, chỉ vướng linh lực và hồi chiêu
  for (const s of [...(k.chieu ?? [])].filter(s => s.dang !== 'thu' && s.dang !== 'hoi_phuc').sort((x, y) => y.uyLuc / Math.max(.5, y.phi) - x.uyLuc / Math.max(.5, x.phi))) { const f = Math.min(1 / ((s.hoi ?? 0) + 1), s.phi > 0 ? ll / s.phi : 1); if (f <= 0) continue; ll -= f * (s.phi ?? 0); danh += f * s.uyLuc; }
  const thu = Math.max(0, ...(k.chieu ?? []).filter(s => s.dang === 'thu' || s.dang === 'hoi_phuc').map(s => s.uyLuc / ((s.hoi ?? 0) + 1)));
  const giu = Math.min(1, (k.chieu ?? []).reduce((a, s) => a + (s.dang === 'khong_che' ? (s.controlChance ?? .5) / ((s.hoi ?? 0) + 1) : 0), 0));
  const p = goi('balance/combat', 'spellPower', nv.canhGioi, nv.tieuCanhGioi) ?? 100;
  return { tu: 1 + (b.toc_do ?? 0), danh: (danh + p * .4) * (1 + (b.phap_luc ?? 0)), song: (1 + (b.khi_huyet ?? 0) + (k.bodyHp ?? 0)) * (1 + (b.ho_the ?? 0)) + thu / p * 2.2 + giu * .4, ll: k.linhLuc ?? 0, hong: (k.manh ?? []).filter(m => m?.item && !m.thong).length };
};
const hieuLuoi = (a, b) => a && b ? .7 * (b.tu / a.tu - 1) + (b.danh / a.danh - 1) + .7 * (b.song / a.song - 1) + .25 * (b.ll / Math.max(1, a.ll) - 1) - .4 * (b.hong - a.hong) : 0;
const tinhLuoi = nv => goi('character/kinh_mach', 'tinhKinhMach', nv, TT.content);
function datThu(c, id, bo = -1, het = Infinity, toiDa = 24) {   // { nv, s: sức lưới, d: hơn kém } chỗ đặt tốt nhất, bỏ món ở vị trí bo (một số hoặc một mảng)
  const K = L('character/kinh_mach'), g = c.nv, i = monId(id); if (!K?.validPlacements || !i?.hinh) return null;
  const manh = g.kinhMach.manh.filter((_, j) => ![].concat(bo).includes(j)), nv = { ...g, tuiDo: { ...g.tuiDo, [id]: Math.max(1, g.tuiDo?.[id] ?? 0) }, kinhMach: { ...g.kinhMach, manh } }, cho = im(() => K.validPlacements(nv, TT.content, id, [0, 1, 2, 3]), []), cu = sucLuoi(c.kinhMach(), g);
  let tot = null; const buoc = Math.max(1, Math.ceil(cho.length / toiDa));
  for (let j = 0; j < cho.length; j += buoc) { if (performance.now() > het && tot) break; const n2 = { ...nv, kinhMach: { ...nv.kinhMach, manh: [...manh, cho[j]] } }, s = sucLuoi(tinhLuoi(n2), g); if (!s) continue; const d = hieuLuoi(cu, s); if (!tot || d > tot.d) tot = { nv: n2, s, d, cu }; }
  return tot;
}
const noiHon = t => {                                             // "đánh mạnh hơn 12%, tu chậm đi 3%"
  if (!t) return ''; const a = [['đánh', t.s.danh / t.cu.danh - 1, 'mạnh hơn', 'yếu đi'], ['tu', t.s.tu / t.cu.tu - 1, 'nhanh hơn', 'chậm đi'], ['chịu đòn', t.s.song / t.cu.song - 1, 'khỏe hơn', 'kém đi'], ['linh lực mỗi lượt', t.s.ll / Math.max(.1, t.cu.ll) - 1, 'nhiều hơn', 'ít đi']].filter(x => Math.abs(x[1]) >= .015).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1])).slice(0, 3);
  return a.length ? a.map(([n, v, h, k]) => `${n} ${v > 0 ? h : k} ${so(Math.abs(v) * 100, 0)}%`).join(', ') : 'gần như không đổi gì';
};
// Món yếu nhất trên lưới: bỏ thử từng món, món nào bỏ đi mà mất ít nhất là món nên thay trước
function monYeu(c) {
  const cu = sucLuoi(c.kinhMach(), c.nv), g = c.nv; if (!cu) return [];
  return (g.kinhMach?.manh ?? []).map((m, vt) => { const i = monId(m.item); if (!i) return null; const nv = { ...g, kinhMach: { ...g.kinhMach, manh: g.kinhMach.manh.filter((_, j) => j !== vt) } }, mat = -hieuLuoi(cu, { ...(sucLuoi(tinhLuoi(nv), g) ?? cu), hong: cu.hong }); return { i, vt, mat: mat + .025 * (i.pham_cap - 3) }; }).filter(Boolean).sort((a, b) => a.mat - b.mat);
}
const viYeu = (c, x) => { const chay = manhLuoi(c).find(m => m.i.id === x.i.id)?.m?.thong !== false; return [!chay ? 'đang không có tác dụng vì không nối về đan điền' : '', `${tenPham(x.i.pham_cap)}, bậc ${tenCG(x.i.canh_gioi ?? 0)}`, (x.i.canh_gioi ?? 0) < c.nv.canhGioi ? 'thấp hơn cảnh giới của ngươi' : '', heTa(c).length && !heVo(x.i) && !cungHe(c, x.i) ? `khác hệ linh căn ${tenHeTa(c)}` : ''].filter(Boolean).join(', '); };
// Món đáng lắp, xếp theo sức đơn lẻ; đồ tà chỉ tính khi đang theo đường đó
function diemMon(c, i) { const p = heSoPham(i, c.nv.canhGioi), b = i.bi_dong ?? {}; return (i.chieu ? uyLuc(i, c.nv.canhGioi, c.nv.tieuCanhGioi) / ((i.chieu.hoi ?? 0) * .5 + 1) : 0) + ((b.toc_do ?? 0) * 2 + (b.phap_luc ?? 0) * 2.5 + (b.khi_huyet ?? 0) * 2 + (b.ho_the ?? 0) * 2.5) * p + (i.linh_luc ?? 0) * p * .06 + (cungHe(c, i) ? .35 : 0) + i.pham_cap * .04 - (laTa(i) && !theoTa(c) ? 9 : 0); }
const ungVien = (c, loc = () => true) => [...TT.content.items.values()].filter(i => (i.loai === 'cong_phap' || i.loai === 'phap_khi') && i.hinh && !quaCG(c, i) && (!laTa(i) || theoTa(c)) && loc(i));
// Vài con cùng cảnh giới mà ngươi đánh không quá dễ cũng không quá khó, để đánh thử
function conThu(c) {
  const ds = [...TT.content.enemies.values()].filter(e => e.canh_gioi === c.nv.canhGioi && e.muc !== 'boss' && e.loai !== 'tu_si' && (e.toc || e.dia_hinh?.length)), b = Math.max(1, Math.floor(ds.length / 10)), ra = [], het = performance.now() + 250;
  for (let i = 0; i < ds.length && ra.length < 10 && performance.now() < het; i += b) { const r = danhThu(c, ds[i].id, 1); if (r?.n) ra.push({ id: ds[i].id, v: r.thang ? 1 - r.mat : -.3 }); }
  const d = ra.sort((x, y) => Math.abs(x.v - .15) - Math.abs(y.v - .15)), an = d.filter(x => x.v > 0).slice(0, 2), thua = d.filter(x => x.v <= 0).slice(0, 2); return [...an, ...thua, ...d.filter(x => !an.includes(x) && !thua.includes(x))].slice(0, 4).map(x => x.id);
}
function tranThu(c, nv, doi) { const m = doi.map(id => danhThu(c, id, 2, nv)).filter(r => r?.n); return { m, thang: m.reduce((a, r) => a + r.thang, 0), n: m.reduce((a, r) => a + r.n, 0) }; }
const honTran = (r, g) => r.m.length !== g.m.length || !g.m.length ? 0 : r.m.reduce((a, x, j) => { const y = g.m[j]; return a + (x.thang - y.thang) / x.n + (y.mat - x.mat) + (x.thang + y.thang ? 0 : .5 * Math.max(-.5, Math.min(.5, x.gay / Math.max(1, y.gay) - 1))); }, 0) / g.m.length;
const noiTran = r => r.tran?.n ? `đánh thử ${r.tran.n} trận thắng ${r.tran.thang}, bộ đang lắp thắng ${r.goc.thang}` : '';
const NHO_THAY = { k: '', v: null };
function thayMon(c) {                                             // món nào nên thay trước, thay bằng gì
  const khoa = [c.run.id ?? '', c.run.nam, c.nv.canhGioi, JSON.stringify(c.nv.kinhMach?.manh), Object.keys(c.nv.tuiDo ?? {}).length].join('|'); if (NHO_THAY.k === khoa) return NHO_THAY.v;
  const yeu = monYeu(c), het = performance.now() + 600, co = dangLap(c); if (!yeu.length) return null;
  const da = (a, n) => { const K = { tu: a.filter(i => !i.chieu), danh: a.filter(i => i.chieu && i.chieu.dang !== 'thu'), thu: a.filter(i => i.chieu?.dang === 'thu') }; return [...K.danh.slice(0, n), ...K.tu.slice(0, n - 1), ...K.thu.slice(0, n - 1)]; }, xep = a => a.sort((x, y) => diemMon(c, y) - diemMon(c, x));   // đủ cả món tu, món đánh, món thủ
  const tui = da(xep(monTui(c).filter(x => x.i.hinh && !co.has(x.id) && !quaCG(c, x.i) && (!laTa(x.i) || theoTa(c))).map(x => x.i)), 4);
  const mua = da(xep(ungVien(c, i => !co.has(i.id) && !(c.nv.tuiDo?.[i.id] > 0) && i.pham_cap >= Math.max(2, c.nv.canhGioi))).slice(0, 140).filter(i => deLay(c, i).muc <= 3), 4);
  const ra = []; for (const y of yeu.slice(0, 4)) for (const [nguon, ds] of [['tui', tui], ['mua', mua]]) for (const i of ds) { if (performance.now() > het) break; const t = datThu(c, i.id, y.vt, het); if (t && t.d > .02 && t.s.hong <= t.cu.hong) ra.push({ y, i, t, nguon }); }
  // món to hơn thì thường phải bỏ hai món yếu mới đủ chỗ
  const doi2 = []; for (let a = 0; a < Math.min(5, yeu.length); a++) for (let b = a + 1; b < Math.min(5, yeu.length); b++) doi2.push([yeu[a], yeu[b]]);
  for (const [a, b] of doi2) for (const i of [...tui.slice(0, 4), ...mua]) { if (performance.now() > het) break; const t = datThu(c, i.id, [a.vt, b.vt], het, 6); if (t && t.d > .05 && t.s.hong <= t.cu.hong) ra.push({ y: a, y2: b, i, t, nguon: tui.includes(i) ? 'tui' : 'mua' }); }
  const them = tui.map(i => ({ i, t: datThu(c, i.id, -1, het + 200) })).filter(x => x.t && x.t.d > .02 && x.t.s.hong <= x.t.cu.hong).sort((a, b) => b.t.d - a.t.d).slice(0, 2);
  // ước lượng trên chỉ để lọc; trọng tài là bộ mô phỏng trận của game, đánh thử với vài con cùng sức
  ra.sort((a, b) => b.t.d - a.t.d); const doi = conThu(c), goc = doi.length ? tranThu(c, c.nv, doi) : null, qua = [], han2 = performance.now() + 900, dem = new Map();
  for (const r of ra) { const n = dem.get(r.i.id) ?? 0; if (n >= 3 || qua.length >= 22 || performance.now() > han2) continue; dem.set(r.i.id, n + 1); if (goc) { r.tran = tranThu(c, r.t.nv, doi); r.goc = goc; } qua.push(r); }
  for (const r of them) if (goc) { r.tran = tranThu(c, r.t.nv, doi); r.goc = goc; }
  const dT = r => r.tran ? honTran(r.tran, r.goc) : r.t.d * .5, tu = r => r.t.s.tu / r.t.cu.tu - 1, loc = qua.filter(r => dT(r) > .04 && tu(r) > -.12).sort((a, b) => dT(b) + .4 * tu(b) - dT(a) - .4 * tu(a)), nhanh = qua.filter(r => tu(r) > .1 && !loc.includes(r)).sort((a, b) => tu(b) + dT(b) - tu(a) - dT(a));
  NHO_THAY.k = khoa; return NHO_THAY.v = { yeu, qua, ra: loc, nhanh, them: them.filter(r => dT(r) > -.03), goc };
}
function traThayMon(c) {
  const x = thu('Thay món trên kinh mạch', () => thayMon(c)); if (!x) return tuVan('Nên thay món nào trước', manhLuoi(c).length ? 'Chưa đọc được lưới kinh mạch trong bản game này.' : 'Lưới kinh mạch của ngươi đang trống, nên chưa có gì để thay. Lắp một tâm pháp trước.', { lien: ['kinh_mach', 'chon_do'] });
  const { yeu, ra, them, nhanh } = x, y0 = yeu[0], lay = (k, n) => { const b = new Set(); return ra.filter(r => r.nguon === k && !b.has(r.i.id) && b.add(r.i.id)).slice(0, n); }, tui = lay('tui', 3), mua = lay('mua', 4), nhat = tui[0] ?? mua[0];
  const ca = r => r.y2 ? `${r.y.i.ten} và ${r.y2.i.ten}` : r.y.i.ten, d = r => dong1(r.i, [`thay cho ${ca(r)}: ${noiHon(r.t)}`, noiTran(r), r.nguon === 'mua' ? deLay(c, r.i).cau : '']);
  return tuVan('Nên thay món nào trước', [`Nên thay ${nhat ? ca(nhat) : y0.i.ten} trước: ${viYeu(c, nhat?.y ?? y0)}${!nhat || nhat.y === y0 ? ', bỏ đi thì mất ít nhất' : ''}.`, them[0] ? `Lưới còn chỗ trống: lắp thêm ${them[0].i.ten} có sẵn trong túi thì ${noiHon(them[0].t)}.` : '', nhat ? `Thay bằng ${nhat.i.ten}${nhat.nguon === 'tui' ? ' có sẵn trong túi' : ''} thì ${noiHon(nhat.t)}${noiTran(nhat) ? `; ${noiTran(nhat)}` : ''}.` : 'Lúc này chưa thấy món nào dễ kiếm mà lắp vừa chỗ đó và tốt hơn.'], {
    nhom: [{ ten: 'Lắp thêm được ngay, không phải bỏ gì', mon: them.map(t => dong1(t.i, [noiHon(t.t), noiTran(t)])) }, { ten: 'Có sẵn trong túi', mon: tui.map(d) }, { ten: 'Mua hoặc đổi được', mon: mua.map(d) }, { ten: 'Tu nhanh hơn nhưng đánh kém đi, chỉ lắp khi bế quan', mon: (nhanh ?? []).filter((r, j, a) => a.findIndex(z => z.i.id === r.i.id) === j).slice(0, 2).map(d) }, { ten: 'Các món yếu nhất trên lưới, thay dần theo thứ tự này', mon: yeu.slice(0, 4).map(y => dong1(y.i, viYeu(c, y))) }],
    ghi: ['Mèo đặt thử từng món vào bản sao lưới của ngươi, rồi cho đánh thử vài con cùng cảnh giới bằng bộ mô phỏng của game. Kết quả là ước tính.'], lien: ['kinh_mach', 'chon_do'], hoi: ['nên lấy pháp khí nào', 'sao ta thua hoài'] });
}
// --- "Nên dùng <nhóm> nào": y lấy từ bộ xếp hạng, ở đây chọn lại theo người chơi ---
function chonTheo(c, y, { gon = false } = {}) {
  const r = xepHang(y, c), T = r.T, laDan = ['dot_pha', 'tu_dan', 'binh_canh'].includes(y.tc), lap = ['cong_phap', 'phap_khi'], deo = i => lap.includes(i.loai), coHe = heTa(c).length && !y.he;
  const he = i => deo(i) && coHe ? cungHe(c, i) ? 1.35 : heVo(i) ? 1 : .8 : 1, ta = i => laTa(i) && !theoTa(c) ? .4 : 1, khongThu = i => !(y.tc === 'uy' && i.chieu?.dang === 'thu'), xep = a => a.filter(x => khongThu(x.i)).map(x => ({ ...x, d: T.giam ? 1 / x.v : x.v * he(x.i) * ta(x.i) / (y.tc === 'uy' ? 1 + .12 * (x.i.chieu?.hoi ?? 0) : 1) })).sort((a, b) => b.d - a.d);
  const dung = xep(r.ta.filter(x => !['re', 'gia'].includes(y.tc) || true)).slice(0, 70).map(x => ({ ...x, l: deLay(c, x.i) })), sau = xep(r.ca.filter(x => (x.i.canh_gioi ?? 0) > r.cg && (x.i.canh_gioi ?? 0) <= r.cg + 1 && !(laTa(x.i) && !theoTa(c)))).slice(0, 3).map(x => ({ ...x, l: deLay(c, x.i) }));
  const co = dung.filter(x => x.l.muc === 0).slice(0, 3), gan = dung.filter(x => x.l.muc >= 1 && x.l.muc <= 3 && !(co[0] && x.d <= co[0].d * .8)).slice(0, 4), kho = dung.filter(x => x.l.muc > 3 && x.d > (gan[0]?.d ?? co[0]?.d ?? 0)).slice(0, 3);
  const hop = i => deo(i) ? cungHe(c, i) ? `cùng hệ ${tenHeTa(c)} với linh căn` : heVo(i) ? 'hệ vô sắc, linh căn nào cũng dùng được' : `hệ ${lietKe(i.he.map(tenHe))}` : '';
  const noiSo = x => { const v = T.viet(x.v, x.i); return /^\p{Ll}/u.test(v) ? v : `${T.ten.toLowerCase()} ${v}`; }, d = x => dong1(x.i, [noiSo(x), tenPham(x.i.pham_cap), hop(x.i), laTa(x.i) && !theoTa(c) ? 'đồ tà, dùng dễ bị lộ' : '', x.l.cau]);
  return { r, T, co, gan, kho, sau: laDan ? [] : sau, d, hop, noiSo, nhom: [{ ten: gon ? `${gon}: có sẵn` : 'Ngươi có sẵn', mon: co.map(d) }, { ten: gon ? `${gon}: kiếm được lúc này` : 'Kiếm được lúc này', mon: gan.map(d) }, { ten: gon ? `${gon}: mạnh hơn nhưng khó lấy` : 'Mạnh hơn nhưng khó lấy', mon: kho.map(d) }, { ten: `${gon ? gon + ': đ' : 'Đ'}ể về sau, cần ${tenCG(r.cg + 1)}`, mon: (laDan ? [] : sau).map(x => dong1(x.i, [noiSo(x), hop(x.i), x.l.cau])) }] };
}
const noiHonCu = (x, cu, T) => cu && cu.v > 0 && !T.giam ? x.v > cu.v ? `, hơn ${so((x.v / cu.v - 1) * 100, 0)}% so với ${cu.i.ten} đang có` : '' : '';
const VIEC_TC = { tu_dan: 'để bế quan nhanh hơn', chua: 'để chữa thương', hoi_mau: 'để hồi máu giữa trận', linh_luc_dan: 'để hồi linh lực giữa trận', tho: 'để tăng thọ', tam_ma: 'để giảm tâm ma', binh_canh: 'để phá bình cảnh', khi_huyet: 'để thêm máu', ho_the: 'để bớt đòn', di_lai: 'để đi nhanh', tru_vat: 'để chứa nhiều đồ' };
function traChon(c, y) {
  if (y.nhom === 'di_hoa') return traDiHoa(c); if (y.nhom === 'trung') return traNuoi(c);
  if (y.nhom === 'dan' && y.tc === 'dot_pha' || y.nhom === 'thuoc' && y.tc === 'dot_pha') return traDanDotPha(c, y.len ? y.cg : (y.cg ?? c.nv.canhGioi) + 1);
  if (y.nhom === 'dan' && y.tc === 'pham') return traTui(c, i => i.loai === 'dan_duoc', 'Nên dùng đan nào');
  const heN = y.he ? ` hệ ${tenHe(y.he)}` : '', hai = y.nhom === 'cong_phap' && y.tc === 'toc_do', A = chonTheo(c, hai ? { ...y, nhom: 'tam_phap' } : y, hai ? { gon: 'Để tu luyện' } : {}), B = hai ? chonTheo(c, { ...y, nhom: 'dau_phap', tc: 'uy' }, { gon: 'Để đánh' }) : null;
  const chon = z => z.gan[0] && (!z.co[0] || z.gan[0].d > z.co[0].d * 1.05) ? z.gan[0] : z.co[0] ?? z.kho[0], cau = (z, viec) => { const x = chon(z), cu = z.co.find(k => k.l.cau === 'ngươi đang dùng') ?? z.co[0]; if (!x) return `Chưa có món nào ${viec} hợp với ngươi${heN}.`; return `${viec ? hoaDau(viec) + ' n' : 'N'}ên dùng ${x.i.ten}: ${z.noiSo(x)}${z.hop(x.i) && !hai ? ', ' + z.hop(x.i) : ''}${x === cu ? '' : noiHonCu(x, cu, z.T)}${x === cu || !hai && x.l.muc === 0 ? ', ' + x.l.cau : ''}.${!hai && x.l.muc > 0 ? ` ${hoaDau(x.l.cau)}.` : ''}`; };
  const nhom = [...A.nhom, ...(B?.nhom ?? [])]; if (!nhom.some(n => n.mon.length)) return null;
  return tuVan(`Nên dùng ${y.tenNhom}${heN} nào${VIEC_TC[y.tc] ? ' ' + VIEC_TC[y.tc] : ''}`, hai ? [cau(A, 'để tu luyện'), cau(B, 'để đánh')] : cau(A, ''), { nhom, ghi: [heTa(c).length && ['cong_phap', 'phap_khi'].some(l => nhom[0].mon.concat(nhom[1].mon).some(m => monId(m.id)?.loai === l)) ? 'Món cùng hệ linh căn được cộng thêm khi xếp vì ăn khớp với lưới hơn. Xem có đủ chỗ trống trên lưới rồi hãy mua, và giữ lại ít nhất một món có chiêu đỡ đòn.' : ''], lien: ['chon_do'], hoi: ['nên thay món nào trước'] });
}
function traDanDotPha(c, toi) {
  const max = c.canhGioi().length - 1; toi = Math.min(toi, max); const y = { nhom: 'dan', tenNhom: 'đan dược', tc: 'dot_pha', cg: toi, len: true, ta: true }, z = chonTheo(c, y), dp = toi === c.nv.canhGioi + 1 ? c.dotPha() : null, moc = z.r.ta;
  const phai = moc.filter(x => x.i.dot_pha?.canh_gioi === toi), tot = z.co[0] && !(z.gan[0]?.v > z.co[0].v * 1.5) ? z.co[0] : z.gan[0] ?? z.kho[0]; if (!moc.length) return tuVan(`Đan nào giúp lên ${tenCG(toi)}`, `Trong game không có viên nào dùng được cho lần lên ${tenCG(toi)}.`, { lien: ['dot_pha'] });
  const hieu = new Map((dp?.pillOptions ?? []).map(p => [p.id, p]));
  for (const n of z.nhom) for (const m of n.mon) { const p = hieu.get(m.id), i = monId(m.id); if (i?.dot_pha?.tam_ma) m.ghi += ` · đỡ ${so(Math.abs(i.dot_pha.tam_ma))} tâm ma khi đột phá`; if (p?.reason) m.ghi += ` · ${p.reason}`; }
  return tuVan(`Đan nào giúp lên ${tenCG(toi)}`, [`Viên giúp nhiều nhất cho lần lên ${tenCG(toi)} là ${moc[0].i.ten} (${z.T.viet(moc[0].v, moc[0].i)}), ${deLay(c, moc[0].i).cau}.`, tot && tot.i.id !== moc[0].i.id ? `Dễ có hơn là ${tot.i.ten} (${z.T.viet(tot.v, tot.i)}), ${tot.l.cau}.` : '', dp ? `Lúc này tỉ lệ của ngươi là ${pt(dp.tiLe)}, chưa tính đan.` : ''], { nhom: [...z.nhom, { ten: `Riêng cho ${tenCG(toi)}`, mon: phai.slice(0, 4).filter(x => !z.nhom.some(n => n.mon.some(m => m.id === x.i.id))).map(x => z.d({ ...x, l: deLay(c, x.i) })) }], ghi: ['Để đan trong túi, tới màn Đột phá thì chọn viên rồi mới bấm. Đừng uống trước.'], lien: ['dot_pha', 'tam_ma'], hoi: [`lên ${tenCG(toi)} cần gì`, `mua ${moc[0].i.ten} ở đâu`] });
}
function traDiHoa(c) {
  const F = x => goi('character/fire', 'fireFitOf', c.nv, goi('character/fire', 'fireItemElements', x) ?? x.he ?? ['hoa']), all = [...TT.content.items.values()].filter(i => i.loai === 'di_hoa').map(i => ({ i, f: F(i), l: deLay(c, i) })).filter(x => x.f).sort((a, b) => b.f.factor - a.f.factor || (a.i.canh_gioi ?? 0) - (b.i.canh_gioi ?? 0)); if (!all.length) return null;
  const dang = all.find(x => x.i.id === c.nv.fire?.id), nhat = all.filter(x => x.f.factor === all[0].f.factor), dung = nhat.find(x => !quaCG(c, x.i)) ?? nhat[0], d = x => dong1(x.i, [`hệ ${lietKe((x.i.he ?? []).map(tenHe))}`, `sức tăng nhân ${so(x.f.factor)}`, quaCG(c, x.i) ? `cần ${tenCG(x.i.canh_gioi)}` : 'đủ cảnh giới', x.l.cau]);
  return tuVan('Ngọn lửa nào hợp ta nhất', [`${dung.i.ten} hợp ngươi nhất: lửa hệ ${lietKe((dung.i.he ?? []).map(tenHe))}, sức tăng nhân ${so(dung.f.factor)} vì linh căn của ngươi hệ ${tenHeTa(c)}.`, dang ? dang.i.id === dung.i.id ? 'Ngươi đang có đúng ngọn này.' : `Ngươi đang có ${dang.i.ten}, chỉ nhân ${so(dang.f.factor)}.` : 'Ngươi chưa có dị hỏa nào.', dung.l.muc > 0 ? 'Ngọn này không có bán, bấm vào tên để xem cách lấy từng bước.' : ''], { nhom: [{ ten: 'Hợp nhất', mon: nhat.slice(0, 4).map(d) }, { ten: 'Dùng tạm được', mon: all.filter(x => x.f.factor < all[0].f.factor && !quaCG(c, x.i)).slice(0, 3).map(d) }], lien: ['di_hoa'], hoi: [`kiếm ${dung.i.ten} ở đâu`] });
}
function traNuoi(c) {
  const con = [...TT.content.items.values()].filter(i => i.loai === 'trung_thu').map(i => ({ i, e: TT.content.enemies.get(i.khuon), l: deLay(c, i) })).filter(x => x.e && (x.e.canh_gioi ?? 0) <= c.nv.canhGioi).map(x => ({ ...x, d: (x.e.canh_gioi ?? 0) * .5 + ((x.e.he ?? []).some(h => heTa(c).includes(h)) ? 2 : 0) + Math.min(2, Math.log10((x.i.gia ?? 10) / 20)) + (x.l.muc <= 2 ? 1 : x.l.muc >= 5 ? -1 : 0) })).sort((a, b) => b.d - a.d); if (!con.length) return null;
  const nuoi = (c.nv.familiars ?? []).length, g = x => dong1(x.i, [`nở ra ${x.e.ten}, hệ ${lietKe((x.e.he ?? []).map(tenHe))}, gốc ${tenCG(x.e.canh_gioi ?? 0)}`, x.l.cau]), de = con.filter(x => x.l.muc <= 3), n = de[0] ?? con[0];
  return tuVan('Nên nuôi con gì', [`Nên nuôi ${n.e.ten}: ấp từ ${n.i.ten}${(n.e.he ?? []).some(h => heTa(c).includes(h)) ? `, cùng hệ ${tenHeTa(c)} với linh căn của ngươi` : ''}, ${n.l.cau}.`, nuoi ? `Ngươi đang nuôi ${nuoi} con.` : 'Ngươi chưa nuôi con nào.'], { nhom: [{ ten: 'Dễ kiếm', mon: de.slice(0, 4).map(g) }, { ten: 'Quý hơn, phải tìm hoặc bắt', mon: con.filter(x => x.l.muc > 3).slice(0, 4).map(g) }], b: ['Mua hoặc tìm trứng, mở màn Ngự linh rồi ấp.', 'Con ngoài hoang ghi "thu phục được" thì bắt được: đánh gần hết máu rồi dùng món ngự linh hợp loài.', 'Cho ăn đúng loại, đeo vào ô ra trận.'], lien: ['ngu_linh'] });
}
// --- Phân loại túi: món nào dùng, món nào lắp, món nào giữ, món nào bán ---
const cdDotPha = i => [i.dot_pha?.ti_le && `thêm ${pt(i.dot_pha.ti_le)} tỉ lệ`, i.dot_pha?.tam_ma && `đỡ ${so(Math.abs(i.dot_pha.tam_ma))} tâm ma`, i.dot_pha?.pham && 'phẩm đột phá tốt hơn một bậc'].filter(Boolean);
const cachPhu = i => i.tran?.bo_chay ? 'dùng để chạy trốn giữa trận' : i.tran?.thuan ? 'dựng thuẫn đỡ đòn' : i.tran?.khong_che || i.tran?.chieu?.dang === 'khong_che' ? 'giữ chân địch' : chuTen(i.mo_ta).split(/(?<=[.!?]) /)[0];
function phanTui(c) {
  const nv = c.nv, biet = [...TT.content.donPhuong.values()].filter(d => nv.donPhuong?.includes(d.id)), can = new Set(biet.flatMap(d => (d.chu ?? []).map(x => x.id))), dat = new Set((c.run.tongMon?.order?.id ? [c.run.tongMon.order.id] : [])), co = dangLap(c), lapDuoc = new Set((thu('Thay món trên kinh mạch', () => thayMon(c))?.ra ?? []).filter(r => r.nguon === 'tui').map(r => r.i.id).concat((NHO_THAY.v?.them ?? []).map(r => r.i.id)));
  const ph = [...co].map(monId).filter(Boolean).map(i => i.pham_cap).sort((a, b) => a - b), phamLuoi = ph.length ? Math.max(ph[ph.length >> 1], nv.canhGioi + 1) : 0, phuLieu = i => biet.find(d => (d.phu ?? []).some(p => p.loai === i.loai && i.pham_cap >= (p.pham ?? 1) && i.pham_cap <= (p.pham ?? 1) + 1));
  return monTui(c).map(x => {
    const { i, id, n } = x, k = (viec, vi, uu = 0) => ({ ...x, viec, vi, uu });
    if (dangDung1(c, id)) return k('dang', 'ngươi đang dùng', 0);
    if (dat.has(id)) return k('giu', 'tông môn đang cần món này', 9);
    if (i.loai === 'don_phuong') return nv.donPhuong?.includes(i.day) ? k('ban', 'đã học rồi', 3) : k('dung', `học để chế ${ten(im(() => TT.content.donPhuong.get(i.day).ra))}`, 6);
    if (i.loai === 'dan_duoc' || i.loai === 'linh_duoc' && (i.dung ?? []).length && !can.has(id)) {
      const cd = congDung(i);
      if (i.dot_pha) return hopCG(i, { tc: 'dot_pha' }, nv.canhGioi) ? k('giu', `để dành lúc đột phá lên ${tenCG(nv.canhGioi + 1)}${lietKe(cdDotPha(i)) ? ': ' + lietKe(cdDotPha(i)) : ''}`, 8) : (i.dot_pha.canh_gioi ?? 9) <= nv.canhGioi || i.dot_pha.canh_gioi_toi_da !== undefined && i.dot_pha.canh_gioi_toi_da <= nv.canhGioi ? k('ban', 'đã qua cảnh giới dùng viên này', 4) : k('giu', 'để dành cho lần đột phá sau', 3);
      if (i.tu_luyen) return i.tu_luyen.canh_gioi === undefined || i.tu_luyen.canh_gioi === nv.canhGioi ? k('dung', `uống ngay trước khi bế quan: ${lietKe(cd)}`, 7) : k('ban', `chỉ có tác dụng ở ${tenCG(i.tu_luyen.canh_gioi)}`, 4);
      if ((i.dung ?? []).some(d => d.heal)) return nv.thuongThe > 0 ? k('dung', `ngươi đang bị thương: ${lietKe(cd)}`, 9) : k('giu', `phòng khi bị thương: ${lietKe(cd)}`, 5);
      if (i.tran) return k('tran', `dùng giữa trận: ${lietKe(cd) || 'hỗ trợ trong trận'}`, 5);
      if ((i.dung ?? []).some(d => typeof d.tam_ma === 'number' && d.tam_ma < 0) && !(nv.chiSo?.tam_ma > 0) && (i.dung ?? []).length === 1) return k('giu', `ngươi chưa có tâm ma, để dành: ${lietKe(cd)}`, 4);
      return cd.length ? k('dung', `dùng được: ${lietKe(cd)}`, (i.dung ?? []).some(d => d.tho_nguyen || d.stat) ? 7 : 4) : k('giu', 'xem lời tả trong túi trước khi dùng', 1);
    }
    if (i.loai === 'phu_luc') return k(i.tran ? 'tran' : 'giu', i.tran?.chieu?.uy ? `ném trong trận, sức ${so(uyLuc(i, nv.canhGioi, nv.tieuCanhGioi) * 100, 0)}%` : cachPhu(i), 3);
    if (i.loai === 'tran_ban') return k('tran', 'bày trước trận khó', 4);
    if (i.hinh) return quaCG(c, i) ? k('giu', `đợi lên ${tenCG(i.canh_gioi)}`, 3) : lapDuoc.has(id) ? k('lap', 'lắp vào kinh mạch thì ngươi mạnh hơn', 8) : laTa(i) && !theoTa(c) ? k('ban', 'đồ tà, ngươi theo chính đạo', 4) : cungHe(c, i) && i.pham_cap >= nv.canhGioi + 1 ? k('giu', `cùng hệ ${tenHeTa(c)}, có thể cần khi xếp lại lưới`, 3) : i.pham_cap > phamLuoi ? k('giu', 'phẩm cao hơn phần lớn đồ đang lắp nhưng chưa thấy chỗ vừa, thử xếp lại lưới rồi hãy tính bán', 5) : k('ban', 'không hơn đồ đang lắp', 2 + (i.gia ?? 0) / 2000);
    if (['phuong_tien', 'tru_vat', 'dung_cu', 'di_hoa'].includes(i.loai)) { const o = { phuong_tien: 'di_lai', tru_vat: 'tru_vat', dung_cu: i.dung_cu, di_hoa: 'di_hoa' }[i.loai], t = trangBi(c, o); return !t ? k('lap', 'ô trang bị này đang trống, đeo vào được', 7) : i.pham_cap > t.pham_cap && !quaCG(c, i) ? k('lap', `tốt hơn ${t.ten} đang đeo`, 7) : k('ban', `không hơn ${t.ten} đang đeo`, 3); }
    if (can.has(id)) return k('giu', `nguyên liệu của ${lietKe([...new Set(biet.filter(d => d.chu?.some(y => y.id === id)).map(d => ten(d.ra)))].slice(0, 2))} ngươi biết chế`, 4);
    if (i.loai === 'trung_thu') return k('dung', 'ấp ở màn Ngự linh', 5); if (i.loai === 'dac_san') return k('ban', 'đem sang nước khác bán mới có lời', 3);
    if (['yeu_tai', 'nguyen_lieu', 'linh_duoc'].includes(i.loai)) return i.cho_an && (nv.familiars ?? []).length ? k('giu', 'cho linh thú ăn được', 1) : k('ban', phuLieu(i) ? `không phải nguyên liệu chính của món nào ngươi biết, chỉ làm phụ liệu cho ${ten(phuLieu(i).ra)} được` : 'ngươi chưa biết công thức nào dùng nó', 2 + (i.gia ?? 0) / 2000);
    return k('giu', 'giữ lại, bấm vào tên để xem dùng làm gì', 0);
  });
}
const giaBan = i => (i?.gia ?? 0) * hang('economy.TY_LE_BAN', .6);
function traTui(c, loc = () => true, ten1 = 'Trong túi có gì dùng được') {
  const a = phanTui(c).filter(x => loc(x.i)), N = (v, n = 6) => a.filter(x => x.viec === v).sort((x, y) => y.uu - x.uu).slice(0, n), d = x => dong1(x.i, [x.n > 1 ? `có ${so(x.n, 0)}` : '', x.vi]), dung = N('dung'), lap = N('lap'), tran = N('tran', 5), giu = N('giu', 5); if (!a.length) return tuVan(ten1, 'Túi của ngươi không có món nào loại này.');
  return tuVan(ten1, [dung.length ? `Dùng ngay được: ${lietKe(dung.slice(0, 3).map(x => x.i.ten))}.` : 'Không có món nào cần dùng ngay.', lap.length ? `Lắp hoặc đeo vào là mạnh hơn: ${lietKe(lap.slice(0, 3).map(x => x.i.ten))}.` : '', tran.length ? `Mang vào trận: ${lietKe(tran.slice(0, 3).map(x => x.i.ten))}.` : ''], { nhom: [{ ten: 'Dùng ngay có ích', mon: dung.map(d) }, { ten: 'Lắp hoặc đeo vào', mon: lap.map(d) }, { ten: 'Để dùng trong trận', mon: tran.map(d) }, { ten: 'Nên giữ', mon: giu.map(d) }], hoi: ['nên bán món nào trong túi'] });
}
function traBan(c) {
  const a = phanTui(c).filter(x => x.viec === 'ban').sort((x, y) => giaBan(y.i) * y.n - giaBan(x.i) * x.n), tong = a.reduce((s, x) => s + giaBan(x.i) * x.n, 0), giu = phanTui(c).filter(x => x.viec === 'giu' && x.uu >= 4).sort((x, y) => y.uu - x.uu);
  if (!a.length) return tuVan('Nên bán món nào trong túi', 'Túi của ngươi không có món nào thừa đáng bán lấy linh thạch.', { lien: ['ban_do'] });
  return tuVan('Nên bán món nào trong túi', [`Nên bán ${lietKe(a.slice(0, 3).map(x => x.i.ten))} trước.`, `Bán hết các món thừa được chừng ${so(tong, 0)} linh thạch.`], { nhom: [{ ten: 'Bán được, ngươi không cần tới', mon: a.slice(0, 10).map(x => dong1(x.i, [x.n > 1 ? `có ${so(x.n, 0)}` : '', `bán chừng ${so(giaBan(x.i), 0)} linh thạch mỗi cái`, x.vi])) }, { ten: 'Đừng bán', mon: giu.slice(0, 5).map(x => dong1(x.i, x.vi)) }], ghi: [`Giá bán ước tính bằng ${pt(hang('economy.TY_LE_BAN', .6))} giá gốc, bán đúng loại tiệm. Tiệm không chuyên trả ít hơn, bán nhiều món giống nhau một chỗ thì giá tụt.`], lien: ['ban_do'] });
}
function traMua(c) {                                              // tiêu số tiền đang có vào đâu
  const tien = Math.floor(c.nv.linhThach ?? 0), vua = i => (i.gia ?? 1e9) <= tien, ra = [], D = (tc, nhom, viec) => { const z = chonTheo(c, { nhom, tenNhom: 'đan dược', tc, cg: tc === 'dot_pha' ? c.nv.canhGioi + 1 : undefined, len: tc === 'dot_pha' }); const x = z.gan.find(k => k.l.muc === 2 && vua(k.i)); if (x) ra.push({ i: x.i, ghi: [viec + ': ' + z.T.viet(x.v, x.i), x.l.cau] }); };
  const t = thu('Thay món trên kinh mạch', () => thayMon(c)); for (const r of t?.ra.filter(r => r.nguon === 'mua' && vua(r.i)).slice(0, 3) ?? []) if (!ra.some(x => x.i.id === r.i.id)) ra.push({ i: r.i, ghi: [`thay ${r.y.i.ten}: ${noiHon(r.t)}`, deLay(c, r.i).cau] });
  D('dot_pha', 'dan', `giúp lên ${tenCG(c.nv.canhGioi + 1)}`); D('tu_dan', 'dan', 'bế quan nhanh hơn'); D('hoi_mau', 'dan', 'giữ mạng trong trận'); D('chua', 'dan', 'chữa thương');
  const mon = ra.map(x => dong1(x.i, x.ghi)); return tuVan(`Có ${so(tien, 0)} linh thạch thì mua gì`, mon.length ? [`Đáng mua nhất là ${mon[0].ten}: ${ra[0].ghi[0]}.`, 'Mua đồ giúp đánh hoặc tu trước, đan dự phòng sau.'] : 'Số tiền này chưa đủ mua món nào đáng kể. Để dành, hoặc bán bớt đồ thừa trước.', { nhom: [{ ten: 'Đáng mua, vừa túi tiền', mon }], lien: ['linh_thach'], hoi: ['nên bán món nào trong túi'] });
}
function traPhu(c) {
  const a = [...TT.content.items.values()].filter(i => i.loai === 'phu_luc' && !quaCG(c, i) && i.tran && !(laTa(i) && !theoTa(c))).map(i => ({ i, l: deLay(c, i), v: uyLuc(i, c.nv.canhGioi, c.nv.tieuCanhGioi) })), d = x => dong1(x.i, [x.v ? `sức ${so(x.v * 100, 0)}%` : lietKe(congDung(x.i)) || (x.i.tran.bo_chay ? 'giúp chạy trốn' : x.i.tran.thuan ? 'dựng thuẫn đỡ đòn' : chuTen(x.i.mo_ta).slice(0, 70)), x.l.cau]), N = f => a.filter(f).sort((x, y) => (x.l.muc > 3) - (y.l.muc > 3) || y.i.pham_cap - x.i.pham_cap || y.v - x.v).slice(0, 3);
  const danh = N(x => x.v > 0 && (x.i.tran.chieu?.dang ?? 'cong') === 'cong'), thuan = N(x => x.i.tran.thuan), chay = N(x => x.i.tran.bo_chay), giu = N(x => x.i.tran.chieu?.dang === 'khong_che' || x.i.tran.khong_che), n = [danh[0], thuan[0], chay[0]].filter(Boolean);
  return n.length ? tuVan('Nên mang phù gì theo', `Nên mang ${lietKe([danh[0] && `${danh[0].i.ten} để đánh`, thuan[0] && `${thuan[0].i.ten} để đỡ đòn`, chay[0] && `${chay[0].i.ten} để chạy khi sắp thua`].filter(Boolean))}.`, { nhom: [{ ten: 'Đang có trong túi', mon: a.filter(x => x.l.muc === 0).slice(0, 5).map(d) }, { ten: 'Phù đánh', mon: danh.map(d) }, { ten: 'Phù đỡ đòn', mon: thuan.map(d) }, { ten: 'Phù chạy trốn', mon: chay.map(d) }, { ten: 'Phù khống chế', mon: giu.map(d) }], ghi: ['Phù dùng một lần rồi mất. Càng lên cảnh giới, phù phẩm thấp càng yếu.'], lien: ['nghe_phu'] }) : null;
}
// --- Tông môn, nghề ---
const NGHE_PHAI = { dan: 'luyen_dan', phu: 'che_phu', khi: 'luyen_bao', tran: 'tran_phap' }, TEN_TANG = { dai_tong_mon: 'đại tông môn', tong_mon: 'tông môn hạng vừa', mon_phai: 'môn phái nhỏ' };
const dsTong = c => im(() => c.ctx.world.slots.map(s => ({ id: s.id, d: c.ctx.world.info(s.id)?.diaDanh })).filter(x => x.d?.loai === 'tong_mon'), []);
const tenPhai = p => im(() => TT.content.schools.get('school.' + p).ten) ?? p;
function traTong(c) {
  const nv = c.nv, nay = c.run.tongMon?.slot, a = dsTong(c).filter(x => !x.d.an).map(x => { const d = x.d, vi = []; let s = 0; const cung = (d.he ?? []).filter(h => heTa(c).includes(h)); if (cung.length) { s += 4; vi.push(`cùng hệ ${lietKe(cung.map(tenHe))} với linh căn`); }
    const n = NGHE_PHAI[d.phai]; if (d.phai === 'loi_phap' && heTa(c).includes('loi') || d.phai === 'bang_phap' && heTa(c).includes('bang') || d.phai === 'hoa_phap' && heTa(c).includes('hoa')) s += 2; if (n && nv.nghe?.[n]) { s += 2 + (nv.nghe[n].bac ?? 0) * .5; vi.push(`chuyên nghề ${tenNghe(n)} ngươi đang theo`); }
    const ta = ['ma', 'ta'].includes(d.chinh_ma); if (ta !== theoTa(c)) { s -= 6; vi.push(ta ? 'nhưng là tông tà, ngươi theo chính đạo' : 'nhưng là tông chính đạo'); } s += { dai_tong_mon: 2, tong_mon: 1 }[d.tang] ?? 0; if (d.quan_he === 'doi_dich') s -= 1;
    const n2 = noiDi(c, x.id, d.ten); s -= Math.min(2, (n2?.nam ?? 3) * .4); return { ...x, s, vi, n: n2, ta }; }).sort((x, y) => y.s - x.s); if (!a.length) return null;
  const cu = a.find(x => x.id === nay), khac = a.filter(x => x.id !== nay && !(x.ta !== theoTa(c))).slice(0, 5), noi = x => ({ ten: x.d.ten, ghi: [TEN_TANG[x.d.tang], `phái ${tenPhai(x.d.phai)}`, x.d.he?.length ? `hệ ${lietKe(x.d.he.map(tenHe))}` : '', x.vi.join(', '), x.n ? `đi mất ${namDi(+x.n.nam.toFixed(1))}` : ''].filter(Boolean).join(' · ') }), n = khac[0], bac = c.run.tongMon?.capBac ?? 0;
  return tuVan('Vào tông nào hợp với ngươi', cu ? [`Ngươi đang là ${im(() => L('balance/sect').CAP_BAC[bac]) ?? 'đệ tử'} của ${cu.d.ten}${cu.vi.length ? ` (${cu.vi.join(', ')})` : ''}.`, bac >= 2 ? 'Nên ở lại: đổi tông là mất bậc và công tích đã có.' : n && n.s > cu.s + 2 ? `Bậc còn thấp nên đổi cũng được, hợp hơn là ${n.d.ten}.` : 'Tông này đã hợp, chưa cần đổi.', n ? `Nếu vẫn muốn đổi thì ${n.d.ten} hợp nhất: ${noi(n).ghi}.` : ''] : n ? [`Hợp nhất là ${n.d.ten}: ${noi(n).ghi}.`] : 'Kiếp này chưa thấy tông nào hợp đường của ngươi.', { nhom: [{ ten: 'Các tông hợp với ngươi, xếp từ hợp nhất', mon: khac.map(noi) }], b: ['Tới sơn môn, chọn xin vào và qua khảo nghiệm. Đang ở tông khác thì phải rời tông trước.'], lien: ['vao_tong', 'mon_quy'] });
}
function diemNghe(c, n) {                                          // điểm hợp và lý do
  const df = dfNghe(n), cs = df?.chiSo ?? [], s = c.nv.chiSo ?? {}, v = cs.map((k, j) => (s[k] ?? 0) * (j ? .5 : 1)).reduce((a, b) => a + b, 0), vi = [`cần ${lietKe(cs.map(k => `${tenCS(k)} (ngươi có ${so(s[k] ?? 0, 0)})`))}`.replace(/ và /, ', ')], he = heTa(c); let d = v;
  if (n === 'che_phu') { d += he.length ? 3 : 0; if (he.length) vi.push(`vẽ phù hệ ${tenHeTa(c)} ít hỏng vì cùng linh căn`); } if (n === 'luyen_dan' && he.some(h => ['hoa', 'moc'].includes(h))) { d += 4; vi.push(`linh căn ${tenHeTa(c)} hợp luyện đan`); } if (n === 'luyen_bao' && he.some(h => ['hoa', 'kim'].includes(h))) { d += 4; vi.push(`linh căn ${tenHeTa(c)} hợp luyện bảo`); }
  const tb = trangBi(c, n); if (tb) { d += 3; vi.push(`đang có ${tb.ten}`); } const st = c.nv.nghe?.[n]; if (st) { d += 5 + (st.bac ?? 0) * 6; vi.push(`đang là ${tenBac(n, st.bac)}`); } if (n === 'luyen_dan') d += 2;
  return { n, d, vi, st };
}
const LOI_NGHE = { luyen_dan: 'tự có đan đột phá và đan tu luyện, bán chạy', che_phu: 'vốn ít, không cần lửa, có phù mang vào trận', luyen_bao: 'tự rèn pháp khí và dụng cụ, vốn cao', tran_phap: 'có trận bàn lật thế trận, khó học và ít nơi thi' };
function traNghe(c, hai) {
  const a = (hai ?? dsNghe()).map(n => diemNghe(c, n)).sort((x, y) => y.d - x.d), n = a[0], co = a.filter(x => x.st), ghi = x => ({ ten: tenNghe(x.n), ghi: [...x.vi, LOI_NGHE[x.n]].filter(Boolean).join(' · ') });
  return tuVan(hai ? `${tenNghe(hai[0])} hay ${tenNghe(hai[1])}` : 'Học nghề nào hợp ngươi', [`${tenNghe(n.n)} hợp ngươi hơn cả, vì ${lietKe(n.vi)}.`, LOI_NGHE[n.n] ? `Lợi của nghề này: ${LOI_NGHE[n.n]}.` : '', !hai && co.length && a.find(x => !x.st) ? `Muốn thêm nghề phụ thì học ${tenNghe(a.find(x => !x.st).n)}.` : ''], { nhom: [{ ten: 'Xếp từ hợp nhất', mon: a.map(ghi) }], ghi: ['Theo một nghề chính cho sâu thì hơn học đều cả bốn.'], lien: ['chon_nghe', 'vao_nghe'], hoi: [n.st ? 'luyện món nào lời nhất' : `học ${tenNghe(n.n)} thế nào`, 'nên học công thức nào tiếp theo'] });
}
function traCongThuc(c) {
  const ng = dsNghe().filter(n => c.nv.nghe?.[n]), ds = ng.length ? ng : [diemNghe(c, 'luyen_dan').n], a = ds.map(n => ({ n, h: hocNghe(c, n) })).filter(x => x.h?.goiY.length); if (!a.length) return null;
  const lai = m => m.gia * hang('economy.TY_LE_BAN', .6) - m.von; for (const x of a) x.m = [...x.h.goiY].sort((p, q) => (q.pham === x.h.tran) - (p.pham === x.h.tran) || lai(q) - lai(p)); const chinh = a.sort((x, y) => (y.h.bac ?? 0) - (x.h.bac ?? 0))[0], m0 = chinh.m[0];
  return tuVan('Nên học công thức nào tiếp theo', [`Nên học ${m0.ten} của nghề ${tenNghe(chinh.n)}: ${tenPham(m0.pham)}, ${m0.pham === chinh.h.tran ? 'đúng tay nghề nên lên kinh nghiệm nhanh' : 'vừa sức'}, nguyên liệu là ${lietKe(m0.chu.map(y => `${y.so} ${y.ten}`))}.`], { nhom: a.map(x => ({ ten: `Nghề ${tenNghe(x.n)}`, mon: x.m.map(m => ({ id: m.ra, ten: m.ten, ghi: [tenPham(m.pham), `cần ${m.chu.map(y => `${y.so} ${y.ten}`).join(', ')}`, `vốn ${so(m.von, 0)}, bán chừng ${so(m.gia * hang('economy.TY_LE_BAN', .6), 0)} linh thạch`].join(' · ') })) })), b: ['Học ở nơi dạy nghề, ở tông môn, hoặc tìm bí phương của món đó.'], lien: ['bi_phuong', 'nghe_phu'] });
}
// --- So sánh hai món ---
const COT_SO = ['di_lai', 'toc_do', 'tu_dan', 'linh_luc', 'linh_luc_dan', 'uy', 'khi_huyet', 'hoi_mau', 'chua', 'ho_the', 'phap_luc', 'tho', 'dot_pha', 'binh_canh', 'tam_ma', 'khang_tam_ma', 'an_tuc', 'tru_vat'];
function soSanh(c, a, b, doi = false) {                           // doi: người chơi hỏi đổi a lấy b
  if (doi) { const lap = c.nv.kinhMach?.manh ?? [], co = i => lap.some(m => m.item === i.id) || Object.values(c.nv.trangBi ?? {}).includes(i.id); if (co(b) && !co(a)) [a, b] = [b, a]; }   // món đang lắp luôn là món bị thay, dù gõ trước hay sau
  const nv = c.nv, cg = Math.max(nv.canhGioi, 0), B = [['', a.ten, b.ten]], hang1 = (t, f) => { const x = f(a), y = f(b); if (x || y) B.push([t, x || 'không có', y || 'không có']); };
  const loai = i => (L('kernel/labels')?.TEN_LOAI_ITEM?.[i.loai] ?? LOAI_CAU[i.loai] ?? i.loai).toLowerCase();
  hang1('Loại', loai); hang1('Phẩm', i => tenPham(i.pham_cap)); hang1('Cảnh giới cần', i => tenCG(i.canh_gioi ?? 0)); hang1('Hệ', i => (i.he ?? []).map(tenHe).join(', '));
  const diem = [0, 0], khac = []; for (const k of COT_SO) { const T = TIEU[k], f = i => (k === 'linh_luc' && !['cong_phap', 'phap_khi'].includes(i.loai)) ? 0 : im(() => T.tinh(i, Math.max(cg, i.canh_gioi ?? 0), nv.tieuCanhGioi), 0) ?? 0, x = f(a), y = f(b); if (!(x > 0 || y > 0)) continue; hang1(T.ten, i => { const v = f(i); return v > 0 ? T.viet(v, i) : ''; }); if (Math.abs(x - y) > 1e-6) { diem[x > y ? 0 : 1] += k === 'uy' || k === 'toc_do' || k === 'tru_vat' || k === 'di_lai' ? 2 : 1; khac.push([T, x, y]); } }
  if (a.chieu || b.chieu) hang1('Chiêu', i => i.chieu ? `tốn ${so(i.chieu.phi)} linh lực, hồi ${so(i.chieu.hoi)} lượt` : '');
  const ta = [], F = i => i.loai === 'di_hoa' ? goi('character/fire', 'fireFitOf', nv, goi('character/fire', 'fireItemElements', i) ?? i.he ?? ['hoa'])?.factor : null, dau = khac[0]; if (F(a) && F(b)) { hang1('Hợp với ngươi', i => `nhân ${so(F(i))}`); diem[F(a) >= F(b) ? 0 : 1] += F(a) === F(b) ? 0 : 5; }
  else if (a.hinh && b.hinh) for (const [j, i] of [a, b].entries()) if (cungHe(c, i)) diem[j] += 1.5;
  hang1('Giá gốc', i => i.gia ? so(i.gia) : ''); hang1('Kiếm', i => deLay(c, i).cau);
  // đặt thử lên lưới: món đang lắp đổi thành món kia
  const lap = c.nv.kinhMach?.manh ?? [], va = lap.findIndex(m => m.item === a.id), vb = lap.findIndex(m => m.item === b.id); let thuL = null, luoi = '';
  if (a.hinh && b.hinh && (va >= 0) !== (vb >= 0)) { const [cu, moi, vt] = va >= 0 ? [a, b, va] : [b, a, vb]; if (quaCG(c, moi)) luoi = `${moi.ten} cần ${tenCG(moi.canh_gioi)}, ngươi chưa lắp được.`; else { thuL = datThu(c, moi.id, vt); luoi = thuL ? `Bỏ ${cu.ten}, lắp ${moi.ten} vào lưới của ngươi thì ${noiHon(thuL)}${thuL.s.hong > thuL.cu.hong ? ', và có món bị mất nối' : ''}.` : `Bỏ ${cu.ten} ra thì chỗ trống vẫn không vừa hình của ${moi.ten}, phải xếp lại lưới mới lắp được.`; if (thuL) diem[(thuL.d > 0) === (moi === a) ? 0 : 1] += 4; } }
  const hon = diem[0] === diem[1] ? null : diem[0] > diem[1] ? a : b, kem = hon === a ? b : a, chuaDung = hon && quaCG(c, hon) && !quaCG(c, kem), cungLoai = a.loai === b.loai || a.hinh && b.hinh;
  const viHon = hon ? [F(hon) && F(kem) && F(hon) !== F(kem) ? `hợp linh căn ${tenHeTa(c)} hơn (nhân ${so(F(hon))} so với ${so(F(kem))})` : '', ...khac.filter(([, x, y]) => (hon === a) === (x > y)).slice(0, 2).map(([T, x, y]) => `${T.ten.toLowerCase()} ${T.viet(hon === a ? x : y, hon)}${(hon === a ? y : x) > 0 ? ` so với ${T.viet(hon === a ? y : x, kem)}` : ''}`), hon.hinh && cungHe(c, hon) && !cungHe(c, kem) ? `cùng hệ ${tenHeTa(c)} với linh căn` : ''].filter(Boolean) : [];
  let kl, T3 = null; if (doi) { if (thuL && va >= 0) T3 = im(() => { const ds = conThu(c); return ds.length ? { tran: tranThu(c, thuL.nv, ds), goc: tranThu(c, c.nv, ds) } : null; }, null); const h3 = T3 ? honTran(T3.tran, T3.goc) : 0, nen = thuL ? (T3 ? h3 > .04 || thuL.d > .05 && h3 > -.04 : thuL.d > .02) && thuL.s.hong <= thuL.cu.hong : hon === b && !quaCG(c, b); const vuong = nen && !thuL && a.hinh && va >= 0; if (vuong) luoi = `Chỗ của ${a.ten} không vừa hình của ${b.ten}, nên phải xếp lại lưới mới lắp được.`; kl = [`${nen ? 'Nên đổi' : thuL && Math.abs(thuL.d) <= .04 ? 'Không nên đổi, vì gần như chẳng hơn:' : 'Không nên đổi'} ${a.ten} lấy ${b.ten}${quaCG(c, b) ? ` lúc này, vì món mới cần ${tenCG(b.canh_gioi)}` : ''}.`, luoi, T3 && noiTran(T3) ? hoaDau(noiTran(T3)) + '.' : '']; if (!luoi && viHon.length) kl.push(`${hon.ten} hơn vì ${lietKe(viHon)}.`); }
  else kl = [!cungLoai ? `Hai món này khác việc: ${a.ten} là ${loai(a)}, ${b.ten} là ${loai(b)}.` : '', hon ? `${hon.ten} hơn với ngươi${viHon.length ? `, vì ${lietKe(viHon)}` : ''}.${chuaDung ? ` Nhưng món này cần ${tenCG(hon.canh_gioi)}, lúc này vẫn dùng ${kem.ten}.` : ''}` : 'Hai món ngang nhau, có món nào dùng món đó.', luoi];
  return tuVan(doi ? `Đổi ${a.ten} lấy ${b.ten}` : `${a.ten} và ${b.ten}`, kl, { bang: B, nhom: [{ ten: 'Xem kỹ từng món', mon: [a, b].map(i => dong1(i, deLay(c, i).cau)) }], ghi: [thuL ? 'So bằng cách đặt thử lên lưới của ngươi. Con số là ước tính.' : dau ? 'Số tính ở cảnh giới của ngươi, món cần cao hơn thì tính ở cảnh giới của món.' : ''], lien: a.hinh ? ['chon_do'] : [] });
}
// ===== "Bây giờ nên làm gì": soi nhân vật, xếp việc gấp lên trước =====
function bayGio(c) {
  if (!c.nv) return [];
  const nv = c.nv, run = c.run, ra = [], v = (muc, viec, vi, bai) => ra.push({ muc, viec, vi, bai });
  const soi = (n, f) => { try { f(); } catch (e) { LOI_DOC.set('bay_gio.' + n, String(e?.message ?? e)); } };
  soi('bi_canh', () => run.realmTrip && v(1, 'Gom vừa đủ rồi tìm cửa ra.', 'Đang trong bí cảnh: đồ trong túi gom chỉ giữ được khi ra bằng cửa ra.', 'bi_canh'));
  soi('thuong', () => nv.thuongThe > 0 && v(1, 'Chữa thương trước (phím H).', `Mỗi bậc thương làm chậm tu luyện và trừ tỉ lệ đột phá.${nv.thuongThe >= 2 ? ' Thua thêm một trận lúc này có thể chết.' : ''}`, 'thuong_the'));
  soi('tho', () => { const m = goi('character/character', 'thoNguyenToiDa', nv), con = m - nv.tuoi; if (m && con < m * .15) v(con < m * .06 ? 1 : 2, `Lo thọ nguyên: chỉ còn ${nam(con)}.`, 'Lên cảnh giới là tăng thọ nhiều nhất. Chưa lên kịp thì tìm đan tăng thọ.', 'tho_nguyen'); });
  soi('chuong', () => { const k = goi('character/character', 'activeObstacle', nv); if (k) { const x = chuongLa(k); v(1, x?.ten ? `Giải đạo chướng "${x.ten}".` : 'Giải đạo chướng (tên đỏ cạnh thanh tu vi).', (x?.hint ? x.hint.replace(/\.?$/, '. ') : '') + 'Còn đạo chướng thì không đột phá được.', 'dao_chuong'); } });
  soi('tong', () => { const n = goi('progress/tong_mon', 'yearsUntilExpelled', c.ctx); if (typeof n === 'number' && n < 10) v(n < 3 ? 1 : 2, `Về tông trong ${nam(n)} tới.`, 'Bỏ bê quá lâu thì bị trục xuất.', 'mon_quy');
    const d = run.tongMon?.duty; if (d?.deadline && (d.done ?? 0) < (d.need ?? 1)) { const con = d.deadline - run.nam; v(con < 1 ? 1 : 2, con >= 0 ? `Làm xong việc tông môn trong ${nam(con)}.` : 'Việc tông môn đã quá hạn, về tông trình ngay.', run.tongMon.order?.id ? `Tông cần ${run.tongMon.order.qty ?? 1} ${ten(run.tongMon.order.id)}.` : 'Trễ hạn thì bị ghi lỗi.', 'mon_quy'); } });
  soi('tam_ma', () => { const t = nv.chiSo?.tam_ma ?? 0; if (t >= 20) v(t >= 50 ? 1 : 2, `Giảm tâm ma (đang ${so(t, 0)}).`, 'Tâm ma cao làm đột phá dễ hỏng.', 'tam_ma'); });
  soi('luoi', () => { const k = c.kinhMach(), m = (k?.manh ?? []).filter(x => x?.item), d = m.filter(x => !x.thong); if (!m.length) v(1, 'Lắp công pháp vào lưới kinh mạch.', 'Lưới trống thì tu rất chậm và không có chiêu.', 'kinh_mach'); else if (d.length) v(2, `Xếp lại ${d.map(x => x.item.ten).slice(0, 3).join(', ')}.`, 'Món này không nối về đan điền nên không có tác dụng.', 'kinh_mach'); });
  const can = goi('kernel/realms', 'tuViCan', nv.canhGioi, nv.tieuCanhGioi), day = can && nv.tuVi >= can * .999, dinh = nv.tieuCanhGioi >= 3, dp = c.dotPha(), cao = c.canhGioi().length - 1;
  soi('binh_canh', () => { if (goi('character/character', 'atBottleneck', nv)) v(1, 'Phá bình cảnh.', 'Tu vi đầy nhưng đang kẹt. Đánh trận, ngộ đạo hoặc uống đan phá bình cảnh.', 'tu_vi_day'); });
  soi('dot_pha', () => { if (!(day && dinh) || nv.canhGioi >= cao) return; if (dp?.chan) v(1, 'Chuẩn bị đột phá: ' + dp.chan + '.', 'Tu vi đã đủ, chỉ còn vướng điều này.', 'dot_pha'); else if (dp) v(1, `Có thể đột phá lên ${tenCG(nv.canhGioi + 1)}: tỉ lệ ${pt(dp.tiLe)}.`, dp.tiLe < .5 ? 'Tỉ lệ còn thấp. Kiếm đan đột phá và chỗ ngồi tốt trước.' : 'Lành thương, tâm ma thấp thì bấm được.', 'dot_pha'); });
  soi('tam_dac', () => { if (nv.tieuCanhGioi < 2 || nv.canhGioi < 1) return; for (const x of goi('progress/craft_insight', 'craftPace', nv) ?? []) if (!x.ready) v(2, `Lên bậc nghề ${tenNghe(x.craft)} trước khi đột phá.`, 'Đột phá mà nghề chưa kịp thì mất hẳn một tâm đắc.', 'tam_dac'); });
  soi('chon_tam_dac', () => { for (const n of dsNghe()) { if ((nv.nghe?.[n]?.insightsOwed ?? 0) > 0) v(2, `Chọn tâm đắc ${tenNghe(n)} (bảng Nhân vật, dòng Nghề).`, 'Có tâm đắc chưa dùng.', 'tam_dac'); } });
  soi('o_tac', () => { const n = goi('character/kinh_mach', 'luotMo', nv), o = goi('character/kinh_mach', 'oMoDuoc', nv, TT.content); if (n > 0 && (o?.length ?? 1)) v(2, `Mở thêm ô kinh mạch: còn ${n} lượt.`, 'Có lượt mà để không thì phí chỗ lắp đồ.', 'o_tac'); });
  soi('nghe', () => { for (const n of dsNghe()) if (nv.nghe?.[n]) { const b = goi('progress/craft_exam', 'examBlockers', c.ctx, n); if (Array.isArray(b) && !b.length) v(2, `Đi khảo hạch ${tenNghe(n)}.`, 'Đã đủ điều kiện, bậc nghề không tự lên.', 'khao_hach'); }
    if (!Object.keys(nv.nghe ?? {}).length) v(3, 'Học một nghề.', 'Học càng sớm càng kịp nhận tâm đắc lúc đột phá.', 'chon_nghe'); });
  soi('tu_luyen', () => {
    if (day) return; const b = c.beQuan(), ll = goi('progress/lich_luyen', 'lichLuyen', nv), mx = goi('progress/lich_luyen', 'lichLuyenToiDa', nv.canhGioi), con = goi('progress/lich_luyen', 'namLichLuyenCon', nv);
    if (b?.chan) { v(2, 'Đổi chỗ để bế quan: ' + b.chan + '.', '', 'be_quan'); return; }
    const n = b?.tuViNam > 0 ? (can - nv.tuVi) / b.tuViNam : 0;
    if (mx && ll < mx * .15) v(2, 'Ra ngoài lịch luyện: đi sự kiện, đánh vài trận.', `Lịch luyện chỉ còn ${so(ll, 1)}/${so(mx, 0)}. Cạn thì bế quan chỉ được một phần.`, 'lich_luyen');
    else if (n > 0) v(3, `Bế quan (B): khoảng ${nam(n)} nữa đầy ${tenCG(nv.canhGioi, nv.tieuCanhGioi)}.`, `Tại ${b.ten} được ${so(b.tuViNam, 1)} tu vi mỗi năm${con && con < n ? `, lịch luyện hiện có chỉ đủ chừng ${nam(con)}` : ''}.`, 'be_quan');
  });
  soi('do_cu', () => { const k = (c.kinhMach()?.manh ?? []).filter(x => x?.item && x.item.pham_cap < 8 && (x.item.canh_gioi ?? 0) <= nv.canhGioi - 2); if (k.length) v(3, `Tìm món thay ${k.slice(0, 3).map(x => x.item.ten).join(', ')}${k.length > 3 ? `… (${k.length} món)` : ''}.`, 'Đồ kém cảnh giới từ hai bậc: chiêu bị chặn sức, hiệu ứng yếu hẳn.', 'chon_do'); });
  soi('ngu', () => { if ((nv.familiars ?? []).length && !nv.petSlot && !nv.familiarSlots?.some?.(Boolean)) v(3, 'Đeo một con linh thú (phím P).', 'Có nuôi mà chưa cho ra trận.', 'ngu_linh'); });
  soi('vao_tong', () => { if (!run.tongMon && nv.canhGioi >= 1) v(3, 'Xin vào một tông môn.', 'Bảo khố tông dễ có đan đột phá hơn chợ.', 'vao_tong'); });
  soi('mod', () => { if (!coMod(MOD_VG)) return; const f = run.flags ?? {}; if (!f.ht_bat) v(3, 'Mở bảng Hệ Thống của mod Vạn Giới và liên kết.', 'Mỗi năm điểm danh một lần có thưởng.', 'vg_he_thong'); else if (typeof f.ht_nam_diem_danh === 'number' && Math.floor(run.nam) > Math.floor(f.ht_nam_diem_danh)) v(3, 'Điểm danh Hệ Thống năm nay.', '', 'vg_he_thong'); });
  for (const s of SOI_THEM) for (const x of thu(s.ten, () => s.soi(c), []) ?? []) ra.push(x);
  return ra.sort((a, b) => a.muc - b.muc);
}
// ===== "Quanh đây": chuyện gì đang ở gần, đi mất bao lâu, có kịp và có nguy hiểm không =====
const boKyHieu = s => String(s ?? '').replace(/[\uE000-\uF8FF]/g, '').trim();
const daMo = (c, slot) => goi('world/suong', 'slotDaMo', c.ctx, slot) !== false;
const conBaoLau = y => y < .09 ? 'vài ngày' : namDi(y).replace('khoảng ', 'chừng ');
const LOC_QUANH = [['tat', 'Tất cả'], ['su_kien', 'Sự kiện'], ['mua_ban', 'Tiệm, chợ, nghề'], ['bi_canh', 'Bí cảnh'], ['the_cuc', 'Thế cục'], ['viec', 'Chuyện dở, việc tông'], ['nguoi', 'Người quen']];
const MUC_NGUY = { an_toan: ['Có đánh nhau, ngươi chắc thắng.', 0], ngang_suc: ['Có đánh nhau, thắng được nhưng dễ bị thương.', 1], hiem: ['Nguy hiểm: dự đoán ngươi thua.', 2], tu_dia: ['Tử địa: kẻ ở đó mạnh hơn ngươi nhiều, đừng tới.', 2], unknown: ['Có đánh nhau, chưa rõ sức kẻ địch.', 1] };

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
        x.nguy = e.kind === 'chien_dau' ? MUC_NGUY[dich ? doanTran(c, n.slot, dich, { enc: { id: e.id, slot: n.slot, vars: n.vars, nodeFlags: {} } }) ?? 'unknown' : 'unknown'] : [].concat(e.tags?.tinh_chat ?? []).includes('nguy_hiem') ? ['Có thể gặp nguy hiểm.', 1] : null;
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
  kh.append(V.chu(`Món mới lắp cần vài năm mới đủ sức, nên lúc đầu có thể thấy yếu hơn một chút. Kết quả là ước tính từ ${so(q.thu, 0)} cách đã thử.`, 'mbt-mo'));
  if (q.ck !== chuKy(c.nv.kinhMach.manh)) { kh.append(V.chu('Lưới của ngươi đã đổi từ lúc thử, bấm thử lại.', 'mbt-chua')); return; }
  kh.append(el('div', 'mbt-nut', V.nut('Xếp giúp ta', async () => {
    if (!await MOD.ui.confirm({ title: 'Đổi lưới kinh mạch?', text: q.buoc.map(cauBuoc).join(' ') + ' Món gỡ ra sẽ nằm trong túi.', ok: 'Xếp' })) return;
    const cu = TT.state().run.nhanVat.kinhMach.manh.map(x => ({ item: x.item, x: x.x, y: x.y, xoay: x.xoay })), l = xepThat(q.hay.map(x => ({ item: x.item, x: x.x, y: x.y, xoay: x.xoay })));
    if (!l) KM_HOAN = { seed: c.run.seed, manh: cu, sau: chuKy(TT.state().run.nhanVat.kinhMach.manh) }; MOD.ui.toast((l || 'Đã xếp xong. Không ưng thì bấm nút trả lại.') + cauThieu()); KM_KQ = null; ve();
  }, 'primary')));
} });
// ===== Canh đồ: nhờ mèo báo khi có tiệm bày món mình cần. Danh sách nằm trong máy, riêng từng kiếp. =====
const khoaKiep = () => im(() => { const r = TT.state().run; return r ? `${r.seed}:${r.kiep}` : ''; }, '');
const canh = {
  het: () => kho.doc('canh', {}),
  doc: () => canh.het()[khoaKiep()] ?? [],
  ghi: a => { const h = canh.het(), k = khoaKiep(); if (!k) return; delete h[k]; h[k] = a; for (const x of Object.keys(h).slice(0, -6)) delete h[x]; kho.ghi('canh', h); },
  co: id => canh.doc().some(x => x.id === id),
  doi: id => { const a = canh.doc(); if (canh.co(id)) { canh.ghi(a.filter(x => x.id !== id)); return false; } canh.ghi([...a, { id, bao: '' }].slice(-20)); return true; },
};
const nutCanh = (V, id, ve) => V.nut(canh.co(id) ? 'Thôi canh món này' : 'Canh giúp ta', () => { const b = canh.doi(id); MOD.ui.toast(b ? `Mèo sẽ báo khi có tiệm bày ${ten(id)}.` : `Đã thôi canh ${ten(id)}.`); ve?.(); }, 'flat');
function soiCanh(c) {                                            // [{ id, n: nơi đang bày | null, thuong: thường có ở đâu }]
  return canh.doc().map(x => { const i = TT.content.items.get(x.id); if (!i) return null; const s = goi('world/lookup', 'shopLine', c.ctx, x.id), g = goi('world/lookup', 'generalShops', c.ctx, i); return { id: x.id, i, bao: x.bao, n: s?.place ? noiDi(c, s.place.slot, s.place.name) : null, thuong: g?.shops ?? [], gia: i.gia ?? 0, co: c.nv.tuiDo?.[x.id] ?? 0 }; }).filter(Boolean);
}
SOI_THEM.push({ ten: 'Canh đồ', soi(c) {
  return soiCanh(c).filter(x => x.n && !x.co).map(x => ({ muc: 2, khoa: `canh:${x.id}:${x.n.slot}`, viec: `${x.n.ten} đang bày ${x.i.ten}.`, vi: `Đi mất ${x.n.day ? 'chưa tới một ngày' : namDi(x.n.nam)}, giá gốc ${so(x.gia)} linh thạch${x.gia > (c.nv.linhThach ?? 0) ? ', ngươi chưa đủ tiền' : ''}.`, nut: { ten: 'Đi tới', lam: () => diToi(x.n) } }));
} });
function veCanh(h, c, V, mo, ve) {
  const a = soiCanh(c); h.append(el('div', 'mbt-h', 'Món đang canh'));
  if (!a.length) { h.append(el('p', 'mbt-mo', 'Chưa canh món nào. Hỏi một món rồi bấm "Canh giúp ta", khi có tiệm bày mèo sẽ báo.')); return; }
  h.append(el('ul', '', a.map(x => { const li = el('li', '', V.nut(x.i.ten, () => mo('mon:' + x.id), 'link', 'sm')); li.append(' ' + (x.co ? 'ngươi đã có. ' : x.n ? `đang bày ở ${cauNoi(x.n)}. ` : x.thuong.length ? `chưa thấy nơi nào bày, thường có ở ${lietKe(x.thuong.slice(0, 2), 'hoặc')}. ` : 'không tiệm nào bán món này, phải tìm bằng cách khác. ')); if (x.n && !x.co) li.append(V.nut('Đi tới', () => diToi(x.n), 'link', 'xs')); li.append(V.nut('Thôi canh', () => { canh.doi(x.id); ve(); }, 'ghost', 'xs')); return li; })));
}
// ===== Sao lưu: cất bản lưu của game vào kho riêng trong trình duyệt, lấy lại khi cần. Không gửi đi đâu. =====
const SL = {
  mo: () => new Promise((ok, loi) => { const q = indexedDB.open('meo_bo_tuc', 1); q.onupgradeneeded = () => q.result.createObjectStore('sao_luu', { keyPath: 'id' }); q.onsuccess = () => ok(q.result); q.onerror = () => loi(q.error); }),
  lam: async (kieu, f) => { const db = await SL.mo(); try { return await new Promise((ok, loi) => { const t = db.transaction('sao_luu', kieu), r = f(t.objectStore('sao_luu')); t.oncomplete = () => ok(r?.result); t.onerror = () => loi(t.error); t.onabort = () => loi(t.error); }); } finally { db.close(); } },
  het: async () => ((await SL.lam('readonly', s => s.getAll())) ?? []).sort((a, b) => b.id - a.id),
  xoa: id => SL.lam('readwrite', s => s.delete(id)),
  sua: x => SL.lam('readwrite', s => s.put(x)),
};
const SL_TOI_DA = 15;
let slCuoi = 0, slNapLuc = 0;
const slTuyetMenh = () => !!im(() => TT.game.oneLifeActive, false);
const LY_VE = 'trước khi quay về bản cũ';
async function catBan(ly, tay = false, giu = null) {              // trả '' nếu cất được, hoặc câu nói vì sao không. giu: id bản không được dọn
  const r = TT.state().run, nv = r?.nhanVat; if (!nv || r.ketThuc) return 'Chưa có kiếp đang chơi để cất.'; if (slTuyetMenh()) return 'Kiếp Tuyệt Mệnh không cho nạp lại bản lưu nào, nên mèo không cất.';
  try {
    const data = TT.game.exportSave(); if (typeof data !== 'string' || data.length < 200) return 'Game chưa đưa ra bản lưu lúc này.';
    const id = Math.max(Date.now(), slCuoi + 1); slCuoi = id;
    await SL.sua({ id, ly, tay, ten: nv.ten, seed: r.seed, kiep: r.kiep, nam: r.nam, tuoi: nv.tuoi, cg: tenCG(nv.canhGioi, nv.tieuCanhGioi), data });
    const cu = (await SL.het()).filter(x => !x.tay && x.id !== giu), ve = cu.filter(x => x.ly === LY_VE);      // thử lại nhiều lần thì các bản "trước khi quay về" không được lấn hết chỗ
    for (const x of [...ve.slice(3), ...cu.filter(x => x.ly !== LY_VE).slice(SL_TOI_DA)]) await SL.xoa(x.id);
    return '';
  } catch (e) { ghi('cất bản lưu', String(e?.stack ?? e)); return 'Trình duyệt không cho cất: ' + (e?.message ?? e); }
}
async function layLai(x) {
  if (TT.state().run?.tran && !await MOD.ui.confirm({ title: 'Đang trong trận', text: 'Lấy bản lưu bây giờ thì trận này coi như chưa có. Vẫn lấy?', ok: 'Vẫn lấy' })) return false;
  const r0 = TT.state().run, song = !!r0?.nhanVat && !r0.ketThuc, khac = !!r0?.nhanVat && (r0.seed !== x.seed || r0.kiep !== x.kiep);
  if (!await MOD.ui.confirm({ title: `Quay về ${khac ? `kiếp ${x.kiep}, ` : ''}${x.cg}, năm ${so(Math.floor(x.nam), 0)}?`, text: `Bản này cất lúc ${new Date(x.id).toLocaleString('vi-VN')} (${x.ly}). ${khac ? `Đây là bản của kiếp thứ ${x.kiep} (${x.ten}), KHÔNG phải kiếp ngươi vừa chơi. ` : ''}Mọi thứ sau lúc đó sẽ mất, kể cả điểm luân hồi và thưởng cuối kiếp có thêm. ${song ? 'Mèo sẽ cất bản hiện tại trước.' : 'Kiếp hiện tại đã hết nên không cất lại được: quay về rồi là không đổi ý được nữa.'}`, ok: 'Quay về' })) return false;
  const kc = await catBan(LY_VE, false, x.id); if (song && kc && !await MOD.ui.confirm({ title: 'Chưa cất được bản hiện tại', text: `${kc} Vẫn quay về? Bản hiện tại sẽ mất.`, ok: 'Vẫn quay về' })) return false; im(() => dungSan('Ngươi quay về một bản lưu khác.')); let loi; slNapLuc = Date.now(); try { loi = TT.game.importSave(x.data); } catch (e) { loi = String(e?.message ?? e); }
  MOD.ui.toast(loi || `Đã quay về ${x.cg}, năm ${so(Math.floor(x.nam), 0)}.`); return !loi;
}
function taiTep(x) { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([x.data], { type: 'text/plain' })); a.href = u; a.download = `van-kiep-tu-tien-kiep${x.kiep}-nam${Math.floor(x.nam)}.vkt`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }
KHOI_DONG.push({ ten: 'Tự sao lưu', chay(tt) {
  let truoc = null, namCat = -1e9, seed = null; const bat = () => kho.doc('tu_cat', true), sau = f => setTimeout(() => im(f), 60);
  tt.subscribe(() => im(() => {
    const r = tt.state().run; if (!r?.nhanVat) { truoc = null; return; } if (r.seed !== seed) { seed = r.seed; truoc = null; namCat = r.nam; }
    const a = r.active?.id ?? null, bc = !!r.realmTrip, cu = truoc; truoc = { a, bc }; if (Date.now() - slNapLuc < 1500) { namCat = r.nam; return; } if (!bat() || !cu || r.ketThuc) return;
    if (a !== cu.a && a && /dot_pha|trung_ket|xung_kich/.test(a)) { namCat = r.nam; sau(() => catBan('trước khi đột phá')); }
    else if (a !== cu.a && a && /_lt_(dk\d+_[35]|kiep_|tuong_)/.test(a)) { namCat = r.nam; sau(() => catBan(a.includes('_lt_dk') ? 'trước một hồi đánh của Đại Kiếp' : a.includes('_lt_kiep') ? 'trước khi độ thiên kiếp' : 'trước khi đánh tướng trấn giới')); }
    else if (bc && !cu.bc) { namCat = r.nam; sau(() => catBan('lúc vào bí cảnh')); }
    else if (!a && !r.tran && r.nam - namCat >= Math.max(3, (r.nhanVat.canhGioi + 1) * 5)) { namCat = r.nam; sau(() => catBan('tự cất định kỳ')); }
  }));
  tt.on('lifeEnd', () => setTimeout(async () => { const s0 = im(() => tt.state().run?.seed), a = (im(() => bat() && !slTuyetMenh()) ? await SL.het().catch(() => []) : []).filter(x => x.seed === s0); if (a.length) MOD.ui.toast(`Kiếp này đã hết. Mèo còn giữ bản lưu gần nhất ở năm ${so(Math.floor(a[0].nam), 0)}, xem ở mục Sao lưu.`); }, 800));
} });
TAB_THEM.push({ id: 'luu', ten: 'Sao lưu', thu_tu: 90, ve(h, { V, ve }) {
  h.append(V.chu('Mèo cất bản lưu trong trình duyệt này, tách riêng với bản lưu của game. Xóa dữ liệu trình duyệt thì mất, nên lâu lâu hãy tải một bản ra máy.', 'mbt-mo'));
  h.append(V.tick('Tự cất trước khi đột phá, độ kiếp, lúc vào bí cảnh và định kỳ', kho.doc('tu_cat', true), v => kho.ghi('tu_cat', v)));
  h.append(el('div', 'mbt-nut', V.nut('Cất ngay bây giờ', async () => { const l = await catBan('ngươi tự cất', true); MOD.ui.toast(l || 'Đã cất một bản.'); ve(); }, 'primary')));
  const o = el('div', '', el('p', 'mbt-mo', 'Đang mở kho…')); h.append(o);
  SL.het().then(a => { if (!o.isConnected) return; o.replaceChildren(el('div', 'mbt-h', `Bản đang giữ (${a.length})`));
    if (!a.length) { o.append(el('p', 'mbt-mo', 'Chưa có bản nào.')); return; }
    o.append(el('ul', 'mbt-tui', a.map(x => { const li = el('li', 'mbt-mt'), nd = el('div', 'mbt-nd', el('b', '', `${x.ten}, ${x.cg}`), el('div', 'mbt-mo', `Kiếp ${x.kiep}, năm ${so(Math.floor(x.nam), 0)}, ${so(x.tuoi, 0)} tuổi. Cất ${new Date(x.id).toLocaleString('vi-VN')}, ${x.ly}.`), el('div', 'mbt-nut', V.nut('Quay về bản này', async () => { if (await layLai(x)) ve(); }, 'secondary', 'xs'), V.nut('Tải ra máy', () => taiTep(x), 'flat', 'xs'), V.nut(x.tay ? 'Bỏ ghim' : 'Ghim', async () => { x.tay = !x.tay; await SL.sua(x); ve(); }, 'ghost', 'xs'), V.nut('Xóa', async () => { if (await MOD.ui.confirm({ title: 'Xóa bản lưu này?', text: `${x.cg}, năm ${so(Math.floor(x.nam), 0)}. Xóa rồi không lấy lại được.`, ok: 'Xóa' })) { await SL.xoa(x.id); ve(); } }, 'ghost', 'xs'))); li.append(nd); return li; })), el('p', 'mbt-mo', `Bản tự cất giữ tối đa ${SL_TOI_DA} bản mới nhất. Bản ghim hoặc tự tay cất thì không bị xóa. Quay về rồi đột phá y như cũ thì kết quả vẫn y như cũ, vì game đã gieo sẵn may rủi.`));
  }).catch(e => { o.replaceChildren(V.chu('Trình duyệt không cho mở kho sao lưu (thường do chế độ ẩn danh). Dùng nút xuất bản lưu ở Cấu hình của game. ' + (e?.message ?? ''), 'mbt-chua')); });
} });
// ===== Nút mèo nổi: kéo được, có số việc gấp. Báo việc mới một lần rồi thôi, và giữ lại trong danh sách tin. =====
const MEO_SVG = `<svg viewBox="0 0 48 48" width="100%" height="100%" aria-hidden="true"><path d="M9 19 8 6.5l9 6.2a19 19 0 0 1 14 0l9-6.2L39 19c2 3 2.6 6 2.2 9C40.300 36.500 33 42 24 42S7.700 36.500 6.800 28c-.400-3 .200-6 2.200-9Z" fill="#2b2622"/><path d="m11.500 11.500 4 2.800-3.600 3.200Zm25 0-4 2.800 3.600 3.200Z" fill="#c8553d"/><path d="M24 14.500c1.600 0 2.600 1.200 2.600 2.600 0 2-2.600 3.800-2.600 3.800s-2.600-1.800-2.600-3.800c0-1.400 1-2.600 2.600-2.600Z" fill="#d9a441"/><ellipse cx="16" cy="26.500" rx="4.200" ry="4.800" fill="#e9d9a6"/><ellipse cx="32" cy="26.500" rx="4.200" ry="4.800" fill="#e9d9a6"/><ellipse cx="16.500" cy="26.500" rx="1.500" ry="4" fill="#1d1815"/><ellipse cx="31.500" cy="26.500" rx="1.500" ry="4" fill="#1d1815"/><path d="m22.300 32 1.700 1.700 1.700-1.700Z" fill="#c8553d"/><path d="M24 33.700c-.400 2.200-3 2.600-4.400 1.200M24 33.700c.400 2.200 3 2.600 4.400 1.200" fill="none" stroke="#e9d9a6" stroke-width="1.200" stroke-linecap="round"/><path d="M3.500 29.500 10 30.800M4.500 35l6-1.400M44.500 29.500 38 30.800M43.500 35l-6-1.400" stroke="#8d7f6c" stroke-width="1" stroke-linecap="round"/></svg>`;
function moMeo(dich) {                                           // 'tab:<id>', 'mon:<id>', 'hoi:<câu>' hoặc id bài
  const m = document.querySelector('.mbt-goc'); if (m?.offsetParent && m._mo) { if (dich) m._mo(dich); return; }
  MO_TOI = dich ?? null; MOD.ui.openPanel('hoi');
}
const khoaViec = v => v.khoa ?? v.viec.replace(/[\d.,]+/g, '#');
let VIEC = [];                                                   // kết quả soi gần nhất
function soiViec() {
  const c = taoC(); if (!c.nv || c.run.ketThuc) { VIEC = []; return VIEC; }
  VIEC = bayGio(c); return VIEC;
}
const tinTuc = { doc: () => kho.doc('tin', []).filter(x => x.k === khoaKiep()), them: a => { const cu = kho.doc('tin', []); kho.ghi('tin', [...a.map(v => ({ k: khoaKiep(), id: khoaViec(v), m: v.muc, t: v.viec, n: im(() => TT.state().run.nam, 0) })), ...cu].slice(0, 60)); } };
KHOI_DONG.push({ ten: 'Nút mèo nổi', chay(tt) {
  document.getElementById('mbt-nut-meo')?.remove();
  const n = document.createElement('button'); n.id = 'mbt-nut-meo'; n.type = 'button'; n.title = 'Mèo Bổ Túc (phím Y)'; n.setAttribute('aria-label', 'Mở Mèo Bổ Túc');
  n.style.cssText = 'position:fixed;z-index:40;width:52px;height:52px;padding:5px;border-radius:50%;border:2px solid var(--chu-do,#a3321f);background:var(--giay,#f3ead6);box-shadow:0 2px 8px rgba(40,25,10,.35);cursor:grab;touch-action:none;display:none';
  n.innerHTML = MEO_SVG; const so1 = document.createElement('span'); so1.style.cssText = 'position:absolute;right:-5px;top:-5px;min-width:20px;height:20px;padding:0 5px;border-radius:10px;background:var(--chu-do,#a3321f);color:#fff;font:700 12px/20px sans-serif;text-align:center;display:none'; n.append(so1); document.body.append(n);
  const dat = (x, y) => { const X = Math.max(4, Math.min(innerWidth - 56, x)), Y = Math.max(4, Math.min(innerHeight - 56, y)); n.style.left = X + 'px'; n.style.top = Y + 'px'; return [X / innerWidth, Y / innerHeight]; };
  const veCho = () => { const v = kho.doc('cho_nut', null); v ? dat(v[0] * innerWidth, v[1] * innerHeight) : dat(innerWidth - 64, innerHeight - 142); }; veCho(); addEventListener('resize', veCho);
  let keo = null; n.addEventListener('pointerdown', e => { const r = n.getBoundingClientRect(); keo = { x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, xa: false }; n.setPointerCapture(e.pointerId); });
  n.addEventListener('pointermove', e => { if (!keo) return; if (!keo.xa && Math.hypot(e.clientX - keo.x, e.clientY - keo.y) < 7) return; keo.xa = true; keo.cho = dat(e.clientX - keo.dx, e.clientY - keo.dy); });
  n.addEventListener('pointerup', () => { const k = keo; keo = null; if (k?.xa) { kho.ghi('cho_nut', k.cho); n.dataset.keo = '1'; setTimeout(() => delete n.dataset.keo, 50); } });
  n.addEventListener('pointercancel', () => { keo = null; });
  n.addEventListener('click', () => { if (n.dataset.keo) return; const m = document.querySelector('.mbt-goc'); if (m?.offsetParent && m._dong) { m._dong(); return; } moMeo(VIEC.some(v => v.muc === 1) ? 'tab:gio' : undefined); });
  const hien = () => im(() => { const s = tt.state(), an = !s.run?.nhanVat || s.run.ketThuc || s.run.tran || !kho.doc('nut_meo', true) || !!document.querySelector('.mbt-goc')?.offsetParent; n.style.display = an ? 'none' : 'block'; });
  let da = new Map(), dau = '', hen = 0, lan = '';
  const soi = () => { hen = 0; hien(); const r = im(() => tt.state().run); if (!r?.nhanVat || r.tran) return;
    const k = khoaKiep(); if (k !== dau) { dau = k; da = new Map(tinTuc.doc().reverse().map(x => [x.id, x.m ?? 1])); }
    const v = thu('Soi việc gấp', soiViec, []), gap = v.filter(x => x.muc === 1).length; so1.textContent = gap; so1.style.display = gap ? 'block' : 'none';
    const moi = v.filter(x => { const k = khoaViec(x); return x.muc <= 2 && (!da.has(k) || x.muc < da.get(k)); }); const con = new Set(v.map(khoaViec)); for (const x of [...da.keys()]) if (!con.has(x)) da.delete(x); for (const x of v) { const k = khoaViec(x); if (da.has(k) && x.muc > da.get(k)) da.set(k, x.muc); }   // việc cũ mà nặng lên thì báo lại
    if (!moi.length) return; for (const x of moi) da.set(khoaViec(x), x.muc); tinTuc.them(moi); const g = moi.find(x => x.muc === 1 || x.khoa); if (g && kho.doc('bao', true) && lan) im(() => MOD.ui.toast(g.viec)); };
  const goiSoi = () => { hien(); const r = im(() => tt.state().run), nv = r?.nhanVat, m = r ? [Math.floor(r.nam * 4), r.viTri, nv?.canhGioi, nv?.tieuCanhGioi, nv?.thuongThe, r.active?.id, !!r.tran, !!r.realmTrip, Object.keys(nv?.tuiDo ?? {}).length].join() : ''; if (m === lan || hen) return; hen = setTimeout(() => { soi(); lan = m; }, 900); };
  tt.subscribe(goiSoi); goiSoi(); setInterval(hien, 400);
} });
// ----- Đầu trang "Bây giờ": mục tiêu và con số -----
function veMucTieu(h, c, V, mo) {
  const nv = c.nv, can = goi('kernel/realms', 'tuViCan', nv.canhGioi, nv.tieuCanhGioi), dinh = nv.tieuCanhGioi >= 3, b = c.beQuan(), n = b?.tuViNam > 0 && can ? Math.max(0, can - nv.tuVi) / b.tuViNam : null, max = goi('character/character', 'thoNguyenToiDa', nv);
  const kh = el('section', 'mbt-khoi'); h.append(kh);
  kh.append(el('div', 'mbt-ten', `Mục tiêu: lên ${dinh ? tenCG(nv.canhGioi + 1) : tenCG(nv.canhGioi, nv.tieuCanhGioi + 1)}`));
  const thanh = (t, v, m, mau) => { const o = el('div', 'mbt-tt', el('div', 'mbt-dau', el('span', '', t), el('b', '', `${so(v, v < 10 ? 1 : 0)} / ${so(m, 0)}`))), g = el('div', 'mbt-ray'), i = el('i'); i.style.cssText = `width:${Math.max(1, Math.min(100, v / m * 100))}%;background:${mau}`; g.append(i); o.append(g); return o; };
  if (can) kh.append(thanh('Tu vi', nv.tuVi, can, 'var(--ngoc-luc,#3d7a5a)')); if (max) kh.append(thanh('Tuổi', nv.tuoi, max, nv.tuoi / max > .85 ? 'var(--chu-do,#a3321f)' : 'var(--vang-kim,#b98a2f)'));
  const con = max ? max - nv.tuoi : 0, d = dinh && can && nv.tuVi >= can * .999 ? c.dotPha() : null;
  kh.append(V.chu(d ? (d.chan ? `Tu vi đã đầy. Còn vướng: ${d.chan}.` : `Tu vi đã đầy, tỉ lệ đột phá lúc này ${pt(d.tiLe)}.`) : n === null ? 'Chỗ này chưa bế quan được.' : n <= 0 ? 'Tu vi đã đầy tầng này.' : `Bế quan ở ${b.ten} khoảng ${nam(n)} nữa thì đầy.${con && n > con * .8 ? ' Thọ của ngươi có thể không đủ, cần tu nhanh hơn.' : ''}`));
  if (KT.some(e => e.id === 'dot_pha')) kh.append(el('div', 'mbt-nut', V.nut('Chuẩn bị đột phá', () => mo('dot_pha'), 'flat', 'xs'), V.nut('Cách tu nhanh hơn', () => mo('tu_vi'), 'flat', 'xs')));
}
const SO_AN = [['toc_do', 'Tốc độ tu luyện từ đồ', '%'], ['dot_pha', 'Cộng tỉ lệ đột phá từ đồ', '%'], ['khang_tam_ma', 'Kháng tâm ma', '%'], ['ho_the', 'Hộ thể (đỡ sát thương)', ''], ['phap_luc', 'Cộng pháp lực', '%'], ['khi_huyet', 'Cộng khí huyết', '%'], ['an_tuc', 'Giấu khí tức', '']];
function veSoAn(h, c) {
  const k = c.kinhMach(), t = goi('combat/sheet', 'playerSheet', c.nv, TT.content), b = k?.biDong ?? {}, r = [['Tốc độ tu luyện chung', '×' + so(goi('character/character', 'tocDoTuLuyen', c.nv, TT.content))]];
  if (t) r.push(['Khí huyết', so(t.maxHp, 0)], ['Pháp lực', so(t.spellPower, 0)], ['Linh lực mỗi lượt / tối đa', t.spiritPerTurn > 1e4 ? 'dùng không hết' : `${so(t.spiritPerTurn, 1)} / ${so(t.spiritMax, 0)}`], ['Thân pháp (ra tay trước)', so(t.speed, 0)], ['Thần thức khi đánh', so(t.sense, 0)]);
  for (const [x, n, d] of SO_AN) if (b[x]) r.push([n, d ? '+' + pt(b[x]) : so(b[x])]);
  const y = tocDi(c); if (y) r.push(['Tốc độ đi đường', '×' + so(y.toc)]); const ll = goi('progress/lich_luyen', 'namLichLuyenCon', c.nv); if (ll !== undefined) r.push(['Lịch luyện còn đủ bế quan', nam(ll)]); h.append(bang([['Con số', 'Của ngươi'], ...r]));
}
function veTin(h) { const a = tinTuc.doc(); h.append(a.length ? el('ul', '', a.slice(0, 25).map(x => el('li', '', `Năm ${so(Math.floor(x.n), 0)}: ${x.t}`))) : el('p', 'mbt-mo', 'Chưa có tin nào trong kiếp này.')); }
// ----- Dòng mách nước trong ô thông tin món đồ của game -----
KHOI_DONG.push({ ten: 'Mách nước trong ô món đồ', chay(tt, mod) {
  mod.ui.addSlot('itemTooltip', { id: 'mach', mount(e, _, id0) {
    if (!kho.doc('mach', true)) return; const id = gon(id0) ?? String(id0), c = taoC(); if (!c.nv || !TT.content.items.has(id)) return; const co = conTrongTui(c, id) > 0, x = im(() => xetMon(c, id), null); if (x && (c.nv.lockedItems ?? []).includes(id)) { x.nhom = 'giu'; x.vi = 'Ngươi đã khóa món này.'; }
    const d = el('div', 'hud-phu'); d.style.cssText = 'margin-top:4px;border-top:1px dashed var(--vien-trong,#dccfb3);padding-top:4px'; const N = { dung: 'nên dùng', ban: 'bán được', giu: 'nên giữ', xem: 'nên xem lại', nl: 'nguyên liệu, giữ nếu định học nghề' };
    if (x && co) d.append(el('div', '', `Mèo: ${N[x.nhom] ?? 'nên xem lại'}. ${x.vi}`)); else if (!co) { const s = goi('world/lookup', 'shopLine', c.ctx, id); d.append(el('div', '', s?.place && heLo() ? `Mèo: ${s.place.name} đang bày món này.` : s?.place ? 'Mèo: năm nay có tiệm đang bày món này.' : 'Mèo: bấm để hỏi cách lấy món này.')); } else return;
    const b = el('button', 'nut-nho', 'Hỏi mèo món này'); b.type = 'button'; b.style.marginTop = '3px'; b.onclick = ev => { ev.stopPropagation(); moMeo('mon:' + id); }; d.append(b); e.append(d);
  } });
} });
// ===== Tự cập nhật: đọc một tệp số bản, chỉ nhận bản có chữ ký đúng khóa, giữ bản đang chạy để quay về nếu bản mới hỏng. =====
// Chỉ TẢI VỀ từ địa chỉ dưới đây. Không gửi tên, save hay bất cứ gì của người chơi.
const CN_URL = "https://raw.githubusercontent.com/nakd13/meo-bo-tuc/main/ban/";                                     // dung.mjs điền từ cap_nhat.json; để trống = tắt hẳn phần này
const CN_KHOA = {"kty":"EC","crv":"P-256","x":"2bCzMX063E4Pfa00akEwSBOTGd0sWDN1QPyyHi7GfGY","y":"DE3kGDM5-CsjdJ4onCPSiR99iUSw99YZM6d0VKY6ta0"};                                            // khóa công khai; khóa riêng nằm ngoài mod, không bao giờ phát hành
const CN = { tin: '', dang: false };
const MA_GOC = im(() => { const m = window.__mbtMa; delete window.__mbtMa; return m; }, null) ?? null;   // vỏ bọc để lại mã đang chạy, tránh bọc chồng nhau
const soBan = v => String(v ?? '').split('.').map(x => parseInt(x, 10) || 0).concat([0, 0, 0]).slice(0, 3).reduce((a, x) => a * 1000 + x, 0);
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const tuB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const cnBat = () => !!CN_URL && !!CN_KHOA && !!globalThis.crypto?.subtle;
async function cnDb(kieu, f) {                                   // kho mod của game: chỉ đụng đúng bản ghi của mod này
  const db = await new Promise((ok, loi) => { const q = indexedDB.open('tu-tien-mods'); q.onupgradeneeded = () => { q.transaction.abort(); }; q.onsuccess = () => ok(q.result); q.onerror = () => loi(Error('không mở được kho mod')); });
  try { if (!db.objectStoreNames.contains('mods')) throw Error('kho mod đã đổi'); return await new Promise((ok, loi) => { const t = db.transaction('mods', kieu), r = f(t.objectStore('mods')); t.oncomplete = () => ok(r?.result); t.onerror = () => loi(t.error); t.onabort = () => loi(t.error); }); } finally { db.close(); }
}
const chuCua = async x => typeof x === 'string' ? x : x instanceof Blob ? x.text() : new TextDecoder().decode(x);
// Vỏ bọc: chạy bản mới; lỗi ngay, hoặc hai lần liền không khởi động xong, thì chạy bản cũ. Mã mới và mã cũ nằm riêng mỗi thứ một dòng để gỡ ra lại được.
const CN_DAU = '/* Mèo Bổ Túc ', CN_GIUA = ', tự cập nhật. */';
const cnVo = (moi, cu, pb) => `${CN_DAU}${pb}${CN_GIUA}(()=>{const M=\n${JSON.stringify(moi)}\n,C=\n${JSON.stringify(cu)}\n,K='mod:meo_bo_tuc:thu_ban',H='mod:meo_bo_tuc:ban_hong',V=${JSON.stringify(pb)};const L=(k)=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}},G=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};const a=(window.tuTienMods??=[]),n=a.length,d=Date.now();let t=L(K);if(!t||t.v!==V||typeof t.n!=='number')t={v:V,n:0,t:0};if(L(H)!==V&&t.n<2){if(!(d>=t.t&&d-t.t<5000))G(K,{v:V,n:t.n+1,t:d});try{window.__mbtMa=M;(0,eval)(M);return}catch(e){a.length=n}}G(H,V);window.__mbtMa=C;(0,eval)(C)})();\n`;
// Gỡ vỏ: trả về mã cũ (bản lùi) nằm trong vỏ, hoặc chính mã nếu không phải vỏ. Không gỡ được thì null.
function cnGo(ma) { for (let i = 0; i < 6; i++) { if (!ma.startsWith(CN_DAU) || !ma.slice(0, 80).includes(CN_GIUA)) return ma; const d = ma.split('\n'); if (d.length < 5 || d[2] !== ',C=') return null; try { ma = JSON.parse(d[3]); } catch { return null; } if (typeof ma !== 'string') return null; } return null; }
const cnBan = b => !!b && typeof b.pb === 'string' && /^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(b.pb) && [b.main, b.yaml].every(x => typeof x === 'string' && /^[0-9a-f]{64}$/.test(x)) && typeof b.ky === 'string' && b.ky.length < 200 && Array.isArray(b.moi) && b.moi.length <= 12 && b.moi.every(x => typeof x === 'string' && x.length <= 300);
const cnTin = b => `${ID}\n${b.pb}\n${b.main}\n${b.yaml}\n${JSON.stringify(b.moi)}`;   // mọi thứ mod dùng từ ban.json đều nằm trong chữ ký
async function kiemBanMoi(tay = false) {
  if (!cnBat()) return ''; if (CN.dang) return tay ? 'Mèo đang kiểm rồi, chờ một chút.' : ''; CN.dang = true;
  const xong = t => { kho.ghi('lan_kiem', Date.now()); return CN.tin = t; };
  try {
    const lay = async (t, giay) => { const r = await fetch(CN_URL + t, { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: im(() => AbortSignal.timeout(giay * 1000), undefined) }); if (!r.ok) throw Error('máy chủ trả lời ' + r.status); return r; };
    const b = await (await lay('ban.json', 30)).json(); if (!cnBan(b)) throw Error('tệp số bản không đúng mẫu');
    if (soBan(b.pb) <= soBan(PB)) return xong(`Đang dùng bản mới nhất (${PB}).`);
    const k = await crypto.subtle.importKey('jwk', CN_KHOA, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    if (!await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, k, tuB64(b.ky), new TextEncoder().encode(cnTin(b)))) throw Error('chữ ký không đúng, không nhận bản này');
    const cu = await cnDb('readonly', s => s.get(ID)); if (!cu?.files?.['main.js'] || !cu.files['mod.yaml']) throw Error('mod này không cài từ tệp trong game, hãy cài tay bản mới');
    const pbKho = typeof cu.version === 'string' ? soBan(cu.version) : 0;                // bản đã nằm trong kho là mốc, không chỉ bản đang chạy: chặn phát lại bản cũ
    if (soBan(b.pb) < pbKho) return xong(`Trong máy đã có bản ${cu.version}, mới hơn bản đang phát hành. Tải lại trang là dùng.`);
    if (soBan(b.pb) === pbKho) {
      if (kho.doc('ban_hong', '') !== b.pb) return xong(`Đã tải sẵn bản ${b.pb}. Tải lại trang là dùng.`);
      if (!tay) return xong(`Bản ${b.pb} từng không khởi động được trên máy này nên mèo đang dùng bản ${PB}. Muốn thử lại thì bấm "Kiểm bản mới".`);
      kho.ghi('ban_hong', null); kho.ghi('thu_ban', null); return xong(`Mèo sẽ thử lại bản ${b.pb} ở lần mở game sau. Không chạy được thì tự quay về bản ${PB}.`);
    }
    if (kho.doc('ban_hong', '') === b.pb) { if (!tay) return xong(`Bản ${b.pb} từng không khởi động được trên máy này nên mèo bỏ qua, chờ bản sau. Muốn thử lại thì bấm "Kiểm bản mới".`); kho.ghi('ban_hong', null); kho.ghi('thu_ban', null); }
    const js = await (await lay(`main.js?v=${b.pb}`, 90)).arrayBuffer();
    if (hex(await crypto.subtle.digest('SHA-256', js)) !== b.main) throw Error('tệp tải về chưa khớp, mèo sẽ thử lại sau');
    const maMoi = await chuCua(js), maCu = MA_GOC ?? cnGo(await chuCua(cu.files['main.js'])); new Function(maMoi);
    if (typeof maCu !== 'string' || maCu.length > 3e6 || maMoi.startsWith(CN_DAU)) throw Error('không giữ được bản đang chạy để quay về, hãy cài tay bản mới');
    // mod.yaml: game đọc tệp này trước khi chạy mã, hỏng là mất cả mod và hết đường tự cứu. Vì vậy giữ nguyên tệp đang chạy tốt, chỉ đổi dòng số bản.
    const yaCu = await chuCua(cu.files['mod.yaml']), yaMoi = /^version:.*$/m.test(yaCu) ? yaCu.replace(/^version:.*$/m, () => 'version: ' + b.pb) : yaCu;
    const e = new TextEncoder(); await cnDb('readwrite', s => s.put({ ...cu, version: b.pb, updatedAt: Date.now(), files: { ...cu.files, 'main.js': e.encode(cnVo(maMoi, maCu, b.pb)).buffer, 'mod.yaml': e.encode(yaMoi).buffer } }));
    kho.ghi('co_gi_moi', { pb: b.pb, ds: b.moi }); im(() => navigator.serviceWorker?.controller?.postMessage({ type: 'mod-changed', id: ID }));
    im(() => MOD.ui.toast(`Mèo Bổ Túc ${b.pb} đã tải xong. Lần mở game sau sẽ dùng bản mới.`)); return xong(`Đã tải sẵn bản ${b.pb}. Tải lại trang là dùng.`);
  } catch (e) { ghi('cập nhật', String(e?.stack ?? e)); kho.ghi('lan_kiem', Date.now() - 5 * 36e5); return CN.tin = 'Chưa cập nhật được: ' + (e?.name === 'TimeoutError' ? 'mạng chậm quá' : e?.message ?? e) + '. Bản đang dùng vẫn chạy bình thường, khoảng một giờ nữa mèo thử lại.'; } finally { CN.dang = false; }
}
KHOI_DONG.push({ ten: 'Tự cập nhật', chay() {
  kho.ghi('thu_ban', null);                                      // tới được đây là bản này khởi động xong
  const m = kho.doc('co_gi_moi', null); if (m?.pb === PB && kho.doc('da_xem_moi', '') !== PB) { kho.ghi('da_xem_moi', PB); setTimeout(() => im(() => MOD.ui.toast(`Mèo Bổ Túc đã lên bản ${PB}. Xem có gì mới ở tab Khác.`)), 4000); }
  if (!cnBat()) return; const chay = () => { if (kho.doc('tu_cap_nhat', true) && Date.now() - kho.doc('lan_kiem', 0) > 6 * 36e5) kiemBanMoi(); }; setTimeout(chay, 20000); setInterval(chay, 36e5);
} });
function veCapNhat(h, V, ve) {
  h.append(el('div', 'mbt-h', 'Cập nhật')); if (!cnBat()) { h.append(el('p', 'mbt-mo', `Đang dùng bản ${PB}. Bản này chưa nối với nơi phát hành, có bản mới thì cài đè tệp zip.`)); return; }
  h.append(V.tick('Tự tải bản mới', kho.doc('tu_cap_nhat', true), v => kho.ghi('tu_cap_nhat', v)), el('p', 'mbt-mo', CN.tin || `Đang dùng bản ${PB}. Mèo chỉ tải bản mới về, không gửi gì của ngươi đi.`), el('div', 'mbt-nut', V.nut('Kiểm bản mới', async () => { MOD.ui.toast(await kiemBanMoi(true)); ve(); })));
  const m = kho.doc('co_gi_moi', null); if (m?.ds?.length) h.append(V.gap(`Có gì mới ở bản ${m.pb}`, b => b.append(ds('ul', m.ds, V))));
}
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
    const t = new Set(); for (const e of TT.content.encounters.values()) { if (!JSON.stringify(e.choices ?? []).includes(`"khao_hach_duoc":"${n}"`)) continue; const tong = e.kind === 'tong_mon' || e.tags?.noi?.some?.(x => /tong|mon_phai/.test(x)); if (tong) t.add('tông môn có nghề này'); else if (e.dia_diem) t.add(e.ten); } return [...t].slice(0, 5); }, []);
}
const phamCua = d => im(() => TT.content.items.get(d.ra).pham_cap, 1) ?? 1;
const giaCua = id => im(() => TT.content.items.get(id).gia, 0) ?? 0;
function congThucTom(c, n, d) {
  const i = TT.content.items.get(d.ra), tui = c.nv?.tuiDo ?? {}, chu = (d.chu ?? []).map(x => ({ id: x.id, ten: ten(x.id), so: x.so, co: tui[x.id] ?? 0 }));
  const von = chu.reduce((a, x) => a + giaCua(x.id) * x.so, 0) + (d.linh_thach ?? 0), sp = im(() => dfNghe(n).so[0], 1) ?? 1;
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
        if (con > 0 && m) { const f = hang('crafting.CRAFT_FIRE.on.exp', .75), h = m.hong ?? .3, moi = m.pham * f * (h * .5 + (1 - h) * 1.5) * (m.pham === tran ? 1 : m.pham > tran ? 1.5 : bac === 0 ? 1 : .25); ke.push(`Luyện ${m.ten} bằng lửa nhỏ${m.hong !== undefined ? ` (hỏng chừng ${pt(m.hong)})` : ''}. Còn thiếu ${so(con, 0)} kinh nghiệm, ước chừng ${Math.max(1, Math.ceil(con / moi))} mẻ.`); if (m.pham < tran && goiY[0]) ke.push(`Món này dễ hơn tay nghề nên lên chậm. Học thêm món ${tenPham(tran)}: ${goiY[0].ten}.`); const thieu = m.chu.filter(x => x.co < x.so); if (thieu.length) ke.push(`Còn thiếu nguyên liệu: ${thieu.map(x => `${x.ten} (có ${x.co}/${x.so})`).join(', ')}.`); }
        if (nv.canhGioi < tl.canhGioi) ke.push(`Lên ${tenCG(tl.canhGioi)} rồi mới thi bậc kế được.`);
      } else ke.push('Đã tới bậc cao nhất của nghề này.');
    }
    const p = (goi('progress/craft_insight', 'craftPace', nv) ?? []).find(x => x.craft === n); if (p && !p.ready) ke.push(p.text);
  }
  const muc = !nv ? 0 : !biet.length ? 1 : !lo ? 2 : (chan && !chan.length) ? 4 : 3;
  return { id: n, ten: tenNghe(n), bai, st, bac, tenBac: st ? tenBac(n, bac) : 'chưa vào nghề', kn: st?.kinhNghiem ?? 0, can: tl?.kinhNghiem, ke, goiY, luyen, noi, chan, phi, odds, lo, dcRe, tran, buoc: muc, dc, chiSo: df?.chiSo ?? [], loi: LOI_HAY_GAP[n] ?? [], bacs: (L('balance/crafting')?.BAC_NGHE ?? []).map((x, i) => [tenBac(n, i), so(x.kinhNghiem, 0), tenCG(x.canhGioi)]) };
}
const CAC_BUOC = ['Học một bí phương', 'Mua và đeo dụng cụ', 'Gom nguyên liệu, tìm chỗ luyện', 'Luyện món vừa tay nghề', 'Khảo hạch lên bậc'];
// ===== Hỏi một món: trả lời bằng câu đầy đủ, tính từ dữ liệu và thế giới của kiếp đang chơi =====
const boNoi = (t, noi) => { const s = String(t ?? '').replace(/\.?\s*Gần nhất:.*$/, '.'); return noi && s.includes(noi) ? s.replaceAll(noi, 'một nơi trong kiếp này') : s; };   // bỏ tên nơi chính xác khỏi câu của game
const heLo = () => kho.doc('he_lo', true) !== false;             // "Hé lộ nơi chính xác"
const gon = x => typeof x === 'string' ? x : x && typeof x === 'object' ? x.id : undefined;
const khongId = s => String(s ?? '').split(/, | hoặc /).filter(x => x && !/\w_\w|\{|\w\.\w/.test(x)).slice(0, 3).join(', ').replace(/≥ ([^,;]+)/g, 'từ $1 trở lên').replace(/≤ ([^,;]+)/g, 'từ $1 trở xuống').replace(/= (?=\p{L})/gu, 'đúng ');
const chuTen = s => String(s ?? '').replace(/\{[^}]*\}/g, '…').replace(/\s+/g, ' ').trim();
const lietKe = (a, noi = 'và') => a.length < 2 ? a[0] ?? '' : a.slice(0, -1).join(', ') + ` ${noi} ` + a[a.length - 1];
const namDi = y => y < 0.09 ? 'vài ngày' : y < .95 ? `khoảng ${Math.max(1, Math.round(y * 12))} tháng` : `khoảng ${so(y, y < 10 ? 2 : 0)} năm`;
const tyLe = p => p >= .995 ? 'chắc chắn' : p < .01 ? `khoảng ${so(p * 100, 1)}%` : `khoảng ${so(p * 100, 0)}%`;
const tenDiaHinh = a => { const t = goi('world/lookup', 'terrainText', a); return typeof t === 'string' ? t.replace(/ \/ /g, ', ') : Array.isArray(t) ? t.join(', ') : ''; };
const tenQuoc = (c, q) => im(() => c.ctx.world.tenQuocGia(q)) || 'một nước khác';
const tenNoiChon = a => lietKe([].concat(a ?? []).map(n => im(() => TT.content.noiChon.get('noi.' + n).ten.toLowerCase())).filter(Boolean), 'hoặc');

// --- Chỉ mục: món nào có ở sự kiện nào, kẻ địch nào đứng ở đâu, sự kiện nào do truyện nào dẫn tới ---
let CHI_LO = null;
function lapLo() {
  const E = TT.content.encounters; if (CHI_LO && CHI_LO.E === E && CHI_LO.n === E.size) return CHI_LO;
  const mon = new Map(), dich = new Map(), mo = new Map(), buoc = new Map(), cha = new Map(), boc = [];
  const them = (m, k, v) => { if (k) (m.get(k) ?? m.set(k, []).get(k)).push(v); };
  const doc = (f, e, goc, st) => {                               // đọc một danh sách hiệu ứng, nhớ trận đánh ngay trước nó
    if (Array.isArray(f)) { const m = { ...st }; for (const x of f) doc(x, e, goc, m); st.danh = m.danh; return; }
    if (!f || typeof f !== 'object') return;
    if (typeof f.flag === 'object' && f.flag?.ten && f.if) st.co = { ...st.co, [f.flag.ten]: f.if };
    if (typeof f.combat === 'string') { const v = f.combat.match(/^\{(\w+)\}$/)?.[1], s = v && e.vars?.[v]; st.danh = { id: v ? s?.ids?.length === 1 ? s.ids[0] : null : f.combat, muc: f.muc, ten: f.ten }; for (const i of v ? s?.ids ?? [] : [f.combat]) them(dich, i, e); }
    for (const k of ['add_item', 'roi_quy', 'mua', 'doi']) {
      const t = gon(f[k]); if (typeof t !== 'string') continue; const v = t.match(/^\{(\w+)\}$/)?.[1], s = v && e.vars?.[v];
      const x = { e, ...goc, kieu: k, dk: f.if, uu: f.uu_tien, gia: f[k]?.gia, danh: st.danh, co: st.co };
      if (!v) them(mon, t, x); else if (s?.ids) for (const i of s.ids) them(mon, i, { ...x, boc: s.ids.length }); else if (s?.from === 'item' && k !== 'mua' && k !== 'doi') boc.push({ e, s });
    }
    const sc = gon(f.start_chain); if (sc) them(mo, sc, e);
    for (const d of [].concat(f.goto_encounter ?? [])) if (typeof d === 'string') them(cha, d, e);
    for (const [k, v] of Object.entries(f)) if (v && typeof v === 'object' && !['if', 'vars', 'add_item', 'mua', 'doi'].includes(k)) { if (Array.isArray(v) || k === 'loi_choi' || k === 'ket') { const g = { ...st, dkNgoai: f.if }; if (Array.isArray(v)) doc(v, e, goc, g); else for (const y of Object.values(v)) if (y && typeof y === 'object') doc(y, e, { ...goc, choi: true }, g); } }
  };
  for (const e of E.values()) for (const [canh, ds] of [[null, e.choices], ...Object.entries(e.scenes ?? {}).map(([k, s]) => [k, s?.choices])]) (ds ?? []).forEach(ch => { const st = {}; for (const nhanh of ['effects', 'success', 'partial', 'failure']) if (ch[nhanh]) doc(ch[nhanh], e, { ch, canh, nhanh }, nhanh === 'effects' ? st : { ...st }); });
  im(() => { for (const c of TT.content.chains.values()) for (const [k, s] of Object.entries(c.steps ?? {})) them(buoc, s.encounter, { c, k, s }); });
  return CHI_LO = { E, n: E.size, mon, dich, mo, buoc, cha, boc };
}
// --- Nơi thật mà một sự kiện có thể ra ở kiếp này, gần trước xa sau ---
function noiRa(c, e, boCG) {
  const w = c.ctx.world, D = L('encounter/director'); if (!D?.eligible) return [];
  const r = []; for (const s of w.slots) { if (s.an) continue; if (im(() => D.eligible(c.ctx, e, s.id, undefined, !!boCG), false)) r.push(s.id); }
  return r.map(s => noiDi(c, s)).sort((a, b) => !!a.chan - !!b.chan || a.nam - b.nam);
}
function noiDi(c, slot, ten0) {
  const w = c.ctx.world, i = im(() => w.info(slot)) ?? {}, s = im(() => w.slot(slot));
  return { slot, ten: i.ten ?? ten0 ?? 'nơi đó', nuoc: i.quocGia ? tenQuoc(c, i.quocGia) : '', nen: i.capNen ?? 0, nam: goi('world/travel', 'travelYears', c.ctx, slot) ?? 0, chan: goi('world/bien', 'chanVuotBien', c.ctx, c.run, c.run.viTri, slot) || '', may: s ? goi('world/suong', 'slotDaMo', c.ctx, slot) === false : false, day: slot === c.run.viTri };
}
const cauNoi = n => n.day ? `${n.ten}, ngay chỗ ngươi đang đứng` : `${n.ten}${n.nuoc ? ` (${n.nuoc})` : ''}, đi mất ${namDi(n.nam)}`;
const canhBao = (c, n) => [n.chan ? n.chan.replace(/\.?$/, '.') : '', n.may ? 'Nơi này còn bị mây che trên bản đồ, phải đi mở đường tới gần trước.' : '', Math.floor(n.nen) >= c.nv.canhGioi + 1 ? `Linh áp ở đó ngang ${tenCG(Math.floor(n.nen))}, cao hơn ngươi, đi rất nguy hiểm.` : ''].filter(Boolean).join(' ');
// Mỗi lần nơi đó bốc sự kiện thì trúng sự kiện này bao nhiêu phần
function tyLeRa(c, e, slot) {
  return im(() => { const D = L('encounter/director'), w = D.weightFor(c.ctx, e, slot); let t = 0; for (const x of TT.content.encounters.values()) if (!x.tien_ich && im(() => D.eligible(c.ctx, x, slot), false)) t += D.weightFor(c.ctx, x, slot);
    const k = goi('world/noi', 'screenPlaceKind', c.ctx, c.run, slot), n = k?.so_su_kien ? (k.so_su_kien[0] + k.so_su_kien[1]) / 2 : 0; return t > 0 ? { p: Math.min(1, w / t * Math.max(1, n)), nhip: goi('kernel/time', 'nhipNam', c.ctx) ?? 5, hoang: !n } : null; }, null);
}
// --- Một lựa chọn trong sự kiện: làm gì, tỉ lệ bao nhiêu, hỏng thì sao ---
function xetDK(c, dk, x) {                                       // điều kiện kèm phần thưởng -> { p, thang, cg, la }
  const r = { p: 1, thang: false, thieu: '', la: false };
  const di = d => { if (!d) return; if (d === 'won' || d.node_flag === 'won') { r.thang = true; return; } const f = typeof d === 'string' ? d : typeof d.node_flag === 'string' ? d.node_flag : null; if (f) { if (x?.co?.[f]) di(x.co[f]); else r.la = true; return; }
    for (const [k, v] of Object.entries(d)) { if (k === 'all') v.forEach(di); else if (k === 'ngau_nhien') r.p *= v; else if (k === 'relic_chance') r.p *= v; else if (k === 'canh_gioi') { if (!im(() => L('kernel/conditions').compare(c.nv.canhGioi, v), true)) r.thieu = `chỉ rơi khi ngươi ở ${im(() => khongId(L('kernel/conditions').describeCompare(v, n => tenCG(+n))), 'cảnh giới khác')}`; } else if (!['node_flag', 'not_node_flag'].includes(k)) r.la = true; } };
  di(dk); return r;
}
function xetChon(c, x, noi) {
  const { ch, nhanh, danh } = x, ctx = { ...c.ctx, noi: noi?.slot ?? c.run.viTri, enc: undefined }, d = xetDK(c, x.dk, x), it = TT.content.items.get(x.id), dich = danh?.id ? TT.content.enemies.get(danh.id) : null;
  let p = d.p / (x.boc ?? 1); if (x.kieu === 'roi_quy') p *= goi('kernel/effects', 'rareDropChance', { ...ctx, dropRank: d.thang ? danh?.muc ?? dich?.muc ?? 'thuong' : undefined }, it, x.uu ?? 1) ?? .1;
  let t = null; if (ch.check && nhanh !== 'effects') { const q = im(() => L('kernel/checks').checkChance(ctx, ch.check)); if (typeof q === 'number') { t = nhanh === 'success' ? q : nhanh === 'partial' ? goi('kernel/checks', 'partialChance', q) ?? 0 : 1 - q - (goi('kernel/checks', 'partialChance', q) ?? 0); } }
  const thieu = ch.requires && !im(() => L('kernel/conditions').checkCondition(ch.requires, ctx), true) ? khongId(im(() => L('kernel/conditions').describeCondition(ch.requires, ctx), '')) || 'điều kiện riêng của lựa chọn này' : '';
  const hong = [...(ch.failure ?? [])].find(f => f.injury)?.injury, kem = ['success', 'effects'].map(k => (ch[k] ?? []).find(f => f.injury && (!f.if || f.if === 'won'))?.injury).find(Boolean), lau = (ch.success ?? ch.effects ?? []).find(f => typeof f.time === 'number' && f.time >= .5)?.time;
  const tt = n => 'bị ' + (im(() => L('kernel/labels').TEN_THUONG_THE[n]) ?? 'thương').toLowerCase();
  const chuoi = []; let hon = 0; const an = !!c.anTL, coMay = an ? 'có thể' : tyLe(p);
  if (d.thang && (dich || danh)) { hon = (dich?.canh_gioi ?? c.nv.canhGioi) - c.nv.canhGioi; chuoi.push(`đánh ${dich ? `${dich.ten} (${tenCG(dich.canh_gioi)}${hon > 0 ? `, hơn ngươi ${hon} cảnh giới` : hon < 0 ? ', thấp hơn ngươi' : ', ngang ngươi'})` : 'kẻ chặn đường'}, thắng thì ${p >= .995 ? 'chắc chắn có món này' : `${coMay} có món này`}`); }
  else if (t !== null) chuoi.push(an ? `thử ${tenCS(ch.check.chi_so)}, thành thì ${p >= .995 ? '' : 'có thể '}có món này` : `thử ${tenCS(ch.check.chi_so)}, ngươi có ${tyLe(t * p)} thành${typeof ch.check.ti_le_toi_da === 'number' ? ` (cao nhất chỉ ${pt(ch.check.ti_le_toi_da)})` : ''}`);
  else if (x.kieu === 'mua') chuoi.push(`mua${x.gia ? ` với giá gốc ${so(x.gia)} linh thạch` : ''}`); else if (x.kieu === 'doi') chuoi.push('đổi lấy món này');
  else if (x.choi) chuoi.push('phần thưởng tùy kết quả ngươi làm được ở đó'); else chuoi.push(p >= .995 ? 'chọn là có món này' : `${coMay} có món này`);
  const mat = {}; for (const f of [...(ch.effects ?? []), ...(ch.success ?? [])]) for (const k of ['cong_hien', 'linh_thach']) { const v = typeof f[k] === 'number' ? f[k] : 0; if (v < 0 && !f.if) mat[k] = (mat[k] ?? 0) - v; }
  if (mat.cong_hien) chuoi.push(`tốn ${so(mat.cong_hien)} cống hiến (ngươi có ${so(c.nv.congHien ?? 0, 0)})`); if (mat.linh_thach) chuoi.push(`tốn ${so(mat.linh_thach)} linh thạch`);
  if (kem) chuoi.push(`lấy được cũng ${tt(kem)}`); if (hong && t !== null) chuoi.push(`hỏng thì ${tt(hong)}`); if (lau) chuoi.push(`tốn ${namDi(lau)}`);
  return { ten: chuTen(ch.text), cau: chuoi.join('; '), p: (t ?? 1) * p, t, thieu: [thieu, d.thieu].filter(Boolean).join('; '), hon, thang: d.thang, la: d.la, truyen: x.canh, choi: x.choi, dich: dich?.ten };
}
// --- Đường tới một sự kiện: ở đâu, cần gì, có tự gặp không ---
const bcTen = e => lietKe([].concat(e.tags?.bi_canh ?? []).map(b => im(() => [...TT.content.realmTemplates.values()].find(t => t.id === b || t.id.endsWith('.' + b)).ten)).filter(Boolean), 'hoặc');
const cgSK = e => e.tags?.canh_gioi ? (e.tags.canh_gioi[0] === e.tags.canh_gioi[1] ? tenCG(e.tags.canh_gioi[0]) : `${tenCG(Math.max(0, e.tags.canh_gioi[0]))} tới ${tenCG(Math.min(e.tags.canh_gioi[1], c0() - 1))}`) : '';
const c0 = () => L('kernel/realms')?.CANH_GIOI?.length ?? 99;
const vungSK = e => [e.tags?.noi ? tenNoiChon(e.tags.noi) : '', e.tags?.dia_hinh ? tenDiaHinh(e.tags.dia_hinh).replace(/^(?!vùng)/, 'vùng ') : ''].filter(Boolean).join(', ');
function duongToi(c, e, sau = 0) {
  const kq = { e, noi: [], thieu: [], cau: '', b: [], tu: true, cg: e.tags?.canh_gioi }, cg = c.nv.canhGioi, t = e.tags ?? {}, tenE = `"${chuTen(e.ten)}"`, X = lapLo();
  const ngoai = t.canh_gioi && (cg < t.canh_gioi[0] || cg > t.canh_gioi[1]); if (ngoai) kq.thieu.push(cg < t.canh_gioi[0] ? `phải lên ${tenCG(t.canh_gioi[0])} (sự kiện dành cho ${cgSK(e)})` : `ngươi đã vượt cảnh giới của sự kiện này (chỉ dành cho ${cgSK(e)})`);
  if (t.bi_canh || t.khu_bi_canh || t.duong_bi_canh || t.tang_bi_canh || [].concat(t.noi ?? []).includes('bi_canh')) { const b = bcTen(e); kq.tu = false; kq.bc = true; kq.cau = `Sự kiện ${tenE} chỉ có bên trong bí cảnh${b ? ' ' + b : ''}.`; kq.b = [`Khi bản đồ hiện bí cảnh${b ? ' ' + b : ''} hợp cảnh giới, vào đó và đi qua nhiều khu; gặp sự kiện ${tenE} thì dừng lại.`]; return kq; }
  if ((e.weight ?? 1) > 0 && !e.bien_co && !e.qua_cua && !e.nhan_mach && !e.treo_thuong) {
    kq.noi = noiRa(c, e, ngoai); const ls = c.run.history?.[e.id], het = e.limits?.moi_run ?? e.limits?.per_life;
    if (!kq.noi.length) kq.thieu.push(ls && het && ls.lan >= het ? `kiếp này ngươi đã gặp sự kiện ${tenE} rồi, mỗi kiếp chỉ có ${het} lần` : lyDoSK(c, e) || 'lúc này chưa nơi nào trên bản đồ đủ điều kiện để nó xuất hiện');
    const g = kq.noi[0]; kq.ra = g && !e.tien_ich && !ngoai ? tyLeRa(c, e, g.slot) : null; kq.het = het;
    kq.cau = `Sự kiện ${tenE} ${e.tien_ich ? 'mở sẵn' : 'tự xuất hiện'} ở ${vungSK(e) || 'nhiều nơi'}${cgSK(e) ? `, dành cho ${cgSK(e)}` : ''}${het ? `, mỗi kiếp ${het === 1 ? 'một' : het} lần` : ''}.`; return kq;
  }
  kq.tu = false; if (sau > 3) { kq.cau = `Sự kiện ${tenE} do truyện khác dẫn tới, không tự gặp ngoài đường.`; return kq; }
  const b = X.buoc.get(e.id)?.[0], cha = b ? (X.mo.get(b.c.id) ?? []) : X.cha.get(e.id) ?? [], thu = [...new Set(cha)].filter(x => x !== e).sort((x, y) => ((y.weight ?? 1) > 0) - ((x.weight ?? 1) > 0)).slice(0, 3).map(x => duongToi(c, x, sau + 1)).sort((x, y) => x.thieu.length - y.thieu.length || y.noi.length - x.noi.length)[0];
  kq.mo = thu; kq.truyen = b ? chuTen(b.c.ten) : '';
  if (b) kq.cau = `Sự kiện ${tenE} không tự gặp ngoài đường. Nó là một chặng của chuyện "${kq.truyen}"${thu ? `, chuyện này mở đầu bằng sự kiện "${chuTen(thu.e.ten)}"${cgSK(thu.e) ? ` dành cho ${cgSK(thu.e)}` : ''}` : ''}.`;
  else if (thu) kq.cau = `Sự kiện ${tenE} không tự gặp ngoài đường, nó nối tiếp sự kiện "${chuTen(thu.e.ten)}"${cgSK(thu.e) ? ` dành cho ${cgSK(thu.e)}` : ''}.`;
  else kq.cau = `Sự kiện ${tenE} ${e.bien_co ? 'chỉ xảy ra khi thời cuộc trong kiếp có biến' : 'không tự gặp ngoài đường, phải có chuyện khác dẫn tới'}.`;
  if (thu) { kq.noi = thu.noi; kq.thieu.push(...thu.thieu); kq.ra = thu.ra; kq.cg ??= thu.cg; }
  return kq;
}
const lyDoSK = (c, e) => { const t = khongId(im(() => L('kernel/conditions').describeCondition(e.requires, { ...c.ctx, enc: undefined }), '')); return /nơi này|thế lực này|ở đây|tông này|nước này|thời cơ|không còn khả thi|không thỏa/.test(t) ? '' : t; };
const cauChon = o => `Chọn "${o.ten}": ${o.cau}.${o.thieu ? ` Ngươi chưa chọn được, còn thiếu: ${o.thieu}.` : ''}`;
const noiHai = (c, i) => im(() => { const w = c.ctx.world, g = i.canh_gioi ?? 0, r = []; for (const s of w.slots) { if (s.an) continue; const x = w.info(s.id); if (!x?.diaHinh?.some(d => i.dia_hinh.includes(d)) || x.diaDanh?.loai === 'tong_mon') continue; const b = Math.floor(x.capNen ?? 0); if (b < g || b > g + 1) continue; r.push([w.distance(c.run.viTri, s.id), s.id]); }
  r.sort((a, b) => a[0] - b[0]); return r.slice(0, 12).map(x => noiDi(c, x[1])).sort((a, b) => !!a.chan - !!b.chan || a.nam - b.nam)[0] ?? null; }, null);
// Nơi gần nhất mà lệnh "Truy tìm" của game chọn được đúng con này
const noiSan = (c, en) => im(() => { const H = L('world/hunt')?.huntTargets, w = c.ctx.world; if (!H) return null; const r = [];
  for (const s of w.slots) { if (s.an) continue; const x = w.info(s.id), b = x.capNen ?? 0; if (b < en.canh_gioi - 1 || b > en.canh_gioi + 1.5) continue; if (!(en.toc && x.tocYeu === en.toc) && !x.diaHinh?.some(d => en.dia_hinh?.includes(d))) continue; r.push([w.distance(c.run.viTri, s.id) * (en.toc && x.tocYeu === en.toc ? .6 : 1) * (goi('world/suong', 'slotDaMo', c.ctx, s.id) === false ? 4 : 1), s.id, [Math.floor(b), x.diaHinh, x.tocYeu, x.quocGia].join('|')]); }
  r.sort((a, b) => a[0] - b[0]); const het = performance.now() + 400, bo = new Set();
  for (const [, id, kieu] of r) { if (performance.now() > het) break; if (bo.has(kieu)) continue; bo.add(kieu); const t = im(() => H({ ...c.ctx, noi: undefined, enc: undefined, run: { ...c.run, viTri: id, active: undefined } }).find(z => z.id === en.id)); if (t) { const n = noiDi(c, id); if (!n.chan) return { n, thang: t.months }; } } return null; }, null);
// --- Gom mọi cách lấy một món. diem nhỏ là nên làm trước. ---
// Món có tiệm bán là hàng thường: mọi thứ về nó miễn phí. Chỉ món không tiệm nào bán mới cần vé.
const banTiem = (c, i) => { const tiem = goi('world/lookup', 'shopLine', c.ctx, i.id), chung = goi('world/lookup', 'generalShops', c.ctx, i); return { tiem, chung, co: !!(tiem?.text || tiem?.place || chung?.shops?.length) }; };
function cachLay(c, id) {
  const i = TT.content.items.get(id), X = lapLo(), nv = c.nv, r = [], gia = i.gia ?? 0, tien = nv.linhThach ?? 0, P = x => noiDi(c, x.slot, x.name), { tiem, chung, co } = banTiem(c, i), ve = co || duVe(c), hl = heLo() && ve, chiHL = heLo() ? '' : ' Bật "Hé lộ nơi chính xác" ở tab Khác nếu muốn biết đúng chỗ.';
  const toi = (n, viec) => n ? hl ? [`Đi tới ${cauNoi(n)}. ${canhBao(c, n)}`.trim(), viec] : [viec + chiHL] : [viec];
  // mua ở tiệm
  const dat = gia > tien ? [`chưa đủ tiền, cần thêm khoảng ${so(gia - tien, 0)} linh thạch (giá gốc ${so(gia)}, ngươi có ${so(tien, 0)})`] : [];
  c.anTL = !ve;
  const tl = p => c.anTL ? 'có thể' : tyLe(p);
  if (tiem?.place) { const n = P(tiem.place); r.push({ k: 'mua', ten: 'Mua ở tiệm', diem: 10 + (dat.length ? 40 : 0) + n.nam, thieu: dat, noi: [n], cau: `Mua: ${hl ? tiem.text : 'năm nay có tiệm đang bày bán.'} Giá gốc ${so(gia)} linh thạch, giá thật chênh đôi chút.`, b: toi(n, `Vào tiệm mua, giá gốc ${so(gia)} linh thạch, giá thật chênh đôi chút. Hàng đổi theo năm, nên đi sớm.`), kem: 'tốn linh thạch' }); }
  else if (tiem?.text || chung?.shops?.length) r.push({ k: 'mua', ten: 'Mua ở tiệm', diem: 38 + (dat.length ? 25 : 0), thieu: dat, noi: [], cau: `Mua: ${chung?.shops?.length ? `${lietKe(chung.shops.slice(0, 3), 'hoặc')} thỉnh thoảng có bán` : tiem.text.replace(/\.$/, '')}, giá gốc ${so(gia)} linh thạch. Hiện chưa thấy nơi nào gần đây đang bày.`, b: [`Mỗi khi qua thành lớn hay phường thị, ghé ${lietKe((chung?.shops ?? ['các tiệm']).slice(0, 3), 'hoặc')} xem hàng. Hàng đổi theo năm.`, `Để sẵn chừng ${so(gia * 1.3, 0)} linh thạch.`], kem: 'phải chờ tiệm bày đúng món' });
  else if (chung?.auctions?.length) r.push({ k: 'dau_gia', ten: 'Đấu giá', diem: 58 + (dat.length ? 20 : 0), thieu: dat, noi: [], cau: `Đấu giá: thỉnh thoảng có người đem bán ở ${lietKe(chung.auctions.slice(0, 2), 'hoặc')}, giá gốc ${so(gia)} linh thạch và thường bị đẩy lên cao.`, b: [`Theo dõi ${lietKe(chung.auctions.slice(0, 2), 'hoặc')}, để sẵn nhiều hơn ${so(gia)} linh thạch.`], kem: 'không biết khi nào có và dễ bị đẩy giá' });
  // tự chế
  for (const d of [...TT.content.donPhuong.values()].filter(x => x.ra === id || x.ra_cuc === id).slice(0, 1)) {
    const biet = nv.donPhuong?.includes(d.id), t = congThucTom(c, d.nghe, d), ng = tenNghe(d.nghe), co = nv.nghe?.[d.nghe], tran = goi('progress/craft_base', 'gradeCapOf', co?.bac ?? 0, nv.canhGioi) ?? 2, thieu = [], het = t.chu.filter(x => x.co < x.so);
    if (!biet) thieu.push(`chưa học bí phương "${d.ten}"`); if (!co && !biet) thieu.push(`chưa vào nghề ${ng}`); if ((t.pham ?? 1) > tran + 1) thieu.push(`tay nghề mới làm tốt tới ${tenPham(tran)}`); if (het.length) thieu.push(`thiếu ${lietKe(het.map(x => `${so(x.so - x.co, 0)} ${x.ten}`))}`);
    const lieu = [...t.chu.map(x => `${x.so} ${x.ten} (có ${so(x.co, 0)})`), ...t.phu, t.tien ? `${so(t.tien)} linh thạch` : ''].filter(Boolean), dpI = [...TT.content.items.values()].find(x => x.day === d.id), hoc = !biet ? (dpI ? `Tìm "${dpI.ten}" để học trước (gõ tên đó để hỏi cách tìm), hoặc xin học ở nơi dạy nghề ${ng}.` : `Học bí phương "${d.ten}" ở nơi dạy nghề ${ng} trước.`) : '';
    r.push({ k: 'che', ten: 'Tự chế', diem: (biet ? 6 : 46) + het.length * 8 + (co || biet ? 0 : 14) + Math.max(0, (t.pham ?? 1) - tran - 1) * 25, thieu, noi: [], cau: `Tự chế bằng nghề ${ng}: cần ${lietKe(lieu)}${t.hong !== undefined && biet ? `, tỉ lệ hỏng ${tyLe(t.hong)} ở chỗ ngươi đang đứng` : ''}.${d.ra_cuc === id && d.ra !== id ? ` Đây là bản cực phẩm, chỉ ra khi mẻ ${ten(d.ra)} thật tốt.` : ''}`, b: [hoc, `Gom đủ nguyên liệu: ${lietKe(lieu)}.`, `Tới chỗ luyện tốt, mở nghề ${ng}, chọn ${i.ten} và dùng lửa nhỏ cho ít hỏng${t.hong !== undefined && biet ? ` (lúc này hỏng ${tyLe(t.hong)})` : ''}.`].filter(Boolean), kem: 'cần đủ nghề, bí phương và nguyên liệu' });
  }
  // hái, đào theo địa hình
  if (i.dia_hinh?.length) { const icg = i.canh_gioi ?? 0, n = noiHai(c, i), cao = icg > nv.canhGioi ? [`món này chỉ mọc ở nơi linh áp bậc ${tenCG(icg)}, cao hơn ngươi ${icg - nv.canhGioi} cảnh giới`] : [], viec = i.loai === 'linh_duoc' ? 'chọn việc "Hái thuốc dại"' : 'tìm mạch quặng hoặc việc đào khoáng'; r.push({ k: 'hai', ten: 'Tự hái, tự đào', diem: 18 + (n?.nam ?? 5) + (cao.length ? 45 : 0), thieu: cao, noi: n ? [n] : [], cau: `Tự kiếm ngoài hoang: mọc ở ${tenDiaHinh(i.dia_hinh)}${n && hl ? `, gần nhất là ${cauNoi(n)}` : ''}.`, b: toi(n, `Ở ${tenDiaHinh(i.dia_hinh)}, ${viec}. Mỗi lần ra cây khác nhau, không phải lần nào cũng đúng món này.`), kem: 'mỗi lần hái ra món khác nhau, phải thử nhiều lần' }); }
  // câu cá
  if ((i.tag ?? []).some(t => /^ca_/.test(t))) r.push({ k: 'cau', ten: 'Câu cá', diem: 20, thieu: [], noi: [], cau: 'Câu cá ở đầm, sông, bến hợp cảnh giới của con cá này.', b: ['Tới đầm hoang hoặc bến có việc "Câu cá", ngồi câu tới khi trúng đúng loài.'], kem: 'cá cắn câu là do may' });
  // săn kẻ địch mang món này
  const san = []; for (const en of TT.content.enemies.values()) for (const f of en.roi ?? []) { const k = f.add_item ? 'add_item' : f.roi_quy ? 'roi_quy' : null; if (!k || gon(f[k]) !== id) continue; const d = xetDK(c, f.if), p = d.p * (k === 'roi_quy' ? goi('kernel/effects', 'rareDropChance', { ...c.ctx, dropRank: en.muc ?? 'thuong' }, i, f.uu_tien ?? 1) ?? .1 : 1); san.push({ en, p, thieu: d.thieu }); }
  for (const [m, t] of [[TT.content.tocYeu, 'toc'], [TT.content.enemyFamilies, 'ho']]) im(() => { for (const h of m.values()) for (const f of h.roi ?? []) if (f.id === id) { const cgs = f.canh_gioi ?? [0, 99], con = [...TT.content.enemies.values()].filter(en => (t === 'toc' ? 'toc.' + en.toc === h.id : en.ho_quai === h.id) && en.canh_gioi >= cgs[0] && en.canh_gioi <= cgs[1] && en.muc !== 'boss'); for (const en of con.slice(0, 12)) if (!san.some(s => s.en === en)) san.push({ en, p: f.ti_le ?? .2, thieu: '' }); } });
  san.sort((a, b) => Math.max(0, a.en.canh_gioi - nv.canhGioi) - Math.max(0, b.en.canh_gioi - nv.canhGioi) || !!a.thieu - !!b.thieu || b.p - a.p);
  const duocSan = san.filter(s => (s.en.toc || s.en.dia_hinh?.length) && s.en.loai !== 'tu_si'), s0 = duocSan[0];
  if (s0) {
    const h = goi('world/lookup', 'enemyHabitat', c.ctx, s0.en.id), tt = noiSan(c, s0.en), n = tt?.n ?? (h?.place ? P(h.place) : null), hon = s0.en.canh_gioi - nv.canhGioi, khac = duocSan.slice(1).filter(s => s.en.ten !== s0.en.ten && s.en.canh_gioi <= nv.canhGioi + 1).slice(0, 2).map(s => s.en.ten), o = String(h?.text ?? '').replace(/^.*? sống ở /, '').replace(/\.? Gần nhất:.*$/, '').replace(/\.$/, '').replace(/ \/ /g, ', ');
    const trum = s0.en.muc === 'boss', moiCon = s0.p >= .995 ? 'chắc chắn rơi' : c.anTL ? 'có thể rơi' : `${tyLe(s0.p)} rơi`; const thieu = [hon > 0 ? `${s0.en.ten} ở ${tenCG(s0.en.canh_gioi)}, hơn ngươi ${hon} cảnh giới` : '', s0.thieu].filter(Boolean);
    r.push({ k: 'san', ten: 'Săn yêu thú', diem: 20 + Math.min(30, 3 / Math.max(.02, s0.p)) + (hon > 0 ? 25 * hon : 0) + (n?.nam ?? 4) + (s0.thieu ? 40 : 0), thieu, noi: n ? [n] : [], cau: `Săn ${s0.en.ten} (${tenCG(s0.en.canh_gioi)})${o ? ` ở ${o}` : ''}${n && hl ? `, gần nhất là ${cauNoi(n)}` : ''}. Mỗi con ${moiCon} món này${khac.length ? `; ${lietKe(khac)} cũng mang nó` : ''}.`, b: [...toi(n, `${!hl && o ? `Tới ${o}. ` : ''}${tt ? `Ở đó bấm "Truy tìm" rồi chọn ${s0.en.ten}, mỗi lần mất chừng ${so(tt.thang, 0)} tháng. Mỗi nơi săn được vài lần là cạn, khi đó đổi chỗ` : `Chọn việc "Săn yêu" hoặc đánh các trận gặp ở đó, tìm ${s0.en.ten}`}${khac.length ? ` (${lietKe(khac)} cũng mang món này)` : ''}.`), `Mỗi con ${moiCon}${s0.p < .9 && trum ? '. Đây là trùm, hiếm khi gặp lại, đừng trông vào một mình cách này' : s0.p < .9 && !c.anTL ? `, trung bình cần đánh chừng ${Math.ceil(1 / s0.p)} con` : ''}. Xem tỉ lệ thắng trên màn trước khi đánh.`], kem: s0.p < .5 ? c.anTL ? 'đánh thắng cũng chưa chắc rơi' : `mỗi con chỉ ${tyLe(s0.p)} rơi` : 'phải đánh thắng', anTL: c.anTL && s0.p < .995 });
  }
  // đổi trong tông
  const tong = goi('world/lookup', 'sectLine', c.ctx, i); if (tong?.text) { const n = tong.place ? P(tong.place) : null, trong = c.run.tongMon && n && c.run.tongMon.slot === n.slot; r.push({ k: 'tong', ten: 'Đổi cống hiến', diem: trong ? 14 : 52, thieu: trong ? [] : ['phải là đệ tử của tông có món này'], noi: n ? [n] : [], cau: `Đổi trong tông môn: ${tong.text.replace(/ Gần nhất:.*$/, '').replace(/^Tông môn/, 'tông môn')}${n && hl ? ` Tông gần nhất là ${cauNoi(n)}.` : ''}`, b: ['Về tông, vào nơi đổi cống hiến, xem kho có món này không.', 'Thiếu cống hiến thì nhận việc trong tông.'], kem: 'phải ở đúng tông và tốn cống hiến' }); }
  // sự kiện cho món này, và sự kiện có mặt kẻ mang món này
  const nhom = new Map(), nap = (e, x) => (nhom.get(e) ?? nhom.set(e, []).get(e)).push({ ...x, id });
  for (const x of X.mon.get(id) ?? []) if (!(x.e.tien_ich && x.kieu === 'mua' && r.some(y => y.k === 'mua'))) nap(x.e, x);
  const xaLa = san.filter(s => !duocSan.includes(s)); for (const s of xaLa.slice(0, 4)) for (const e of new Set(X.dich.get(s.en.id) ?? [])) if (!nhom.has(e)) nhom.set(e, [{ e, id, rot: s, ch: null }]);
  const cg = nv.canhGioi, xa = e => (e.tags?.canh_gioi ? Math.max(0, e.tags.canh_gioi[0] - cg, cg - e.tags.canh_gioi[1]) : 0) + ((e.weight ?? 1) > 0 ? 0 : 1.5), het = performance.now() + 700, sk = [];
  for (const [e, ds] of [...nhom].sort((a, b) => xa(a[0]) - xa(b[0])).slice(0, 9)) { if (performance.now() > het && sk.length) break; sk.push({ e, ds, d: duongToi(c, e) }); }
  const daCo = new Map(); for (const { e, ds, d } of sk) {
    const kc = ds[0].rot ? (d.truyen ?? '') + '|' + ds[0].rot.en.id : ''; if (kc && daCo.has(kc)) { const o = daCo.get(kc); if (!o.them) o.them = []; o.them.push(chuTen(e.ten)); continue; }
    const n = d.noi[0], rot = ds[0].rot, o = rot ? [] : ds.map(x => xetChon(c, x, n)).sort((a, b) => !!a.thieu - !!b.thieu || b.p * (b.hon > 0 ? .3 ** b.hon : b.thang ? .85 : 1) - a.p * (a.hon > 0 ? .3 ** a.hon : a.thang ? .85 : 1)).filter((x, j, a) => a.findIndex(y => y.ten === x.ten) === j);
    const thieu = [...d.thieu]; if (rot && rot.en.canh_gioi > cg && !thieu.length) thieu.push(`${rot.en.ten} ở ${tenCG(rot.en.canh_gioi)}, hơn ngươi ${rot.en.canh_gioi - cg} cảnh giới`); if (rot?.thieu) thieu.push(rot.thieu); if (o.length && o.every(x => x.thieu)) thieu.push(o[0].thieu); if (n?.chan) thieu.push(n.chan.replace(/\.$/, ''));
    const p = rot ? rot.p : o[0]?.p ?? .1, hiem = d.ra && d.ra.p < .03, gapVi = rot ? `Trong đó có ${rot.en.ten} (${tenCG(rot.en.canh_gioi)}), đánh thắng thì ${c.anTL ? 'có thể' : 'chỉ ' + tyLe(rot.p)} rơi món này.` : `${o[0]?.truyen ? 'Đi tiếp trong sự kiện rồi c' : 'C'}họn "${o[0]?.ten}": ${o[0]?.cau}.`;
    const vung = hl && n ? (d.noi.length > 1 ? `Kiếp này có ${d.noi.length} nơi hợp lệ, gần nhất là ${lietKe(d.noi.slice(0, 4).map(x => `${x.ten} (${namDi(x.nam).replace('khoảng ', '')})`))}${n.nuoc && d.noi.every(x => x.nuoc === n.nuoc) ? `, đều ở ${n.nuoc}` : ''}.` : `Kiếp này chỉ có một nơi hợp lệ: ${cauNoi(n)}.`) : '';
    const doi = d.ra ? d.ra.p < .03 ? `Đi lại hoặc ở lại quanh vùng đó, và thật kiên nhẫn: mỗi lần nơi đó ra sự kiện mới ${c.anTL ? 'hiếm khi' : 'chỉ ' + tyLe(d.ra.p)} trúng "${chuTen(e.ten)}". Trong lúc chờ cứ bế quan, luyện chế, rồi nhìn bản đồ.` : `Ở lại hoặc quay lại đó: mỗi lần nơi đó ra sự kiện mới, ${tl(d.ra.p)} trúng "${chuTen(e.ten)}".` : '';
    const mo = !d.tu && d.mo ? `Chờ gặp sự kiện mở đầu "${chuTen(d.mo.e.ten)}"${vungSK(d.mo.e) ? ` ở ${vungSK(d.mo.e)}` : ''}, nhận lời rồi theo chuyện tới sự kiện "${chuTen(e.ten)}".` : '';
    const de = o.length && hl && d.noi.length > 1 ? d.noi.slice(1, 7).map(x => ({ x, v: ds.filter(y => y.ch?.check && y.nhanh === 'success').map(y => xetChon(c, y, x)).sort((a, b) => b.p - a.p)[0] })).filter(y => y.v) : [], coKT = o.find(x => x.t !== null), deN = coKT && de.filter(y => y.v.p >= coKT.p + .08).sort((a, b) => b.v.p - a.v.p || a.x.nam - b.x.nam)[0];
    const muc = { k: d.bc ? 'bi_canh' : 'su_kien', ten: `Sự kiện "${chuTen(e.ten)}"`, sk: e.id, diem: (e.tien_ich ? 16 : d.tu ? 30 : d.bc ? 48 : 62) + (n?.nam ?? 6) + (thieu.length ? 40 : 0) + Math.min(22, .8 / Math.max(.03, p)) + (hiem ? 8 : 0) + (rot ? 12 : 0), thieu, noi: hl ? d.noi.slice(0, 4) : [], anNoi: !ve && heLo() && d.noi.length > 0, anTL: c.anTL && (rot ? rot.p < .995 : o.slice(0, 3).some(x => x.t !== null || x.p < .995)), chon: o, ra: d.ra?.p, cau: `${d.cau} ${gapVi}`,
      b: [...(d.bc ? d.b : d.tu ? n ? [hl ? `Đi tới vùng có sự kiện "${chuTen(e.ten)}" (${vungSK(e) || 'nhiều nơi'}). ${vung} ${canhBao(c, n)}`.trim() : `Đi tới ${vungSK(e) || 'nơi hợp lệ'}. Sự kiện "${chuTen(e.ten)}" ${e.tags?.vung_kiep ? 'mỗi kiếp chỉ có ở một vài nước' : 'có ở nhiều nơi như vậy'}.${chiHL}`, doi, e.tien_ich ? `Vào "${chuTen(e.ten)}".` : `Khi sự kiện "${chuTen(e.ten)}" hiện trên bản đồ thì bấm vào.${d.het === 1 ? ' Mỗi kiếp chỉ gặp một lần, nên lành thương và hồi đủ sức rồi hãy vào.' : ''}`] : [d.cau] : [d.cau, mo, hl && n && d.mo ? vung.replace('nơi hợp lệ', 'nơi có thể mở đầu') : '']), ...(rot ? [`Đánh thắng ${rot.en.ten}: ${tl(rot.p)} rơi món này.`] : o.slice(0, 3).map((x, j) => j ? 'Nếu không, c' + cauChon(x).slice(1) : cauChon(x))), deN ? `Tỉ lệ trên tính ở ${n.ten}. Không muốn đánh thì chờ ở ${deN.x.ten} (${namDi(deN.x.nam)}) sẽ dễ hơn, vì linh áp ở đó thấp: "${deN.v.ten}" ${tyLe(deN.v.p)} thành.` : ''].filter(Boolean),
      kem: rot ? c.anTL ? 'đánh thắng cũng chưa chắc rơi' : `đánh thắng cũng chỉ ${tyLe(rot.p)} rơi` : hiem ? 'rất lâu mới gặp' : d.tu ? 'phải chờ sự kiện xuất hiện' : 'phải theo đúng chuyện mới gặp' }; r.push(muc); if (kc) daCo.set(kc, muc);
  }
  for (const [kc, m] of daCo) if (m.them && kc[0] === '|') { const th = m.them.slice(0, 3).map(x => `"${x}"`); m.cau += ` Kẻ này còn có mặt ở ${lietKe(th)}${m.them.length > 3 ? ' và vài sự kiện khác' : ''}.`; } else if (m.them) { const t = `${m.ten.replace('Sự kiện ', '')} và ${lietKe(m.them.map(x => `"${x}"`))}`; m.cau = m.cau.replace(/^Sự kiện "[^"]*"/, `Sự kiện ${t}`).replace('Nó là một chặng', 'Đó là các chặng').replace('Trong đó có', 'Ở cả các chặng này đều gặp'); }
  // món do mod Vạn Giới Cảnh phát qua bảng riêng, và bộ phận khôi lỗi
  const bang = coMod(MOD_VG) && id.startsWith('item.' + MOD_VG + '_') && (/hu_khong_gioi$/.test(id) ? ['vg_nhan', 'nhẫn Hư Không Giới'] : /_tl_|thong_mach_dan$/.test(id) ? ['vg_tu_linh', 'Tụ Linh Các'] : /_lt_phu$/.test(id) ? ['vg_thien_kiep', 'Lộ Trình', 'Ngự Kiếp Phù không mua được. Có từ: thưởng việc Hộ Kiếp Trận ở Luyện Khí, Kết Đan, Nguyên Anh, việc Quyết đấu trong bảng Lộ Trình, việc phụ "Danh chấn tứ phương" và "Kết giao", thắng Sinh tử trạng, và 3 lá sau mỗi Đại Kiếp.'] : /_lt_(bao|kinh)\d_/.test(id) ? ['vg_dai_kiep', 'Lộ Trình', 'Bảo vật độc nhất chỉ có khi vượt qua Đại Kiếp của nó. Lỡ mất thì vào Mod, Lộ Trình, tab Đại kiếp, bấm "Nhận" để lấy lại.'] : null), bai = bang && KT.find(e => e.id === bang[0]);
  if (bai) r.push({ k: 'mod', ten: `Lấy trong bảng ${bang[1]} của mod Vạn Giới Cảnh`, diem: 8, thieu: [], noi: [], cau: bang[2] ?? dien(typeof bai.kl === 'function' ? im(() => bai.kl(c), '') : bai.kl, c), b: [bang[2] ?? dien(typeof bai.kl === 'string' ? bai.kl : '', c), ...(bang[2] ? [] : bai.b.map(x => dien(x, c)))].filter(Boolean), kem: 'phải có mod' });
  if (i.part?.line) { const g = [...TT.content.items.values()].find(x => x.puppet_relic && (i.part.line === x.puppet_relic || i.part.line.startsWith(x.puppet_relic + '#'))); r.push({ k: 'khoi_loi', ten: 'Tự luyện ở phần khôi lỗi', diem: 50, thieu: g && !(nv.tuiDo?.[g.id] > 0) ? [`chưa có ${g.ten} để phục chế`] : [], noi: [], cau: `Bộ phận khôi lỗi không rơi sẵn mà do ngươi luyện${g ? `, sau khi phục chế ${g.ten}` : ''}.`, b: [g ? `Tìm ${g.ten} trước (gõ tên đó để hỏi cách tìm).` : '', 'Lắp một tâm pháp của phái khôi lỗi cho nó chạy trên kinh mạch.', `Mở màn Ngự linh, phần khôi lỗi, ${g ? `phục chế ${g.ten} rồi ` : ''}luyện bộ phận này.`].filter(Boolean), kem: 'cần tàn khôi và tâm pháp khôi lỗi' }); }
  // thưởng ngẫu nhiên trong nhiều sự kiện
  const nn = X.boc.filter(({ s }) => (!s.loai || [].concat(s.loai).includes(i.loai)) && (!s.tag || s.tag.some(t => i.tag?.includes(t))) && (!s.he || s.he.some(h => i.he?.includes(h))) && !(i.tag ?? []).some(t => ['chi_khai_bao', 'noi_bo'].includes(t)) && (s.loai || s.tag)).length;
  const bacBoc = i.canh_gioi ?? goi('character/pham', 'itemRealmOf', i) ?? 0;
  if (nn >= 5) r.push({ k: 'boc', ten: 'Thưởng ngẫu nhiên', diem: 75 + (bacBoc > cg ? 60 : 0), thieu: bacBoc > cg ? [`món này bậc ${tenCG(bacBoc)}, chỉ có trong sự kiện ở bậc đó`] : [], noi: [], cau: `Phần thưởng ngẫu nhiên: nhiều sự kiện cho một món bất kỳ cùng loại và hợp cảnh giới, nên có thể tình cờ trúng ${i.ten}. Không nhắm trước được.`, b: ['Cứ đi sự kiện hợp cảnh giới, món này có thể tới tình cờ.'], kem: 'hoàn toàn do may' });
  if (!ve && heLo()) for (const x of r) if (x.noi.length) x.anNoi = true;
  return r.sort((a, b) => a.diem - b.diem);
}
// --- Món này là gì, hợp với ngươi không ---
const dungViec = i => (i.dung ?? []).flatMap(d => [d.heal && `chữa ${so(d.heal)} bậc thương thế`, d.tho_nguyen && `thêm ${so(d.tho_nguyen)} năm thọ`, d.tu_vi && `thêm ${so(d.tu_vi)} tu vi`, typeof d.tam_ma === 'number' && `${d.tam_ma < 0 ? 'giảm' : 'tăng'} ${so(Math.abs(d.tam_ma))} tâm ma`, d.pha_binh_canh && `đẩy ${pt(d.pha_binh_canh.phan ?? 0)} thanh bình cảnh`, ...Object.entries(d.stat ?? {}).map(([k, v]) => `thêm ${so(v)} ${tenCS(k)}`)]).filter(Boolean);
const congDung = i => [...dungViec(i), i.tran?.khi_huyet && `hồi ${pt(i.tran.khi_huyet)} khí huyết trong trận`, i.tran?.linh_luc && `hồi ${so(i.tran.linh_luc)} linh lực trong trận`, i.dot_pha?.ti_le && `thêm ${pt(i.dot_pha.ti_le)} tỉ lệ đột phá${i.dot_pha.canh_gioi ? ` lên ${tenCG(i.dot_pha.canh_gioi)}` : ''}`, i.tu_luyen?.toc_do && `tu luyện nhanh thêm ${pt(i.tu_luyen.toc_do)} trong ${so(i.tu_luyen.nam)} năm`].filter(Boolean);
const LOAI_CAU = { di_hoa: 'dị hỏa', dan_duoc: 'đan dược', linh_duoc: 'linh dược', yeu_tai: 'yêu tài (nguyên liệu lấy từ yêu thú)', nguyen_lieu: 'nguyên liệu', phu_luc: 'phù, dùng trong trận rồi mất', tran_ban: 'trận bàn', tru_vat: 'đồ trữ vật', phuong_tien: 'phương tiện đi đường', dung_cu: 'dụng cụ nghề', don_phuong: 'bí phương, dạy cách chế một món', trung_thu: 'trứng linh thú', dac_san: 'đặc sản để buôn', lenh_bai: 'lệnh bài', tran_van: 'trận văn gắn cho khôi lỗi', puppet_part: 'bộ phận khôi lỗi', khac: 'vật linh tinh' };
function monLaGi(c, i) {
  const nv = c.nv, r = [], he = i.he ?? [], ct = nv.linhCan?.he ?? [], cg = i.canh_gioi, n = nv.tuiDo?.[i.id];
  const loai = i.loai === 'cong_phap' ? (i.chieu ? 'đấu pháp (công pháp có chiêu để đánh)' : i.linh_luc ? 'tâm pháp (công pháp cho linh lực, giúp tu luyện)' : 'công pháp') : i.loai === 'phap_khi' ? (i.chieu ? 'pháp khí có chiêu để đánh' : 'pháp khí hỗ trợ') : LOAI_CAU[i.loai] ?? (L('kernel/labels')?.TEN_LOAI_ITEM?.[i.loai] ?? 'món đồ').toLowerCase();
  r.push(`${i.ten} là ${loai}${he.length ? `, hệ ${lietKe(he.map(tenHe))}` : ''}, ${tenPham(i.pham_cap)}${coMod(MOD_VG) && i.id.includes(MOD_VG) ? ', do mod Vạn Giới Cảnh thêm vào' : ''}.${n ? ` Trong túi ngươi đang có ${so(n, 0)}.` : ''}`);
  const dcCG = cg === undefined || cg <= nv.canhGioi; if (cg !== undefined && !['yeu_tai', 'nguyen_lieu', 'linh_duoc', 'dan_duoc'].includes(i.loai)) r.push(!cg ? 'Cảnh giới nào cũng dùng được.' : dcCG ? `Cần ${tenCG(cg)}, ngươi dùng được ngay.` : `Cần ${tenCG(cg)}, ngươi mới ở ${tenCG(nv.canhGioi, nv.tieuCanhGioi)} nên chưa dùng được.`);
  if (i.loai === 'di_hoa') {
    const F = x => goi('character/fire', 'fireFitOf', nv, goi('character/fire', 'fireItemElements', x) ?? x.he ?? ['hoa']), f = F(i), dang = nv.fire?.id ? TT.content.items.get(nv.fire.id) : trangBi(c, 'di_hoa'), g = dang && F(dang), all = [...TT.content.items.values()].filter(x => x.loai === 'di_hoa').map(x => ({ x, f: F(x)?.factor ?? 0 })).sort((a, b) => b.f - a.f), nhat = f && all.length && f.factor >= all[0].f, cung = all.filter(a => f && a.f === f.factor && a.x.id !== i.id).map(a => a.x.ten);
    if (f) { const tc = im(() => TT.content.theChat.get(nv.theChat)), hop = { match: `${he.some(h => ct.includes(h)) ? 'cùng hệ' : 'hợp trọn'} với linh căn ${lietKe(ct.map(tenHe))} của ngươi`, half: 'gần hệ với linh căn của ngươi, không trọn', other: 'không liên quan tới linh căn của ngươi', clash: 'khắc với linh căn của ngươi' }[f.fit] ?? ''; r.push(`${{ match: 'Rất hợp với ngươi', half: 'Hợp vừa phải', other: 'Không hợp lắm', clash: 'Không nên dùng' }[f.fit] ?? 'Độ hợp'}: lửa này ${hop}, nên sức tăng của lửa được nhân ${so(f.factor)}${f.fit === 'match' && tc?.ten && f.factor > (hang('fire.FIRE_FIT_FACTOR')?.match ?? 9) ? `, đã tính phần thưởng của thể chất ${tc.ten}` : ''}.${nhat ? ` ${cung.length ? `Cùng với ${lietKe(cung)}, đây là ngọn hợp ngươi nhất` : 'Đây là ngọn hợp ngươi nhất'} trong ${all.length} ngọn lửa của game.` : ''}`); }
    if (dang && dang.id !== i.id && g) r.push(`Ngươi đang dùng ${dang.ten} hệ ${lietKe((dang.he ?? []).map(tenHe))}, sức tăng chỉ nhân ${so(g.factor)} và chỉ giúp chiêu hệ đó. ${f.factor > g.factor ? `Đổi sang ${i.ten} thì chiêu hệ ${lietKe(he.map(tenHe))} mạnh hơn` : `${i.ten} không hợp ngươi hơn ngọn đang dùng`}${(i.di_hoa ?? 0) !== (dang.di_hoa ?? 0) ? `; khi luyện chế thì lửa này ${i.di_hoa > dang.di_hoa ? 'tốt hơn' : 'kém hơn'} (${so(i.di_hoa)} so với ${so(dang.di_hoa)})` : ''}.`);
  } else if (i.loai === 'cong_phap' || i.loai === 'phap_khi') {
    if (he.length && ct.length && !heVo(i)) r.push(he.some(h => ct.includes(h)) ? `Hợp với ngươi vì cùng hệ linh căn ${lietKe(ct.map(tenHe))}.` : `Khác hệ linh căn ${lietKe(ct.map(tenHe))} của ngươi, nên không phát huy bằng món cùng hệ.`);
    if (laTa(i)) r.push(nv.path && nv.path !== 'chinh' ? 'Đây là đồ tà đạo, đúng đường ngươi đang theo.' : 'Đây là đồ tà đạo: ngươi theo chính đạo mà dùng thì dễ bị lộ và tăng tâm ma.');
    const cot = Object.entries(TIEU).filter(([k]) => !['pham', 'gia', 're', 'uy', 'di_lai', 'tru_vat'].includes(k)).map(([, t]) => [t.ten.toLowerCase(), im(() => t.tinh(i, nv.canhGioi, 0), 0), t]).filter(x => x[1] > 0).slice(0, 4).map(([t, v, T]) => `${t} ${T.viet(v, i)}`); if (cot.length) r.push(`Khi lắp vào kinh mạch, nó cho ${lietKe(cot)}.`);
    if (i.chieu) { const cgs = Math.max(nv.canhGioi, cg ?? 0), v = uyLuc(i, cgs, nv.tieuCanhGioi), tren = (c.kinhMach()?.manh ?? []).map(m => m?.item).filter(x => x?.chieu && x.id !== i.id).map(x => ({ x, v: uyLuc(x, cgs, nv.tieuCanhGioi) })).sort((a, b) => b.v - a.v)[0]; r.push(`Chiêu ${i.chieu.ten}: sức chiêu ${so(v * 100, 0)}%, tốn ${so(i.chieu.phi)} linh lực, hồi ${so(i.chieu.hoi)} lượt.${tren ? ` Chiêu mạnh nhất ngươi đang lắp là ${tren.x.ten} (${so(tren.v * 100, 0)}%), nên món này ${v > tren.v * 1.02 ? `mạnh hơn ${tyLe(v / tren.v - 1).replace('khoảng ', 'chừng ')}` : v < tren.v * .98 ? 'yếu hơn' : 'ngang bằng'}.` : ''}`); }
  } else if (i.loai === 'phuong_tien') { const t = tocDi(c); if (t) r.push(`Nó đi ×${so(i.di_lai)}, còn ngươi đang đi ×${so(t.toc)}. ${dcCG ? i.di_lai > t.toc ? `Đeo vào thì nhanh hơn ${pt(i.di_lai / t.toc - 1)}.` : 'Đeo vào không nhanh hơn, vì tốc độ chỉ lấy số lớn nhất.' : 'Đủ cảnh giới rồi mới tính được.'}`); if (i.vuot_bien) r.push('Mang nó thì vượt được biển.'); }
  else if (i.loai === 'tru_vat') { const t = trangBi(c, 'tru_vat'); r.push(`Nó cho thêm ${so(i.tru_vat)} ô túi${t && t.id !== i.id ? `, còn ${t.ten} ngươi đang đeo cho ${so(t.tru_vat)} ô` : t ? ', và ngươi đang đeo đúng món này' : ''}.`); }
  else if (i.loai === 'dung_cu') { const t = trangBi(c, i.dung_cu); r.push(`Dùng cho nghề ${tenNghe(i.dung_cu)}. ${t ? t.id === i.id ? 'Ngươi đang đeo đúng món này.' : `Ngươi đang đeo ${t.ten} (${tenPham(t.pham_cap)}), món này ${i.pham_cap > t.pham_cap ? 'tốt hơn' : 'không tốt hơn'}.` : 'Ngươi chưa đeo dụng cụ nào của nghề này.'}`); }
  else if (i.loai === 'dan_duoc' || i.loai === 'linh_duoc') {
    const d = congDung(i); if (d.length) r.push(`Công dụng: ${lietKe(d)}.`);
    if (i.dot_pha) { const y = { tc: 'dot_pha' }; r.push(hopCG(i, y, nv.canhGioi) ? `Đúng lúc cho ngươi: dùng được khi đột phá lên ${tenCG(nv.canhGioi + 1)}.` : i.dot_pha.canh_gioi !== undefined && i.dot_pha.canh_gioi <= nv.canhGioi ? 'Ngươi đã qua cảnh giới dùng viên này, giữ cũng không ích gì cho mình.' : 'Chưa tới lúc: viên này để dành cho lần đột phá sau.'); }
    else if (i.tu_luyen) r.push(i.tu_luyen.canh_gioi === undefined || i.tu_luyen.canh_gioi === nv.canhGioi ? 'Hợp cảnh giới của ngươi lúc này.' : `Chỉ có tác dụng ở ${tenCG(i.tu_luyen.canh_gioi)}, ngươi chưa hoặc không còn dùng được.`);
    else if (!d.length && i.mo_ta) r.push(chuTen(i.mo_ta));
  } else if (i.loai === 'don_phuong') { const d = TT.content.donPhuong.get(i.day), t = d && TT.content.items.get(d.ra); if (t) r.push(`Học xong thì chế được ${t.ten} (${tenPham(t.pham_cap)}) bằng nghề ${tenNghe(d.nghe)}. ${nv.donPhuong?.includes(d.id) ? 'Ngươi đã biết công thức này rồi, không cần tìm nữa.' : nv.nghe?.[d.nghe] ? `Ngươi đã có nghề này, đang là ${tenBac(d.nghe, nv.nghe[d.nghe].bac)}.` : 'Ngươi chưa vào nghề này.'}`); }
  else if (i.loai === 'trung_thu') { const e = TT.content.enemies.get(i.khuon); if (e) r.push(`Ấp nở ra ${e.ten}, con này gốc ở ${tenCG(e.canh_gioi)}${e.he?.length ? `, hệ ${lietKe(e.he.map(tenHe))}` : ''}.`); }
  else if (i.loai === 'phu_luc' && i.tran?.chieu?.uy) r.push(`Ném ra gây sức chiêu ${so(uyLuc(i, nv.canhGioi, nv.tieuCanhGioi) * 100, 0)}% ở cảnh giới của ngươi. Càng lên cao phù phẩm thấp càng yếu đi.`);
  else if (i.mo_ta) r.push(chuTen(i.mo_ta));
  return r;
}
// --- Có rồi thì dùng thế nào ---
function dungTheNao(c, i) {
  const nv = c.nv, r = [], uses = (goi('world/lookup', 'itemUses', c.ctx, i.id) ?? []).map(x => x?.text).filter(Boolean).map(t => t.replace('…. ', '… ')), cam = i.canh_gioi !== undefined && i.canh_gioi > nv.canhGioi ? `Cất vào túi, đợi lên ${tenCG(i.canh_gioi)}.` : '';
  if (cam && !['yeu_tai', 'nguyen_lieu', 'linh_duoc'].includes(i.loai)) r.push(cam);
  if (i.loai === 'di_hoa') { const dang = nv.fire?.id && nv.fire.id !== i.id ? ten(nv.fire.id) : ''; r.push('Mở bảng Nhân vật, bấm ô Dị hỏa ở hàng Trang bị, chọn ngọn lửa này rồi bấm Luyện hóa. Phải đánh thắng hỏa linh trong lửa, nên uống đan khắc hệ trước.', 'Chỉ đeo thì lửa mới giúp luyện chế. Luyện hóa xong thì chiêu cùng hệ mới mạnh lên.'); if (dang) r.push(`Ngươi đang có ${dang}: có thể đổi hẳn sang lửa mới, hoặc Thôn phệ để gộp. Đừng thôn phệ sát lúc đột phá vì sẽ tích hỏa độc.`); r.push('Sau đó bấm Dưỡng hỏa, đốt nguyên liệu cùng hệ để nuôi lửa lên bậc.'); }
  else if (i.loai === 'cong_phap') r.push('Mở bảng Nhân vật, phần Kinh mạch, đặt vào chỗ trống sao cho nối liền với đan điền. Món không nối thì không có tác dụng.', i.chieu ? 'Cần đủ linh lực mỗi lượt từ tâm pháp thì mới tung chiêu đều được.' : 'Nên có ít nhất một tâm pháp đang có tác dụng trước khi thêm đấu pháp.');
  else if (i.loai === 'phap_khi') r.push('Đặt vào lưới Kinh mạch trong bảng Nhân vật, nối liền với đan điền thì mới có tác dụng.', 'Từ Trúc Cơ có thể chọn một pháp khí làm bản mệnh để nuôi mạnh dần.');
  else if (['phuong_tien', 'tru_vat', 'dung_cu'].includes(i.loai)) r.push(`Mở bảng Nhân vật, hàng Trang bị, bấm ô ${i.loai === 'phuong_tien' ? 'phương tiện' : i.loai === 'tru_vat' ? 'trữ vật' : `dụng cụ ${tenNghe(i.dung_cu)}`} rồi chọn món này.`);
  else if (i.loai === 'dan_duoc') r.push(i.dot_pha ? 'Để trong túi, tới màn Đột phá thì chọn viên này trước khi bấm.' : i.tu_luyen ? 'Uống ngay trước khi bế quan, vì thuốc chỉ có tác dụng trong số năm ghi ở trên.' : i.tran && !i.dung ? 'Mang theo trong túi, dùng trong trận đánh khi cần hồi sức.' : 'Mở túi đồ trong bảng Nhân vật, bấm viên đan rồi bấm dùng. Uống nhiều viên cùng loại thì tác dụng nhạt dần.');
  else if (i.loai === 'don_phuong') r.push('Mở túi đồ, bấm vào và chọn học. Học xong món hiện trong danh sách của nghề, chưa đủ tay nghề thì cứ học trước.');
  else if (i.loai === 'trung_thu') r.push('Mở màn Ngự linh rồi ấp. Nở xong thì cho ăn đúng loại và đeo vào ô ra trận.');
  else if (i.loai === 'phu_luc') r.push('Mang sẵn trong túi, vào trận chọn dùng phù. Mỗi lá chỉ dùng một lần.');
  else if (i.loai === 'tran_ban') r.push('Mang theo rồi bày trước hoặc trong trận. Giữ trận nhãn, mất trận nhãn là mất trận bàn.');
  else if (i.loai === 'dac_san') r.push('Đem sang nước khác bán để lấy lời, bán ở đúng nơi sinh ra nó thì rẻ.');
  else if (['tran_van', 'puppet_part'].includes(i.loai)) r.push('Gắn cho khôi lỗi ở màn Ngự linh.');
  else if (dungViec(i).length) r.push('Có thể dùng thẳng trong túi đồ, nhưng dùng làm nguyên liệu thường lợi hơn.');
  if (uses.length) r.push(...uses.slice(0, 3)); if (['yeu_tai', 'nguyen_lieu', 'linh_duoc'].includes(i.loai)) { const b = [...TT.content.donPhuong.values()].filter(d => nv.donPhuong?.includes(d.id) && d.chu?.some(x => x.id === i.id)).map(d => ten(d.ra)); r.push(b.length ? `Trong các công thức ngươi đã học, món dùng tới nó là ${lietKe([...new Set(b)].slice(0, 5))}.` : uses.length ? 'Ngươi chưa học công thức nào dùng tới nó.' : 'Không thấy công thức nào dùng nó; bán đi là được.'); }
  if (!r.length) r.push(i.loai === 'lenh_bai' ? 'Cứ giữ trong túi. Lệnh bài tự có tác dụng khi gặp đúng nơi, đúng người nhắc trong lời tả ở trên.' : 'Game không ghi rõ cách dùng món này.');
  return r;
}
const NHO_MON = { khoa: '', m: new Map() };
function timMon(c, id) {                                          // khối trả lời 'mon'
  const i = TT.content.items.get(id); if (!i || !c?.nv) return null;
  const khoa = [c.run.id ?? '', c.run.nam, c.run.viTri, c.nv.canhGioi, heLo(), duVe(c)].join('|'); if (NHO_MON.khoa !== khoa) { NHO_MON.khoa = khoa; NHO_MON.m.clear(); }
  if (NHO_MON.m.has(id)) return NHO_MON.m.get(id);
  const la = thu('Hỏi một món', () => monLaGi(c, i), []), cach = thu('Tìm cách lấy món', () => cachLay(c, id), []) ?? [], dung = thu('Hỏi một món', () => dungTheNao(c, i), []);
  const san = (c.nv.tuiDo?.[id] ?? 0) > 0 && ['di_hoa', 'cong_phap', 'phap_khi', 'phuong_tien', 'tru_vat', 'dung_cu'].includes(i.loai);
  if (cach.length > 1 && cach[0].k === 'boc') cach.push(cach.shift());
  const tot = cach[0], con = cach.slice(1).filter(x => x.k !== 'boc' || cach.length < 4), qua = x => x.thieu.some(t => /vượt cảnh giới/.test(t)), khac = (con.some(x => !qua(x)) ? con.filter(x => !qua(x)) : con).slice(0, 3), lam = tot && !tot.thieu.length, biet = i.loai === 'don_phuong' && c.nv.donPhuong?.includes(i.day), ban = cach.some(x => ['mua', 'dau_gia'].includes(x.k));
  const mo = !tot ? 'Không tìm thấy nơi nào trong bản game này cho món đó. Có thể nó là đồ mở đầu, đồ của mod khác, hoặc chưa được đặt vào thế giới. Nếu là đồ của mod thì xem bảng của mod đó trong nút Mod.' : tot.k === 'boc' ? 'Món này không có chỗ chắc để lấy, chỉ trông vào phần thưởng ngẫu nhiên khi đi sự kiện.' : biet ? 'Ngươi đã học công thức này rồi, không cần tìm nữa. Nếu vẫn muốn lấy thêm thì làm như dưới đây.' : san ? `Ngươi đã có món này rồi, không cần tìm nữa. Muốn thêm một cái thì ${tot.ten.charAt(0).toLowerCase() + tot.ten.slice(1)}.` : lam ? `Nên làm: ${tot.ten.charAt(0).toLowerCase() + tot.ten.slice(1)}.` : `Lúc này chưa có cách nào làm được ngay. Gần nhất là ${tot.ten.charAt(0).toLowerCase() + tot.ten.slice(1)}, còn thiếu: ${tot.thieu.join('; ')}. Đủ rồi thì làm như sau.`;
  const kq = { loai: 'mon', item: id, ten: i.ten, la, mo, buoc: tot?.b ?? [], noi: (lam ? tot.noi : []).filter(n => !n.day && heLo() && !tot.anNoi).slice(0, 2),
    khac: [...khac.map(x => `${x.cau} ${x.thieu.length ? `Chưa làm được vì ${x.thieu.join('; ')}.` : `Kém hơn vì ${x.kem}.`}`), ...(!khac.length && ban ? ['Không có cách nào khác đáng kể.'] : []), ...(tot && !ban && !['khac'].includes(i.loai) ? ['Không tiệm hay phiên đấu giá nào bán món này, nên đừng mất công tìm mua.'] : [])], dung, cach, biet, ve: im(() => { const x = [tot, ...khac].filter(Boolean), n = x.some(y => y.anNoi), t = x.some(y => y.anTL); return n || t ? { noi: n, tl: t } : null; }, null) };
  NHO_MON.m.set(id, kq); return kq;
}
// ===== Tính toán và ước tính cho đúng nhân vật: tu vi, đột phá, thọ, lời lỗ, đánh thử =====
const canTV = (cg, t) => goi('kernel/realms', 'tuViCan', cg, t) ?? 0;
const tangCuoi = cg => cg === 0 ? 0 : 3;                          // Phàm Nhân chỉ có một tầng
const tenDVM = cg => tenCG(cg, 3);
const thoCon = c => { const m = goi('character/character', 'thoNguyenToiDa', c.nv); return m ? m - c.nv.tuoi : null; };
function namTu(c) {                                               // { nam: tu vi mỗi năm, tang: năm đầy tầng này, het: năm tới đỉnh cảnh giới, ll: số năm lịch luyện còn đủ }
  const nv = c.nv, b = c.beQuan(), can = canTV(nv.canhGioi, nv.tieuCanhGioi); if (!b || !can) return null;
  let tong = Math.max(0, can - nv.tuVi); const thieu = tong; for (let t = nv.tieuCanhGioi + 1; t <= tangCuoi(nv.canhGioi); t++) tong += canTV(nv.canhGioi, t);
  const n = b.tuViNam > 0 ? b.tuViNam : null; return { b, can, thieu, tong, nam: n, tang: n ? thieu / n : null, het: n ? tong / n : null, ll: goi('progress/lich_luyen', 'namLichLuyenCon', nv) };
}
const danTu = c => { const z = chonTheo(c, { nhom: 'dan', tenNhom: 'đan dược', tc: 'tu_dan' }); return [...z.co, ...z.gan].slice(0, 3); };
const ghiLL = (c, t) => t.ll !== undefined && t.ll !== null && t.tang !== null && t.ll < t.tang ? `Lịch luyện chỉ đủ cho chừng ${nam(t.ll)} bế quan, hết thì tu chậm hẳn. Xen kẽ đi sự kiện và đánh trận để có thêm.` : '';
function traDayTuVi(c) {
  const t = namTu(c), nv = c.nv; if (!t) return null; const ten0 = tenCG(nv.canhGioi, nv.tieuCanhGioi), ke = nv.tieuCanhGioi < tangCuoi(nv.canhGioi) ? tenCG(nv.canhGioi, nv.tieuCanhGioi + 1) : tenCG(nv.canhGioi + 1), con = thoCon(c), d = danTu(c);
  const kl = t.thieu <= 0 ? [`Tu vi tầng này đã đầy: ${so(nv.tuVi, 1)}/${so(t.can, 0)}.`, nv.tieuCanhGioi >= tangCuoi(nv.canhGioi) ? `Giờ chỉ còn đột phá lên ${ke}.` : goi('character/character', 'atBottleneck', nv) ? 'Ngươi đang kẹt bình cảnh, phải phá bình cảnh mới lên tiếp.' : ''] : [t.nam ? `Còn chừng ${so(t.tang, 1)} năm bế quan nữa là đầy tu vi tầng này.` : `Lúc này chưa bế quan được${t.b.chan ? ': ' + t.b.chan : ''}.`, `Ngươi thiếu ${so(t.thieu, 1)} tu vi (đang có ${so(nv.tuVi, 1)}/${so(t.can, 0)})${t.nam ? `, mỗi năm được ${so(t.nam, 2)} khi bế quan ở ${t.b.ten}` : ''}.`];
  return tuVan('Bao lâu nữa đầy tu vi', kl, { bang: [['Chặng', 'Cần thêm', 'Số năm'], [`${ten0} lên ${ke}`, so(t.thieu, 0) + ' tu vi', t.tang === null ? '?' : so(t.tang, 1)], ...(nv.tieuCanhGioi < tangCuoi(nv.canhGioi) ? [[`Tới đầy ${tenDVM(nv.canhGioi)}`, so(t.tong, 0) + ' tu vi', t.het === null ? '?' : so(t.het, 0)]] : [])], nhom: [{ ten: 'Uống trước khi bế quan để nhanh hơn', mon: d.map(x => dong1(x.i, [`tu nhanh thêm ${pt(x.i.tu_luyen?.toc_do ?? 0)} trong ${so(x.i.tu_luyen?.nam ?? 0)} năm`, x.l.cau])) }], ghi: [ghiLL(c, t), con && t.het && con < t.het ? `Thọ chỉ còn ${nam(con)}, không đủ cho cả chặng tới ${tenDVM(nv.canhGioi)}. Phải tu nhanh hơn hoặc tìm đan tăng thọ.` : '', 'Bình cảnh có thể làm chậm thêm khi tu vi gần đầy.'], lien: ['be_quan', 'tu_vi', 'lich_luyen'], hoi: ['còn đủ thọ không', `lên ${tenCG(nv.canhGioi + 1)} cần gì`] });
}
function traTho(c) {
  const t = namTu(c), con = thoCon(c), nv = c.nv, max = goi('character/character', 'thoNguyenToiDa', nv); if (con === null) return null; const th = chonTheo(c, { nhom: 'thuoc', tenNhom: 'đan và linh dược', tc: 'tho' }), dp = c.dotPha(), ke = c.canhGioi()[nv.canhGioi + 1], du = t?.het !== null && t?.het !== undefined ? con > t.het * 1.15 : null;
  return tuVan('Ngươi còn đủ thọ không', [`Ngươi ${so(nv.tuoi, 0)} tuổi, thọ tối đa ${so(max, 0)}, nên còn ${nam(con)}.`, t?.het ? `Bế quan tới đầy ${tenDVM(nv.canhGioi)} mất chừng ${so(t.het, 0)} năm, ${du ? `nên đủ thọ, còn dư khoảng ${so(con - t.het, 0)} năm để lo đột phá` : con > t.het ? 'vừa sát, không còn dư để thử lại nếu đột phá hỏng' : 'nên KHÔNG đủ thọ nếu cứ tu như bây giờ'}.` : '', ke ? `Lên được ${ke.ten} thì thọ tối đa thành ${so(ke.thoNguyen, 0)}.` : ''], { nhom: [{ ten: 'Món tăng thọ ngươi có', mon: th.co.map(th.d) }, { ten: 'Món tăng thọ kiếm được', mon: th.gan.map(th.d) }, { ten: 'Khó lấy hơn', mon: th.kho.map(th.d) }], ghi: [dp?.tiLe ? `Tỉ lệ lên ${tenCG(nv.canhGioi + 1)} lúc này ${pt(dp.tiLe)}. Mỗi lần hỏng mất thêm nhiều năm, nên chừa thọ cho hai ba lần thử.` : ''], lien: ['tho_nguyen'], hoi: ['bao lâu nữa đầy tu vi', 'món gì tăng thọ'] });
}
// Danh sách việc trước khi lên một cảnh giới, có dấu xong hay chưa
function viecDotPha(c) {
  const nv = c.nv, t = namTu(c), dp = c.dotPha(), v = [], them = (ten1, xong, ghi1) => v.push({ ten: ten1, xong, ghi: ghi1 }), toi = nv.canhGioi + 1, day = nv.tieuCanhGioi >= tangCuoi(nv.canhGioi) && t && t.thieu <= 0;
  them(`Tu vi đầy tới ${tenDVM(nv.canhGioi)}`, !!day, day ? 'đã đầy' : `đang ở ${tenCG(nv.canhGioi, nv.tieuCanhGioi)}${t?.het ? `, còn ${so(t.tong, 0)} tu vi, chừng ${so(t.het, 0)} năm bế quan` : ''}`);
  const ket = goi('character/character', 'atBottleneck', nv), ch = goi('character/character', 'activeObstacle', nv); them('Không kẹt bình cảnh', !ket, ket ? 'đang kẹt: đánh trận, ngộ đạo hoặc uống đan phá bình cảnh' : 'chưa kẹt'); them('Không còn đạo chướng', !ch, ch ? `đang mắc "${ch.ten ?? ch.name ?? '?'}"` : 'không có');
  them('Lành thương', !(nv.thuongThe > 0), nv.thuongThe > 0 ? 'đang bị thương, mỗi bậc trừ tỉ lệ đột phá' : 'đang lành lặn'); const tm = nv.chiSo?.tam_ma ?? 0; them('Tâm ma thấp', tm < 15, `đang ${so(tm, 0)}`);
  const y = { nhom: 'dan', tenNhom: 'đan dược', tc: 'dot_pha', cg: toi, len: true }, z = thu('Tư vấn chọn món', () => chonTheo(c, y)), dan = z ? [...z.co, ...z.gan, ...z.kho] : [], cho = dan.find(x => x.i.dot_pha?.canh_gioi === toi) ?? z?.r.ta.map(x => ({ ...x, l: deLay(c, x.i) })).find(x => x.i.dot_pha?.canh_gioi === toi), co = (z?.co ?? []).filter(x => x.v >= .05);
  if (z?.r.ta.length) them('Có đan đột phá tốt', co.some(x => x.i.dot_pha?.canh_gioi === toi), [cho ? `nên có ${cho.i.ten} (${z.T.viet(cho.v, cho.i)}), ${cho.l.cau}` : '', z.co.length ? `trong túi có ${lietKe(z.co.map(x => `${x.i.ten} ${z.T.viet(x.v, x.i)}`))}` : 'trong túi chưa có viên nào'].filter(Boolean).join('; '));
  const lk = c.beQuan()?.linhKhi; if (lk) them('Chỗ ngồi có linh khí tốt', null, `nơi ngươi đứng: linh khí ${lk.ten}${dp?.siteRent ? `, thuê chỗ mất ${so(dp.siteRent.cost, 0)} linh thạch` : ''}`);
  const cham = (goi('progress/craft_insight', 'craftPace', nv) ?? []).filter(x => !x.ready); if (cham.length) them('Bậc nghề kịp nhận tâm đắc', false, cham.map(x => String(x.text).replace(/\.$/, '')).join('; ')); const con = thoCon(c); if (con !== null) them('Đủ thọ', !t?.het || con > t.het * 1.1, `còn ${nam(con)}`);
  return { v, dp, toi, z, t };
}
function traLenCG(c, toi) {
  const nv = c.nv, R = c.canhGioi(); if (toi === undefined || toi > R.length - 1) toi = nv.canhGioi + 1; if (toi > R.length - 1) return tuVan('Lên cảnh giới tiếp theo', 'Ngươi đã ở cảnh giới cao nhất của bản game này.');
  if (toi <= nv.canhGioi) {                                      // hỏi cho người mới, hoặc nhớ lại
    const tr = toi - 1, y = { nhom: 'dan', tenNhom: 'đan dược', tc: 'dot_pha', cg: toi, len: true, ta: true }, ds = toi > 0 ? xepHang(y, c).ta.slice(0, 3) : [], X = R[toi];
    return tuVan(`Lên ${tenCG(toi)} cần gì`, [`Ngươi đã là ${tenCG(nv.canhGioi)} nên việc này xong rồi.`, tr >= 0 ? `Người còn ở ${tenCG(tr)} thì cần đủ các việc dưới đây.` : ''], { viec: [{ ten: `Tu vi đầy tới ${tenDVM(Math.max(0, tr))}`, xong: true, ghi: `tầng cuối cần ${so(canTV(Math.max(0, tr), 3), 0)} tu vi` }, { ten: 'Không kẹt bình cảnh, không đạo chướng', xong: true, ghi: 'phá bằng đánh trận, ngộ đạo hoặc đan phá bình cảnh' }, { ten: 'Lành thương, tâm ma thấp', xong: true, ghi: 'chữa thương trước khi bấm' }, { ten: 'Đan đột phá', xong: true, ghi: ds.length ? lietKe(ds.map(x => `${x.i.ten} (${TIEU.dot_pha.viet(x.v, x.i)})`), 'hoặc') : 'không bắt buộc' }, { ten: 'Chỗ ngồi có linh khí tốt', xong: true, ghi: `tỉ lệ gốc ${X?.tiLeDotPha ? pt(X.tiLeDotPha) : 'xem ở màn Đột phá'}` }], lien: ['dot_pha'], hoi: nv.canhGioi + 1 < R.length ? [`lên ${tenCG(nv.canhGioi + 1)} cần gì`] : [] });
  }
  const x = viecDotPha(c), thieu = x.v.filter(z => z.xong === false), nay = toi === nv.canhGioi + 1;
  return tuVan(`Lên ${tenCG(toi)} cần gì`, [nay ? thieu.length ? `Ngươi còn thiếu ${thieu.length} việc, làm trước: ${thieu[0].ten.charAt(0).toLowerCase() + thieu[0].ten.slice(1)}.` : 'Ngươi đã chuẩn bị đủ, bấm đột phá được.' : `Ngươi mới ở ${tenCG(nv.canhGioi, nv.tieuCanhGioi)}, phải lên ${tenCG(nv.canhGioi + 1)} trước đã. Việc cho chặng gần nhất ở dưới.`, x.dp ? `Tỉ lệ lên ${tenCG(nv.canhGioi + 1)} tính lúc này: ${pt(x.dp.tiLe)}.` : ''], { viec: x.v, nhom: [{ ten: 'Đan nên tìm', mon: x.z ? [...x.z.co, ...x.z.gan, ...x.z.kho].slice(0, 4).map(x.z.d) : [] }], ghi: ['Dấu ✓ là xong, dấu ✗ là còn thiếu, dấu • là nên xem lại.'], lien: ['dot_pha', 'tam_ma'], hoi: [`đan nào giúp lên ${tenCG(nv.canhGioi + 1)}`, 'bao lâu nữa đầy tu vi'] });
}
function traDotPhaChua(c) {
  const x = viecDotPha(c), d = x.dp, thieu = x.v.filter(z => z.xong === false), nv = c.nv; if (!d) return traLenCG(c); const dem = thieu.length, som = (d.nguon ?? []).find(n => n.ma === 'early' || n.ma === 'som'), duoc = !d.chan && x.v[0].xong;
  const kl = !x.v[0].xong ? [`Chưa nên. Ngươi mới ở ${tenCG(nv.canhGioi, nv.tieuCanhGioi)}.`, d.chan ? hoaDau(d.chan) + '.' : 'Bấm được rồi nhưng là đột phá sớm.', som ? `Bấm sớm thì tỉ lệ bị giảm còn ${pt(d.tiLe)}, đợi đầy ${tenDVM(nv.canhGioi)} thì được chừng ${pt(Math.min(1, d.tiLe - som.gt))}.` : `Đầy tu vi ở ${tenDVM(nv.canhGioi)} rồi hãy bấm.`] : d.chan ? [`Chưa bấm được: ${d.chan}.`] : d.tiLe >= .6 && dem < 2 ? [`Nên đột phá được rồi: tỉ lệ ${pt(d.tiLe)}.`] : [`Bấm được nhưng nên chờ: tỉ lệ mới ${pt(d.tiLe)}${dem ? `, còn thiếu ${dem} việc` : ''}.`];
  if (!duoc && !som) kl.push(`Tỉ lệ tính lúc này ${pt(d.tiLe)}.`);
  return tuVan('Nên đột phá chưa', kl, { bang: [['Tỉ lệ gồm', ''], ...(d.nguon ?? []).map(n => [n.ten, `${n.gt >= 0 ? '+' : '−'}${pt(Math.abs(n.gt))}`]), ['Cộng lại', pt(d.tiLe)]], viec: x.v, ghi: (d.thieuDot ?? []).filter(t => t.duoc).slice(0, 1).map(t => `Có thể đốt ${so(t.nam, 0)} năm thọ để thêm ${pt(t.tiLe)}, chỉ nên khi thọ còn dư nhiều.`), lien: ['dot_pha', 'dot_pha_hong'], hoi: [`đan nào giúp lên ${tenCG(x.toi)}`, `lên ${tenCG(x.toi)} cần gì`] });
}
function traThangBac(c, s = '') {
  const t = c.run.tongMon; if (!t) return tuVan('Thăng bậc trong tông môn', 'Ngươi chưa vào tông môn nào, nên chưa có bậc để thăng.', { lien: ['vao_tong'], hoi: ['vào tông nào hợp với ta'] });
  const B = im(() => L('balance/sect').CAP_BAC) ?? {}, YC = L('progress/tong_mon')?.YEU_CAU ?? [], toi = t.capBac + 1, y = YC[toi], thieu = goi('progress/tong_mon', 'thieuDeThangCap', c.ctx); const hoi = [['ngoai mon', 1], ['noi mon', 2], ['chan truyen', 3], ['truong lao', 4]].map(([k]) => Object.keys(B).find(i => boDau(String(B[i])).toLowerCase().includes(k) && s.includes(k))).filter(Boolean).map(Number); if (hoi.length && !hoi.includes(toi)) return null;   // hỏi bậc khác bậc kế của ngươi: để bài hướng dẫn trả lời
  if (!y) return tuVan('Thăng bậc trong tông môn', `Ngươi đang là ${B[t.capBac] ?? 'đệ tử'}, đã tới bậc cao nhất thăng được.`, { lien: ['mon_quy'] });
  const TT1 = L('progress/tong_mon')?.TEN_THANH_TICH ?? {}, v = [{ ten: `Đạt ${tenCG(y.canhGioi)}`, xong: c.nv.canhGioi >= y.canhGioi, ghi: `ngươi đang ở ${tenCG(c.nv.canhGioi, c.nv.tieuCanhGioi)}` }, { ten: `Đủ ${so(y.congTich, 0)} công tích`, xong: (t.congTich ?? 0) >= y.congTich, ghi: `ngươi có ${so(t.congTich ?? 0, 0)}` }, ...(y.thanhTich ? [{ ten: 'Có một thành tích', xong: y.thanhTich.some(k => (t.thanhTich ?? []).includes(k)), ghi: y.thanhTich.map(k => TT1[k]).filter(Boolean).join(' hoặc ') }] : [])], n = v.filter(x => !x.xong);
  return tuVan(`Lên ${B[toi] ?? 'bậc kế'} trong tông cần gì`, [n.length ? `Để lên ${B[toi]}, ngươi còn thiếu: ${Array.isArray(thieu) && thieu.length ? thieu.join('; ') : n.map(x => x.ten).join('; ')}.` : `Ngươi đủ điều kiện lên ${B[toi]}, về tông xin thăng bậc.`], { viec: v, b: ['Công tích tới từ việc tông môn, nộp đồ, thi đấu và đánh trận cho tông.'], lien: ['len_bac_tong', 'mon_quy'] });
}
// --- Lời lỗ khi chế ---
const NHO_PHU = new Map();
const giaPhu = d => (d.phu ?? []).reduce((a, p) => { const k = p.loai + '|' + (p.pham ?? 1); if (!NHO_PHU.has(k)) NHO_PHU.set(k, Math.min(1e9, ...[...TT.content.items.values()].filter(i => i.loai === p.loai && i.pham_cap >= (p.pham ?? 1) && i.gia > 0).map(i => i.gia))); const g = NHO_PHU.get(k); return a + (g < 1e9 ? g : 0) * (p.so ?? 1); }, 0);
function loiLo(c, d) { const t = congThucTom(c, d.nghe, d), von = t.von + giaPhu(d), biet = c.nv.donPhuong?.includes(d.id), hong = t.hong ?? .35, ban = t.gia * hang('economy.TY_LE_BAN', .6) * (1 - hong); return { d, t, von, biet, hong, ban, lai: ban - von, ty: von > 0 ? ban / von - 1 : 0 }; }
const thieuLieu = t => t.chu.filter(x => x.co < x.so).map(x => `${so(x.so - x.co, 0)} ${x.ten}`);
function traLoiMon(c, i) {
  const d = [...TT.content.donPhuong.values()].filter(x => x.ra === i.id).sort((a, b) => c.nv.donPhuong?.includes(b.id) - c.nv.donPhuong?.includes(a.id))[0]; if (!d) return tuVan(`Chế ${i.ten} có lời không`, `${i.ten} không tự chế được trong bản game này, chỉ mua hoặc tìm.`, { nhom: [{ ten: 'Xem món này', mon: [dong1(i, deLay(c, i).cau)] }] });
  const x = loiLo(c, d), dung = i.dot_pha && hopCG(i, { tc: 'dot_pha' }, c.nv.canhGioi) || i.tu_luyen && i.tu_luyen.canh_gioi === c.nv.canhGioi;
  return tuVan(`Chế ${i.ten} có lời không`, [x.lai > x.von * .05 ? `Có lời: mỗi mẻ lời chừng ${so(x.lai, 0)} linh thạch.` : x.lai > -x.von * .05 ? `Gần như hòa vốn: bỏ ra ${so(x.von, 0)}, thu về ${so(x.ban, 0)} linh thạch, không đáng công nếu chỉ để bán.` : `Bán ra thì lỗ chừng ${so(-x.lai, 0)} linh thạch mỗi mẻ nếu phải mua hết nguyên liệu.`, x.biet ? '' : `Ngươi chưa học công thức này nên tỉ lệ hỏng chỉ là ước đoán.`, dung ? 'Nhưng chế để tự dùng thì đáng, vì đúng cảnh giới của ngươi.' : ''], { bang: [['Mỗi mẻ', 'Linh thạch'], ['Nguyên liệu, tính theo giá gốc', so(x.von, 0)], [`Tỉ lệ hỏng${x.biet ? ' với lửa nhỏ, tại đây' : ' ước đoán'}`, pt(x.hong)], [`Bán được, đã trừ mẻ hỏng`, so(x.ban, 0)], [x.lai >= 0 ? 'Lời' : 'Lỗ', so(Math.abs(x.lai), 0)]], nhom: [{ ten: 'Nguyên liệu', mon: x.t.chu.map(m => ({ id: m.id, ten: m.ten, ghi: `cần ${so(m.so)}, có ${so(m.co, 0)}` })) }], ghi: ['Tự hái, tự săn được nguyên liệu thì lời nhiều hơn. Giá bán thật đổi theo tiệm và quan hệ.'], lien: ['luyen_hong', 'ban_do'], hoi: ['luyện món nào lời nhất', `mua ${i.ten} ở đâu`] });
}
function traCheLoi(c, muc = 'ban') {
  const a = [...TT.content.donPhuong.values()].filter(d => c.nv.donPhuong?.includes(d.id)).map(d => loiLo(c, d)).filter(x => x.t.gia > 0); if (!a.length) return tuVan('Nên chế món gì', 'Ngươi chưa học công thức nào. Học một công thức phẩm thấp trước đã.', { lien: ['chon_nghe', 'vao_nghe'], hoi: ['học nghề nào hợp ta', 'nên học công thức nào tiếp theo'] });
  a.sort((x, y) => y.lai - x.lai); const loi = a.filter(x => x.lai > 0), dong = x => ({ id: x.d.ra, ten: x.t.ten, ghi: [x.lai >= 0 ? `lời chừng ${so(x.lai, 0)} linh thạch mỗi mẻ` : `lỗ chừng ${so(-x.lai, 0)}`, `vốn ${so(x.von, 0)}`, `hỏng ${pt(x.hong)}`, thieuLieu(x.t).length ? `còn thiếu ${lietKe(thieuLieu(x.t))}` : 'đủ nguyên liệu rồi'].join(' · ') }), can = a.filter(x => { const i = monId(x.d.ra); return i && (i.dot_pha && hopCG(i, { tc: 'dot_pha' }, c.nv.canhGioi) || i.tu_luyen && (i.tu_luyen.canh_gioi ?? c.nv.canhGioi) === c.nv.canhGioi || (i.dung ?? []).some(d => d.heal)); }), san = a.filter(x => !thieuLieu(x.t).length);
  return tuVan(muc === 'ban' ? 'Chế món nào lời nhất' : 'Nên luyện món gì bây giờ', [loi[0] ? `Lời nhất là ${loi[0].t.ten}: chừng ${so(loi[0].lai, 0)} linh thạch mỗi mẻ, đã trừ mẻ hỏng.` : `Trong các món ngươi đã học, không món nào có lời nếu mua hết nguyên liệu. Đỡ lỗ nhất là ${a[0].t.ten}.`, san[0] && san[0] !== loi[0] ? `Đủ nguyên liệu để làm ngay: ${lietKe(san.slice(0, 3).map(x => x.t.ten))}.` : '', muc !== 'ban' && can[0] ? `Để tự dùng thì luyện ${can[0].t.ten}.` : ''], { nhom: [{ ten: 'Xếp theo tiền lời', mon: a.slice(0, 7).map(dong) }, { ten: 'Nên luyện để tự dùng', mon: can.slice(0, 4).map(dong) }], ghi: ['Vốn tính theo giá gốc của nguyên liệu, kể cả phụ liệu rẻ nhất. Tự hái thì lời hơn.', 'Bán nhiều một món ở một chỗ thì giá tụt, nên đổi nơi bán.'], lien: ['linh_thach', 'ban_do'], hoi: ['nên học công thức nào tiếp theo'] });
}
// --- Món này cần cho việc gì ---
function canViec(c, i) {
  const nv = c.nv, r = [], goc = i.id, ds = [...TT.content.donPhuong.values()].filter(d => (d.chu ?? []).some(x => x.id === goc)), biet = ds.filter(d => nv.donPhuong?.includes(d.id)), chua = ds.filter(d => !nv.donPhuong?.includes(d.id));
  const ke = d => `${ten(d.ra)} (cần ${so(d.chu.find(x => x.id === goc)?.so ?? 1)}, nghề ${tenNghe(d.nghe)})`, mot = a => { const b = new Set(); return a.filter(d => !b.has(d.ra) && b.add(d.ra)); };
  const o = c.run.tongMon?.order; if (o?.id === goc) r.push(`Tông môn đang cần ${so(o.qty ?? 1)} cái, nộp là xong việc.`);
  if (biet.length) r.push(`Công thức ngươi đã học: ${lietKe(mot(biet).slice(0, 4).map(ke))}.`); if (chua.length) r.push(`Công thức ngươi chưa học: ${lietKe(mot(chua).sort((a, b) => Math.abs(phamCua(a) - nv.canhGioi - 1) - Math.abs(phamCua(b) - nv.canhGioi - 1)).slice(0, 4).map(ke))}${mot(chua).length > 4 ? `, và ${mot(chua).length - 4} món khác` : ''}.`);
  const phuDuoc = mot([...TT.content.donPhuong.values()].filter(d => nv.donPhuong?.includes(d.id) && !(d.chu ?? []).some(x => x.id === goc) && (d.phu ?? []).some(p => p.loai === i.loai && i.pham_cap >= (p.pham ?? 1) && i.pham_cap <= (p.pham ?? 1) + 1))); if (phuDuoc.length) r.push(`Làm phụ liệu được cho món ngươi đã biết chế: ${lietKe(phuDuoc.slice(0, 4).map(d => ten(d.ra)))}.`);
  if (i.dot_pha) r.push(hopCG(i, { tc: 'dot_pha' }, nv.canhGioi) ? `Đột phá lên ${tenCG(nv.canhGioi + 1)}, ngay lần tới của ngươi.` : i.dot_pha.canh_gioi !== undefined ? `Đột phá lên ${tenCG(i.dot_pha.canh_gioi)}.` : 'Đột phá.');
  const bo = im(() => [...TT.content.itemSets.values()].filter(b => (b.mon ?? []).includes(goc)), []); for (const b of bo.slice(0, 2)) r.push(`Gom bộ ${b.ten}: gồm ${lietKe(b.mon.map(ten))}.`);
  if (i.cho_an) r.push('Cho linh thú ăn.'); return r;
}
function traGiuBan(c, i) {
  const n = c.nv.tuiDo?.[i.id] ?? 0, x = phanTui(c).find(y => y.i.id === i.id), can = canViec(c, i), ban = giaBan(i), viec = x?.viec ?? (can.length ? 'giu' : 'ban'), T = { dang: 'Giữ', giu: 'Nên giữ', dung: 'Giữ để dùng', tran: 'Giữ để dùng trong trận', lap: 'Giữ, lắp vào kinh mạch', ban: 'Bán được' };
  return tuVan(`${i.ten}: giữ hay bán`, [`${T[viec]} ${i.ten}${x?.vi ? `: ${x.vi}` : ''}.`, n ? `Ngươi có ${so(n, 0)} cái, bán chừng ${so(ban, 0)} linh thạch mỗi cái.` : `Trong túi ngươi chưa có món này. Bán thì được chừng ${so(ban, 0)} linh thạch mỗi cái.`, viec === 'ban' && can.length ? `Nếu định học ${lietKe([...TT.content.donPhuong.values()].filter(d => d.chu?.some(y => y.id === i.id)).slice(0, 2).map(d => ten(d.ra)), 'hoặc')} thì giữ lại.` : ''], { b: can.length ? can : ['Không thấy việc gì cần tới món này.'], nhom: [{ ten: 'Xem kỹ', mon: [dong1(i, deLay(c, i).cau)] }], lien: ['ban_do'], hoi: ['nên bán món nào trong túi'] });
}
function traDungGi(c, i) {
  const can = canViec(c, i), d = dungTheNao(c, i).filter(t => !/^(Trong các công thức|Ngươi chưa học công thức|Không thấy công thức)/.test(t)), x = (c.nv.tuiDo?.[i.id] ?? 0) > 0 ? phanTui(c).find(y => y.i.id === i.id) : null, cd = congDung(i);
  return tuVan(`${i.ten} dùng để làm gì`, [cd.length ? `${i.ten}: ${lietKe(cd)}.` : '', can[0] ? can[0] : !cd.length ? d[0] ?? 'Món này không thấy công dụng nào ngoài bán.' : '', x ? `Ngươi ${{ dang: 'đang dùng món này', giu: 'nên giữ', dung: 'nên dùng', tran: 'nên mang vào trận', lap: 'nên lắp vào', ban: 'có thể bán' }[x.viec]}: ${x.vi}.` : ''], { b: [...can.slice(1), ...d].slice(0, 7), nhom: [{ ten: 'Cách lấy', mon: [dong1(i, deLay(c, i).cau)] }], hoi: [`${i.ten} giữ hay bán`, `kiếm ${i.ten} ở đâu`] });
}
function traGia(c, i) {
  const l = deLay(c, i), n = c.nv.tuiDo?.[i.id] ?? 0; if (!i.gia) return tuVan(`Giá của ${i.ten}`, `${i.ten} không có giá gốc trong game, tức là không mua bán ở tiệm được.`, { nhom: [{ ten: 'Cách lấy', mon: [dong1(i, l.cau)] }] });
  const mua = i.gia * (i.loai === 'cong_phap' ? hang('economy.CONG_PHAP_BUY_MULT', 1.5) : 1), ban = giaBan(i);
  return tuVan(`Giá của ${i.ten}`, [`${i.ten} có giá gốc ${so(i.gia)} linh thạch.`, `Mua chừng ${so(mua, 0)}, bán được chừng ${so(ban, 0)} linh thạch ở đúng loại tiệm.`, n ? `Ngươi có ${so(n, 0)} cái, bán hết được chừng ${so(ban * n, 0)}.` : l.muc ? hoaDau(l.cau) + '.' : ''], { ghi: ['Giá thật lên xuống theo nơi, năm và quan hệ với chủ tiệm. Tiệm không chuyên loại này trả ít hơn.'], nhom: [{ ten: 'Xem kỹ', mon: [dong1(i, l.cau)] }], lien: ['ban_do'], hoi: [`${i.ten} giữ hay bán`] });
}
// --- Đánh thử bằng bộ mô phỏng trận của game, trên bản sao, không đụng gì tới kiếp đang chơi ---
const MUC_DICH = { lau_la: 'lâu la', thuong: 'địch thường', tinh_anh: 'tinh anh', boss: 'trùm (boss)' };
function danhThu(c, id, n = 6, nv = c.nv) {                       // { an } khi thần thức chưa nhìn thấu; { thang, n, mat, hiep }
  const R = goi('encounter/choice_risk', 'huntRisk', c.ctx, id, false); if (!R) return null; if (R.level === 'unknown') return { an: true };
  const f = L('combat/autoCombat')?.tocChien; let thang = 0, mat = 0, hiep = 0, dem = 0, gay = 0; const max = goi('combat/sheet', 'playerSheet', nv, TT.content)?.maxHp || 1;
  if (typeof f === 'function') for (let k = 0; k < n; k++) { const r = im(() => f({ ...c.ctx, run: { ...c.run, nhanVat: nv, nam: c.run.nam + k * .0013 } }, { enemyId: id }), null); if (!r) break; dem++; if (r.thang) thang++; mat += Math.min(1, (r.khiHuyetMat ?? 0) / max); hiep += r.nHiep ?? 0; gay += (r.stTa ?? 0) * (r.nHiep ?? 0); }
  return dem ? { thang, n: dem, mat: mat / dem, hiep: hiep / dem, gay: gay / dem, level: R.level } : { level: R.level, n: 0 };
}
const heKhac = h => { const f = L('character/kinh_mach')?.khac, all = Object.keys(L('kernel/labels')?.TEN_HE ?? {}); return f ? all.filter(x => x !== h && x !== 'vo_sac' && im(() => f(x, h), false)) : []; };
const noiO = (c, e) => { const h = goi('world/lookup', 'enemyHabitat', c.ctx, e.id); return h?.text ? (heLo() ? String(h.text) : boNoi(h.text, h.place?.name)).replace(/\.?$/, '.') : e.dia_hinh?.length ? `Sống ở ${tenDiaHinh(e.dia_hinh)}.` : 'Chỉ gặp trong sự kiện.'; };
const kyDich = e => { const s = JSON.stringify((e.chieu ?? []).map(x => im(() => TT.content.chieuDich.get(typeof x === 'string' ? x : x.id)))); return { doc: /"poison"/.test(s), chay: /"burn"/.test(s), mau: /"bleed"/.test(s), han: /"chill"/.test(s), giu: /khong_che/.test(s), hoi: /"regen"|hoi_phuc/.test(s), thu: /"dang":"thu"/.test(s) }; };
const coHieuUng = (i, k) => JSON.stringify([i.chieu, i.net, i.noi_tai]).includes(`"${k}"`);
function noiKetQua(c, e, r) {
  if (!r) return 'Chưa đọc được dự đoán trận của game.'; if (r.an) return `Thần thức của ngươi chưa nhìn thấu ${e.ten}, nên không đoán được thắng thua. Đừng liều khi chưa biết sức nó.`;
  if (!r.n) return { an_toan: 'Game đoán ngươi thắng mà không bị thương.', ngang_suc: 'Game đoán ngươi thắng nhưng bị thương.', hiem: 'Game đoán ngươi khó thắng.', tu_dia: 'Nó hơn ngươi quá xa, đừng đánh.' }[r.level] ?? '';
  const t = r.thang / r.n; return `Ước tính: đánh thử ${r.n} trận thì thắng ${r.thang}, mất trung bình ${so(r.mat * 100, 0)}% máu${r.hiep ? `, kéo dài chừng ${so(r.hiep, 0)} hiệp` : ''}. ${t >= .99 ? r.mat < .4 ? 'Đánh được, thắng dễ.' : 'Đánh được, nhưng nên lành thương trước.' : t >= .6 ? 'Đánh được nhưng dễ bị thương nặng, có lúc thua.' : t >= .3 ? 'Năm ăn năm thua, chưa nên đánh.' : 'Khó thắng, đừng đánh lúc này.'}`;
}
function doMang(c, e) {                                           // đồ nên mang khi đánh e (hoặc đánh boss nói chung)
  const k = e ? kyDich(e) : { giu: true, hoi: true, doc: true }, khac = e?.he?.[0] ? heKhac(e.he[0]) : [], co = dangLap(c), T = phanTui(c), nh = [];
  const tran = T.filter(x => x.viec === 'tran').sort((a, b) => b.i.pham_cap - a.i.pham_cap || b.uu - a.uu).slice(0, 5).map(x => dong1(x.i, [`có ${so(x.n, 0)}`, x.vi])); nh.push({ ten: 'Có sẵn trong túi, mang vào trận', mon: tran });
  const dung = f => ungVien(c, i => !co.has(i.id) && f(i)).map(i => ({ i, l: deLay(c, i) })).filter(x => x.l.muc <= 3).sort((a, b) => a.l.muc - b.l.muc || diemMon(c, b.i) - diemMon(c, a.i)).slice(0, 3);
  if (khac.length) { const lap = manhLuoi(c).filter(x => x.i.chieu && x.i.he?.some(h => khac.includes(h))); nh.push({ ten: `Chiêu hệ ${lietKe(khac.map(tenHe), 'hoặc')}, khắc nó`, mon: [...lap.map(x => dong1(x.i, 'đang lắp sẵn')), ...dung(i => i.chieu?.dang === 'cong' && i.he?.some(h => khac.includes(h))).map(x => dong1(x.i, [`sức ${so(uyLuc(x.i, c.nv.canhGioi, c.nv.tieuCanhGioi) * 100, 0)}%`, x.l.cau]))] }); }
  if (k.doc || k.chay || k.mau || k.giu) nh.push({ ten: 'Có Tịnh hóa, gỡ hiệu ứng xấu', mon: [...manhLuoi(c).filter(x => coHieuUng(x.i, 'cleanse')).map(x => dong1(x.i, 'đang lắp sẵn')), ...dung(i => coHieuUng(i, 'cleanse')).map(x => dong1(x.i, x.l.cau))] });
  const dan = chonTheo(c, { nhom: 'dan', tenNhom: 'đan dược', tc: 'hoi_mau' }); nh.push({ ten: 'Đan hồi máu giữa trận', mon: [...dan.co, ...dan.gan].filter(x => !tran.some(t => t.id === x.i.id)).slice(0, 3).map(dan.d) });
  return { nh, k, khac };
}
function traDanh(c, e, y = 'danh') {
  const r = danhThu(c, e.id, 8), nv = c.nv, l = (e.canh_gioi ?? 0) - nv.canhGioi, he = (e.he ?? []).map(tenHe), m = doMang(c, e), kn = [m.k.giu && 'khống chế', m.k.doc && 'độc', m.k.chay && 'thiêu đốt', m.k.mau && 'xuất huyết', m.k.han && 'hàn khí', m.k.hoi && 'hồi máu', m.k.thu && 'dựng thuẫn'].filter(Boolean), roi = [...new Set((e.roi ?? []).map(f => gon(f.add_item) ?? gon(f.roi_quy)).filter(Boolean))];
  const kh = m.khac.length ? `Khắc nó bằng chiêu hệ ${lietKe(m.khac.map(tenHe), 'hoặc')}.` : '', khu = heTa(c).filter(h => (e.he ?? []).some(x => im(() => L('character/kinh_mach').khac(x, h), false))), than = `${e.ten} là ${MUC_DICH[e.muc ?? 'thuong'] ?? 'địch'} ở ${tenCG(e.canh_gioi ?? 0, e.tieu_canh_gioi)}${he.length ? `, hệ ${lietKe(he)}` : ''}.`;
  const kl = y === 'o_dau' ? [than, noiO(c, e)] : y === 'he' ? [than, kh] : y === 'mang' ? [than, kh, m.nh[0].mon.length ? `Trong túi có ${lietKe(m.nh[0].mon.slice(0, 3).map(x => x.ten))} thì mang theo.` : ''] : [than, noiKetQua(c, e, r)];
  return tuVan(y === 'o_dau' ? `${e.ten} ở đâu` : y === 'mang' ? `Đánh ${e.ten} nên mang gì` : y === 'he' ? `${e.ten} hệ gì, khắc bằng gì` : `Đánh ${e.ten} được không`, kl, { b: [y === 'danh' ? kh : noiKetQua(c, e, r), khu.length ? `Nó khắc hệ ${lietKe(khu.map(tenHe))} của ngươi, nên ngươi ăn đòn đau hơn.` : '', kn.length ? `Nó hay dùng: ${lietKe(kn)}.` : '', y === 'o_dau' ? '' : noiO(c, e), roi.length ? `Có thể rơi: ${lietKe(roi.slice(0, 5).map(ten))}.` : '', l >= 1 ? `Nó hơn ngươi ${l} cảnh giới, uy áp làm ngươi đánh yếu và chịu đòn đau hơn.` : ''].filter(Boolean), nhom: m.nh, ghi: [r?.n ? 'Kết quả đánh thử lấy từ bộ mô phỏng trận của chính game, tính với đồ ngươi đang lắp. Đánh tay khéo thường tốt hơn.' : ''], lien: ['danh_boss', 'hieu_ung'], hoi: [y === 'mang' ? `đánh ${e.ten} được không` : `đánh ${e.ten} nên mang gì`, 'sao ta thua hoài'] });
}
function traSan(c) {
  const nv = c.nv, het = performance.now() + 900, ds = [...TT.content.enemies.values()].filter(e => (e.canh_gioi === nv.canhGioi || e.canh_gioi === nv.canhGioi - 1) && !['boss'].includes(e.muc) && e.loai !== 'tu_si' && (e.toc || e.dia_hinh?.length) && e.ten), loi = e => (e.roi ?? []).reduce((a, f) => a + (f.linh_thach ?? 0) + (f.add_item ? (monId(gon(f.add_item))?.gia ?? 0) * .5 * (typeof f.if?.chance === 'number' ? f.if.chance : .5) : 0), 0);
  const x = [], gan = im(() => c.ctx.world.info(c.run.viTri)?.diaHinh, []) ?? []; for (const e of ds.sort((a, b) => b.canh_gioi - a.canh_gioi || (b.dia_hinh ?? []).some(d => gan.includes(d)) - (a.dia_hinh ?? []).some(d => gan.includes(d)) || loi(b) - loi(a)).filter((e, i, a) => a.findIndex(z => z.ten === e.ten) === i)) { if (performance.now() > het && x.length > 4 || x.length >= 24) break; const r = danhThu(c, e.id, 3); if (r && !r.an && r.n) x.push({ e, r, l: loi(e) }); }
  const de = x.filter(z => z.r.thang === z.r.n && z.r.level === 'an_toan' || z.r.thang === z.r.n && z.r.mat < .5).sort((a, b) => b.l - a.l), vua = x.filter(z => !de.includes(z) && z.r.thang >= 2 && ['an_toan', 'ngang_suc'].includes(z.r.level)).sort((a, b) => a.r.mat - b.r.mat), kho = x.filter(z => z.r.thang === 0), d = z => ({ ten: z.e.ten, dich: z.e.id, ghi: [tenCG(z.e.canh_gioi), `mất chừng ${so(z.r.mat * 100, 0)}% máu`, z.e.dia_hinh?.length ? `ở ${tenDiaHinh(z.e.dia_hinh)}` : '', z.l ? `đồ rơi đáng chừng ${so(z.l, 0)} linh thạch` : ''].filter(Boolean).join(' · ') }); if (!x.length) return tuVan('Săn con nào vừa sức', 'Chưa đọc được con nào hợp cảnh giới của ngươi.', { lien: ['san_yeu'] });
  const tot = [...de, ...vua]; return tuVan('Săn con nào vừa sức', [tot.length ? `Vừa sức ngươi lúc này: ${lietKe(tot.slice(0, 3).map(z => z.e.ten))}.` : 'Lúc này con nào cùng cảnh giới cũng quá sức, chữa thương và thay đồ trước đã.', kho.length ? `Nên tránh ${lietKe(kho.slice(0, 2).map(z => z.e.ten))}.` : ''], { nhom: [{ ten: 'Thắng chắc', mon: de.slice(0, 5).map(d) }, { ten: 'Thắng được nhưng bị thương', mon: vua.slice(0, 5).map(d) }, { ten: 'Quá sức, tránh ra', mon: kho.slice(0, 3).map(d) }], b: ['Tới đúng vùng đất, bấm "Truy tìm" rồi chọn con muốn săn.'], ghi: ['Ước tính bằng cách đánh thử mỗi con 3 trận trong bộ mô phỏng của game.'], lien: ['san_yeu', 'danh_boss'] });
}
function traThua(c) {
  const nv = c.nv, km = c.kinhMach(), lap = manhLuoi(c), v = [], t = (muc, ten1, ghi1) => v.push({ muc, ten: ten1, xong: false, ghi: ghi1 }), ch = km?.chieu ?? [], can = ch.reduce((a, s) => a + (s.phi ?? 0) / ((s.hoi ?? 0) + 1), 0), ll = km?.linhLuc ?? 0;
  if (nv.thuongThe > 0) t(9, 'Đang bị thương mà vẫn đánh', 'chữa lành trước, mỗi bậc thương làm yếu đi');
  const chua = lap.filter(x => x.m.thong === false); if (chua.length) t(8, `${lietKe(chua.map(x => x.i.ten))} không có tác dụng`, 'chưa nối về đan điền, xếp lại cho liền');
  if (ch.length && can > ll * 1.05) t(7, 'Thiếu linh lực để tung chiêu', `muốn dùng đều các chiêu cần chừng ${so(can, 1)} linh lực mỗi lượt, ngươi chỉ có ${so(ll, 1)}. Thêm tâm pháp hoặc bỏ bớt chiêu đắt`); else if (ch.length < 3) t(6, 'Ít chiêu quá', `đang có ${ch.length} chiêu, linh lực dư không dùng hết`);
  if (!ch.some(s => ['thu', 'hoi_phuc'].includes(s.dang))) t(6, 'Không có chiêu đỡ đòn', 'lắp một món có chiêu thủ hoặc hồi phục để dựng thuẫn');
  const f = nv.fire?.id && monId(nv.fire.id), F = f && goi('character/fire', 'fireFitOf', nv, goi('character/fire', 'fireItemElements', f) ?? f.he); if (!f) t(4, 'Chưa có dị hỏa', 'dị hỏa hợp hệ làm chiêu cùng hệ mạnh hơn nhiều'); else if (F && F.fit !== 'match') t(5, `Dị hỏa ${f.ten} không hợp`, `chỉ nhân ${so(F.factor)}, lửa cùng hệ ${tenHeTa(c)} mới giúp mạnh`);
  if (!nv.natal?.item && nv.canhGioi >= 1) t(5, 'Chưa có bản mệnh pháp bảo', 'chọn một pháp khí cùng hệ rồi nuôi, nó mạnh dần theo thời gian');
  const yeu = lap.filter(x => x.i.chieu && x.i.pham_cap <= nv.canhGioi); if (yeu.length) t(6, `Chiêu của ${lietKe(yeu.map(x => x.i.ten))} yếu so với cảnh giới`, 'đồ phẩm thấp bị chặn sức, thay trước'); const khac = lap.filter(x => x.i.chieu?.dang === 'cong' && !cungHe(c, x.i) && !heVo(x.i)); if (khac.length && !lap.some(x => x.i.chieu?.dang === 'cong' && cungHe(c, x.i))) t(6, `Không có chiêu đánh nào cùng hệ ${tenHeTa(c)}`, `${lietKe(khac.map(x => x.i.ten))} khác hệ nên dị hỏa và linh căn không giúp được`);
  const tran = phanTui(c).filter(x => x.viec === 'tran'); if (tran.length < 2) t(3, 'Vào trận tay không', 'mang vài viên đan hồi máu và mấy lá phù'); if (!(nv.familiars ?? []).length) t(3, 'Chưa có linh thú', 'một con đi cùng vừa đánh vừa đỡ đòn'); else if (!nv.petSlot && !nv.familiarSlots?.some?.(Boolean)) t(5, 'Có linh thú mà chưa đeo ra trận', 'mở màn Ngự linh, đeo vào ô ra trận');
  v.sort((a, b) => b.muc - a.muc); const th = traThayMon(c), nh = th?.nhom?.slice(0, 3) ?? [];
  return tuVan('Vì sao ngươi hay thua', v.length ? [`Chỗ yếu nhất lúc này: ${v[0].ten.charAt(0).toLowerCase() + v[0].ten.slice(1)}.`, v[1] ? `Kế đó là ${v[1].ten.charAt(0).toLowerCase() + v[1].ten.slice(1)}.` : '', th?.nhom.length ? th.kl.split('. ')[0].replace(/\.?$/, '.') : ''] : ['Bộ đồ của ngươi không thấy chỗ hở lớn. Có lẽ ngươi đang đánh kẻ quá sức.'], { viec: v.slice(0, 7), nhom: nh, b: ['Trước khi đánh, xem dòng dự đoán trên màn: "khó thắng" thì bỏ qua.', 'Trong trận dựng thuẫn lúc địch sắp ra đòn, đừng dồn hết linh lực vào một chiêu.'], lien: ['chien_dau', 'kinh_mach', 'danh_boss'], hoi: ['giờ đi săn con nào vừa sức', 'nên thay món nào trước'] });
}
const LOAI_KHO = { doc: ['trúng độc', 'độc', 'poison'], chay: ['bị thiêu đốt', 'thiêu đốt', 'burn'], mau: ['chảy máu', 'xuất huyết', 'bleed'], han: ['dính hàn khí', 'hàn khí', 'chill'], giu: ['bị khống chế', 'khống chế', ''], linh_luc: ['cạn linh lực', '', ''] };
function traChong(c, k) {
  const co = dangLap(c), N = (f, n = 4) => ungVien(c, i => f(i)).map(i => ({ i, l: deLay(c, i) })).filter(x => x.l.muc <= 4).sort((a, b) => a.l.muc - b.l.muc || diemMon(c, b.i) - diemMon(c, a.i)).slice(0, n), d = g => x => dong1(x.i, [g?.(x.i), co.has(x.i.id) ? 'đang lắp' : x.l.cau]);
  if (k === 'linh_luc') { const km = c.kinhMach(), can = (km?.chieu ?? []).reduce((a, s) => a + (s.phi ?? 0) / ((s.hoi ?? 0) + 1), 0), A = chonTheo(c, { nhom: 'tam_phap', tenNhom: 'tâm pháp', tc: 'linh_luc' }), B = chonTheo(c, { nhom: 'dan', tenNhom: 'đan dược', tc: 'linh_luc_dan' }), x = A.gan[0] ?? A.co.find(z => !co.has(z.i.id)) ?? A.co[0]; return tuVan('Đỡ cạn linh lực giữa trận', [`Ngươi có ${so(km?.linhLuc ?? 0, 1)} linh lực mỗi lượt, dùng đều hết các chiêu thì cần chừng ${so(can, 1)}.`, can > (km?.linhLuc ?? 0) ? 'Nên thêm tâm pháp, hoặc bớt chiêu tốn nhiều.' : 'Như vậy là đủ, nếu vẫn cạn thì đừng tung chiêu đắt liên tục.', x ? `Tâm pháp nên có: ${x.i.ten} (${A.T.viet(x.v, x.i)} mỗi lượt), ${x.l.cau}.` : ''], { nhom: [{ ten: 'Tâm pháp cho nhiều linh lực', mon: [...A.co, ...A.gan].slice(0, 5).map(A.d) }, { ten: 'Đan hồi linh lực giữa trận', mon: [...B.co, ...B.gan].slice(0, 4).map(B.d) }, { ten: 'Chiêu tốn linh lực nhất đang lắp', mon: [...manhLuoi(c)].filter(z => z.i.chieu).sort((a, b) => b.i.chieu.phi - a.i.chieu.phi).slice(0, 3).map(z => dong1(z.i, `tốn ${so(z.i.chieu.phi)} mỗi lần`)) }], lien: ['linh_luc'] }); }
  const [ten1, ten2] = LOAI_KHO[k], go = N(i => coHieuUng(i, 'cleanse')), lap = go.find(x => co.has(x.i.id)), nen = go.find(x => !co.has(x.i.id)), thu1 = N(i => i.chieu?.dang === 'thu', 3), chi = N(i => (i.bi_dong?.chi_so?.than_thuc ?? 0) > 0 || (i.bi_dong?.chi_so?.dao_tam ?? 0) > 0, 3), nhanh = N(i => coHieuUng(i, 'haste') || coHieuUng(i, 'endure'), 3);
  return tuVan(`Cách chống khi ${ten1}`, [k === 'giu' ? 'Khống chế dính theo thần thức và chênh cảnh giới, nên tăng thần thức và mang chiêu Tịnh hóa để gỡ.' : `Trong trận không có đan nào gỡ ${ten2}. Phải có chiêu Tịnh hóa để gỡ, hoặc dựng thuẫn và đánh nhanh.`, lap ? `Ngươi đang lắp ${lap.i.ten} có Tịnh hóa, nhớ dùng khi dính.` : nen ? `Dễ có nhất là ${nen.i.ten}, ${nen.l.cau}.` : ''], { nhom: [{ ten: 'Có Tịnh hóa, gỡ hiệu ứng xấu', mon: go.map(d(i => i.chieu ? `chiêu ${i.chieu.ten}` : '')) }, ...(k === 'giu' ? [{ ten: 'Tăng thần thức hoặc đạo tâm', mon: chi.map(d(i => Object.entries(i.bi_dong.chi_so).map(([a, b]) => `+${so(b)} ${tenCS(a)}`).join(', '))) }, { ten: 'Lấy lại lượt hoặc không gục', mon: nhanh.map(d()) }] : [{ ten: 'Dựng thuẫn đỡ đòn', mon: thu1.map(d()) }])], b: [k === 'giu' ? 'Cho linh thú hoặc khôi lỗi ra trận: nó đỡ bớt khống chế thay ngươi.' : 'Độc, đốt, chảy máu ăn máu theo từng lượt, nên trận càng ngắn càng lợi.', 'Địch hơn cảnh giới thì hiệu ứng dính ngươi nhiều hơn, nên tránh kẻ hơn mình một bậc.'], lien: ['hieu_ung'], hoi: ['đánh boss cần mang gì'] });
}
function traMangBoss(c) { const m = doMang(c, null), n = m.nh.find(x => x.mon.length); return tuVan('Đánh trùm cần mang gì', ['Mang đan hồi máu, vài lá phù, một chiêu thủ và một chiêu Tịnh hóa.', n ? `Trước hết là ${lietKe(n.mon.slice(0, 3).map(x => x.ten))}.` : ''], { nhom: m.nh, b: ['Lành thương, đầy máu rồi mới vào.', 'Trùm hay khống chế và hồi máu: giữ Tịnh hóa cho lúc bị giữ, dùng Tuyệt hồi khi nó hồi.'], lien: ['danh_boss', 'hieu_ung'], hoi: ['nên mang phù gì theo'] }); }
function traHe(c, h) { const kh = heKhac(h), bi = Object.keys(L('kernel/labels')?.TEN_HE ?? {}).filter(x => x !== h && x !== 'vo_sac' && im(() => L('character/kinh_mach').khac(h, x), false)); return tuVan(`Hệ ${tenHe(h)} khắc gì, bị gì khắc`, [bi.length ? `Hệ ${tenHe(h)} khắc hệ ${lietKe(bi.map(tenHe))}, đánh vào thì đau hơn.` : `Hệ ${tenHe(h)} không khắc hệ nào.`, kh.length ? `Nó bị hệ ${lietKe(kh.map(tenHe))} khắc.` : 'Không hệ nào khắc nó.'], { lien: ['khac_he', 'chon_do'] }); }
function traHoSo(c) { const t = manhLuoi(c); return tuVan('Nhân vật của ngươi', [`${c.nv.ten}, ${tenCG(c.nv.canhGioi, c.nv.tieuCanhGioi)}.`, c.dongLinhCan()], { b: [c.dongTheChat(), c.dongTho(), c.dongTuVi?.()?.[0], c.dongChiSo(), c.dongTien(), c.dongTong(), c.dongNghe(), c.dongDiHoa(), c.dongBanMenh(), c.dongLinhLuc(), c.dongKinhMach()].flat().filter(Boolean), nhom: [{ ten: 'Đang lắp trên kinh mạch', mon: t.map(x => dong1(x.i, tenPham(x.i.pham_cap))) }], hoi: ['bây giờ nên làm gì', 'nên thay món nào trước'] }); }
// ===== Vé hỏi mèo: trả linh thạch một lần, dùng hết kiếp. Vé và nợ nằm trong save của kiếp, công tắc nằm trong máy. =====
const thuPhi = () => VE_OK && kho.doc('thu_phi', true) !== false;
let VE_OK = false, VE_LOI = '';                                  // chưa đăng ký được lệnh trả tiền thì coi như miễn phí, không khóa ai
const HAN_VE = [5, 10, 15, 30, 50, 100], LOAI_GIA = ['phap_khi', 'cong_phap', 'dan_duoc'];
const soVe = c => (c ? c.run : im(() => TT.state().run))?.modData?.[ID] ?? {};
const tronGia = n => { const b = 10 ** Math.max(0, Math.floor(Math.log10(n)) - (n >= 9500 ? 1 : 0)); return Math.max(10, Math.round(n / b) * b); };
let NHO_GIA = null;
function giaVe(cg) {                                             // 30% giá trung vị của pháp khí, công pháp, đan dược cùng cảnh giới
  const n = TT.content.items.size; if (NHO_GIA?.n !== n) {
    const m = new Map(); for (const i of TT.content.items.values()) if (LOAI_GIA.includes(i.loai) && i.canh_gioi !== undefined && i.gia > 0) (m.get(i.canh_gioi) ?? m.set(i.canh_gioi, []).get(i.canh_gioi)).push(i.gia);
    NHO_GIA = { n, m, ra: [] };
  }
  const { m, ra } = NHO_GIA;
  for (let k = ra.length; k <= cg; k++) {
    const a = (m.get(k) ?? []).sort((x, y) => x - y), h = a.length >> 1, tv = a.length >= 3 ? (a.length % 2 ? a[h] : (a[h - 1] + a[h]) / 2) : 0, truoc = ra[k - 1];
    ra.push(Math.max(truoc ?? 0, tronGia(tv ? tv * .3 : truoc ? truoc * 2.5 : 20)));   // cảnh giới cao hơn không bao giờ rẻ hơn
  }
  return ra[cg];
}
const giaChiu = cg => Math.round(giaVe(cg) * 1.2);
const hanChiu = cg => HAN_VE[cg] ?? Math.max(100, Math.round((L('kernel/realms')?.CANH_GIOI?.[cg]?.thoNguyen ?? 2000) * .05));
// { loai: 'tat' | 'chua' | 'co' | 'no' | 'khoa', no, han, con }
function trangVe(c) {
  if (!thuPhi()) return { loai: 'tat' };
  const v = soVe(c), nam = (c ? c.run : im(() => TT.state().run))?.nam ?? 0;
  if (!v.ve) return { loai: 'chua' }; if (!v.no) return { loai: 'co' };
  return { loai: nam > v.no.han ? 'khoa' : 'no', no: v.no.so, han: v.no.han, con: v.no.han - nam };
}
const duVe = c => ['tat', 'co', 'no'].includes(trangVe(c).loai);
let KQ_VE = '';                                                  // vì sao lệnh gần nhất bị từ chối
function lenhVe(ctx, { viec, gia } = {}) {                       // chạy trong lệnh chính thức của game; ném lỗi hay từ chối thì không trừ gì
  KQ_VE = ''; const run = ctx.run, nv = run?.nhanVat, v = run?.modData?.[ID] ?? {}, tu = t => { KQ_VE = t; return 'khong_tick'; };
  if (!nv || run.ketThuc) return tu('Chưa có kiếp đang chơi.');
  const cg = nv.canhGioi, tien = Number(nv.linhThach) || 0, tra = n => { nv.linhThach = tien - n; };
  const thieu = n => `Không đủ linh thạch: cần ${so(n, 0)}, ngươi có ${so(Math.floor(tien), 0)}.`;
  let moi;
  if (viec === 'mua' || viec === 'chiu') {
    if (v.ve) return tu('Kiếp này ngươi đã có vé rồi.');
    const g = viec === 'mua' ? giaVe(cg) : giaChiu(cg); if (!(g > 0)) return tu('Chưa tính được giá vé.'); if (gia !== g) return tu('Giá vé vừa đổi, xem lại rồi bấm lần nữa.');
    if (viec === 'mua') { if (tien < g) return tu(thieu(g)); tra(g); moi = { ve: { cg, gia: g, nam: run.nam } }; }
    else moi = { ve: { cg, gia: g, nam: run.nam }, no: { so: g, han: run.nam + hanChiu(cg) } };
  } else if (viec === 'tra') { if (!v.no) return tu('Ngươi không nợ gì.'); if (tien < v.no.so) return tu(thieu(v.no.so)); tra(v.no.so); moi = { ve: v.ve }; }
  else if (viec === 'nhac') { if (!v.no || v.no.nhac) return 'khong_tick'; moi = { ...v, no: { ...v.no, nhac: 1 } }; }
  else return tu('Lệnh lạ.');
  (run.modData ??= {})[ID] = moi; return 'khong_tick';
}
function goiVe(viec, gia) {                                      // trả '' nếu xong, hoặc câu nói vì sao không được
  KQ_VE = 'Game chưa nhận lệnh lúc này, thử lại sau.'; const truoc = JSON.stringify(soVe());
  try { TT.game.modAction(ID, 've', { viec, gia }); } catch (e) { ghi('vé', String(e?.stack ?? e)); return 'Chưa làm được: ' + (e?.message ?? e); }
  return KQ_VE || (JSON.stringify(soVe()) === truoc ? 'Game chưa ghi nhận, linh thạch chưa bị trừ. Thử lại sau.' : '');
}
const namHan = h => 'năm ' + so(Math.floor(h), 0);
async function bamVe(viec) {                                     // hỏi lại, ghi rõ giá và còn lại bao nhiêu, rồi mới trừ
  const c = taoC(); if (!c.nv) { im(() => MOD.ui.toast('Vào một kiếp rồi mới mua vé được.')); return false; }
  const cg = c.nv.canhGioi, tien = Math.floor(c.nv.linhThach ?? 0), no = soVe(c).no, gia = viec === 'mua' ? giaVe(cg) : viec === 'chiu' ? giaChiu(cg) : no?.so ?? 0;
  if (viec !== 'chiu' && tien < gia) { im(() => MOD.ui.toast(`Không đủ linh thạch: cần ${so(gia, 0)}, ngươi có ${so(tien, 0)}.${viec === 'mua' ? ' Có thể lấy vé trước, trả sau.' : ''}`)); return false; }
  const h = viec === 'chiu' ? { title: 'Lấy vé trước, trả sau?', text: `Nhận vé ngay, chưa trừ gì, ngươi vẫn còn ${so(tien, 0)} linh thạch. Phải trả ${so(gia, 0)} linh thạch trong ${so(hanChiu(cg), 0)} năm, tới ${namHan(c.run.nam + hanChiu(cg))}. Trả sớm lúc nào cũng được. Quá hạn thì phần của vé tạm khóa tới khi trả đủ, không thêm lãi.`, ok: 'Lấy vé' }
    : viec === 'mua' ? { title: 'Mua vé hỏi mèo?', text: `Giá ${so(gia, 0)} linh thạch. Ngươi có ${so(tien, 0)}, mua xong còn ${so(tien - gia, 0)}. Vé dùng tới hết kiếp này.`, ok: 'Mua' }
    : { title: 'Trả nợ vé hỏi mèo?', text: `Trả ${so(gia, 0)} linh thạch. Ngươi có ${so(tien, 0)}, trả xong còn ${so(tien - gia, 0)}. Trả xong thì vé dùng tới hết kiếp.`, ok: 'Trả' };
  if (!await (MOD.ui.confirm ?? TT.ui.confirm)(h)) return false;
  const loi = goiVe(viec, gia); im(() => MOD.ui.toast(loi || (viec === 'tra' ? 'Đã trả đủ. Vé dùng tới hết kiếp này.' : 'Đã có vé hỏi mèo cho kiếp này.'))); return !loi;
}
// Trước hạn một năm thì nhắc một lần. Bế quan nhảy qua cả hạn thì cũng chỉ nhắc một lần.
function nhacNo() {
  const t = trangVe(null); if (!t.no || t.con > 1 || soVe().no?.nhac) return;
  if (goiVe('nhac')) return;
  im(() => MOD.ui.toast(t.loai === 'khoa' ? `Vé hỏi mèo đã quá hạn trả ${so(t.no, 0)} linh thạch, phần của vé tạm khóa. Trả lúc nào thì mở lại lúc đó.` : `Vé hỏi mèo sắp tới hạn: còn chưa tới một năm để trả ${so(t.no, 0)} linh thạch.`));
}
// ===== Tra tên trong kho game đang chạy (gồm cả thứ do mod thêm) và ghép câu trả lời =====
const LOAI_TEN = { item: 'Vật phẩm', enemy: 'Kẻ địch', npc: 'Nhân vật', the_chat: 'Thể chất', tn: 'Thuật ngữ', toc: 'Yêu tộc', noi: 'Địa điểm, sự kiện', phai: 'Phái', cg: 'Cảnh giới', bo: 'Bộ món', bi_canh: 'Bí cảnh' };
let CHI_TEN = null;
function lapTen() {
  if (CHI_TEN && CHI_TEN.n === TT.content.items.size) return CHI_TEN;
  const m = new Map(), them = (loai, x, t = x?.ten ?? x?.name) => { if (!t || typeof t !== 'string') return; const k = chuan(t); if (!k) return; (m.get(k) ?? m.set(k, []).get(k)).push({ loai, x, ten: t }); };
  const quet = (map, f) => im(() => { for (const x of map?.values?.() ?? []) f(x); });
  const C = TT.content; quet(C.items, x => them('item', x)); quet(C.enemies, x => them('enemy', x)); quet(C.npc, x => { them('npc', x); if (x.goi) them('npc', x, x.goi); }); quet(C.theChat, x => them('the_chat', x)); quet(C.thuatNgu, x => them('tn', x)); quet(C.tocYeu, x => them('toc', x)); quet(C.itemSets, x => them('bo', x)); quet(C.realmTemplates, x => them('bi_canh', x)); quet(C.encounters, x => x.dia_diem && them('noi', x)); quet(C.schools, x => them('phai', x));
  im(() => L('kernel/realms').CANH_GIOI.forEach((r, i) => them('cg', { ...r, i })));
  return CHI_TEN = { m, n: C.items.size, ds: [...m.keys()] };
}
const TU_TRA = new Set('o dau kiem mua ban la gi roi tu san danh gia cong dung tac dung cach che luyen lay tim cho nao de lam sao the nao con mon do vat ai co tot khong bao nhieu tien thong tin tra cuu xem ve o'.split(' '));
function timTen(cau) {
  const T = lapTen(), q = tach(cau), k = q.map(x => x.k); let tot = null;
  for (let d = Math.min(8, k.length); d >= 1 && !tot; d--) for (let i = 0; i + d <= k.length; i++) {
    const s = k.slice(i, i + d).join(' '); if (!T.m.has(s)) continue; const du = k.filter((_, j) => j < i || j >= i + d);
    if (d === 1 && du.some(w => !NHE.has(w) && !TU_TRA.has(w))) continue;
    // gõ có dấu thì ưu tiên tên khớp dấu
    const g = q.slice(i, i + d).map(x => x.d || x.k).join(' '), ds = T.m.get(s), khop = ds.filter(e => sach(e.ten) === g); tot = { ds: khop.length ? khop : q.slice(i, i + d).some(x => x.d) && d <= 2 ? [] : ds, d, du }; if (!tot.ds.length) tot = null; else break;
  }
  if (tot) return { ...tot, gan: false };
  const loi = k.filter(w => !TU_TRA.has(w)).join(' '); if (loi.length < 6) return null;
  let b = null; const max = loi.length >= 12 ? 3 : loi.length >= 8 ? 2 : 1;
  for (const s of T.ds) { if (Math.abs(s.length - loi.length) > max) continue; const l = lech(loi, s, max); if (l <= max && (!b || l < b.l)) b = { s, l }; }
  return b ? { ds: T.m.get(b.s), d: b.s.split(' ').length, du: [], gan: k.join(' ') !== b.s } : null;
}
// Mod hay có một món nhiều bậc trùng tên: chỉ giữ một. Ưu tiên bậc người chơi đang giữ, rồi bậc cao nhất dùng được, chưa dùng được bậc nào thì lấy bậc thấp nhất
function gopBac(ds, c = taoC()) {
  const cg = c?.nv?.canhGioi ?? 0, r = [], giu = i => im(() => c.nv.tuiDo?.[i.id] > 0 || (c.nv.kinhMach?.manh ?? []).some(m => m.item === i.id) || Object.values(c.nv.trangBi ?? {}).includes(i.id), false), hon = (a, b) => { const ga = giu(a.x), gb = giu(b.x); if (ga !== gb) return ga; const x = a.x.canh_gioi ?? 0, y = b.x.canh_gioi ?? 0; return x <= cg && y <= cg ? x > y || x === y && (a.x.pham_cap ?? 0) > (b.x.pham_cap ?? 0) : x < y; };
  for (const e of ds) { const i = e.loai === 'item' ? r.findIndex(k => k.loai === 'item' && k.ten === e.ten) : -1; if (i < 0) r.push(e); else if (hon(e, r[i])) r[i] = e; } return r;
}
const UU = ['item', 'enemy', 'npc', 'cg', 'the_chat', 'bi_canh', 'toc', 'phai', 'bo', 'noi', 'tn'];
function theThucThe(e, c) {                                      // thẻ tra cứu cho một thứ
  if (e.loai === 'item' && c?.nv) { const m = thu('Hỏi một món', () => timMon(c, e.x.id)); if (m) return { ...m, kieu: 'item', can: thu('Cần cho việc gì', () => canViec(c, e.x), []) }; }
  const x = e.x, d = [], tu = coMod(MOD_VG) && String(x.id ?? '').includes(MOD_VG) ? ' · do mod Vạn Giới thêm' : ''; let phu = LOAI_TEN[e.loai] + tu, chu = x.mo_ta ?? x.nghia ?? x.tinh ?? '';
  if (e.loai === 'item') {
    phu = [(L('kernel/labels')?.TEN_LOAI_ITEM?.[x.loai] ?? x.loai), tenPham(x.pham_cap), x.canh_gioi !== undefined ? tenCG(x.canh_gioi) : ''].filter(Boolean).join(' · ') + tu;
    for (const [k, t] of Object.entries(TIEU)) { if (['pham', 'gia', 're', 'uy'].includes(k)) continue; if (k === 'linh_luc' && !['cong_phap', 'phap_khi'].includes(x.loai)) continue; const v = im(() => t.tinh(x, Math.max(x.canh_gioi ?? 0, 2), 0), 0); if (v > 0) d.push([t.ten, t.viet(v, x)]); }
    if (x.chieu) d.push(['Chiêu', `${x.chieu.ten}: uy ${so(x.chieu.uy)}, tốn ${so(x.chieu.phi)} linh lực, hồi ${so(x.chieu.hoi)} lượt`]);
    if (x.gia) d.push(['Giá gốc', so(x.gia) + ' linh thạch']);
    const ct = congThuc(x.id); if (ct) d.push(['Cách chế', ct]);
    if (x.day) { const p = im(() => TT.content.donPhuong.get(x.day)); if (p) d.push(['Dạy chế', ten(p.ra)]); }
    const n = c?.ctx ? nguonMon(c, x.id) : null; if (n) d.push(['Kiếm ở đâu', n.join(' ')]);
    if (c?.nv && (x.canh_gioi ?? 0) > c.nv.canhGioi) d.push(['Lưu ý', `Cần ${tenCG(x.canh_gioi)}, ngươi chưa dùng được.`]); else if (c?.nv?.tuiDo?.[x.id]) d.push(['Trong túi', `Ngươi có ${c.nv.tuiDo[x.id]}`]);
  } else if (e.loai === 'enemy') {
    phu = ['Kẻ địch', tenCG(x.canh_gioi ?? 0, x.tieu_canh_gioi), (x.he ?? []).map(tenHe).join(', ')].filter(Boolean).join(' · ') + tu;
    const khac = { kim: 'hoa', moc: 'kim', thuy: 'tho', hoa: 'thuy', tho: 'moc', loi: 'kim', phong: 'kim', bang: 'tho', am: 'tho' }[x.he?.[0]]; if (khac) d.push(['Khắc bằng', `chiêu hệ ${tenHe(khac)}`]);
    const r = (x.roi ?? []).map(y => monId(gon(y.add_item) ?? gon(y.id) ?? gon(y.item))?.ten).filter(Boolean); if (r.length) d.push(['Có thể rơi', [...new Set(r)].slice(0, 8).join(', ')]);
    const h = c?.ctx ? goi('world/lookup', 'enemyHabitat', c.ctx, x.id) : null; if (h?.text) d.push(['Ở đâu', heLo() ? h.text : boNoi(h.text, h.place?.name)]); if (x.ngu_linh) d.push(['Thu phục', 'được, bằng món ngự linh hợp loài']);
    if (c?.nv) { const l = (x.canh_gioi ?? 0) - c.nv.canhGioi; d.push(['So với ngươi', l >= 2 ? 'hơn từ hai cảnh giới: đừng đánh' : l === 1 ? 'hơn một cảnh giới: rất nguy hiểm' : l === 0 ? 'ngang cảnh giới' : 'thấp hơn ngươi']); }
  } else if (e.loai === 'npc') { const cg = Array.isArray(x.canh_gioi) ? x.canh_gioi[0] : x.canh_gioi; phu = ['Nhân vật', x.goi && x.goi !== e.ten ? x.goi : '', cg !== undefined ? tenCG(cg) : ''].filter(Boolean).join(' · ') + tu; }
  else if (e.loai === 'cg') { d.push(['Thọ tối đa', so(x.thoNguyen, 0) + ' năm'], ['Tu vi mỗi tầng', so(x.tuViMoiTieu, 0) + ' trở lên'], ['Tốc độ đi', '×' + so(x.tocDoDiLai)]); if (x.tiLeDotPha) d.push(['Tỉ lệ gốc để lên', pt(x.tiLeDotPha)]); chu ||= `Cảnh giới thứ ${x.i + 1} trong game đang chạy.`; }
  else if (e.loai === 'bi_canh') chu ||= x.text ?? x.gioi_thieu ?? 'Bí cảnh.';
  else if (e.loai === 'noi') { chu = String(x.text ?? '').replace(/\{[^}]*\}/g, '…').trim().slice(0, 260); const k = (x.ke_hang ?? []).map(h => L('kernel/labels')?.TEN_LOAI_ITEM?.[h.loai] ?? h.loai); if (k.length) d.push(['Bán', [...new Set(k)].join(', ')]); }
  return { loai: 'the', ten: e.ten, phu, chu: typeof chu === 'string' ? chu.trim() : '', dong: d, item: e.loai === 'item' ? x.id : null, dich: e.loai === 'enemy' ? x.id : null, kieu: e.loai };
}
const giaiBai = (e, c) => { const chuoi = f => { const v = typeof f === 'function' ? im(() => f(c), '') : f; return Array.isArray(v) ? v.filter(Boolean).map(x => dien(x, c)) : v ? [dien(v, c)] : []; };
  return { loai: 'bai', id: e.id, ten: e.ten, nhom: e.nhom, kl: chuoi(e.kl).join(' '), tt: c.nv && e.tt ? chuoi(e.tt) : [], bang: e.bang ? im(() => e.bang(c), []) : [], b: (e.b ?? []).map(x => dien(x, c)), vi: chuoi(e.vi).join(' '), lien: (e.lien ?? []).map(i => KT.find(x => x.id === i)).filter(x => x && (!x.khi || coMod(x.khi)) && (!x.neu || im(x.neu, false))).map(x => ({ id: x.id, ten: x.ten })), nghe: e.nghe }; };
const HOI_GIO = /\b(bay gio|gio|luc nay|hien tai|tiep theo|tiep|ke tiep)\b.*\b(lam gi|nen lam|lam j|di dau)\b|\b(lam gi|nen lam gi)\b.*\b(bay gio|luc nay|tiep|gio|tiep theo)\b|^(nen )?lam gi (day|bay gio|tiep)$/;
const CAN_NHAN_VAT = /\b(nen (thay|dung|xai|mua|hoc|ban|mang|nuoi|lay|luyen|che|vao|dot pha|lap)|hop (voi )?(ta|minh)|cua (ta|minh)|sao ta|ta dang|trong tui|du tho|bao lau nua|bay gio|vua suc|voi ta|cai nao hon|lay do gi)\b/;   // chưa có nhân vật thì không tính được
const NGUONG = .29, CHAC = .42;
function traLoi(cau, c = taoC(), { nho = false } = {}) {         // nho: nhớ câu này để câu sau hỏi nối được
  cau = String(cau ?? '').slice(0, 240);                          // dán nhầm cả đoạn văn thì chỉ đọc phần đầu, khỏi treo trang
  const s = chuan(cau), y = s && !HOI_GIO.test(s) ? thu('Hiểu câu hỏi', () => yDinh(cau, c, nho)) : null; let kq;
  if (!y?.khoi && !c?.nv && CAN_NHAN_VAT.test(s)) { const cd = thu('Tìm chủ đề', () => timChuDe(cau, dangDung()), []) ?? []; return { cau, khoi: [tuVan('Câu này cần có nhân vật', 'Vào một kiếp rồi hỏi lại. Lúc đó mèo đọc cảnh giới, linh căn, túi đồ của ngươi để trả lời đúng cho ngươi.', { hoi: [] })], goiY: cd.slice(0, 3).map(x => ({ id: x.id, ten: x.e.ten })), biet: true }; }
  if (y?.khoi) { const cd = thu('Tìm chủ đề', () => timChuDe(cau, dangDung()), []) ?? [], lien = new Set((y.khoi.lien ?? []).map(x => x.id)); kq = { cau, khoi: [y.khoi], goiY: cd.filter(x => !lien.has(x.id)).slice(0, 3).map(x => ({ id: x.id, ten: x.e.ten })), biet: true }; }
  else kq = traLoiGoc(cau, c);
  if (nho) im(() => nhoNgu(kq, y)); return kq;
}
function traLoiGoc(cau, c) {
  const s = chuan(cau), kq = { cau, khoi: [], goiY: [], biet: true }; if (!s) return kq;
  if (HOI_GIO.test(s)) { const v = bayGio(c); if (v.length) kq.khoi.push({ loai: 'bay_gio', viec: v }); }
  const y = thu('Xếp hạng món', () => hieuXepHang(cau)), xh = y && thu('Xếp hạng món', () => traLoiXepHang(y, c)); if (xh) kq.khoi.push({ loai: 'xep_hang', ...xh });
  const cd = thu('Tìm chủ đề', () => timChuDe(cau, dangDung()), []) ?? [], th = thu('Tra tên trong game', () => timTen(cau));
  if (th?.gan && /\b(con gi|la ai)\b/.test(s)) th.ds = th.ds.filter(e => e.loai !== 'item');
  const the = !th || xh ? [] : gopBac(th.ds, c).sort((a, b) => UU.indexOf(a.loai) - UU.indexOf(b.loai)).slice(0, 3).map(e => ({ ...theThucThe(e, c), gan: th.gan }));
  const chinh = cd[0], du = th?.du.filter(w => !NHE.has(w) && !TU_TRA.has(w)).length ?? 9, chiTen = the.length && the[0].kieu !== 'tn' && (du === 0 || (th.d >= 3 && du <= 1)) && !(cd[0]?.diem > .75 && th.d < 3 && !(the[0].kieu === 'cg' && du === 0)), laAi = !the.length && /\b(la ai|la con gi)$/.test(s) && !(chinh?.diem > .7);
  if (chiTen) kq.khoi.push(...the);
  if (chinh && chinh.diem >= NGUONG && !laAi && !(chiTen && the[0].kieu === 'item' && !the[0].gan) && !(kq.khoi[0]?.loai === 'bay_gio' && chinh.diem < .8) && !(chiTen && chinh.diem < .5) && !(xh && chinh.diem < .5)) { kq.khoi.push({ ...giaiBai(chinh.e, c), diem: chinh.diem, ngo: chinh.diem < CHAC }); }
  if (!chiTen && the.length && (!kq.khoi.length || th.d >= 2 && !kq.khoi.some(k => k.loai === 'xep_hang'))) { const tb = kq.khoi.find(k => k.loai === 'bai'), tt = tb ? chuan(tb.ten) : '';   // tên trùng một khúc của chính bài đang trả lời ("kiếm linh" trong "kiếm linh thạch") thì không phải người chơi hỏi về nó
    kq.khoi.push(...the.filter(x => !tt || x.kieu === 'tn' || !x.ten || !tt.includes(chuan(x.ten))).slice(0, 2)); }
  kq.goiY = cd.filter(x => !kq.khoi.some(k => k.id === x.id)).slice(0, 4).map(x => ({ id: x.id, ten: x.e.ten }));
  kq.biet = kq.khoi.length > 0; return kq;
}
// Câu chưa biết: giữ trong máy, tối đa 200 câu, để người chơi chép gửi đi
const chuaBiet = { doc: () => kho.doc('chua_biet', []), them(q) { const d = chuaBiet.doc().filter(x => x.q !== q); d.unshift({ q, ngay: new Date().toISOString().slice(0, 10), pb: TT?.gameVersion ?? '' }); kho.ghi('chua_biet', d.slice(0, 200)); }, xoa: () => kho.ghi('chua_biet', []) };
// ===== Hiểu người chơi muốn gì: bóc tên trong câu, nhận loại câu hỏi, nhớ câu trước để hỏi nối =====
const NGU = { mon: null, dich: null, ds: [], y: '' };             // món, con địch, danh sách món vừa nhắc
const moHoi = () => { NGU.mon = NGU.dich = null; NGU.ds = []; NGU.y = ''; };
let TU_TEN = null;
const tuTen = () => { const T = lapTen(); if (TU_TEN?.T !== T) TU_TEN = { T, s: new Set(T.ds.flatMap(x => x.split(' '))) }; return TU_TEN.s; };
const tungChu = (a, b) => { const x = a.split(' '), y = b.split(' '); return x.length !== y.length || x.every((w, i) => lech(w, y[i], 1) <= 1); };   // mỗi chữ sai nhiều nhất một lỗi, để "Hàn" không thành "Thanh"
const khopDau = (q, t) => { const w = sach(t).split(' '); return q.every((x, i) => !x.d || x.d === w[i]); };
// Mọi tên món, tên địch có trong câu, theo thứ tự xuất hiện
function cacTen(cau, c0 = taoC()) {
  const T = lapTen(), q = tach(cau), k = q.map(x => x.k), dung = k.map(() => false), ra = [], CO = new Set(['item', 'enemy']);
  const nhan = (i, d, e, gan) => { for (let j = i; j < i + d; j++) dung[j] = true; ra.push({ i, d, loai: e.loai, x: e.x, ten: e.ten, gan }); };
  for (let d = Math.min(8, k.length); d >= 1; d--) for (let i = 0; i + d <= k.length; i++) {
    if (dung.slice(i, i + d).some(Boolean)) continue; const s = k.slice(i, i + d).join(' '), ds = T.m.get(s)?.filter(e => CO.has(e.loai)); if (!ds?.length || s === 'kiem linh' && /^(thach|duoc|can|khi|luc|vat|thu|dia|dan|hoa)$/.test(k[i + d] ?? '')) continue;
    const g = q.slice(i, i + d), kh = ds.filter(e => khopDau(g, e.ten)); if (d === 1 && !(kh.length && (g[0].d || k.length <= 2) && kh.some(e => sach(e.ten) === g[0].d || !g[0].d))) continue; if (d === 2 && !kh.length) continue; const c = gopBac(kh.length ? kh : ds, c0).sort((a, b) => UU.indexOf(a.loai) - UU.indexOf(b.loai)); nhan(i, d, c[0], false);
  }
  // gõ sai: chỉ thử đoạn có ít nhất một chữ lạ
  CHI_MUC ??= lapChiMuc(KT); const tt = tuTen(), la = w => w.length > 1 && !NHE.has(w) && !(CHI_MUC.idf.has(w) && tt.has(w)); let tot = [];
  for (let d = Math.min(5, k.length); d >= 2; d--) for (let i = 0; i + d <= k.length; i++) {
    if (dung.slice(i, i + d).some(Boolean) || !k.slice(i, i + d).some(la)) continue; const s = k.slice(i, i + d).join(' '); if (s.length < 7) continue; const max = s.length >= 16 ? 2 : 1;
    for (const t of T.ds) { if (Math.abs(t.length - s.length) > max || t[0] !== s[0] && s.length < 10) continue; const l = lech(s, t, max); if (l > max || !tungChu(s, t)) continue; const e = gopBac(T.m.get(t).filter(e => CO.has(e.loai)), c0)[0]; if (e) tot.push({ i, d, e, l: l - t.length * .02 }); }
  }
  for (const x of tot.sort((a, b) => a.l - b.l)) if (!dung.slice(x.i, x.i + x.d).some(Boolean)) nhan(x.i, x.d, x.e, true);
  ra.sort((a, b) => a.i - b.i); ra.du = q.filter((_, j) => !dung[j]).map(x => x.k); return ra;
}
const cgTrong = s => im(() => { let t; L('kernel/realms').CANH_GIOI.forEach((r, i) => { const k = boDau(r.ten).toLowerCase(), v = (' ' + s + ' ').lastIndexOf(' ' + k + ' '); if (v >= 0 && (!t || v > t.v)) t = { i, v }; }); if (!t && / kim dan /.test(' ' + s + ' ')) return 3; return t?.i; });
const heTrong = s => im(() => Object.entries(L('kernel/labels').TEN_HE).find(([k, t]) => k !== 'vo_sac' && new RegExp('\\b(he|linh can|can|thuoc tinh) ' + boDau(String(t)).toLowerCase() + '\\b').test(s))?.[0]);
const ngheTrong = s => dsNghe().map(n => [n, s.indexOf(boDau(tenNghe(n)).toLowerCase())]).filter(x => x[1] >= 0).sort((a, b) => a[1] - b[1]).map(x => x[0]);
// --- Vài câu trả lời chỉ dùng khi hỏi nối hoặc hỏi thẳng một món ---
const monBlock = (c, i, dau) => { const m = timMon(c, i.id); return m ? { ...m, kieu: 'item', dau, can: thu('Cần cho việc gì', () => canViec(c, i), []) } : null; };
function traCheCan(c, i) {
  const d = [...TT.content.donPhuong.values()].filter(x => x.ra === i.id).sort((a, b) => c.nv.donPhuong?.includes(b.id) - c.nv.donPhuong?.includes(a.id))[0]; if (!d) return tuVan(`Chế ${i.ten}`, `${i.ten} không tự chế được trong bản game này. ${hoaDau(deLay(c, i).cau)}.`, { nhom: [{ ten: 'Xem cách lấy', mon: [dong1(i, '')] }] });
  const x = loiLo(c, d), biet = x.biet, bac = c.nv.nghe?.[d.nghe]?.bac ?? 0, tran = goi('progress/craft_base', 'gradeCapOf', bac, c.nv.canhGioi) ?? 2, lo = trangBi(c, d.nghe);
  return tuVan(`Chế ${i.ten} cần gì`, [`Chế ${i.ten} bằng nghề ${tenNghe(d.nghe)}: cần ${lietKe([...x.t.chu.map(m => `${so(m.so)} ${m.ten}`), ...x.t.phu, x.t.tien ? `${so(x.t.tien)} linh thạch` : ''].filter(Boolean))}.`, biet ? `Ngươi đã học công thức này, tỉ lệ hỏng lúc này ${pt(x.hong)}.` : 'Ngươi chưa học công thức này.'], { viec: [{ ten: `Học bí phương "${d.ten}"`, xong: biet, ghi: '' }, { ten: `Tay nghề làm được ${tenPham(i.pham_cap)}`, xong: i.pham_cap <= tran, ghi: `ngươi làm tốt tới ${tenPham(tran)}` }, { ten: `Có ${dfNghe(d.nghe)?.dungCu ?? 'dụng cụ'}`, xong: !!lo, ghi: lo?.ten ?? '' }, ...x.t.chu.map(m => ({ ten: `${so(m.so)} ${m.ten}`, xong: m.co >= m.so, ghi: `đang có ${so(m.co, 0)}` }))], nhom: [{ ten: 'Tìm nguyên liệu', mon: x.t.chu.map(m => dong1(monId(m.id) ?? m, monId(m.id) ? deLay(c, monId(m.id)).cau : '')) }], lien: ['bi_phuong', 'nguyen_lieu', 'luyen_hong'], hoi: [`chế ${i.ten} lời không`] });
}
function traHop(c, i) { const la = monLaGi(c, i), hop = i.loai === 'di_hoa' ? !/Không/.test(la.join(' ')) : i.hinh ? cungHe(c, i) || heVo(i) : !quaCG(c, i); return tuVan(`${i.ten} có hợp với ngươi không`, [`${hop ? quaCG(c, i) ? `Hợp, nhưng phải lên ${tenCG(i.canh_gioi)} mới dùng được` : 'Hợp với ngươi' : 'Không hợp lắm'}: ${i.hinh ? cungHe(c, i) ? `cùng hệ ${tenHeTa(c)} với linh căn` : heVo(i) ? 'món vô sắc, linh căn nào cũng dùng được' : `khác hệ linh căn ${tenHeTa(c)}` : quaCG(c, i) ? `cần ${tenCG(i.canh_gioi)}` : 'đủ cảnh giới để dùng'}.`, ...la.slice(1, 3)], { b: la.slice(3), nhom: [{ ten: 'Cách lấy', mon: [dong1(i, deLay(c, i).cau)] }], hoi: ['nên thay món nào trước', `kiếm ${i.ten} ở đâu`] }); }
function yTuMon(c, i) {                                           // món này thuộc nhóm nào, mạnh về gì
  const nhom = i.loai === 'cong_phap' ? i.chieu ? 'dau_phap' : 'tam_phap' : i.vu_khi ? 'vu_khi' : i.loai === 'phap_khi' ? 'bao_vat' : i.loai === 'phuong_tien' ? 'xe' : i.loai === 'dan_duoc' ? 'dan' : NHOM.find(n => n[3](i))?.[0]; if (!nhom) return null;
  const tc = i.dot_pha ? 'dot_pha' : i.tu_luyen ? 'tu_dan' : ['tho', 'chua', 'binh_canh', 'tam_ma', 'hoi_mau', 'linh_luc_dan', 'di_lai', 'tru_vat'].find(k => im(() => TIEU[k].tinh(i, c.nv.canhGioi, 0), 0) > 0) ?? (i.chieu ? 'uy' : nhom === 'tam_phap' ? 'toc_do' : NHOM.find(n => n[0] === nhom)?.[4] ?? 'pham');
  return { nhom, tenNhom: NHOM.find(n => n[0] === nhom)?.[1] ?? 'món cùng loại', tc, ...(tc === 'dot_pha' ? { cg: i.dot_pha.canh_gioi ?? c.nv.canhGioi + 1, len: true } : {}) };
}
function traKhac(c, i) {
  if (!i) return null; let k = i.loai === 'di_hoa' ? traDiHoa(c) : null; const y = k ? null : yTuMon(c, i); if (!k && y) k = y.tc === 'dot_pha' ? traDanDotPha(c, y.cg) : traChon(c, y); if (!k) return null;
  const nhom = k.nhom.map(n => ({ ...n, mon: n.mon.filter(m => m.id !== i.id) })).filter(n => n.mon.length), a = nhom.flatMap(n => n.mon); if (!a.length) return tuVan(`Món thay cho ${i.ten}`, `Không thấy món nào khác làm được việc của ${i.ten} mà hợp với ngươi.`);
  return { ...k, ten: `Ngoài ${i.ten} còn món nào`, kl: `Ngoài ${i.ten}, ngươi có thể dùng ${lietKe([...new Set(a.map(m => m.ten))].slice(0, 3), 'hoặc')}. ${a[0].ten}: ${a[0].ghi.split(' · ').slice(0, 2).join(', ')}.`, nhom };
}
const oCua = i => i.loai === 'phuong_tien' ? 'di_lai' : i.loai === 'dung_cu' ? i.dung_cu : i.loai;
function monDangDung(c, i) { if (i.loai === 'di_hoa') return c.nv.fire?.id && monId(c.nv.fire.id); if (i.hinh) return manhLuoi(c).map(x => x.i).filter(x => x.id !== i.id && !!x.chieu === !!i.chieu).sort((a, b) => (x => x)(a.loai !== i.loai) - (b.loai !== i.loai) || diemMon(c, a) - diemMon(c, b))[0]; return trangBi(c, oCua(i)); }
function traTanThu(c) { const y = { cg: 0, tenNhom: '', ta: true }, A = chonTheo(c, { ...y, nhom: 'tam_phap', tc: 'toc_do' }, { gon: 'Tâm pháp' }), B = chonTheo(c, { ...y, nhom: 'vu_khi', tc: 'uy' }, { gon: 'Vũ khí' }), C1 = chonTheo(c, { ...y, nhom: 'dan', tc: 'hoi_mau' }, { gon: 'Đan mang theo' }), lay = z => [...z.co, ...z.gan][0], ds = [A, B, C1].map(lay).filter(Boolean); return tuVan('Người mới nên lấy đồ gì', [`Lấy theo thứ tự: một tâm pháp để có linh lực, một món vũ khí có chiêu, rồi vài viên đan hồi máu.`, ds.length ? `Dễ có và dùng được từ ${tenCG(0)}: ${lietKe(ds.map(x => x.i.ten))}.` : ''], { nhom: [A, B, C1].flatMap(z => z.nhom.slice(0, 2)), lien: ['nhap_mon', 'chon_do'], hoi: ['học nghề nào hợp ta', 'nên thay món nào trước'] }); }
// --- Nhận loại câu hỏi. Mỗi luật trả một khối, hoặc undefined để luật sau thử ---
const R1 = {
  soSanh: /\b(voi|hay|hoac|hon|doi|thay|bo|so|nen|va|manh|tot|vs|khac|lap|lay|bang)\b/, doi: /\b(doi|thay|bo|vut|go)\b.*\b(lay|bang|lap|sang|qua|deo|xai|dung|len)\b/,
  gia: /\b(gia (bao nhieu|ca|the nao|may)|bao nhieu (tien|linh thach|linh)|ban duoc (bao nhieu|nhieu|may)|gia (cua no )?(la )?bao nhieu|may (tien|linh thach)|dat khong|gia$)/, giuBan: /\b(giu|ban|vut)\b.*\b(hay|khong|di|chua)\b|\bnen (giu|ban|vut)\b/,
  loi: /\b(che|luyen|ren|ve|lam|khac|dieu che)\b.*\b(loi|lai|lo von|hoa von)\b.*\b(khong|chu|bao nhieu|nhieu)\b|\b(co|duoc) (loi|lai)\b/, deLamGi: /\b(de lam gi|dung lam gi|lam (duoc )?gi$|lam duoc (cai )?gi|cong dung|co tac dung|tac dung (gi|cua)|dung (vao|cho) (viec )?gi|can cho|dung de)\b/,
  cheCan: /\b(che|luyen|ren|ve|lam ra|dieu che)\b.*\b(can (gi|nhung)|the nao|ra sao|nguyen lieu|lam sao|kieu gi|sao|cach)\b|\b(cach|cong thuc|nguyen lieu) (che|luyen|ren|ve|lam|cua)?\b/, hop: /\bhop (voi )?(ta|minh|toi|tui|khong)\b|\bco hop\b|\bhop khong\b/, dungSao: /\b(dung|xai|su dung|lap|deo|uong|an|kich hoat)\b.{0,12}\b(sao|the nao|kieu gi|ra sao|cach nao|lam sao)\b|\bcach (dung|xai|su dung|lap|deo|uong)\b|\bco roi thi\b/,
  oDau: /\b(o dau|cho nao|noi nao|dau ra|kiem dau|tim dau|mua dau|kiem sao|lay sao|cach (lay|kiem|tim)|dau (vay|the|a)?$)|\b(kiem|mua|tim|lay) .*\b(dau|sao|the nao|cach nao)\b/, khac: /\bcon (mon|cai|loai|vien|thu|con|do|ngon|gi)?.*\bkhac\b|\b(loai|mon|cai|vien) (nao )?khac\b|\bthay the\b|\bthay bang gi\b/, honDang: /\bhon\b.*\b(khong|dang|chua)\b|\bdang (deo|dung|mang|lap|co)\b.*\b(hon|sao|the nao)\b/,
  danh: /\b(danh|thang|solo|an (duoc|noi)|choi lai|ha|giet|diet|chay|so no|nguy hiem|manh khong|noi khong|dau (duoc|noi|lai))\b/, mang: /\b(mang|dung|chuan bi|dem|can|xai|lap|uong)\b.*\bgi\b/, heDich: /\b(he gi|so (he )?gi|khac (bang|bang gi|che|gi|he)|yeu (he )?gi|diem yeu|ky gi|thuoc he)\b/,
};
const NOI_LAI = /\b(no|mon (nay|do|kia)|cai (nay|do|kia|dau tien)|con (nay|do|kia)|vien (nay|do)|thu (nay|do)|ngon (nay|do))\b/, TU_NOI = new Set('dung mua ban gia kiem tim lay che luyen ren ve hop manh hon roi dau khac loai mon vien thu con xai deo lap uong tien linh thach nguyen lieu cong thuc cho noi danh thang duoc giu so dang sua kho dat re can mang bang'.split(' '));
// Câu ngắn nhưng tự nó đã đủ nghĩa: không phải hỏi nối về món vừa nhắc
const CHUYEN_KHAC = /\b(kiem|lam|can|thieu|het|cay) tien\b|\b(kiem|dung|tieu|co|nhieu|het|thieu|cay) linh thach\b|\b(ban|mua|che|ren|luyen|kiem|tim|lap|xai|dung|giu|mang) do\b|\b(tim|kiem|hoc|mua|lay) cong thuc\b/, CHUYEN_DANH = /\bdanh\b|\bthang\b|\bkho (qua|the)\b|\b(mang|dem|chuan bi) (gi|nhung)\b/;
const THU_TU = [[/\b(mon|cai|vien|con)? ?(dau tien|thu nhat|so 1)\b/, 0], [/\b(mon|cai|vien|con)? ?(thu hai|thu 2|so 2)\b/, 1], [/\b(mon|cai|vien|con)? ?(thu ba|thu 3|so 3)\b/, 2]];
function hoiMon(c, s, i, noi) {                                   // câu hỏi về đúng một món
  const x = R1; if (x.loi.test(s)) return traLoiMon(c, i); if (x.gia.test(s)) return traGia(c, i); if (x.khac.test(s)) return traKhac(c, i);
  if (x.cheCan.test(s) && !/\bdung (sao|the nao)\b/.test(s) && [...TT.content.donPhuong.values()].some(d => d.ra === i.id)) return traCheCan(c, i); if (x.dungSao.test(s)) return monBlock(c, i, 'dung'); if (x.oDau.test(s)) return monBlock(c, i, 'lay');
  if (x.giuBan.test(s)) return traGiuBan(c, i); if (x.deLamGi.test(s)) return traDungGi(c, i); if (x.hop.test(s)) return traHop(c, i); if (x.honDang.test(s)) { const d = monDangDung(c, i); if (d && d.id !== i.id) return soSanh(c, i, d); }
  return noi ? monBlock(c, i) : undefined;
}
function hoiDich(c, s, e, noi) { const x = R1; if (/\b(o dau|cho nao|tim|gap)\b/.test(s)) return traDanh(c, e, 'o_dau'); if (x.heDich.test(s)) return traDanh(c, e, 'he'); if (x.mang.test(s)) return traDanh(c, e, 'mang'); if (x.danh.test(s) || noi) return traDanh(c, e); }
function yDinh(cau, c, nho) {                                      // { khoi, mon, dich } hoặc null
  if (!c?.nv) return null; const s = chuan(cau).replace(/\b(ko|hem|hok|khum)\b/g, 'khong'), dau = ' ' + sach(cau) + ' ', T = cacTen(cau, c), mon = T.filter(x => x.loai === 'item').map(x => x.x), dich = T.filter(x => x.loai === 'enemy').map(x => x.x), g = T.some(x => x.gan);
  const tra = (khoi, them = {}) => khoi ? { khoi: g ? { ...khoi, gan1: T.filter(x => x.gan).map(x => x.ten) } : khoi, mon: mon[0], dich: dich[0], ...them } : undefined, ng = ngheTrong(s), cg = cgTrong(s), ta = c.nv.canhGioi;
  if (mon.length >= 2 && R1.soSanh.test(s) && mon[0].id !== mon[1].id) { const d = R1.doi.test(s), t = tach(cau).map(x => x.k), [p, q] = T.filter(x => x.loai === 'item'), nguoc = d && /^(sang|bang|lay|lap|deo|dung)$/.test(t[p.i - 1] ?? '') && /^(bo|cho|vut|thay|doi)$/.test(t[q.i - 1] ?? ''); return tra(nguoc ? soSanh(c, mon[1], mon[0], true) : soSanh(c, mon[0], mon[1], d)); }
  if (ng.length >= 2 && /\b(voi|hay|hoac|nen|hon|chon)\b/.test(s) && !mon.length) return tra(traNghe(c, ng.slice(0, 2)));
  if (dich.length && !mon.length) { const k = hoiDich(c, s, dich[0]); if (k) return tra(k); }
  // hỏi nối: câu không có tên nào mà nhắc tới "nó", hoặc chỉ gồm chữ hỏi chung
  if (!T.length && nho) {
    const q = tach(cau).map(x => x.k), vt = THU_TU.find(([r]) => r.test(s)), chung = NOI_LAI.test(s) || q.length <= 7 && q.every(w => NHE.has(w) || TU_NOI.has(w) || TU_TRA.has(w)) && !/\b(boss|tong|nghe|tui)\b/.test(s) && !CHUYEN_KHAC.test(s) && !(NGU.mon && CHUYEN_DANH.test(s));
    if (vt && NGU.ds[vt[1]]) { const i = monId(NGU.ds[vt[1]]); if (i) return { khoi: hoiMon(c, s.replace(vt[0], ' '), i, true), mon: i }; }
    if (chung && NGU.dich && !(NGU.mon && /\b(mua|ban|che|luyen|dung sao|xai)\b/.test(s))) { const e = TT.content.enemies.get(NGU.dich), k = e && hoiDich(c, s, e, true); if (k) return { khoi: k, dich: e }; }
    if (chung && NGU.mon) { const i = monId(NGU.mon), k = i && (/\bdang (deo|dung|mang|lap|co)\b/.test(s) && monDangDung(c, i) ? soSanh(c, i, monDangDung(c, i)) : hoiMon(c, s, i, NOI_LAI.test(s) || T.du.length <= 4)); if (k) return { khoi: k, mon: i }; }
  }
  if (mon.length === 1) { const k = hoiMon(c, s, mon[0]); if (k) return tra(k); if (nho && /\b(the con|con)\b/.test(s) && T.du.every(w => NHE.has(w))) return tra(monBlock(c, mon[0])); if (/\b(danh|thang|manh)\b/.test(s) && R1.honDang.test(s)) return tra(hoiMon(c, 'hon dang', mon[0])); }
  if (mon.length || dich.length) return null;                       // có tên mà không rõ ý: để phần tra tên trả lời
  const k = hoiChung(c, s, dau, { ng, cg, ta }); return k ? { khoi: k } : null;
}
const LA_GI = /\b(la gi|la sao|nghia la|la cai gi|la the nao|khac nhau|khac gi nhau|co may|tinh the nao|hoat dong)\b/;
function hoiChung(c, s, dau, { ng, cg, ta }) {
  const co1 = r => r.test(s), nao = co1(/\b(nao|gi|sao|khong|chua|may|bao nhieu|bao lau|bao gio)\b/), la = co1(LA_GI), minh = co1(/\b(ta|minh|toi|tui|em|con|bay gio|hien tai|luc nay|gio|nua)\b/);
  // tính toán
  if (co1(/\b(bao lau|may nam|bao nhieu nam|bao gio|(?<!vu |phap |binh |am )khi nao)\b.*\b(day|len (trung ky|hau ky|so ky|dai vien man|tang)|xong tang|tu vi)\b/) || co1(/\b(con|thieu|can)\b.*\bbao nhieu\b.*\btu vi\b|\bbao nhieu\b.*\btu vi\b.*\b(nua|moi (day|len))\b|\btu vi\b.*\b(con thieu|thieu|con) bao nhieu\b/) || co1(/\b(moi|mot) nam\b.*\b(tu|tu vi|duoc)\b.*\bbao nhieu\b/) && !co1(/\blinh thach|cong hien\b/)) return traDayTuVi(c);
  if (co1(/\b(du|kip|het|con)\b.*\btho\b|\btho (nguyen )?(con|cua ta)\b|\b(chet gia|gia chet)\b|\b(song|sot) (duoc |them |toi )?(bao|may|duoc bao)\b|\bcon song\b|\bkip len\b.*\btho\b/) && !co1(/\b(tang|keo dai|them|dan|mon|thuoc|an) (gi )?tho\b/) && !la && (nao || minh) && !((cg !== undefined || co1(/\bkim dan\b/)) && !co1(/\b(ta|minh|toi|tui|em|con)\b/))) return traTho(c);
  if (co1(/\bnen dot pha\b|\bdot pha (bay gio |luc nay |gio |lien |luon |ngay )?(duoc|noi) (khong|chua)\b|\bdot pha (chua|gio duoc|duoc roi)\b|\b(du|san sang) (dieu kien )?dot pha\b|\bbam dot pha\b/) || co1(/\b(ti le|xac suat|phan tram|co hoi|kha nang)\b.*\b(dot pha|len|thanh)\b/) && co1(/\b(ta|minh|bao nhieu|hien tai|bay gio|luc nay|may)\b/) && !co1(/\b(tang|cach|lam sao|giam|the nao)\b/)) return traDotPhaChua(c);
  if (co1(/\b(len|thang)\b.*\b(truong lao|chan truyen|noi mon|ngoai mon|bac trong tong)\b|\b(truong lao|chan truyen|noi mon)\b.*\b(can|thieu|dieu kien)\b/) && nao) return traThangBac(c, s);
  if (cg !== undefined && /\b(dan|thuoc|vien|uong)\b/.test(s.replace(/\b(ket|kim) dan\b/g, '')) && co1(/\b(len|dot pha|xung kich|thanh)\b/) && nao) return traDanDotPha(c, cg);
  if (/\b(dan|thuoc|vien)\b.*\bdot pha\b/.test(s.replace(/\b(ket|kim) dan\b/g, '')) && co1(/\b(nao|gi)\b/) && !la) return traDanDotPha(c, cg ?? ta + 1);
  if (cg !== undefined && (co1(/\b(len|thanh|dat|toi|dot pha|xung kich)\b/) && co1(/\b(can (gi|nhung|chuan bi)|chuan bi|dieu kien|phai co|thieu gi|yeu cau|lam gi)\b/) || co1(/\bdieu kien\b/))) return traLenCG(c, cg);
  if (co1(/\blen (canh gioi|cap)( tiep theo| moi| ke)?\b.*\b(can gi|dieu kien|thieu gi)\b/)) return traLenCG(c);
  // đánh nhau
  if (co1(/\b(thua|chet|bai)\b.*\b(hoai|mai|suot|lien tuc|lien mien|quai|nhieu|ca)\b|\b(tran nao|toan|cu|hay|luon|bi) (cung )?thua\b|\bsao\b.*\bthua\b|\bthua\b.*\b(tai sao|vi sao|sao)\b|\ban (hanh|don|dap)\b.*\b(suot|hoai|mai|sao|quai)\b|\bbi (hanh|dap|danh)\b.*\b(suot|hoai|mai|quai)\b|\bdanh (khong lai|chang lai|khong thang)\b/) && !co1(/\b(the con|dau gia|kien|ti thi|boss|trum|co|bac|tam ma)\b/) && !co1(/\b(mat gi|bi sao|co mat|thi mat)\b/)) return traThua(c);
  const chongDoc = co1(/\b(so|bi|dinh|trung|chong|go|giai|khang|het)\b/) && !co1(/\b(dan doc|hoa doc|doc dan|ta doc|duoc dan|nhiem doc dan)\b/) && !la;
  if (chongDoc) { if (co1(/\b(trung|so|bi|dinh|chong|khang|go|giai) (hieu ung )?doc\b/) || co1(/\bdoc\b/) && co1(/\b(tran|danh)\b/)) return traChong(c, 'doc'); if (co1(/\b(thieu dot|dot chay|bi dot|bi chay|chay mau|xuat huyet)\b/)) return traChong(c, co1(/\b(chay mau|xuat huyet)\b/) ? 'mau' : 'chay'); if (co1(/\b(han khi|dong bang|bi bang)\b/)) return traChong(c, 'han'); if (co1(/\b(khong che|choang|troi|dinh than|mat luot|giam luot|bi giu|tru ngu)\b/)) return traChong(c, 'giu'); }
  if (co1(/\b(het|can|thieu|khong du|do het|do ton|hut|do can)\b.*\blinh luc\b/) && co1(/\b(danh|tran|chieu|sao|lam|cach)\b/)) return traChong(c, 'linh_luc');
  if (co1(/\b(boss|trum)\b/) && co1(/\b(mang|chuan bi|dem|can|dung|uong|lap)\b.*\b(gi|nao)\b/) && !la) return traMangBoss(c);
  if (co1(/\b(san|danh|diet|kiem|tim|farm|gap)\b.*\b(con|quai|yeu thu|ke dich)\b.*\b(nao|gi)\b|\b(con|quai|yeu thu|ke dich) (nao|gi)\b.*\b(vua suc|de|danh duoc|ngang suc|hop|yeu|thang)\b|\bvua suc\b/) && !co1(/\b(con duong|con lai|nuoi|roi|rot|mang)\b/) && !la) return traSan(c);
  // chọn đồ
  const heH = heTrong(s);
  if (co1(/\b(thay|doi|nang cap|bo) (mon|do|cai|trang bi) (nao|gi)\b|\b(mon|do|cai|trang bi) nao\b.*\b(yeu|te|do|kem|lac hau|can thay|nen thay|phai thay|thay truoc)\b|\bnen thay (gi|do|mon)\b/) && !co1(/\blinh can|the chat\b/)) return traThayMon(c);
  if (co1(/\btan thu\b|\bnguoi moi\b|\bmoi choi\b|\bnoob\b/) && co1(/\b(do|lay|mon|trang bi|mua|xai)\b/) && co1(/\b(gi|nao)\b/) && !co1(/\blam gi\b/)) return traTanThu(c);
  if (co1(/\b(ban|vut|bo|thanh ly|thua)\b/) && co1(/\b(mon|do|cai|thu|dong)\b/) && co1(/\b(nao|gi)\b/) && (co1(/\btui\b/) || co1(/\b(nen|co the) (ban|vut|bo)\b|\bban (mon|do|cai|thu) (nao|gi)\b/)) && !co1(/\b(mua|cho nao|o dau|loi|lai|chet)\b/)) return traBan(c);
  if (co1(/\btui\b/) && co1(/\b(gi|nao)\b/) && co1(/\b(dung|xai|co|lap|uong)\b/) && !co1(/\b(day|rong|them o|mo rong|tui do nao)\b/) && !la) return traTui(c);
  if (co1(/\b(che|luyen|ren|ve|dieu che|lam|craft)\b/) && co1(/\b(gi|nao)\b/) && (co1(/\b(loi|lai|kiem tien|ra tien|ban (duoc|kiem|ra)|nhieu tien|kiem linh thach)\b/) && !/ (lôi|lỗi|lại) /.test(dau))) return traCheLoi(c, 'ban');
  if (co1(/\bnen (che|luyen|ren|ve)\b.*\b(gi|nao)\b|\b(che|luyen|ren|ve) (dan|phu|mon|do|bao)? ?(gi|nao)\b.*\b(bay gio|gio|luc nay|nen|hop)\b/) && !co1(/\b(cong phap|chieu|truoc khi)\b/)) return traCheLoi(c, 'dung');
  if (co1(/\b(cong thuc|bi phuong|dan phuong|phuong thuoc) (nao|gi)\b|\bnen hoc (cong thuc|bi phuong)\b/) && !la && !co1(/\bo dau\b/)) return traCongThuc(c);
  if (co1(/\b(tong|tong mon|mon phai|phai) (nao|gi)\b|\bvao (tong|mon phai|tong mon)\b.*\b(nao|gi)\b/) && co1(/\b(hop|nen|vao|tot|chon|gia nhap|theo)\b/) && !co1(/\btu (nho|huyet|phu|tran)|lap tong\b/)) return traTong(c);
  if (co1(/\b(nghe (nao|gi))\b/) && co1(/\b(hop|nen|ta|minh|toi|chon|hoc|theo)\b/) && !co1(/\b(kiem tien|de nhat|co may|bac|nguoi moi|truoc)\b/)) return traNghe(c);
  if (co1(/\bnuoi (con |linh thu |thu |pet )?(gi|nao|con nao)\b|\b(linh thu|trung) nao\b.*\b(hop|nen|tot|nuoi)\b|\bnen (nuoi|bat|ap)\b.*\b(gi|nao)\b/) && !co1(/\bcon cai|an gi|cho an\b/)) return traNuoi(c);
  if (co1(/\b(phu|bua|phu luc|bua chu)( loai)? (gi|nao)\b/) && co1(/\b(mang|nen|dem|theo|dung|xai|tot)\b/) && !/ (phụ|phủ|bữa) /.test(dau) && !co1(/\b(nghe|but)\b/)) return traPhu(c);
  if (co1(/\b(di hoa|ngon lua|lua) (nao|gi)\b|\bchon (di hoa|lua)\b/) && !la && !co1(/\b(hong|lua nho|nho hay|luyen dan dung lua)\b/)) return traDiHoa(c);
  if (co1(/\bban menh\b/) && co1(/\b(nao|gi)\b/) && !la && co1(/\b(chon|nen|lam|phap khi|mon)\b/)) { const y = { nhom: 'bao_vat', tenNhom: 'pháp khí', tc: 'uy', ta: true }, z = chonTheo(c, y), x = [...z.co, ...z.gan, ...z.kho].filter(m => cungHe(c, m.i)), n = x[0] ?? z.co[0]; return tuVan('Chọn pháp khí nào làm bản mệnh', [n ? `Nên chọn ${n.i.ten}: ${z.hop(n.i) || 'sức cao nhất ngươi dùng được'}, ${n.l.cau}.` : 'Chưa có pháp khí nào đủ tốt.', 'Bản mệnh lớn theo ngươi cả kiếp, nên chọn đúng hệ linh căn trước, phẩm cao sau.'], { nhom: z.nhom.map(g => ({ ...g, mon: g.mon.filter(m => cungHe(c, monId(m.id))) })), lien: ['ban_menh'] }); }
  if (co1(/\b(mua (gi|mon nao|do gi|cai gi)|nen mua|tieu (tien|linh thach)|xai (tien|linh thach))\b/) && co1(/\b(gi|nao|dau)\b/) && !co1(/\bdong phu|luan hoi|diem|cong hien|cong tich\b/)) return traMua(c);
  if (co1(/\bhe\b.*\b(khac|ky|so)\b/) && heH && !co1(/\bcong phap|dan\b/)) return traHe(c, heH);
  if (co1(/\b(thong tin|tinh trang|chi so|ho so) (nhan vat )?(cua )?(ta|minh|toi)\b|\bnhan vat (cua )?(ta|minh|toi)\b|\bta la ai\b/) && !co1(/\btang\b/)) return traHoSo(c);
  const trau = co1(/\b(trau|tank|cung cap|song dai|khoe|lau chet)\b/), manh = co1(/\b(manh|dau|dmg|sat thuong|bao phat)\b/); if (co1(/\b(build|len do|xay do|chon do|phoi do|do gi|mac gi|do sao|do nao)\b/) && (trau || manh) && !co1(/\b(vi sao|khong dau|yeu qua)\b/)) { const A = chonTheo(c, { nhom: 'do_deo', tenNhom: 'công pháp, pháp khí', tc: trau ? 'khi_huyet' : 'uy' }, { gon: trau ? 'Thêm máu' : 'Đánh mạnh' }), B = trau ? chonTheo(c, { nhom: 'do_deo', tenNhom: 'công pháp, pháp khí', tc: 'ho_the' }, { gon: 'Bớt đòn (hộ thể)' }) : null, n = [...A.gan, ...A.co, ...(B?.gan ?? [])].slice(0, 3); return tuVan(trau ? 'Xếp đồ sao cho trâu' : 'Xếp đồ sao cho đánh mạnh', [n.length ? `Nên lấy ${lietKe(n.map(x => x.i.ten))}.` : '', trau ? 'Cần ba thứ: món thêm khí huyết, món thêm hộ thể và ít nhất một chiêu dựng thuẫn.' : 'Cần chiêu cùng hệ linh căn, đủ linh lực mỗi lượt và dị hỏa hợp hệ.'], { nhom: [...A.nhom.slice(0, 3), ...(B?.nhom.slice(0, 3) ?? [])], lien: ['chon_do', 'kinh_mach'], hoi: ['nên thay món nào trước'] }); }
  return hoiNhom(c, s, dau, heH, la);
}
// "nên dùng <nhóm món> nào": mượn bộ hiểu nhóm và tiêu chí của phần xếp hạng
function hoiNhom(c, s, dau, he, la) {
  if (/\bnhat\b/.test(s) && !/\b(nen|hop)\b/.test(s)) return;                      // “món nào … nhất” đã có phần xếp hạng trả lời
  if (la || !/\b(nao|gi|khong)\b/.test(s) || !/\b(nen|hop|dung|xai|co|chon|kiem|mua|hoc|uong|mang|lap|ngon|tot|goi y|muon|giup|tang|giam|them|nhanh)\b/.test(s)) return;
  if (/\b(cach|o dau|cho nao|lam sao|the nao|bao nhieu|bao lau|vi sao|tai sao|(?<!vu |phap |binh |am )khi nao|mat gi|bi gi|lam gi|bi sao|co the|co phai|co mat|co bi|co duoc|co can|co an|hong|o tac|dan doc|loi dan|tac dung|cong dung|kim dan|diem he thong|kiem kieu|pham nao|voi)\b/.test(s)) return;
  const xs = dau.trim().replace(/linh căn |linh can /g, 'hệ ').replace(/uống gì|uong gi/g, 'uống đan gì').replace(/tâm pháp gì/g, 'tâm pháp nào'), be = /\bbe quan\b/.test(s) && /\b(uong|dan|thuoc|an)\b/.test(s), tangTu = /\b(dan|thuoc|uong)\b/.test(s) && /\b(tang tu vi|tu nhanh|tu luyen)\b/.test(s);
  let y = be || tangTu ? { nhom: 'dan', tenNhom: 'đan dược', tc: 'tu_dan' } : im(() => hieuXepHang(xs + ' tốt nhất')); if (!y && he) y = im(() => hieuXepHang(xs.replace(/\S*lôi\S* thì/, '') + ' mạnh nhất'));
  if (!y || y.hon) return; if (!/\b(nao|gi)\b/.test(s) && !/\bco\b.*\bkhong\b/.test(s)) return; if (he && !y.he) y.he = he; if (y.cg !== undefined && !y.len) y.ta = true;
  if (['linh_duoc', 'yeu_tai', 'nguyen_lieu', 'dung_cu'].includes(y.nhom)) return; return traChon(c, y);
}
// Nhớ món và con địch vừa nói để câu sau hỏi nối được
function nhoNgu(kq, y) {
  const k = kq.khoi[0]; if (!k) return; const ds = (k.nhom ?? []).filter?.(() => true) ?? [], a = Array.isArray(ds) ? ds.flatMap(n => n.mon ?? []) : []; const theo = a.filter(m => m.id).map(m => ({ id: m.id, v: (k.kl ?? '').indexOf(m.ten) })).map(m => ({ ...m, v: m.v < 0 ? 1e6 : m.v })).sort((p, q) => p.v - q.v).map(m => m.id);
  const dsMoi = k.loai === 'xep_hang' ? k.bang.map(m => m.id) : [...new Set(theo)], mon = y?.mon?.id ?? k.item ?? dsMoi[0], dich = y?.dich?.id ?? (k.kieu === 'enemy' ? k.dich : null);
  if (dich) { NGU.dich = dich; NGU.mon = null; } else if (mon) { NGU.mon = mon; NGU.dich = null; } if (dsMoi.length > 1 || k.loai === 'xep_hang') NGU.ds = dsMoi;
}
// --- Gợi ý khi đang gõ, câu gần đây, câu đã ghim. Chỉ lưu trong máy. ---
const LICH = { doc: () => kho.doc('lich', []), them(q) { q = String(q).trim().slice(0, 120); if (q) kho.ghi('lich', [q, ...LICH.doc().filter(x => x.toLowerCase() !== q.toLowerCase())].slice(0, 12)); }, xoa: () => kho.ghi('lich', []), ghim: () => kho.doc('ghim', []), doiGhim(q) { const a = LICH.ghim(); kho.ghi('ghim', a.includes(q) ? a.filter(x => x !== q) : [q, ...a].slice(0, 12)); return !a.includes(q); } };
const CAU_MAU = ['nên thay món nào trước', 'nên đột phá chưa', 'bao lâu nữa đầy tu vi', 'còn đủ thọ không', 'sao ta thua hoài', 'giờ đi săn con nào vừa sức', 'trong túi có gì dùng được', 'nên bán món nào trong túi', 'luyện món nào lời nhất', 'nên học công thức nào tiếp theo', 'vào tông nào hợp với ta', 'học nghề nào hợp ta', 'nên nuôi con gì', 'nên mang phù gì theo', 'đánh trùm cần mang gì', 'nên dùng công pháp nào', 'nên dùng vũ khí nào', 'dị hỏa nào hợp ta', 'mua gì với số tiền ta đang có', 'nhân vật của ta', 'bây giờ nên làm gì'];
function goiYGo(cau, max = 7) {                                   // [{ loai, ten, phu, hoi | mon | bai }]
  const s = chuan(String(cau ?? '').slice(0, 120)); if (s.length < 2) return []; const tu = s.split(' '), cuoi = tu[tu.length - 1], ra = [], bo = new Set(), them = (d, x) => { const k = x.ten + x.loai; if (!bo.has(k)) { bo.add(k); ra.push({ d, ...x }); } };
  const diem = t => { if (t === s) return 5; if (t.startsWith(s)) return 4 - (t.length - s.length) * .02; if ((' ' + t).includes(' ' + s)) return 3 - (t.length - s.length) * .02; const w = t.split(' '); return tu.length > 1 && tu.every((x, i) => i < tu.length - 1 ? w.includes(x) : w.some(y => y.startsWith(x))) ? 2 - (w.length - tu.length) * .05 : 0; };
  for (const q of [...LICH.ghim(), ...LICH.doc()]) { const v = diem(chuan(q)); if (v) them(v + .3, { loai: 'Đã hỏi', ten: q, hoi: q }); }
  for (const q of CAU_MAU) { const v = diem(chuan(q)); if (v) them(v + .1, { loai: 'Câu hỏi', ten: q, hoi: q }); }
  for (const e of dangDung()) { const v = Math.max(...[e.ten, ...e.tu.split(';').slice(0, 12)].map((t, i) => diem(chuan(t)) - (i ? .4 : 0))); if (v > 0) them(v - .1, { loai: 'Chủ đề', ten: e.ten, bai: e.id }); }
  const T = lapTen(), c0 = taoC(); for (const [k, ds] of T.m) { let v = diem(k); if (!v) for (let n = 2; n <= Math.min(4, tu.length - 1); n++) { const d = tu.slice(-n).join(' '); if (d.length >= 5 && k.startsWith(d)) { v = 1.5 + n * .2; break; } } if (!v) continue; for (const e of gopBac(ds, c0)) if (e.loai === 'item') them(v, { loai: 'Món', ten: e.ten, mon: e.x.id }); else if (e.loai === 'enemy') them(v - .15, { loai: 'Kẻ địch', ten: e.ten, hoi: `đánh ${e.ten} được không` }); }
  if (ra.length < 3 && s.length >= 6) for (const k of T.ds) { if (Math.abs(k.length - s.length) > 2) continue; if (lech(s, k, 2) <= (s.length > 9 ? 2 : 1)) for (const e of T.m.get(k)) if (e.loai === 'item') them(.8, { loai: 'Món', ten: e.ten, mon: e.x.id }); }
  void cuoi; return ra.sort((a, b) => b.d - a.d || a.ten.length - b.ten.length).slice(0, max);
}
KHOI_DONG.push({ ten: 'Hiểu câu hỏi', chay() { Object.assign(xuat, { moHoi, cacTen, yDinh, goiYGo, LICH, NGU, danhThu, thayMon, datThu, deLay, phanTui, canViec }); } });
// ===== Giao diện =====
const CSS = `
.mbt{color:var(--muc,#2b2116);font-size:calc(14px*var(--co-chu,1));line-height:1.55;min-width:0;overflow-wrap:anywhere}
.mbt *{box-sizing:border-box}.mbt p{margin:0 0 6px}.mbt .mbt-mo{color:var(--muc-nhat,#7a6a55);font-size:.9em}
.mbt .mbt-kl{font-size:1.07em;font-weight:600;margin:2px 0 8px}
.mbt .mbt-khoi{border:1px solid var(--vien-hud,#c9b896);border-radius:4px;padding:10px 12px;margin:10px 0;min-width:0}
.mbt .mbt-ten{color:var(--chu-do,#a3321f);font-weight:700;font-size:1.08em;margin:0 0 2px}
.mbt .mbt-ta{border-left:3px solid var(--ngoc-luc,#3d7a5a);padding:2px 0 2px 9px;margin:6px 0 8px}
.mbt ol,.mbt ul{margin:4px 0 8px;padding-left:1.45em}.mbt ol{list-style:decimal}.mbt ul{list-style:disc}.mbt li{margin:3px 0}
.mbt .mbt-bang{width:100%;border-collapse:collapse;margin:6px 0 8px;font-size:.93em}.mbt .mbt-bang th{text-align:left;font-weight:600;color:var(--muc-nhat,#7a6a55)}
.mbt .mbt-bang td,.mbt .mbt-bang th{border-bottom:1px solid var(--vien-trong,#dccfb3);padding:4px 8px 4px 0;vertical-align:top}
.mbt .mbt-bang td:last-child,.mbt .mbt-bang th{white-space:nowrap}.mbt .mbt-bang td:last-child{padding-right:0}
.mbt .mbt-nut{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.mbt .mbt-hoi{display:flex;gap:6px;align-items:center;margin:4px 0 8px}.mbt .mbt-hoi>*:first-child{flex:1 1 auto;min-width:0}.mbt .mbt-hoi .mod-kit,.mbt .mbt-hoi label,.mbt .mbt-hoi input{max-width:100%}
.mbt .mbt-mon{display:flex;gap:9px;align-items:flex-start;padding:7px 0;border-bottom:1px solid var(--vien-trong,#dccfb3)}.mbt .mbt-mon:last-child{border-bottom:0}
.mbt .mbt-mon>.mbt-hg{flex:0 0 18px;text-align:right;color:var(--muc-nhat,#7a6a55)}.mbt .mbt-mon>.mbt-nd{flex:1 1 0;min-width:0}.mbt .mbt-dau{display:flex;flex-wrap:wrap;gap:2px 10px;align-items:baseline}.mbt .mbt-dau b:first-child{font-weight:700}
.mbt .mbt-duoc{color:var(--ngoc-luc,#3d7a5a)}.mbt .mbt-chua{color:var(--chu-do,#a3321f)}
.mbt .mbt-buoc{display:flex;flex-wrap:wrap;gap:4px 12px;margin:6px 0 8px;font-size:.92em}.mbt .mbt-buoc span{color:var(--muc-nhat,#7a6a55)}.mbt .mbt-buoc .xong{color:var(--ngoc-luc,#3d7a5a)}.mbt .mbt-buoc .dang{color:var(--chu-do,#a3321f);font-weight:700}
.mbt .mbt-h{font-weight:700;margin:12px 0 2px}
.mbt .mbt-tui{list-style:none;padding-left:0}.mbt .mbt-mt{display:flex;gap:8px;align-items:flex-start;padding:5px 0;border-bottom:1px solid var(--vien-trong,#dccfb3)}.mbt .mbt-mt .mbt-nd{flex:1 1 0;min-width:0}
.mod-panel:has(.mbt){z-index:30}
.mbt .mbt-ray{height:9px;border:1px solid var(--vien-hud,#c9b896);border-radius:3px;overflow:hidden;margin:2px 0 7px}.mbt .mbt-ray i{display:block;height:100%}.mbt .mbt-tt .mbt-dau{justify-content:space-between}.mbt .mbt-tabs{gap:4px}
.mbt dl{margin:4px 0;display:grid;grid-template-columns:minmax(84px,max-content) 1fr;gap:3px 12px}.mbt dt{color:var(--muc-nhat,#7a6a55)}.mbt dd{margin:0;min-width:0}
.mbt .mbt-bang.mbt-gan td,.mbt .mbt-bang.mbt-gan th{white-space:normal}
.mbt .mbt-nd>button:first-child,.mbt .mbt-nd>*:first-child button{padding-left:0;margin-left:0;font-weight:700;text-align:left}
.mbt .mbt-o{position:relative}.mbt .mbt-gy{position:absolute;left:0;right:0;top:100%;z-index:30;margin-top:3px;max-height:min(320px,50vh);overflow:auto;background:var(--giay,#f6edd9);border:1px solid var(--vien-hud,#c9b896);border-radius:4px;box-shadow:0 6px 18px rgba(40,25,10,.28)}
.mbt .mbt-gy>div{display:flex;gap:10px;justify-content:space-between;align-items:baseline;padding:8px 10px;cursor:pointer;border-bottom:1px solid var(--vien-trong,#dccfb3)}.mbt .mbt-gy>div:last-child{border-bottom:0}.mbt .mbt-gy>div>span:last-child{flex:none;color:var(--muc-nhat,#7a6a55);font-size:.85em}
.mbt .mbt-gy>div:hover,.mbt .mbt-gy>.chon{background:rgba(160,60,30,.13)}
.mbt .mbt-viec{list-style:none;padding-left:0;margin:4px 0 8px}.mbt .mbt-viec li{display:flex;gap:8px;margin:4px 0}.mbt .mbt-viec li>i{flex:0 0 1.1em;font-style:normal;font-weight:700;text-align:center;color:var(--muc-nhat,#7a6a55)}.mbt .mbt-viec li>div{min-width:0;flex:1}
.mbt .mbt-lui{display:block;color:var(--muc-nhat,#7a6a55)}.mbt .mbt-cau{display:flex;gap:6px;align-items:center;margin:2px 0}.mbt .mbt-cau>*:first-child{flex:1 1 auto;min-width:0;text-align:left}
.mbt .mbt-nut>*{max-width:100%}.mbt .mbt-nut button{white-space:normal;height:auto}
`;
const el = (tag, cls, ...con) => { const e = document.createElement(tag); if (cls) e.className = cls; for (const x of con.flat()) if (x !== null && x !== undefined && x !== '') e.append(x); return e; };
// Bộ thành phần của game, vắng cái nào thì thay bằng thẻ HTML thường
function boVe() {
  const giu = [];
  const kit = (n, p, mac) => { try { const f = (MOD?.ui?.kit ?? TT?.ui?.kit)?.[n]; if (f) { const e = f(p); giu.push(e); return e; } } catch (e) { ghi('kit.' + n, String(e)); } return mac(); };
  const o = {
    nut: (text, onClick, kind = 'secondary', size = 'sm') => kit('button', { text, onClick, kind, size }, () => { const b = el('button', 'nut-phu', text); b.onclick = onClick; return b; }),
    chu: (t, cls = '') => { const p = el('p', cls); p.append(kit('richText', { text: t }, () => el('span', '', t))); return p; },
    icon: id => kit('itemIcon', { id, size: 26 }, () => el('span', '')),
    gap: (title, mount, open = false) => kit('collapse', { title, open, variant: 'card', mount: e => { mount(e); } }, () => { const d = el('details', '', el('summary', '', title)); const b = el('div'); mount(b); d.append(b); d.open = open; return d; }),
    o: (value, onChange, onEnter) => kit('input', { value, placeholder: 'Hỏi gì cũng được, ví dụ: giày chạy nhanh nhất', prefix: 'search', size: 'md', onChange, onEnter }, () => { const i = el('input'); i.value = value; i.oninput = () => onChange(i.value); i.onkeydown = e => e.key === 'Enter' && onEnter(i.value); return i; }),
    tick: (label, checked, onChange) => kit('toggle', { label, checked, onChange }, () => { const i = el('input'); i.type = 'checkbox'; i.checked = checked; i.onchange = () => onChange(i.checked); return el('label', '', i, ' ' + label); }),
    don: () => { for (const e of giu.splice(0)) im(() => e.destroy?.()); },
  };
  return o;
}
const bang = (rows, dau = true) => { const t = el('table', 'mbt-bang'); rows.forEach((r, i) => t.append(el('tr', '', r.map(x => el(dau && !i ? 'th' : 'td', '', String(x ?? '')))))); return t; };
const ds = (tag, a, V) => el(tag, '', a.map(x => { const li = el('li'); const p = V.chu(x); li.append(...p.childNodes); return li; }));

function veMon(x, V, mo) {
  const nd = el('div', 'mbt-nd', el('div', 'mbt-dau', el('b', '', x.ten), el('b', '', x.so), x.chuaNV ? null : el('span', x.dungNgay && !x.voIch ? 'mbt-duoc' : 'mbt-chua', x.voIch && x.dungNgay ? 'dùng được nhưng vô ích' : x.dungNgay ? 'dùng được ngay' : 'chưa dùng được')),
    el('div', 'mbt-mo', [x.pham, 'cần ' + x.cg, x.ta ? 'đồ tà, dùng dễ bị lộ' : '', x.hon].filter(Boolean).join(' · ')));
  if (x.nguon) nd.append(el('div', 'mbt-mo', 'Lấy ở: ' + x.nguon.join(' ')));
  if (x.ct) nd.append(el('div', 'mbt-mo', 'Chế: ' + x.ct));
  if (mo) nd.append(V.nut('Cách lấy từng bước', () => mo('mon:' + x.id), 'link', 'xs'));
  return el('div', 'mbt-mon', el('span', 'mbt-hg', x.hang + '.'), V.icon(x.id), nd);
}
function veKhoi(k, V, mo) {
  const h = el('section', 'mbt-khoi'); h.dataset.loai = k.loai;
  if (k.gan1?.length) h.append(el('div', 'mbt-mo', `Không có tên đúng như ngươi gõ. Mèo đoán ngươi hỏi về ${lietKe(k.gan1)}.`));
  else if (k.gan) h.append(el('div', 'mbt-mo', 'Không có tên đúng như ngươi gõ, đây là tên gần giống nhất:'));
  if (k.loai === 'xep_hang') {
    h.append(el('div', 'mbt-ten', `Xếp hạng ${k.y.tenNhom} theo ${k.cot.toLowerCase()}`), V.chu(k.kl1, 'mbt-kl'));
    if (k.kl2) h.append(V.chu(k.kl2)); if (k.nenMon) h.append(el('div', 'mbt-nut', V.nut('Cách lấy ' + k.nenMon.ten, () => mo('mon:' + k.nenMon.id), 'primary')));
    for (const x of k.bang) h.append(veMon(x, V, mo));
    if (k.them.length) { h.append(el('div', 'mbt-h', 'Mạnh hơn nhưng để về sau')); for (const x of k.them) h.append(veMon(x, V, mo)); }
    for (const g of k.ghiChu) h.append(V.chu(g, 'mbt-mo'));
    h.append(el('div', 'mbt-mo', 'Tính từ kho vật phẩm của bản game đang chạy, gồm cả món do mod thêm.'));
  } else if (k.loai === 'bay_gio') { h.append(el('div', 'mbt-ten', 'Bây giờ nên làm gì')); veViec(h, k.viec, V, mo); }
  else if (k.loai === 'mon') {
    h.append(el('div', 'mbt-ten', V.icon(k.item), ' ', k.ten));
    const P = {
      la: () => [el('div', 'mbt-h', 'Món này là gì, có hợp ngươi không'), ...k.la.map(x => V.chu(x))],
      lay: () => [el('div', 'mbt-h', 'Cách nên làm'), V.chu(k.mo, 'mbt-kl'), k.buoc.length ? ds('ol', k.buoc, V) : '', k.noi.length ? el('div', 'mbt-nut', k.noi.map(n => V.nut(`Đi tới ${n.ten} (${namDi(n.nam)})`, () => diToi(n)))) : '', k.ve ? veVe(k.ve, V, mo) : '', im(() => { const o = el('div', 'mbt-nut'), dat = () => o.replaceChildren(nutCanh(V, k.item, dat)); dat(); return o; }, ''), ...(k.khac.length ? [el('div', 'mbt-h', 'Các cách khác'), ds('ul', k.khac, V)] : [])],
      dung: () => { const d = k.can?.some(x => /^Công thức/.test(x)) ? k.dung.filter(x => !/^(Làm nguyên liệu để luyện|Ngươi chưa học công thức|Trong các công thức ngươi)/.test(x)) : k.dung; return [el('div', 'mbt-h', 'Có rồi thì dùng thế nào'), ...(d.length ? d : ['Cứ để trong túi. Lúc luyện chế game tự lấy ra dùng.']).map(x => V.chu(x))]; },
      can: () => k.can?.length ? [el('div', 'mbt-h', 'Cần cho việc gì'), ds('ul', k.can, V)] : [],
    };
    for (const n of k.dau === 'dung' ? ['dung', 'can', 'la', 'lay'] : k.dau === 'lay' ? ['lay', 'la', 'dung', 'can'] : ['la', 'lay', 'dung', 'can']) h.append(...P[n]().filter(Boolean));
  } else if (k.loai === 'tu_van') {
    h.append(el('div', 'mbt-ten', k.ten), V.chu(k.kl, 'mbt-kl'));
    if (k.viec.length) h.append(el('ul', 'mbt-viec', k.viec.map(x => { const d = x.xong === true ? ['✓', 'mbt-duoc', 'Đã xong'] : x.xong === false ? ['✗', 'mbt-chua', 'Chưa xong'] : ['•', '', '']; const i = el('i', d[1], d[0]); if (d[2]) i.setAttribute('aria-label', d[2]); return el('li', '', i, el('div', '', x.ten, x.ghi ? el('span', 'mbt-lui', x.ghi) : null)); })));
    for (const n of k.nhom) h.append(el('div', 'mbt-h', n.ten), ...n.mon.map(m => { const mo1 = m.id ? () => mo('mon:' + m.id) : m.dich ? () => mo('hoi:đánh ' + m.ten + ' được không') : null, nd = el('div', 'mbt-nd', mo1 ? V.nut(m.ten, mo1, 'link', 'sm') : el('b', '', m.ten)); if (m.ghi) nd.append(V.chu(hoaDau(m.ghi))); return el('div', 'mbt-mon', m.id ? V.icon(m.id) : null, nd); }));
    if (k.bang?.length > 1) { const b = bang(k.bang); b.classList.add('mbt-gan'); h.append(b); } if (k.b.length) h.append(ds('ol', k.b, V)); for (const g of k.ghi) h.append(V.chu(g, 'mbt-mo'));
    if (k.lien.length) h.append(el('div', 'mbt-nut', k.lien.map(x => V.nut(x.ten, () => mo(x.id)))));
    if (k.hoi.length) h.append(el('div', 'mbt-mo', 'Hỏi tiếp:'), el('div', 'mbt-nut', k.hoi.map(q => V.nut(q, () => mo('hoi:' + q), 'flat'))));
  } else if (k.loai === 'the') {
    h.append(el('div', 'mbt-ten', k.ten), el('div', 'mbt-mo', k.phu)); if (k.chu) h.append(V.chu(k.chu));
    if (k.item) h.querySelector('.mbt-ten').prepend(V.icon(k.item), ' ');
    if (k.dong.length) h.append(el('dl', '', k.dong.flatMap(([a, b]) => [el('dt', '', a), el('dd', '', String(b))])));
    if (k.item && TT.state?.()?.run?.nhanVat && !duVe() && !im(() => banTiem(taoC(), TT.content.items.get(k.item)).co, false)) h.append(veVe({ noi: true }, V, mo)); else if (k.item && TT.state?.()?.run?.nhanVat) { const b = V.nut('Tìm kỹ nơi gần nhất', () => { const c = taoC(), r = c.ctx ? goi('world/lookup', 'itemSources', c.ctx, k.item) : null; b.replaceWith(ds('ul', (r ?? []).map(x => (heLo() ? x.text : boNoi(x.text, x.place?.name)) + (heLo() && x.place?.name && !x.text.includes(x.place.name) ? ` (gần nhất: ${x.place.name})` : '')), V)); }); h.append(el('div', 'mbt-nut', b)); }
  } else {
    if (k.ngo) h.append(el('div', 'mbt-mo', 'Có lẽ ngươi muốn hỏi:'));
    h.append(el('div', 'mbt-ten', k.ten), V.chu(k.kl, 'mbt-kl'));
    if (k.tt.length) h.append(el('div', 'mbt-ta', k.tt.map(x => V.chu(x))));
    if (k.bang?.length > 1) h.append(bang(k.bang));
    if (k.b.length) h.append(ds('ol', k.b, V));
    if (k.vi) h.append(el('div', 'mbt-h', 'Vì sao'), V.chu(k.vi));
    const n = k.lien.map(x => V.nut(x.ten, () => mo(x.id), 'secondary')); if (k.nghe) n.unshift(V.nut('Học nghề này từng bước', () => mo('nghe:' + k.nghe), 'primary')); if (n.length) h.append(el('div', 'mbt-nut', n));
  }
  return h;
}
// Dòng nói vé cho thêm gì, kèm nút mua hoặc trả
function nutVe(V, xong) {
  const c = taoC(), t = trangVe(c); if (!c.nv || t.loai === 'tat' || t.loai === 'co') return null;
  const lam = v => async () => { if (await bamVe(v)) xong(); }, cg = c.nv.canhGioi;
  return el('div', 'mbt-nut', t.loai === 'chua' ? [V.nut(`Mua vé (${so(giaVe(cg), 0)} linh thạch)`, lam('mua'), 'primary'), V.nut(`Lấy trước, trả sau (${so(giaChiu(cg), 0)})`, lam('chiu'))] : [V.nut(`Trả ${so(t.no, 0)} linh thạch`, lam('tra'), 'primary')]);
}
function veVe(k, V, mo) {
  const t = trangVe(taoC()), gi = lietKe([k.noi && 'đúng nơi ở kiếp này', k.noi && 'thời gian đi', k.tl && 'tỉ lệ từng lựa chọn'].filter(Boolean)), d = el('div', 'mbt-ta'); d.dataset.ve = t.loai;
  d.append(V.chu(t.loai === 'khoa' ? `Vé hỏi mèo đang khóa vì quá hạn trả. Trả đủ là xem lại được ngay: ${gi}.` : `Có vé hỏi mèo thì biết thêm: ${gi}. Mua một lần, dùng hết kiếp.`), nutVe(V, () => mo(null)) ?? ''); return d;
}
function veViec(h, viec, V, mo) {
  const N = { 1: 'Làm trước', 2: 'Nên làm', 3: 'Khi rảnh' };
  for (const m of [1, 2, 3]) { const a = viec.filter(x => x.muc === m); if (!a.length) continue; h.append(el('div', 'mbt-h', N[m])); h.append(el('ul', '', a.map(x => { const li = el('li', '', el('b', '', x.viec)); if (x.vi) li.append(' ' + x.vi + ' '); if (x.bai && KT.some(e => e.id === x.bai)) li.append(V.nut('Cách làm', () => mo(x.bai), 'link', 'xs')); if (x.nut) li.append(V.nut(x.nut.ten, () => x.nut.lam(), 'link', 'xs')); return li; }))); }
}
async function diToi(n) {                                        // đi thật qua lệnh chính thức của game, luôn hỏi lại trước
  try {
    const c = taoC(), m = noiDi(c, n.slot, n.ten), chan = m.chan || goi2(() => TT.game.travelBlockReason(n.slot)) || (m.may ? 'Nơi đó còn bị mây phủ, chưa đi tới được.' : '') || (c.run?.active ? 'Đang dở một sự kiện, làm xong đã.' : '') || (c.run?.realmTrip ? 'Ngươi đang ở trong bí cảnh, ra ngoài đã.' : '');
    if (chan) { MOD.ui.toast(chan); return; }
    if (await (MOD.ui.confirm ?? TT.ui.confirm)({ title: `Đi tới ${m.ten}?`, text: `Đi mất ${namDi(m.nam)}. ${canhBao(c, m)}`.trim(), ok: 'Đi' })) TT.game.travelTo(n.slot);
  } catch (e) { ghi('Đi tới', String(e?.stack ?? e)); im(() => MOD.ui.toast('Chưa đi được: ' + (e?.message ?? e))); }
}
const goi2 = f => im(f, '') || '';
const VI_DU = CAU_MAU.slice(0, 8).concat('kiếm mạnh nhất ta dùng được', 'bây giờ nên làm gì');
// Bảng của game chỉ rộng chừng 300px, chữ dài khó đọc: nới khung chứa ra, đóng bảng thì trả lại như cũ
function noiRong(goc) {
  return im(() => {
    const tra = []; let k = goc;
    for (let i = 0; k && k !== document.body && i < 8; i++, k = k.parentElement) {
      const p = getComputedStyle(k).position, neo = p === 'absolute' || p === 'fixed'; if (neo && k.offsetWidth > 440) break;
      if (neo || p === 'relative') { const e = k, cu = [e.style.width, e.style.maxWidth]; e.style.width = 'min(460px, calc(100vw - 20px))'; e.style.maxWidth = 'none'; tra.push(() => { [e.style.width, e.style.maxWidth] = cu; }); }
      if (neo) break;
    }
    return () => tra.forEach(f => im(f));
  }, () => { });
}
// Cửa sổ nổi của mod khác (như Trợ Lý Mèo) luôn nằm trên khung của game và che mất bảng này: dịch bảng sang trái cho cả hai cùng thấy
function neTranh(goc) {
  let che = null, dich = 0, bao = false; const khung = goc.closest?.('.mod-panel') ?? goc, cu = khung.style.transform;
  const soi = () => im(() => {
    if (!khung.isConnected || !khung.offsetWidth) return;
    const r = khung.getBoundingClientRect(), g = { l: r.left - dich, r: r.right - dich, t: r.top, b: r.bottom };
    if (!che?.isConnected || !che.getClientRects().length) {
      che = null;
      for (const [x, y] of [[.5, .1], [.3, .5], [.8, .5]]) {
        let k = document.elementFromPoint(r.left + r.width * x, r.top + r.height * y); if (!k || khung.contains(k) || k.contains(khung)) continue;
        while (k.parentElement && k.parentElement !== document.body && k.parentElement !== document.documentElement) k = k.parentElement;
        const b = k.getBoundingClientRect(); if (getComputedStyle(k).position === 'fixed' && !k.contains(khung) && !/backdrop/.test(k.className) && !k.matches('.mbt-noi,#mbt-nut-meo,#mbt-nut-ban') && b.width > 200 && b.width < innerWidth * .9) { che = k; break; }
      }
    }
    let moi = 0;
    if (che) { const b = che.getBoundingClientRect(); if (b.left < g.r && b.right > g.l && b.top < g.b && b.bottom > g.t) moi = b.left - 8 - g.r; }
    if (g.l + moi < 4) { moi = 0; if (!bao) { bao = true; MOD.ui.toast('Mèo Bổ Túc đang nằm dưới một cửa sổ khác. Đóng cửa sổ đó để thấy.'); } }
    if (Math.abs(moi - dich) > 1) { dich = moi; khung.style.transform = moi ? `translateX(${Math.round(moi)}px)` : cu; }
  });
  const h = setInterval(soi, 400); setTimeout(soi, 60);
  return () => { clearInterval(h); im(() => { khung.style.transform = cu; }); };
}
let MO_TOI = null, TAB = null;                                   // chỗ cần mở khi bảng vừa hiện
function veBang(goc) {
  const V0 = boVe(); let V = boVe(); const hop = el('div', 'mbt mbt-goc'), thanh = el('div', 'mbt-nut mbt-tabs'), than = el('div'); goc.append(hop); hop.append(el('style', '', CSS), thanh, than);
  let tab = TAB ?? 'hoi', cau = '', lich = [], hien = null, nghe = null;
  const T = [['hoi', 'Hỏi', 10], ['gio', 'Bây giờ', 20], ['nghe', 'Học nghề', 50], ['cam', 'Cẩm nang', 60], ['khac', 'Khác', 99], ...TAB_THEM.map(t => [t.id, t.ten, t.thu_tu ?? 70])].sort((a, b) => a[2] - b[2]);
  const veThanh = () => { V0.don(); thanh.replaceChildren(...T.map(([i, t]) => { const b = V0.nut(t, () => { tab = i; if (i === 'hoi') hien = null; ve(); }, tab === i ? 'primary' : 'secondary'); b.dataset.tab = i; return b; })); };
  const mo = id => { if (id === null) { ve(); return; } if (id.startsWith('tab:')) { tab = id.slice(4); ve(); cuon(); return; } if (id.startsWith('hoi:')) { hoi(id.slice(4)); return; } if (id.startsWith('nghe:')) { nghe = id.slice(5); tab = 'nghe'; } else { if (hien) lich.push(hien); hien = id.startsWith('mon:') ? { mon: id.slice(4) } : { bai: id }; tab = 'hoi'; } ve(); cuon(); };
  const cuon = () => im(() => hop.scrollIntoView({ block: 'start' }));
  const hoi = q => { q = String(q ?? '').trim(); if (!q) return; cau = q; if (hien) lich.push(hien); hien = { cau: q, ngu: { ...NGU } }; tab = 'hoi'; LICH.them(q); im(() => than.prepend(el('p', 'mbt-mo', 'Mèo đang tính…')));
    const h = hien; setTimeout(() => { if (hien !== h || tab !== 'hoi') return; const k = ve(); if (k && !k.biet) chuaBiet.them(q); }, 20); };
  function ve() {
    TAB = tab; V.don(); V = boVe(); veThanh(); than.replaceChildren(); let kq = null;
    try { const them = TAB_THEM.find(t => t.id === tab); kq = them ? (them.ve(than, { V, mo, ve, c: taoC() }), null) : ({ hoi: tabHoi, gio: tabGio, nghe: tabNghe, cam: tabCam, khac: tabKhac }[tab] ?? tabHoi)(than); } catch (e) { than.append(el('p', 'mbt-chua', 'Phần này bị lỗi, phần khác vẫn dùng được: ' + (e?.message ?? e))); ghi('Vẽ ' + tab, String(e?.stack ?? e)); TINH_TRANG.push({ ten: 'Trang ' + tab, ok: false, loi: String(e?.message ?? e) }); }
    return kq;
  }
  function tabHoi(h) {
    const o = V.o(cau, v => { cau = v; goiY(); }, v => hoi(v ?? cau)), hopO = el('div', 'mbt-o'), gy = el('div', 'mbt-gy'); gy.hidden = true; gy.setAttribute('role', 'listbox'); let ds1 = [], vt = -1, hen = 0;
    if (cau) im(() => o.addEventListener('click', () => (o.matches('input') ? o : o.querySelector('input'))?.select(), { once: true }));
    const chon = x => { gy.hidden = true; x.mon ? mo('mon:' + x.mon) : x.bai ? mo(x.bai) : hoi(x.hoi); }, dong = () => { clearTimeout(hen); gy.hidden = true; vt = -1; };
    const veGy = () => { gy.replaceChildren(...ds1.map((x, i) => { const d = el('div', i === vt ? 'chon' : '', el('span', '', x.ten), el('span', '', x.loai)); d.setAttribute('role', 'option'); d.setAttribute('aria-selected', String(i === vt)); d.onclick = () => chon(x); return d; })); gy.hidden = !ds1.length; if (vt >= 0) im(() => gy.children[vt].scrollIntoView({ block: 'nearest' })); };
    const goiY = () => { clearTimeout(hen); hen = setTimeout(() => { if (!hopO.isConnected) return; vt = -1; ds1 = thu('Gợi ý khi gõ', () => goiYGo(cau), []) ?? []; veGy(); }, 70); };
    gy.addEventListener('pointerdown', e => e.preventDefault()); hopO.addEventListener('focusout', () => setTimeout(() => { if (!hopO.contains(document.activeElement)) dong(); }, 180));
    hopO.addEventListener('keydown', e => { if (e.isComposing) return; const n = ds1.length, co = !gy.hidden && n; if (co && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { vt = e.key === 'ArrowDown' ? (vt + 1) % n : vt <= 0 ? n - 1 : vt - 1; veGy(); } else if (co && e.key === 'Enter' && vt >= 0) chon(ds1[vt]); else if (co && e.key === 'Escape') dong(); else { if (e.key === 'Enter') clearTimeout(hen); return; } e.preventDefault(); e.stopImmediatePropagation(); }, true);
    hopO.append(el('div', 'mbt-hoi', o, V.nut('Hỏi', () => hoi(cau), 'primary', 'md')), gy); h.append(hopO);
    if (!hien) {
      const G = LICH.ghim(), D = LICH.doc().filter(x => !G.includes(x)).slice(0, 6), dongCau = q => el('div', 'mbt-cau', V.nut(q, () => hoi(q), 'link'), V.nut(G.includes(q) ? 'Bỏ ghim' : 'Ghim', () => { LICH.doiGhim(q); ve(); }, 'flat', 'xs'));
      if (G.length) h.append(el('div', 'mbt-h', 'Câu đã ghim'), ...G.map(dongCau)); if (D.length) h.append(el('div', 'mbt-h', 'Vừa hỏi'), ...D.map(dongCau), el('div', 'mbt-nut', V.nut('Xóa các câu vừa hỏi', () => { LICH.xoa(); ve(); }, 'flat', 'xs')));
      h.append(el('p', 'mbt-mo', 'Gõ có dấu hay không dấu đều được, hỏi nối “nó mua ở đâu” cũng được. Thử:'), el('div', 'mbt-nut', VI_DU.map(x => V.nut(x, () => hoi(x))))); return null;
    }
    if (lich.length) h.append(el('div', 'mbt-nut', V.nut('‹ Trở lại', () => { hien = lich.pop(); cau = hien?.cau ?? cau; ve(); }, 'flat')));
    const c = taoC(); if (hien.mon) { const mi = TT.content.items.get(hien.mon), k = mi && monBlock(c, mi); if (k) { moHoi(); NGU.mon = hien.mon; } h.append(k ? veKhoi(k, V, mo) : el('p', '', 'Vào một kiếp rồi mới tính được cách lấy món.')); return null; } if (hien.bai) { const e = KT.find(x => x.id === hien.bai); if (e) h.append(veKhoi(giaiBai(e, c), V, mo)); return null; }
    if (hien.ngu) { moHoi(); Object.assign(NGU, hien.ngu); }   // vẽ lại hay trở lại câu cũ thì vẫn hiểu “nó” là món lúc đó
    const k = traLoi(hien.cau, c, { nho: true }); for (const x of k.khoi) h.append(veKhoi(x, V, mo));
    if (!k.biet) h.append(el('section', 'mbt-khoi', el('div', 'mbt-ten', 'Câu này Mèo Bổ Túc chưa biết'), el('p', '', 'Đã ghi vào danh sách chưa biết (tab Khác) để chép gửi người làm mod. Thử hỏi ngắn hơn, hoặc chọn chủ đề gần nhất bên dưới.')));
    const g = k.goiY.length ? k.goiY : dangDung().slice(0, 4); h.append(el('p', 'mbt-mo', k.biet ? 'Chủ đề gần đó:' : 'Gần nhất:'), el('div', 'mbt-nut', g.map(x => V.nut(x.ten, () => mo(x.id))), V.nut(LICH.ghim().includes(hien.cau) ? 'Bỏ ghim câu này' : 'Ghim câu này', () => { LICH.doiGhim(hien.cau); ve(); }, 'flat'), k.biet ? V.nut('Không đúng ý ta', ev => { chuaBiet.them(hien.cau); im(() => MOD.ui.toast('Đã ghi vào danh sách chưa biết')); }, 'flat') : null));
    return k;
  }
  function tabGio(h) {
    const c = taoC(); if (!c.nv) { h.append(el('p', '', 'Chưa có nhân vật. Vào một kiếp rồi mở lại mục này.')); return; }
    const v = thu('Bây giờ nên làm gì', () => bayGio(c), []); h.append(el('p', 'mbt-mo', `${c.nv.ten}, ${tenCG(c.nv.canhGioi, c.nv.tieuCanhGioi)}`)); thu('Mục tiêu', () => veMucTieu(h, c, V, mo)); if (v.length) veViec(h, v, V, mo); else h.append(el('p', '', 'Mọi thứ đang ổn, cứ đi sự kiện xen với bế quan.'));
    h.append(el('div', 'mbt-nut', V.nut('Soi lại', () => ve())));
    thu('Danh sách canh', () => veCanh(h, c, V, mo, ve));
    h.append(V.gap('Các con số của ngươi', b => { thu('Con số', () => veSoAn(b, c)); }), V.gap('Tin mèo đã báo', b => { veTin(b); }));
  }
  function tabNghe(h) {
    const c = taoC(), D = dsNghe(); nghe ??= D.find(n => c.nv?.nghe?.[n]) ?? D[0];
    h.append(el('div', 'mbt-nut', D.map(n => { const b = V.nut(tenNghe(n) + (c.nv?.nghe?.[n] ? ' ●' : ''), () => { nghe = n; ve(); }, n === nghe ? 'primary' : 'secondary'); b.dataset.nghe = n; return b; }), V.nut('Chọn nghề nào?', () => mo('chon_nghe'), 'flat')));
    const x = thu('Học nghề', () => hocNghe(c, nghe)); if (!x) { h.append(el('p', '', 'Chưa đọc được nghề này trong bản game đang chạy.')); return; }
    const k = el('section', 'mbt-khoi', el('div', 'mbt-ten', x.ten)); h.append(k);
    if (x.bai) k.append(V.chu(typeof x.bai.kl === 'string' ? dien(x.bai.kl, c) : '', 'mbt-kl'), V.chu(dien(typeof x.bai.vi === 'string' ? x.bai.vi : '', c)));
    k.append(el('div', 'mbt-ta', V.chu(`${c.nv ? 'Ngươi: ' + x.tenBac : 'Chưa có nhân vật'}${x.st && x.can ? `, kinh nghiệm ${so(x.kn, 0)}/${so(x.can, 0)}` : ''}${x.lo ? `, đang đeo ${x.lo.ten}` : ''}.`)));
    k.append(el('div', 'mbt-buoc', CAC_BUOC.map((t, i) => el('span', c.nv && i + 1 === x.buoc + (x.buoc === 0 ? 1 : 0) + (x.buoc >= 3 ? 1 : 0) ? 'dang' : c.nv && i + 1 < x.buoc + (x.buoc >= 3 ? 1 : 0) ? 'xong' : '', `${i + 1}. ${t}`))));
    if (x.ke.length) k.append(el('div', 'mbt-h', 'Việc kế tiếp của ngươi'), ds('ol', x.ke, V));
    if (x.luyen.length) { k.append(el('div', 'mbt-h', 'Món đã học, vừa tay nghề nhất'), bang([['Món', 'Nguyên liệu (có/cần)', 'Hỏng'], ...x.luyen.map(m => [`${m.ten} (${tenPham(m.pham)})`, [...m.chu.map(y => `${y.ten} ${y.co}/${y.so}`), ...m.phu, m.tien ? so(m.tien) + ' linh thạch' : ''].filter(Boolean).join(', '), m.hong !== undefined ? pt(m.hong) : '?'])]), el('p', 'mbt-mo', 'Tỉ lệ hỏng tính với lửa nhỏ, tại nơi ngươi đang đứng.')); }
    if (x.goiY.length) k.append(el('div', 'mbt-h', x.luyen.length ? 'Nên học thêm' : 'Công thức đầu tiên nên học'), bang([['Món', 'Nguyên liệu', 'Vốn → bán'], ...x.goiY.map(m => [`${m.ten} (${tenPham(m.pham)})`, [...m.chu.map(y => `${y.so} ${y.ten}`), ...m.phu].join(', '), `${so(m.von)} → ${so(m.gia)}`])]), el('p', 'mbt-mo', 'Vốn và bán theo giá gốc của game, chưa tính phụ liệu và mẻ hỏng. Bán thật thường được ít hơn.'));
    if (x.bai) k.append(el('div', 'mbt-h', 'Làm từng bước'), ds('ol', x.bai.b.map(y => dien(y, c)), V));
    k.append(el('div', 'mbt-h', 'Lên bậc'), bang([['Bậc', 'Kinh nghiệm', 'Cảnh giới cần'], ...x.bacs]));
    k.append(V.chu(`Khảo hạch ở: ${x.noi.length ? x.noi.join(', ') : 'chưa đọc được nơi thi, thử Phường thị tu sĩ hoặc tông môn'}.${x.chan?.length ? ` Ngươi còn vướng: ${x.chan.join('; ')}.` : x.chan && x.st ? ' Ngươi đủ điều kiện thi.' : ''}${x.phi ? ` Lệ phí ${so(x.phi)} linh thạch.` : ''}${x.odds?.pass ? ` Luyện đề bằng lửa nhỏ đỗ chừng ${pt(x.odds.pass)}.` : ''}`));
    if (x.chiSo.length) k.append(V.chu(`Chỉ số cần: ${x.chiSo.map(tenCS).join(', sau đó là ')}. Dụng cụ: ${x.dc}${x.dcRe.length ? ` (${x.dcRe.map(i => `${i.ten} ${so(i.gia)}`).slice(0, 4).join(', ')})` : ''}.`));
    if (x.loi.length) k.append(el('div', 'mbt-h', 'Lỗi hay gặp'), ds('ul', x.loi, V));
    k.append(el('div', 'mbt-nut', ['vao_nghe', 'khao_hach', 'luyen_hong', 'tam_dac', 'bi_phuong', 'nguyen_lieu', 'nghe_phu'].map(i => KT.find(e => e.id === i)).filter(Boolean).map(e => V.nut(e.ten, () => mo(e.id)))));
  }
  function tabCam(h) {
    const N = new Map(); for (const e of dangDung()) (N.get(e.nhom) ?? N.set(e.nhom, []).get(e.nhom)).push(e);
    for (const [n, a] of N) h.append(el('div', 'mbt-h', n), el('div', 'mbt-nut', a.map(e => V.nut(e.ten, () => mo(e.id)))));
  }
  function tabKhac(h) {
    const d = chuaBiet.doc(); h.append(el('div', 'mbt-h', `Câu chưa biết (${d.length})`));
    if (d.length) { h.append(el('ul', '', d.slice(0, 30).map(x => el('li', '', x.q)))); const o = el('textarea'); o.readOnly = true; o.style.cssText = 'width:100%;height:90px;display:none';
      h.append(el('div', 'mbt-nut', V.nut('Chép ra', async () => { const t = d.map(x => `${x.ngay}\t${x.pb}\t${x.q}`).join('\n'); try { await navigator.clipboard.writeText(t); im(() => MOD.ui.toast('Đã chép ' + d.length + ' câu')); } catch { o.value = t; o.style.display = 'block'; o.select(); } }, 'primary'), V.nut('Xóa danh sách', () => { chuaBiet.xoa(); ve(); }, 'flat')), o); }
    else h.append(el('p', 'mbt-mo', 'Chưa có câu nào. Câu nào không trả lời được sẽ nằm ở đây, chỉ lưu trong máy này.'));
    h.append(el('div', 'mbt-h', 'Phím tắt và nút'), V.tick('Bấm Y để mở bảng này', kho.doc('phim', true), v => kho.ghi('phim', v)), V.tick('Hiện nút mèo trên màn hình (kéo được)', kho.doc('nut_meo', true), v => { kho.ghi('nut_meo', v); const n = document.getElementById('mbt-nut-meo'); if (n) n.style.display = v ? 'block' : 'none'; }), V.tick('Báo khi có việc gấp mới', kho.doc('bao', true), v => kho.ghi('bao', v)), V.tick('Mèo mách nước trong ô thông tin món đồ', kho.doc('mach', true), v => kho.ghi('mach', v)));
    thu('Mục cập nhật', () => veCapNhat(h, V, ve));
    h.append(el('div', 'mbt-h', 'Tìm đồ'), V.tick('Hé lộ nơi chính xác', heLo(), v => kho.ghi('he_lo', v)), el('p', 'mbt-mo', 'Bật: nói tên nơi thật của kiếp này. Tắt: chỉ nói kiểu vùng đất, để tự khám phá.'));
    const c = taoC(), t = trangVe(c), v = soVe(c), kv = el('div', '', el('div', 'mbt-h', 'Vé hỏi mèo')); h.append(kv);
    kv.append(V.tick('Thu phí hỏi mèo', kho.doc('thu_phi', true) !== false, x => { kho.ghi('thu_phi', x); ve(); }));
    kv.append(V.chu(!VE_OK ? `Phần vé đang tắt nên mọi thứ miễn phí.${VE_LOI ? ' ' + VE_LOI : ''}` : !c.nv ? 'Vào một kiếp rồi mới mua được vé.' : t.loai === 'tat' ? `Đang tắt: mọi thứ miễn phí.${v.no ? ` Khoản nợ ${so(v.no.so, 0)} linh thạch vẫn được nhớ.` : v.ve ? ' Vé của ngươi vẫn được giữ.' : ''}` : t.loai === 'co' ? 'Ngươi có vé, dùng tới hết kiếp này.' : t.loai === 'chua' ? `Chưa có vé. Mua đứt ${so(giaVe(c.nv.canhGioi), 0)} linh thạch, hoặc lấy trước rồi trả ${so(giaChiu(c.nv.canhGioi), 0)} trong ${so(hanChiu(c.nv.canhGioi), 0)} năm.` : t.loai === 'no' ? `Ngươi có vé, còn nợ ${so(t.no, 0)} linh thạch, hạn tới ${namHan(t.han)} (${namDi(t.con).replace('khoảng ', 'còn chừng ')}).` : `Vé đang khóa vì quá hạn. Trả ${so(t.no, 0)} linh thạch là mở lại ngay.`));
    const nv = nutVe(V, () => ve()); if (nv) kv.append(nv);
    kv.append(el('p', 'mbt-mo', 'Luôn miễn phí: cách chơi, học nghề, bây giờ nên làm gì, xếp hạng món, món này là gì và lấy bằng cách nào, nơi bán của món tiệm có bán. Vé cho thêm, với món không tiệm nào bán: đúng nơi ở kiếp này, thời gian đi và tỉ lệ từng lựa chọn.'));
    h.append(el('div', 'mbt-h', 'Tình trạng'), el('ul', '', [...TINH_TRANG.map(x => el('li', x.ok ? 'mbt-duoc' : 'mbt-chua', `${x.ten}: ${x.ok ? 'chạy tốt' : 'đã tắt, ' + x.loi}`)), ...[...LOI_DOC].map(([k, v]) => el('li', 'mbt-chua', `Không đọc được ${k}: ${v}`))]));
    h.append(el('p', 'mbt-mo', `Mèo Bổ Túc ${PB} · game ${TT.gameVersion ?? '?'} · ${dangDung().length} chủ đề${coMod(MOD_VG) ? ', có phần mod Vạn Giới Cảnh' : ''}. Con số ghi "khoảng" là số dự phòng khi không đọc được từ game.`));
  }
  let tra = () => { }, xong = false; const nr = n => { if (xong) return; if (goc.isConnected && goc.offsetWidth) { const a = noiRong(goc), b = neTranh(goc); tra = () => { b(); a(); }; } else if (n) setTimeout(() => nr(n - 1), 30); }; setTimeout(() => nr(20), 0);
  if (MO_TOI) { const m = MO_TOI; MO_TOI = null; mo(m); } else ve();
  hop._hoi = hoi; hop._mo = mo; hop._dong = () => im(() => goc.closest('.mod-panel').querySelector('.mod-panel-dau .mod-nut-icon').click());
  return () => { xong = true; tra(); V.don(); V0.don(); hop.remove(); };
}
// ===== Đăng ký với game =====
const phimMeo = () => im(() => String(JSON.parse(localStorage.getItem('mod:ho_tro_tan_thu_hd:cfg') ?? '{}').phim ?? '').toLowerCase(), '');
function nghePhim(e) {
  try {
    if (e.defaultPrevented || e.repeat || e.ctrlKey || e.altKey || e.metaKey || e.isComposing || !['y', 'f'].includes(e.key?.toLowerCase())) return;
    if (e.key.toLowerCase() === 'f' && coMod('ho_tro_tan_thu_hd')) return;                      // phím F để cho mèo cũ nếu còn cài
    if (!kho.doc('phim', true) || phimMeo() === 'y') return;
    const t = e.target; if (t?.closest?.('input,textarea,select,[contenteditable=""],[contenteditable="true"]')) return;
    if (document.querySelector('.ui-modal-backdrop') || TT.state()?.run?.tran) return;
    if (im(() => TT.state().run.active?.questMode?.kind === 'performance', false)) return;      // đang diễn tấu: phím Y là một nốt đàn
    const mo = document.querySelector('.mbt-goc'); if (mo?.offsetParent) { mo.querySelector('input')?.focus(); e.preventDefault(); return; }
    MOD.ui.openPanel('hoi'); e.preventDefault();
  } catch (er) { ghi('phím', String(er)); }
}
const xuat = { PB, banThua, moMeo, soiTui, xetMon, timCachXep, diemTran, doiThuMau, danhThu, kmDanhThu, diemNhanh, xepThat, chuKy, canh, soiCanh, SL, catBan, layLai, soiViec, tinTuc, kiemBanMoi, cnVo, TAB_THEM, KT, timChuDe, hieuXepHang, xepHang, traLoiXepHang, traLoi, taoC, bayGio, hocNghe, timMon, cachLay, noiRa, lapLo, TINH_TRANG, LOI_DOC, giaVe, giaChiu, hanChiu, trangVe, soVe, duVe, bamVe, goiVe, boiCanh(tt, mod) { TT = tt; MOD = mod; } };
(window.tuTienMods ??= []).push({
  id: ID,
  ready(tt, mod) {
    TT = tt; MOD = mod;
    thu('Bảng hỏi đáp', () => mod.ui.addPanel({ id: 'hoi', title: 'Mèo Bổ Túc', mount: e => veBang(e) }));
    thu('Phím Y', () => { window.__mbtPhim && document.removeEventListener('keydown', window.__mbtPhim); window.__mbtPhim = nghePhim; document.addEventListener('keydown', nghePhim); });
    thu('Vé hỏi mèo', () => { try { mod.addAction('ve', (ctx, d) => lenhVe(ctx, d)); VE_OK = true; } catch (e) { VE_LOI = String(e?.message ?? e); throw e; } });
    thu('Nhắc trả vé', () => tt.on('timePass', () => { setTimeout(() => im(() => nhacNo()), 300); }));
    for (const k of KHOI_DONG) thu(k.ten, () => k.chay(tt, mod));
    thu('Kho kiến thức', () => { if (!dangDung().length) throw Error('kho trống'); });
    if (im(() => localStorage.getItem(KHO + 'thu') === '1', false)) window.__mbt = xuat;   // chỉ dùng khi thử mod
  },
});
})();
