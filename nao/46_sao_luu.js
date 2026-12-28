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
