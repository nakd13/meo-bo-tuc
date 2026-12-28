// node thu/cham.mjs 1 : chấm bộ khớp chủ đề trên bộ câu dùng để chỉnh, in câu sai.
// node thu/cham.mjs 2 : bộ câu để riêng, CHỈ in tỉ lệ (không in câu, để không chỉnh theo nó).
import fs from 'fs'; import path from 'path';
const G = path.resolve(import.meta.dirname, '..'), R = f => fs.readFileSync(path.join(G, f), 'utf8');
const src = ['00_dau', '10_khop', '20_kt_tu_luyen', '21_kt_suc_manh', '22_kt_giang_ho', '23_kt_nghe', '24_kt_van_gioi', '24_kt_z_bo_sung'].map(f => R('nao/' + f + '.js')).join('\n');
const { KT, timChuDe } = new Function(src.replace(/let MB = null[\s\S]*?MB = \(\(\) => \{/, "const VER_GOC = '0.0.0';") + '\nreturn { KT, timChuDe };')();
const bo = process.argv[2] ?? '1'; let d1 = 0, d3 = 0, n = 0; const sai = [];
for (const l of R(`thu/cau_hoi_${bo}.tsv`).split(/\r?\n/)) {
  if (!l.trim()) continue; const [q, ids] = l.split('\t'); const dung = ids.trim().split('|'); n++;
  const r = timChuDe(q, KT), t = r.slice(0, 3).map(x => x.id);
  if (dung.includes(t[0])) d1++; else sai.push(`${q}  | cần ${ids} | ra ${r.slice(0, 3).map(x => x.id + ':' + x.diem.toFixed(2)).join(' ')}`);
  if (t.some(x => dung.includes(x))) d3++;
}
console.log(`bộ ${bo}: đúng ngay câu đầu ${d1}/${n} = ${(100 * d1 / n).toFixed(1)}%, trong 3 gợi ý ${d3}/${n} = ${(100 * d3 / n).toFixed(1)}%`);
if (bo !== '2') console.log(sai.join('\n'));
