// Dùng chung cho phat_hanh.mjs (mèo) và ra_mod.mjs (các mod khác): ký và nén.
import fs from 'fs'; import path from 'path'; import os from 'os'; import { webcrypto as w, createHash } from 'crypto';
export const G = import.meta.dirname, KHOA = process.env.KHOA ?? path.join(os.homedir(), '.meo-bo-tuc'), KHO = process.env.RA ?? path.join(G, 'ban3');
export const so = v => v.split('.').map(Number).reduce((a, x) => a * 1000 + x, 0), bam = b => createHash('sha256').update(b).digest('base64');
export function kiemMoi(moi) { if (moi.length > 12 || moi.some(x => x.length > 300)) throw Error('Tối đa 12 điều mới, mỗi điều không quá 300 chữ.'); }
export async function ky(chu) {   // ký bằng khóa riêng ngoài kho, rồi tự kiểm lại bằng khóa công khai mà mod đang mang
  if (path.resolve(KHOA).startsWith(G + path.sep)) throw Error('Khóa riêng đang nằm trong kho. Dừng.');
  const cn = JSON.parse(fs.readFileSync(process.env.CAP_NHAT ?? path.join(G, 'cap_nhat.json'), 'utf8')), tin = Buffer.from(chu), EC = { name: 'ECDSA', namedCurve: 'P-256' }, KY = { name: 'ECDSA', hash: 'SHA-256' };
  const rieng = await w.subtle.importKey('jwk', JSON.parse(fs.readFileSync(path.join(KHOA, 'khoa-rieng.json'), 'utf8')), EC, false, ['sign']), k = Buffer.from(await w.subtle.sign(KY, rieng, tin));
  if (!await w.subtle.verify(KY, await w.subtle.importKey('jwk', cn.khoa, EC, false, ['verify']), k, tin)) throw Error('Khóa riêng không khớp khóa công khai trong cap_nhat.json');
  return k.toString('base64');
}
// Chép zip mới ra cai-vao-game, dồn bản cũ của cùng mod vào cai-vao-game/ban-cu, để ngoài lúc nào cũng chỉ còn bản mới nhất
export const CAI = process.env.CAI ?? path.resolve(G, '..', '..', 'cai-vao-game');
export function raCai(id, v, b) {
  const cu = path.join(CAI, 'ban-cu'), ten = `${id}-${v}.zip`; fs.mkdirSync(cu, { recursive: true });
  for (const f of fs.readdirSync(CAI)) if (f !== ten && f.startsWith(id + '-') && /-\d+\.\d+\.\d+[^/]*\.zip$/.test(f)) fs.renameSync(path.join(CAI, f), path.join(cu, f));
  fs.writeFileSync(path.join(CAI, ten), b);
}
// Zip không nén (mod đọc ky.json thẳng từ đuôi tệp nên ky.json không được nén)
export function zip(ds) {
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
