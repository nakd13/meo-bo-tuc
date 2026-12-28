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
