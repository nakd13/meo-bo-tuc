// node phat_hanh.mjs "điều mới 1" "điều mới 2" … : ghép, ký, ghi ban3/meo_bo_tuc.zip. KHÔNG tự đẩy lên git.
// Khóa ký đọc ở <thư mục người dùng>/.meo-bo-tuc (đổi chỗ bằng biến KHOA). Nhớ tăng version trong mod.yaml trước.
import fs from 'fs'; import path from 'path'; import os from 'os'; import { execFileSync } from 'child_process'; import { webcrypto as w, createHash } from 'crypto';
const G = import.meta.dirname, moi = process.argv.slice(2), KHOA = process.env.KHOA ?? path.join(os.homedir(), '.meo-bo-tuc'), kho = process.env.RA ?? path.join(G, 'ban3');
if (!moi.length) { console.log('Thiếu "điều mới". Xem dòng đầu tệp.'); process.exit(1); }
if (moi.length > 12 || moi.some(x => x.length > 300)) throw Error('Tối đa 12 điều mới, mỗi điều không quá 300 chữ.');
if (path.resolve(KHOA).startsWith(G + path.sep)) throw Error('Khóa riêng đang nằm trong kho. Dừng.');
const so = v => v.split('.').map(Number).reduce((a, x) => a * 1000 + x, 0), bam = b => createHash('sha256').update(b).digest('base64');
const tam = fs.mkdtempSync(path.join(os.tmpdir(), 'mbt-ph-')), cnTep = process.env.CAP_NHAT ?? path.join(G, 'cap_nhat.json'), cn = JSON.parse(fs.readFileSync(cnTep, 'utf8'));
try {
  console.log(execFileSync(process.execPath, [path.join(G, 'dung.mjs'), tam], { encoding: 'utf8' }).trim());
  const js = fs.readFileSync(path.join(tam, 'main.js')), ya = fs.readFileSync(path.join(tam, 'mod.yaml')), pb = /const VER_GOC = '([\d.]+)'/.exec(js.toString('utf8'))[1], game = /^game_version:\s*"?([^"\s]+)/m.exec(ya.toString('utf8'))[1];
  const cu = path.join(kho, 'ban.json'); if (fs.existsSync(cu)) { const c = JSON.parse(fs.readFileSync(cu, 'utf8')); if (so(pb) <= so(c.ver)) throw Error(`Bản ${pb} không mới hơn bản đã phát hành ${c.ver}. Tăng version trong mod.yaml rồi chạy lại.`); }
  // Nhãn ký: đúng thứ tự trường mà nhanBytes() trong mod kiểm
  const k = { ver: pb, ghi: '', doi: 2, moi, khan: '', game: [game], tep: { 'main.js': bam(js), 'mod.yaml': bam(ya) }, cai: ['main.js', 'mod.yaml'], don: [], doiKhoa: null };
  const tin = Buffer.from('HTT-GOI|' + JSON.stringify([k.ver, k.ghi, k.moi, k.khan, k.game, k.tep, k.cai, k.don, k.doiKhoa])), EC = { name: 'ECDSA', namedCurve: 'P-256' }, KY = { name: 'ECDSA', hash: 'SHA-256' };
  const rieng = await w.subtle.importKey('jwk', JSON.parse(fs.readFileSync(path.join(KHOA, 'khoa-rieng.json'), 'utf8')), EC, false, ['sign']), ky = Buffer.from(await w.subtle.sign(KY, rieng, tin));
  if (!await w.subtle.verify(KY, await w.subtle.importKey('jwk', cn.khoa, EC, false, ['verify']), ky, tin)) throw Error('Khóa riêng không khớp khóa công khai trong cap_nhat.json');
  k.kyGoi = ky.toString('base64');
  fs.mkdirSync(kho, { recursive: true }); fs.writeFileSync(path.join(kho, 'meo_bo_tuc.zip'), zip([['main.js', js], ['mod.yaml', ya], ['ky.json', Buffer.from(JSON.stringify(k))]]));   // ky.json phải nằm cuối: mod chỉ tải đuôi tệp để xem số bản
  fs.writeFileSync(cu, JSON.stringify({ ver: pb, moi }, null, 1) + '\n'); console.log(`Đã ký bản ${pb} → ${path.join(kho, 'meo_bo_tuc.zip')}`);
} finally { fs.rmSync(tam, { recursive: true, force: true }); }
// Zip không nén (mod đọc ky.json thẳng từ đuôi tệp nên ky.json không được nén)
function zip(ds) {
  const T = Array.from({ length: 256 }, (_, n) => { for (let i = 0; i < 8; i++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }), crc = b => { let c = ~0; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
  const than = [], muc = []; let o = 0;
  for (const [ten, b] of ds) {
    const n = Buffer.from(ten), h = Buffer.alloc(30), m = Buffer.alloc(46), c = crc(b);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x5c21, 12); h.writeUInt32LE(c, 14); h.writeUInt32LE(b.length, 18); h.writeUInt32LE(b.length, 22); h.writeUInt16LE(n.length, 26);
    m.writeUInt32LE(0x02014b50, 0); m.writeUInt16LE(20, 4); m.writeUInt16LE(20, 6); m.writeUInt16LE(0x5c21, 14); m.writeUInt32LE(c, 16); m.writeUInt32LE(b.length, 20); m.writeUInt32LE(b.length, 24); m.writeUInt16LE(n.length, 28); m.writeUInt32LE(o, 42);
    than.push(h, n, b); muc.push(m, n); o += 30 + n.length + b.length;
  }
  const d = Buffer.concat(muc), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(ds.length, 8); e.writeUInt16LE(ds.length, 10); e.writeUInt32LE(d.length, 12); e.writeUInt32LE(o, 16); return Buffer.concat([...than, d, e]);
}
