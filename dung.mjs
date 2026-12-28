// node dung.mjs [thư mục ra] : ghép nen/ (Trợ Lý Mèo của Mèo Lão Tổ, giữ nguyên văn) + nao/ (bộ hỏi đáp) + noi/ (chỗ nối) thành main.js, mod.yaml.
// Mỗi chỗ sửa vào nền là một dòng sua() bên dưới, phải khớp ĐÚNG MỘT chỗ. Thay nền bản mới mà lệch thì dừng và nói rõ chỗ nào.
import fs from 'fs'; import path from 'path';
const G = import.meta.dirname, D = (...a) => fs.readFileSync(path.join(G, ...a), 'utf8'), ra = path.resolve(process.argv[2] ?? path.join(G, 'goi'));
const cn = JSON.parse(fs.readFileSync(process.env.CAP_NHAT ?? path.join(G, 'cap_nhat.json'), 'utf8')), yaml = D('mod.yaml');
const PB = /^version:\s*(\d+\.\d+\.\d+)\s*$/m.exec(yaml)?.[1]; if (!PB) throw Error('mod.yaml thiếu dòng version dạng 1.2.3');
let js = D('nen', 'main.js'); const nenPB = /const VER_GOC = '([\d.]+)'/.exec(js)?.[1];
const loi = [], sua = (ten, a, b) => { const n = js.split(a).length - 1; if (n !== 1) { loi.push(`${ten}: thấy ${n} chỗ, cần đúng 1`); return; } js = js.replace(a, () => b); };
const suaHet = (ten, re, b, it) => { const n = (js.match(re) ?? []).length; if (n < it) loi.push(`${ten}: thấy ${n} chỗ, cần ít nhất ${it}`); js = js.replace(re, b); };

