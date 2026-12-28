// Đóng gói và ký một bản để phát hành. KHÔNG đẩy lên mạng: chỉ ghi ra thư mục, người giữ kho tự đẩy.
// node phat_hanh.mjs <thư mục khóa riêng> <thư mục kho phát hành> "điều mới 1" "điều mới 2" …
import fs from 'fs'; import path from 'path'; import os from 'os'; import { execFileSync } from 'child_process'; import { webcrypto as w, createHash } from 'crypto';
const [khoa, kho, ...moi] = process.argv.slice(2), G = import.meta.dirname; if (!khoa || !kho || !moi.length) { console.log('Thiếu tham số. Xem dòng đầu tệp.'); process.exit(1); }
const so = v => v.split('.').map(Number).reduce((a, x) => a * 1000 + x, 0), bam = b => createHash('sha256').update(b).digest('hex');
const cn = JSON.parse(fs.readFileSync(path.join(G, 'cap_nhat.json'), 'utf8'));
if (path.resolve(khoa).startsWith(path.resolve(kho))) throw Error('Khóa riêng đang nằm trong kho phát hành. Dừng.');
if (moi.length > 12 || moi.some(x => x.length > 300)) throw Error('Tối đa 12 điều mới, mỗi điều không quá 300 chữ.');
// Ghép ra thư mục tạm trước, qua hết các bước kiểm mới chép vào kho: kho không bao giờ ở trạng thái dở dang.
const tam = fs.mkdtempSync(path.join(os.tmpdir(), 'mbt-ph-')), env = { ...process.env }; delete env.CAP_NHAT;   // không để cấu hình thử lọt vào bản phát hành
execFileSync('node', [path.join(G, 'dung.mjs'), tam], { env });
const js = fs.readFileSync(path.join(tam, 'main.js')), ya = fs.readFileSync(path.join(tam, 'mod.yaml')), chu = js.toString('utf8'), yc = ya.toString('utf8');
const pb = chu.match(/PB = '(\d+\.\d+\.\d+)'/)[1], pbY = yc.match(/^version:\s*['"]?([\d.]+)/m)[1];
if (pb !== pbY) throw Error(`Số bản lệch nhau: main.js ${pb}, mod.yaml ${pbY}`);
if (!chu.includes(JSON.stringify(cn.url)) || !chu.includes(JSON.stringify(cn.khoa))) throw Error('main.js chưa có đúng địa chỉ cập nhật và khóa công khai trong cap_nhat.json');
if (/[\t]/.test(yc) || !/^id:\s*meo_bo_tuc\s*$/m.test(yc) || !/^name:\s*.{1,40}$/m.test(yc)) throw Error('mod.yaml có vẻ sai (id, tên dài quá 40 chữ, hoặc có dấu tab)');
new Function(chu);
const cu = path.join(kho, 'ban.json'); if (fs.existsSync(cu)) { const c = JSON.parse(fs.readFileSync(cu, 'utf8')); if (so(pb) <= so(c.pb)) throw Error(`Bản ${pb} không mới hơn bản đã phát hành ${c.pb}. Tăng số bản rồi chạy lại.`); }
const k = await w.subtle.importKey('jwk', JSON.parse(fs.readFileSync(path.join(khoa, 'khoa-rieng.json'), 'utf8')), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
const tin = Buffer.from(`meo_bo_tuc\n${pb}\n${bam(js)}\n${bam(ya)}\n${JSON.stringify(moi)}`), ky = Buffer.from(await w.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, tin));
const cong = await w.subtle.importKey('jwk', cn.khoa, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
if (!await w.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, cong, ky, tin)) throw Error('Khóa riêng không khớp khóa công khai trong mod');
fs.mkdirSync(kho, { recursive: true }); fs.writeFileSync(path.join(kho, 'main.js'), js); fs.writeFileSync(path.join(kho, 'mod.yaml'), ya);
fs.writeFileSync(cu, JSON.stringify({ pb, main: bam(js), yaml: bam(ya), ky: ky.toString('base64'), moi }, null, 1) + '\n');
fs.writeFileSync(path.join(kho, '.gitattributes'), '* -text\n');   // git không được đổi dấu xuống dòng, đổi là lệch mã kiểm
fs.rmSync(tam, { recursive: true, force: true });
console.log(`Đã ký bản ${pb} vào ${kho}`);
