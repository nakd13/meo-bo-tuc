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
