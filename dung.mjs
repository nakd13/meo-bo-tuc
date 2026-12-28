// node dung.mjs : ghép src/*.js thành main.js và đóng gói ra thư mục truyền vào (mặc định ./goi)
import fs from 'fs'; import path from 'path';
const G = import.meta.dirname, S = path.join(G, 'src'), ra = process.argv[2] ?? path.join(G, 'goi');
let js = fs.readdirSync(S).filter(f => f.endsWith('.js')).sort().map(f => fs.readFileSync(path.join(S, f), 'utf8').trimEnd()).join('\n') + '\n';
// nơi phát hành + khóa công khai: cap_nhat.json {url, khoa}, hoặc biến môi trường CAP_NHAT khi thử
const cnTep = process.env.CAP_NHAT ?? path.join(G, 'cap_nhat.json'); if (fs.existsSync(cnTep)) { const c = JSON.parse(fs.readFileSync(cnTep, 'utf8')); js = js.replace("/*CN_URL*/''", () => JSON.stringify(c.url)).replace('/*CN_KHOA*/null', () => JSON.stringify(c.khoa)); }
new Function(js); fs.mkdirSync(ra, { recursive: true }); if (!process.env.CAP_NHAT) fs.writeFileSync(path.join(G, 'main.js'), js);
fs.writeFileSync(path.join(ra, 'main.js'), js); fs.copyFileSync(path.join(G, 'mod.yaml'), path.join(ra, 'mod.yaml')); console.log('xong', js.length, 'chữ →', ra);
