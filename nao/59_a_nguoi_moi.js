// ===== Ba câu người mới hỏi nhiều mà bài chung không đáp được: chỗ này có chết không, giờ vào được tông nào, cống hiến tiêu vào đâu =====
// Mức nguy hiểm lấy đúng thứ bản đồ đang vẽ viền (shownChenh), không đọc thêm điều người chơi chưa thấy.
const VIEN = { an_toan: ['xanh', 'an toàn'], ngang_suc: ['vàng', 'ngang sức'], hiem: ['đỏ', 'nguy hiểm'], tu_dia: ['tím', 'tử địa'] };
const vienNoi = (c, slot) => im(() => { const h = L('encounter/do_hiem'), k = h.mucHiem(h.shownChenh(c.ctx, c.run, slot))?.id; return VIEN[k] ? k : null; }, null);
const HOI_NGUY = /\b(nguy hiem|an toan|chet|song noi|toi duoc|di duoc|vao duoc|den duoc)\b/, HOI_CHO = /\b(cho (nay|do|kia|toi|ta|minh)|noi (nay|do)|o day|toi do|den do|qua do|chuyen (nay|di)|di (toi|den|qua|chuyen)|duong (nay|di)|vung nay|vien (do|tim|vang|xanh))\b/;
function noiTrongCau(c, s) {                                      // tên nơi có trong câu, lấy tên dài nhất
  let r = null; for (const x of c.ctx.world.slots) { if (x.an) continue; const t = im(() => c.ctx.world.info(x.id).ten), k = t && chuan(t); if (k && k.includes(' ') && (' ' + s + ' ').includes(' ' + k + ' ') && k.length > (r?.k.length ?? 0)) r = { k, slot: x.id }; } return r?.slot ?? null;
}
function traNguy(c, cau) {
  const s = chuan(cau); if (!c?.ctx || !HOI_NGUY.test(s) || /\b(bi canh|dot pha|xung kich|do kiep|boss|trum|luan hoi|chet (roi|thi|la|xong|mat)|vong xuyen|be quan|tong)\b/.test(s)) return null;
  const dich = noiTrongCau(c, s); if (!dich && !HOI_CHO.test(s)) return null; const day = !dich || dich === c.run.viTri, slot = dich ?? c.run.viTri, k = vienNoi(c, slot); if (!k) return null;
  const n = noiDi(c, slot), cg = c.nv.canhGioi, non = cg <= 1, th = c.nv.thuongThe ?? 0, [mau, ten1] = VIEN[k], xau = k === 'hiem' || k === 'tu_dia', b = [];
  const laTong = im(() => c.ctx.world.info(slot).diaDanh?.loai === 'tong_mon', false), di = !day && !n.chan ? `, đi mất ${namDi(n.nam)}` : '';
  const chuaRo = !dich && /\b((toi|den|qua) do|chuyen (nay|di)|di (toi|den|qua|chuyen)|duong (nay|di))\b/.test(s);
  const kl = [chuaRo ? 'Mèo chưa biết ngươi định đi đâu, gõ kèm tên nơi đó thì mèo xem cho. Còn chỗ ngươi đang đứng:' : '', `${n.ten} viền ${mau}, tức là ${ten1} với ngươi lúc này${di}.`, k === 'tu_dia' ? (day ? 'Rời đi ngay.' : 'Đừng tới, kể cả khi đó là chợ hay trấn.') : k === 'hiem' ? (non && laTong ? 'Chỉ nên tới đúng cổng để xin vào tông, đừng nhận sự kiện nào khác ở đó.' : non ? (day ? 'Ngươi còn non, nên rời đi.' : 'Ngươi còn non, đừng tới, kể cả chỉ để mua đồ.') : 'Chỉ nên tới khi lành hẳn và có phù chạy.') : (day ? 'Ở' : 'Tới') + ' được, nhưng viền chỉ nói sức chung của vùng. Từng sự kiện ở đó vẫn có thể có kẻ mạnh hơn.'];
  if (th >= 2) kl.push('Ngươi đang bị thương nặng: lúc này thua một trận là có thể chết, chữa lành đã rồi hãy đi.'); else if (th > 0) kl.push('Ngươi đang bị thương, nên chữa trước.');
  b.push('Trong sự kiện, rê chuột hoặc giữ vào lựa chọn để xem game đoán. Dòng nào không dò ra sức địch thì coi như đánh là thua.'); if (non) b.push('Người mới chết sớm phần lớn vì đúng một trận với kẻ hơn hai cảnh giới, dù đang lành lặn.');
  if (!day && !n.chan && n.nam > .5) b.push('Đường xa thì chia thành chặng ngắn, dưới 300 dặm một chặng thì không bị chặn đường.');
  let mon = []; if (xau) { const W = L('world/noi'); mon = c.ctx.world.slots.filter(x => !x.an && x.id !== slot && daMo(c, x.id) && im(() => W.isPlace(c.ctx, x.id)) && ['an_toan', 'ngang_suc'].includes(vienNoi(c, x.id))).map(x => noiDi(c, x.id)).filter(x => !x.chan && !x.may).sort((x, y) => x.nam - y.nam).slice(0, 3); }
  if (xau && day && !mon.length) { const i = kl.findIndex(x => / (Ngươi còn non, nên rời|Rời) đi/.test(' ' + x)); if (i >= 0) kl[i] = 'Phải thật cẩn thận.'; b.unshift('Quanh đây chưa thấy nơi nào yên hơn. Ở yên trong khu có người, đừng bước ra nơi hoang' + (c.run.tongMon ? '.' : ', rồi tìm đường vào tông gần nhất.')); }
  return tuVan(day ? 'Chỗ này có nguy hiểm không' : `Tới ${n.ten} có nguy hiểm không`, kl, { b, nhom: [{ ten: 'Nơi có người ở, yên hơn, gần nhất', mon: mon.map(x => ({ ten: x.ten, ghi: `viền ${VIEN[vienNoi(c, x.slot)][0]}, ${x.day ? 'ngay chỗ ngươi đứng' : 'đi ' + namDi(x.nam)}`, noi: { slot: x.slot, name: x.ten } })) }], ghi: [dich ? '' : 'Muốn hỏi nơi khác thì gõ kèm tên nơi đó, ví dụ "tới Vũ Thạch Bảo có nguy hiểm không".'], lien: ['giao_dien', 'thuong_the', 'bo_chay'], hoi: [c.run.tongMon || !xau ? 'săn con nào vừa sức' : 'tông nào gần vào được'], uuTien: true });
}
// --- Giờ vào được tông nào: đúng điều kiện ở cổng (ev.son_mon_dong_kin), gần nhất lên trước ---
const LC_TOT = ['song', 'bien_di', 'thien'], LE_VAO = { mon_phai: 50, tong_mon: 150 };
function cachVao(c, d) {                                          // null: cổng không nhận lúc này
  const cg = c.nv.canhGioi, dai = d.tang === 'dai_tong_mon', tien = c.nv.linhThach ?? 0;
  if (cg >= (dai ? 5 : 4)) return { ok: true, ghi: 'chọn "Xưng tên, xin vào tông làm Trưởng lão", danh vọng với họ phải từ 40' }; if (dai) return null;
  if (cg >= 2) return { ok: true, ghi: 'chọn "Xin đấu một trận để được nhập môn", thắng là vào Ngoại môn' };
  if (LC_TOT.includes(String(c.nv.linhCan?.pham))) return { ok: true, ghi: 'miễn phí: chọn "Xin kiểm tra linh căn", vào thẳng Ngoại môn' };
  const le = LE_VAO[d.tang]; return le ? { ok: tien >= le, le, ghi: `dâng lễ ${le} linh thạch làm Tạp dịch${tien >= le ? ', ngươi đủ tiền' : `, còn thiếu ${so(le - tien, 0)}`}` } : null;
}
const tongVaoDuoc = c => dsTong(c).filter(x => !x.d.an && ['ma', 'ta'].includes(x.d.chinh_ma) === !!theoTa(c)).map(x => ({ ...x, v: cachVao(c, x.d) })).filter(x => x.v).map(x => ({ ...x, n: noiDi(c, x.id, x.d.ten), k: vienNoi(c, x.id) })).filter(x => !x.n.chan).sort((a, b) => (a.k === 'tu_dia') - (b.k === 'tu_dia') || a.n.nam - b.n.nam);
const HOI_TONG = /\b(tong|mon phai|tong mon|phai)\b/, HOI_VAO = /\bvao (duoc )?(tong|mon phai|phai)\b.*\b(nao|dau)\b.*\b(duoc|gio|luc nay|gan)\b|\b(tong|mon phai|tong mon) (nao|gan)\b.*\b(gan|nhan|vao duoc|xin duoc|cho vao)\b|\b(tong|mon phai|tong mon) gan (nhat|day)\b/;
function traTongGan(c, cau) {
  const s = chuan(cau); if (!c?.ctx || c.run.tongMon || !HOI_TONG.test(s) || !HOI_VAO.test(s)) return null; const a = tongVaoDuoc(c); if (!a.length) return null;
  const n = a.find(x => x.v.ok && x.k !== 'tu_dia') ?? a[0], ghi = x => `${TEN_TANG[x.d.tang]}, đi ${namDi(x.n.nam)}; ${x.v.ghi}${x.k === 'tu_dia' || x.k === 'hiem' ? `; viền ${VIEN[x.k][0]}, nguy hiểm` : ''}`, cp = (c.kinhMach()?.manh ?? []).some(x => x?.item?.loai === 'cong_phap' && x.thong), thieu = !n.v.ok && n.v.le;
  return tuVan('Tông vào được ngay lúc này', [`Gần nhất là ${cauNoi(n.n)}: ${n.v.ghi}.`, thieu ? 'Vào thôn, trấn làm thuê nửa năm được chừng 18 linh thạch.' : '', !cp && c.nv.canhGioi === 0 && n.v.le ? 'Lắp một công pháp trước khi đi: chưa có công pháp thì hai năm làm Tạp dịch gần như không tăng tu vi.' : ''], {
    nhom: [{ ten: 'Bấm tên để đi tới, gần nhất trước', mon: a.slice(0, 5).map(x => ({ ten: x.d.ten, ghi: ghi(x), noi: { slot: x.id, name: x.d.ten } })) }], ghi: [a.slice(0, 5).some(x => x.k === 'hiem') ? 'Nơi viền đỏ thì đi thẳng tới cổng xin vào, đừng nhận sự kiện khác trên đường.' : '', c.nv.canhGioi < 5 ? 'Đại tông môn không nhận ở cổng: phải chờ Tuyển đồ đại hội, hoặc có Thư mời nhập tông.' : '', 'Tông đang thù ngươi thì không nhận.'], lien: ['vao_tong', 'cong_hien', 'len_bac_tong'], hoi: ['vào tông nào hợp với ta'], uuTien: true });
}
// --- Cống hiến: mấy món đáng đổi trước, đủ hay thiếu bao nhiêu ---
function dongCongHien(c) {
  const t = c.run.tongMon; if (!t) return 'Ngươi chưa vào tông môn nào nên chưa có cống hiến.'; const co = c.nv.congHien ?? 0, cg = c.nv.canhGioi, d = DAN_DOI[Math.min(cg, 4)] ?? [];
  const m = d.map(id => ({ i: monCo(id), k: doiKho('item.' + id) })).filter(x => x.i && x.k?.gia && (!x.k.dai || tangTong(c) === 'dai_tong_mon')).map(x => `${x.i.ten} giá gốc ${so(x.k.gia, 0)}${t.capBac < x.k.cap ? ` (phải lên ${x.k.bac})` : co >= x.k.gia ? ' (đủ)' : ` (thiếu ${so(x.k.gia - co, 0)})`}`);
  return `Ngươi có ${so(co, 0)} cống hiến.${m.length ? ` Đáng để dành cho: ${m.join(', ')}. Giá thật thường thấp hơn, tùy bậc và tông.` : ''}`;
}
const tangTong = c => im(() => c.ctx.world.info(c.run.tongMon.slot).diaDanh.tang), DAN_DOI = [['truc_co_dan'], ['truc_co_dan', 'xung_quan_dan'], ['pha_chuong_dan', 'ket_kim_dan'], ['toai_bich_dan', 'duong_anh_dan'], ['thong_huyen_dan', 'ngo_dao_tra']];
