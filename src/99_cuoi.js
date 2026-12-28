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
