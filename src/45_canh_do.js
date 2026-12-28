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
