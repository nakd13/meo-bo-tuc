// ===== "Y quán ở đâu", "câu cá chỗ nào": ba nơi gần nhất có đúng tiện ích đó, đọc từ bản đồ đang chơi =====
const GOI_NOI = { 'tiem ren': 'lo ren', 'tho ren': 'lo ren', 'cho den': 'hac thi', 'nha dau gia': 'dau gia hanh', 'benh vien': 'y quan', 'thay thuoc': 'y quan', 'thay lang': 'y quan', 'quan tro': 'khach diem', 'nha tro': 'khach diem', 'phuong thi': 'phuong thi tu si', 'cho tu si': 'phuong thi tu si', 'tang thu cac': 'thu vien', 'bang treo thuong': 'bang treo thuong', 'treo thuong': 'bang treo thuong' };
const TIM_NOI = /^(?:(?:muon|can|tim|kiem|di|toi|minh|ta|tui|cho hoi|the|vay|roi|cai) )*(.+?)(?: (?:thi|la|no|nam|duoc))*(?: o)? (?:dau|cho nao|noi nao|gan nhat|gan day)(?: (?:o dau|nhat|vay|the|a|nhi|co|day|ta|ban|nua))*$/;
function traNoiGan(c, cau) {
  const m = TIM_NOI.exec(chuan(cau)); if (!m || !c?.ctx) return null; const t = GOI_NOI[m[1]] ?? m[1]; if (t.length < 5) return null;
  const hop = e => { const k = chuan(e.ten ?? ''); return k === t || t.includes(' ') && k.startsWith(t + ' '); }, E = [...TT.content.encounters.values()].filter(e => e.tien_ich && !/\{/.test(e.ten ?? '') && hop(e)); if (!E.length) return null;
  const ten1 = new Set(E.map(e => e.ten)), nay = c.run.viTri, thay = new Map(), g = TT.game;
  for (const s of c.ctx.world.slots) if (!s.an) for (const x of im(() => g.facilitiesAt(s.id), []) ?? []) if (ten1.has(x) && !thay.has(s.id)) thay.set(s.id, x);
  let ds = [...thay].map(([s, x]) => ({ ...noiDi(c, s), viec: x })); for (const e of E) if (!e.dia_diem) ds.push(...noiRa(c, e).slice(0, 3).map(n => ({ ...n, viec: e.ten })));
  ds = ds.filter(n => !n.chan).sort((a, b) => !!a.may - !!b.may || a.nam - b.nam).slice(0, 3); if (!ds.length) return null;   // không thấy nơi nào: để bài hướng dẫn trả lời
  const e = E.find(x => x.ten === ds[0].viec) ?? E[0], r = e.tags?.canh_gioi, ngoai = r?.length && (c.nv.canhGioi < r[0] || c.nv.canhGioi > r[1]);
  return tuVan(`${hoaDau(ds[0].viec)} gần nhất ở đâu`, [`Gần nhất là ${cauNoi(ds[0])}.`, ds[0].may ? 'Nơi này còn bị mây che, phải đi mở đường tới gần trước.' : '', ngoai ? `Việc này chỉ dành cho ${r[0] === r[1] ? tenCG(r[0]) : `${tenCG(r[0])} tới ${tenCG(r[1])}`}.` : ''], {
    nhom: [{ ten: 'Bấm tên để đi tới', mon: ds.map(n => ({ ten: n.ten, ghi: [n.viec !== ds[0].viec ? n.viec : '', n.day ? 'ngay chỗ ngươi đứng' : 'đi ' + namDi(n.nam), n.may ? 'còn bị mây che' : ''].filter(Boolean).join(', '), noi: { slot: n.slot, name: n.ten } })) }], ghi: ['Tới nơi, bấm vào điểm đó trên bản đồ rồi chọn đúng tên này trong danh sách.'], uuTien: true });
}
