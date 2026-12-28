// ===== Tự cập nhật: đọc một tệp số bản, chỉ nhận bản có chữ ký đúng khóa, giữ bản đang chạy để quay về nếu bản mới hỏng. =====
// Chỉ TẢI VỀ từ địa chỉ dưới đây. Không gửi tên, save hay bất cứ gì của người chơi.
const CN_URL = /*CN_URL*/'';                                     // dung.mjs điền từ cap_nhat.json; để trống = tắt hẳn phần này
const CN_KHOA = /*CN_KHOA*/null;                                            // khóa công khai; khóa riêng nằm ngoài mod, không bao giờ phát hành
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
