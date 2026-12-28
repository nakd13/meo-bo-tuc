// node ra_ban.mjs "điều mới 1" "điều mới 2" … : một lệnh cho mỗi lần thêm hay chỉnh gì đó.
// Tự tăng số bản (3.0.0 → 3.0.1), ghép, ký, commit rồi đẩy lên git. Thêm --thu để làm hết trừ bước đẩy.
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
import { raCai } from './goi.mjs';
const G = import.meta.dirname, thu = process.argv.includes('--thu'), moi = process.argv.slice(2).filter(x => x !== '--thu'), Y = path.join(G, 'mod.yaml');
if (!moi.length) { console.log('Dùng: node ra_ban.mjs "Điều mới"'); process.exit(1); }
const git = (...a) => execFileSync('git', a, { cwd: G, encoding: 'utf8' }).trim(), cu = fs.readFileSync(Y, 'utf8'), v = /^version:\s*(\d+)\.(\d+)\.(\d+)/m.exec(cu).slice(1).map(Number);
const B = path.join(G, 'ban3', 'ban.json'), daRa = fs.existsSync(B) ? JSON.parse(fs.readFileSync(B, 'utf8')).ver : null, nay = v.join('.'), pb = daRa === nay ? `${v[0]}.${v[1]}.${v[2] + 1}` : nay;   // đã tự tăng số trong mod.yaml thì dùng đúng số đó
fs.writeFileSync(Y, cu.replace(/^version:.*$/m, 'version: ' + pb));
try { console.log(execFileSync(process.execPath, [path.join(G, 'phat_hanh.mjs'), ...moi], { encoding: 'utf8' }).trim()); } catch (e) { fs.writeFileSync(Y, cu); console.error(String(e.stderr || e.message).trim() + '\nChưa ra bản nào, mod.yaml đã trả về như cũ.'); process.exit(1); }
git('add', '-A'); if (/khoa-rieng|\.pem$/m.test(git('diff', '--cached', '--name-only'))) { git('reset', '-q'); console.error('DỪNG: khóa riêng lọt vào kho.'); process.exit(1); }
raCai('meo_bo_tuc', pb, fs.readFileSync(path.join(G, 'ban3', 'meo_bo_tuc.zip')));
git('commit', '-q', '-m', `Mèo Bổ Túc ${pb}\n\n${moi.map(x => '- ' + x).join('\n')}`);
if (thu) console.log(`Đã commit bản ${pb}, CHƯA đẩy. Muốn đẩy: git push`); else { git('push', '-q', 'origin', 'HEAD'); console.log(`Đã đẩy bản ${pb}. Mèo trong game tự tải, hoặc bấm kiểm bản mới ở Thêm › Cài đặt.`); }
