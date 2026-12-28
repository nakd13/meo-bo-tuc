/* Mèo Bổ Túc: bộ hỏi đáp và lớp học nghề chạy trong máy. Không đổi luật chơi; chỉ trừ linh thạch khi người chơi tự mua hay trả vé hỏi mèo.
   Tệp này được ghép từ thư mục src bằng dung.mjs, đừng sửa thẳng main.js. */
let MB = null, MB_LOI = null;   // não hỏng thì chỉ phần thêm tắt, phần nền vẫn chạy và vẫn tự cập nhật được
try { MB = (() => {
'use strict';
const ID = 'meo_bo_tuc', PB = VER_GOC, KHO = 'mod:' + ID + ':mb:';   // số bản lấy từ mod.yaml; ngăn lưu riêng để không đụng ngăn của phần nền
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
