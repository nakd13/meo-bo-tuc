// node phat_hanh.mjs "điều mới 1" "điều mới 2" … : ghép, ký, ghi ban3/meo_bo_tuc.zip. KHÔNG tự đẩy lên git.
// Khóa ký đọc ở <thư mục người dùng>/.meo-bo-tuc (đổi chỗ bằng biến KHOA). Nhớ tăng version trong mod.yaml trước.
import fs from 'fs'; import path from 'path'; import os from 'os'; import { execFileSync } from 'child_process'; import { G, KHO as kho, so, bam, ky, kiemMoi, zip } from './goi.mjs';
const moi = process.argv.slice(2);
if (!moi.length) { console.log('Thiếu "điều mới". Xem dòng đầu tệp.'); process.exit(1); }
kiemMoi(moi);
const tam = fs.mkdtempSync(path.join(os.tmpdir(), 'mbt-ph-'));
try {
  console.log(execFileSync(process.execPath, [path.join(G, 'dung.mjs'), tam], { encoding: 'utf8' }).trim());
  const js = fs.readFileSync(path.join(tam, 'main.js')), ya = fs.readFileSync(path.join(tam, 'mod.yaml')), pb = /const VER_GOC = '([\d.]+)'/.exec(js.toString('utf8'))[1], game = /^game_version:\s*"?([^"\s]+)/m.exec(ya.toString('utf8'))[1];
  const cu = path.join(kho, 'ban.json'); if (fs.existsSync(cu)) { const c = JSON.parse(fs.readFileSync(cu, 'utf8')); if (so(pb) <= so(c.ver)) throw Error(`Bản ${pb} không mới hơn bản đã phát hành ${c.ver}. Tăng version trong mod.yaml rồi chạy lại.`); }
  // Nhãn ký: đúng thứ tự trường mà nhanBytes() trong mod kiểm
  const k = { ver: pb, ghi: '', doi: 2, moi, khan: '', game: [game], tep: { 'main.js': bam(js), 'mod.yaml': bam(ya) }, cai: ['main.js', 'mod.yaml'], don: [], doiKhoa: null };
  k.kyGoi = await ky('HTT-GOI|' + JSON.stringify([k.ver, k.ghi, k.moi, k.khan, k.game, k.tep, k.cai, k.don, k.doiKhoa]));
  fs.mkdirSync(kho, { recursive: true }); fs.writeFileSync(path.join(kho, 'meo_bo_tuc.zip'), zip([['main.js', js], ['mod.yaml', ya], ['ky.json', Buffer.from(JSON.stringify(k))]]));   // ky.json phải nằm cuối: mod chỉ tải đuôi tệp để xem số bản
  fs.writeFileSync(cu, JSON.stringify({ ver: pb, moi }, null, 1) + '\n'); console.log(`Đã ký bản ${pb} → ${path.join(kho, 'meo_bo_tuc.zip')}`);
} finally { fs.rmSync(tam, { recursive: true, force: true }); }
