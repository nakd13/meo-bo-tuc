// node ra_mod.mjs <mã mod | tat-ca> "điều mới 1" … : ra bản mới cho các mod khác (danh sách ở cac_mod.json). Thêm --thu để làm hết trừ bước đẩy.
// Tự tăng số bản nếu số hiện tại đã phát hành, ghi "by Xa Vu", nén, ký danh mục ban3/mods.json, chép zip ra cai-vao-game, commit rồi đẩy. Mèo trong game tự tải.
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process'; import { G, KHO, so, bam, ky, kiemMoi, zip } from './goi.mjs';
const thu = process.argv.includes('--thu'), [ma, ...moi] = process.argv.slice(2).filter(x => x !== '--thu'), DS = JSON.parse(fs.readFileSync(path.join(G, 'cac_mod.json'), 'utf8'));
const lam = ma === 'tat-ca' ? Object.keys(DS) : [ma]; if (!moi.length || lam.some(x => !DS[x])) { console.log('Dùng: node ra_mod.mjs <' + Object.keys(DS).join(' | ') + ' | tat-ca> "Điều mới"'); process.exit(1); } kiemMoi(moi);
const git = (...a) => execFileSync('git', a, { cwd: G, encoding: 'utf8' }).trim(), J = path.join(KHO, 'mods.json'), CAI = process.env.CAI ?? path.resolve(G, '..', '..', 'cai-vao-game');
if (!process.env.RA && git('diff', '--cached', '--name-only')) throw Error('Đang có tệp chờ commit trong kho. Commit hoặc bỏ ra trước.');
const ds = fs.existsSync(J) ? JSON.parse(JSON.parse(fs.readFileSync(J, 'utf8')).goi).ds : [], ra = [], ghi = [];
for (const id of lam) {
  const D = path.resolve(G, DS[id]), Y = path.join(D, 'mod.yaml'), X = path.join(D, 'main.js'); let y = fs.readFileSync(Y, 'utf8'), js = fs.readFileSync(X, 'utf8'); const lay = k => new RegExp(`^${k}:\\s*"?([^"\\r\\n]+?)"?\\s*$`, 'm').exec(y)?.[1];
  if (lay('id') !== id) throw Error(`${Y}: id là ${lay('id')}, cần ${id}`);
  const cu = lay('version'), daRa = ds.find(x => x.id === id)?.ver; if (!/^\d+\.\d+\.\d+$/.test(cu)) throw Error(`${id}: version phải dạng 1.2.3`); let v = cu;
  if (daRa && so(cu) < so(daRa)) throw Error(`${id}: bản ${cu} cũ hơn bản đã ra ${daRa}`); if (daRa === cu) { const p = cu.split('.'); p[2]++; v = p.join('.'); }
  const NL = y.includes('\r\n') ? '\r\n' : '\n'; y = y.replace(/^version:.*?(?=\r?$)/m, () => 'version: ' + v); y = lay('author') ? y.replace(/^author:.*?(?=\r?$)/m, () => 'author: Xa Vu') : y.replace(/^version:.*?(?=\r?$)/m, m => m + NL + 'author: Xa Vu');
  js = js.replace(/(\bversion:\s*|\bBAN\s*=\s*)'(\d+\.\d+\.\d+)'/g, (m, a, x) => x === cu ? `${a}'${v}'` : m); new Function('return async()=>{' + js.replace(/^\s*import\s.*$/gm, '').replace(/^\s*export\s+/gm, '') + '\n}');
  const tep = fs.readdirSync(D, { recursive: true, withFileTypes: true }).filter(x => x.isFile()).map(x => path.relative(D, path.join(x.parentPath, x.name)).replaceAll('\\', '/')).sort(); const la = tep.filter(x => !/\.(js|yaml|css|webp)$/.test(x) || /khoa-rieng/.test(x)); if (la.length) throw Error(`${id}: tệp lạ, không đóng gói: ${la.slice(0, 5).join(', ')}`);
  const z = zip(tep.map(f => [f, f === 'mod.yaml' ? Buffer.from(y) : f === 'main.js' ? Buffer.from(js) : fs.readFileSync(path.join(D, f))])); if (z.length > 90e6) throw Error(`${id}: gói quá 90 MB`);
  const k = { id, name: lay('name'), ver: v, bam: bam(z), moi }, i = ds.findIndex(x => x.id === id); if (i < 0) ds.push(k); else ds[i] = k;
  ghi.push([Y, y], [X, js], [path.join(KHO, 'mods', id + '.zip'), z], [path.join(CAI, `${id}-${v}.zip`), z]); ra.push(`${k.name} ${v}`);
}
const goi = JSON.stringify({ ds }), chuKy = await ky('MBT-MODS|' + goi);   // mọi thứ có thể hỏng đã qua, giờ mới ghi ra đĩa
for (const [f, b] of [...ghi, [J, JSON.stringify({ goi, ky: chuKy }) + '\n']]) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, b); }
console.log('Đã ký: ' + ra.join(', ')); if (process.env.RA) process.exit(0);
git('add', 'ban3/mods.json', ...lam.map(id => `ban3/mods/${id}.zip`)); if (/khoa-rieng|\.pem$/m.test(git('diff', '--cached', '--name-only'))) { git('reset', '-q'); console.error('DỪNG: khóa riêng lọt vào kho.'); process.exit(1); }
git('commit', '-q', '-m', ra.join(', ') + `\n\n${moi.map(x => '- ' + x).join('\n')}`);
if (thu) console.log('Đã commit, CHƯA đẩy. Muốn đẩy: git push'); else { git('push', '-q', 'origin', 'HEAD'); console.log('Đã đẩy. Mèo trong game tự tải.'); }