// --- Danh tính ---
suaHet('mã mod trong mẫu tìm', /\/\^ho_tro_tan_thu_hd\//g, '/^meo_bo_tuc$/', 4);
sua('danh sách mod khác', '/^ho_tro_tan_thu/.test(m.id)', '/^meo_bo_tuc$/.test(m.id)');
suaHet('mã mod', /'ho_tro_tan_thu_hd'/g, "'meo_bo_tuc'", 4);
sua('số bản', `const VER_GOC = '${nenPB}';`, `const VER_GOC = '${PB}';`);
sua('nhận lỗi của mình', '/mods\\/ho_tro/.test(x)', '/mods\\/meo_bo_tuc/.test(x)');
sua('kho bản lùi riêng', "moDb('htt-cap-nhat',1", "moDb('mbt-cap-nhat',1");
sua('nhãn nguồn', "label:'ho-tro-tan-thu'", "label:'meo-bo-tuc'");
// Lần đầu chạy: chép cài đặt từ Trợ Lý Mèo nếu máy này từng dùng, trừ phần cập nhật và đếm
sua('chép cài đặt cũ', 'const VA_ID=TOI.id;', `const VA_ID=TOI.id;
try{const A='mod:ho_tro_tan_thu_hd:',B='mod:'+VA_ID+':';if(localStorage.getItem(B+'cfg')==null&&localStorage.getItem(A+'cfg')!=null)for(const k of Object.keys(localStorage))if(k.startsWith(A)&&!/^(capnhat|khoa|may|dem|ngay|bam|gui|tatXa|loi|boqua)/.test(k.slice(A.length)))localStorage.setItem(B+k.slice(A.length),localStorage.getItem(k));
// bản "đang chờ mở lại" chỉ đúng khi chính mèo này đã cài nó; dòng chép nhầm từ Trợ Lý Mèo thì bỏ
const c=JSON.parse(localStorage.getItem(B+'cfg')||'null');if(c&&c.cnCho&&(JSON.parse(localStorage.getItem(B+'capnhat')||'null')||{}).toi!==c.cnCho.ver){delete c.cnCho;localStorage.setItem(B+'cfg',JSON.stringify(c));}}catch(e){}`);
sua('tên trong mọi câu chữ', 'function HTT_CORE(INFO){', `for(let i=0;i<_L.length;i++)if(typeof _L[i]==='string')_L[i]=_L[i].replace(/Trợ Lý Mèo( 5\\.0)?|Cat Assistant( 5\\.0)?/g,'Mèo Bổ Túc').replace(/Chỉ đếm số máy đang chơi[^.]*\\./,'Bản này không đếm, không gửi gì đi.');
${NAO()}
function HTT_CORE(INFO){`);
sua('dòng tên trên đầu bảng', "'v'+VER);v.className='htt-so-ban'", "'v'+VER+' · by Xa Vu');v.className='htt-so-ban'");
sua('ghi công ở tab Ủng hộ', "a.append(el('div',S.txt+';text-align:center',_L[2121]));", `a.append(card(NN==='en'?'Credits':'Nguồn gốc bản này',NN==='en'?'Built on Cat Assistant ${nenPB} by Mèo Lão Tổ. Upgrade by Xa Vu. Tips on this page go to Mèo Lão Tổ.':'Bản gốc: Trợ Lý Mèo ${nenPB} của Mèo Lão Tổ. Upgrade by Xa Vu. Tiền ủng hộ ở trang này vào thẳng Mèo Lão Tổ.','lam'));
a.append(el('div',S.txt+';text-align:center',_L[2121]));`);

// Chủ mod dùng riêng nên bỏ thanh Ủng hộ ở đầu bảng; mục Ủng Hộ và ghi công Mèo Lão Tổ trong tab Thêm vẫn còn
sua('ẩn thanh ủng hộ', 'const qc=safe(()=>{const ds=muaDs();', 'const qc=safe(()=>{return null;const ds=muaDs();');
sua('câu trả lời về thanh ủng hộ', "const qc=()=>mot(_L[5031],'',[_L[5032]],[],[['uh']]);", "const qc=()=>mot(_L[5031],'',[NN==='vi'?'Bản này đã bỏ thanh Ủng hộ ở đầu bảng. Muốn ủng hộ Mèo Lão Tổ thì mở mục Ủng Hộ trong tab Thêm.':_L[5032]],[],[['uh']]);");

// --- Cắt mọi đường nối về tác giả gốc: không đếm lượt, không gửi thư, không nhận công tắc từ xa ---
sua('hộp thư', "const HOP_THU = 'https://tro-ly-meo-hop-thu.anhluanqn1992.workers.dev/';", "const HOP_THU = '';");
sua('công tắc từ xa', 'async function docTatXa(){try{', 'async function docTatXa(){return;try{');
suaHet('khóa kín của tác giả gốc', /^const KHOA_KIN = \{.*\};$/gm, 'const KHOA_KIN = null;', 1);
// --- Tự cập nhật từ kho git của chủ mod, chỉ nhận chữ ký của chủ mod ---
suaHet('khóa công khai', /^const KHOA_CONG = \{.*\};$/gm, () => `const KHOA_CONG = ${JSON.stringify(cn.khoa)};`, 1);
suaHet('nơi cập nhật', /^const CN_URL='https:\/\/raw\.githubusercontent\.com\/anhluanqn1992-star\/[^']+';$/gm, () => `const CN_URL=${JSON.stringify(cn.url)};`, 1);
// Hai mèo cùng lúc sẽ tranh nhau nút và phím: con nạp sau nhường, và nói cho người chơi biết
sua('nhường mèo khác', 'if(window.__HTT_DANG_CHAY)return;', "if(window.__HTT_DANG_CHAY){(window.tuTienMods||(window.tuTienMods=[])).push({id:VA_ID,name:'Mèo Bổ Túc',version:VER_GOC,apiVersion:1,ready(tt,mod){setTimeout(()=>{try{mod.ui.toast('Mèo Bổ Túc đang nhường cho Trợ Lý Mèo. Muốn dùng Mèo Bổ Túc thì tắt Trợ Lý Mèo trong Cấu hình › Mods rồi mở lại game.');}catch(e){}},6000);}});return;}");

// --- Phần thêm ---
sua('nối não', 'const m=HTT_CORE({goc:VER_GOC', "try{if(MB_LOI)throw MB_LOI;MB.noi(tt,mod,()=>{try{return JSON.parse(localStorage.getItem('mod:'+VA_ID+':cfg')||'{}').heLo===true;}catch(e){return false;}});}catch(e){ghiLoi('não',e);}const m=HTT_CORE({goc:VER_GOC");
sua('hai tab mới', 'const VIEWS={', 'const VIEWS={\n' + D('noi', 'tab_moi.js').replace(/^\/\/.*\n/gm, ''));
sua('tab Học nghề', "{k:'pb',ten:_L[528]", "{k:'mbnghe',ten:'Học nghề',ic:'x_leaf',v:'mbnghe',whole:true,show:()=>NN==='vi'},\n{k:'pb',ten:_L[528]");
sua('tab Cẩm nang', "{k:'sl',ten:_L[544]", "{k:'mbcam',ten:'Cẩm nang',ic:'x_list',v:'mbcam',whole:true,show:()=>NN==='vi'},\n{k:'sl',ten:_L[544]");
sua('giữ lì vào ảnh món để xem chỉ số', 'hoverMo(w,()=>showTip(w,itemTipNode(id)));\n', 'hoverMo(w,()=>showTip(w,itemTipNode(id)));mbGiu(w,()=>showTip(w,itemTipNode(id)));\n');
sua('ảnh món ở từng dòng trả lời', 'const dongChu=(d)=>{const m1=', 'const dongChu=(d)=>mbAnhDong(dongChu0(d),d);const dongChu0=(d)=>{const m1=');
sua('ảnh món ở tên thẻ', "if(t.tieu!==cau)h.append(el('div','hb-tieu',t.tieu));", "{const an=mbAnhTen(t);if(an)h.append(an);else if(t.tieu!==cau)h.append(el('div','hb-tieu',t.tieu));}");
sua('bọc bộ trả lời', 'const botDong=()=>{', D('noi', 'bot.js').replace(/^\/\/.*\n/gm, '') + 'const botDong=()=>{');
sua('dùng bộ đã bọc', 'BOT.k=veHoiBot(p,taoHoiBot({', 'BOT.k=veHoiBot(p,mbGhep(taoHoiBot({');
sua('đóng ngoặc bộ bọc', 'diem:()=>TT.state().meta.diemLuanHoi}}),{canh:botCanh', 'diem:()=>TT.state().meta.diemLuanHoi}})),{canh:botCanh');

function NAO() { const S = path.join(G, 'nao'); return fs.readdirSync(S).filter(f => f.endsWith('.js')).sort().map(f => D('nao', f).trimEnd()).join('\n'); }
if (loi.length) { console.error(`DỪNG: nền ${nenPB} đã đổi, ${loi.length} chỗ nối không khớp:\n- ` + loi.join('\n- ')); process.exit(1); }
if (/anhluanqn1992-star|hop-thu\.anhluan/.test(js)) throw Error('Vẫn còn địa chỉ của tác giả gốc trong bản ghép');
new Function(js); fs.mkdirSync(ra, { recursive: true }); fs.writeFileSync(path.join(ra, 'main.js'), js); fs.writeFileSync(path.join(ra, 'mod.yaml'), yaml);
console.log(`xong bản ${PB} trên nền ${nenPB}, ${Math.round(Buffer.byteLength(js) / 1024)} KB → ${ra}`);
