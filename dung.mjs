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
sua('hệ số bế quan khi cạn lịch luyện', "thu(()=>K('progress/lich_luyen').HE_SO_NGUNG_TRE,0.3)", "thu(()=>K('progress/lich_luyen').HE_SO_NGUNG_TRE_BE_QUAN,0.5)");
// Lần đầu chạy: chép cài đặt từ Trợ Lý Mèo nếu máy này từng dùng, trừ phần cập nhật và đếm
sua('chép cài đặt cũ', 'const VA_ID=TOI.id;', `const VA_ID=TOI.id;
try{const A='mod:ho_tro_tan_thu_hd:',B='mod:'+VA_ID+':';if(localStorage.getItem(B+'cfg')==null&&localStorage.getItem(A+'cfg')!=null)for(const k of Object.keys(localStorage))if(k.startsWith(A)&&!/^(capnhat|khoa|may|dem|ngay|bam|gui|tatXa|loi|boqua)/.test(k.slice(A.length)))localStorage.setItem(B+k.slice(A.length),localStorage.getItem(k));
// bản "đang chờ mở lại" chỉ đúng khi chính mèo này đã cài nó; dòng chép nhầm từ Trợ Lý Mèo thì bỏ
const c=JSON.parse(localStorage.getItem(B+'cfg')||'null');if(c&&c.cnCho&&(JSON.parse(localStorage.getItem(B+'capnhat')||'null')||{}).toi!==c.cnCho.ver){delete c.cnCho;localStorage.setItem(B+'cfg',JSON.stringify(c));}}catch(e){}`);
sua('tên trong mọi câu chữ', 'function HTT_CORE(INFO){', `for(let i=0;i<_L.length;i++)if(typeof _L[i]==='string')_L[i]=_L[i].replace(/Trợ Lý Mèo( 5\\.0)?|Cat Assistant( 5\\.0)?/g,'Mèo Bổ Túc').replace(/Chỉ đếm số máy đang chơi[^.]*\\./,'Bản này không đếm, không gửi gì đi.').replace('Chưa tính bình cảnh, biến cố và đan dược','Đã tính cả phần mài ải. Chưa tính biến cố và đan dược');
${trungTen(NAO())}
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
// Đường duy nhất còn nhìn sang tác giả gốc: đọc số bản mới nhất của họ để nhắc chủ mod ghép nền (noi/bao_goc.js)
const TIN_GOC = 'https://raw.githubusercontent.com/anhluanqn1992-star/vktt-mod/main/tin-discord.txt';
// Mèo lo cập nhật luôn cho các mod khác của Xa Vu (danh mục ban3/mods.json, ra bằng ra_mod.mjs)
sua('cập nhật mod khác', 'window.__HTT_CN={ver:VER_GOC', D('noi', 'cap_nhat_mod.js').replace(/^\/\/.*\n/gm, '') + D('noi', 'bao_goc.js').replace(/^\/\/.*\n/gm, '').replace('@@TIN@@', TIN_GOC).replace('@@NEN@@', nenPB) + 'window.__HTT_CN={ver:VER_GOC');
sua('kiểm mod khác cùng lúc với mèo', "if(CNV.dang)return;CNV.dang='kiem';", "safe(()=>{const m=window.__MBT_MOD;m.doi=()=>{cnDoi();cnDotVe();};m.kiem();});safe(()=>window.__MBT_GOC.kiem().then(cnDoi));if(CNV.dang)return;CNV.dang='kiem';");
sua('chấm trên nút mèo khi mod khác chờ mở lại', "FAB._cn.style.display=cnSan()?'block':'none'", "FAB._cn.style.display=cnSan()||mbModCho().length?'block':'none'");
sua('danh sách mod chờ', 'const cnSan=()=>', 'const mbModCho=()=>safe(()=>window.__MBT_MOD.cho(),[])||[];\nconst cnSan=()=>');
sua('nhãn mod chờ ở đầu bảng', 'const ve=()=>{const kh=cnSan();', "const ve=()=>{const mc=cnSan()?[]:mbModCho();if(mc.length){hb.classList.remove('htt-cn-nhan');hb.style.display='inline-block';hb.textContent=NN==='en'?'Reload for new mods':'Mở lại: '+mc.length+' mod mới';hb.style.padding='';hb.style.background='#2f6b3a';hb.style.color='#fff';hb.title=mc.join(', ');return;}const vg=cnSan()||cnNhan()?'':safe(()=>window.__MBT_GOC.nhac(),'');hb.classList.toggle('mbt-goc',!!vg);if(vg){hb.classList.remove('htt-cn-nhan');hb.style.display='inline-block';hb.textContent=(NN==='en'?'Original ':'Gốc có ')+vg;hb.style.padding='';hb.style.background='#8a5a12';hb.style.color='#fff';hb.title=NN==='en'?'The original Cat Assistant has a new version':'Trợ Lý Mèo gốc có bản mới';return;}const kh=cnSan();");
sua('bấm nhãn mod chờ', "if(cnSan()&&await hoiChac(_L[3344]", "if(!cnSan()&&mbModCho().length){if(await hoiChac(NN==='en'?'Reload the game now?':'Mở lại game để dùng bản mới?',mbModCho().join(', ')))moLaiMod(0);return;}if(hb.classList.contains('mbt-goc')){const m=window.__MBT_GOC,l=m.s.moi.slice(0,3).join('; ');if(await hoiChac(NN==='en'?'Original Cat Assistant '+m.s.ver:'Trợ Lý Mèo gốc có bản '+m.s.ver,NN==='en'?'This cat is built on '+m.nen+'. Hide this reminder?':'Mèo của đạo hữu đang trên nền '+m.nen+'. Nhắn Claude câu “lên nền mới” để ghép vào.'+(l?' Có gì mới: '+l+'.':'')+' Ẩn lời nhắc này?')){m.an();cnDoi();}return;}if(cnSan()&&await hoiChac(_L[3344]");
sua('các mod khác trong thẻ cập nhật', "if(CNV.loi)box.append(el('div',S.txt+';color:#b8322a',CNV.loi));", "if(CNV.loi)box.append(el('div',S.txt+';color:#b8322a',CNV.loi));\nsafe(()=>{const m=window.__MBT_MOD;if(!m||!m.ds.length)return;const o=el('div','margin-top:8px;padding-top:6px;border-top:1px dashed #c9b48f;'+F(13));o.className='mbt-mod';o.append(el('div','font-weight:700',NN==='en'?'Mods by Xa Vu':'Mod by Xa Vu, mèo tự cập nhật'));const cho=m.cho();for(const x of m.ds)o.append(el('div','line-height:1.5','• '+x.name+' '+x.ver+(cho.includes(x.name+' '+x.ver)?(NN==='en'?' (reload to use)':' (đã tải, mở lại game để dùng)'):m.hong(x.id)?(NN==='en'?' ('+m.hong(x.id)+' failed, kept this one)':' (bản '+m.hong(x.id)+' lỗi nên giữ bản này)'):x.ver===x.moi?(NN==='en'?' (latest)':' (mới nhất)'):(NN==='en'?' ('+x.moi+' available)':' (có bản '+x.moi+')'))));if(m.loi)o.append(el('div','color:#b8322a',(NN==='en'?'Not updated yet: ':'Chưa cập nhật được: ')+m.loi));box.append(o);});\nsafe(()=>{const m=window.__MBT_GOC,v=m.co(),en=NN==='en',o=el('div','margin-top:8px;padding-top:6px;border-top:1px dashed #c9b48f;line-height:1.5;'+F(13));o.className='mbt-goc-the';o.append(el('div','font-weight:700',en?'Original Cat Assistant':'Trợ Lý Mèo gốc'));if(v){o.append(el('div','color:#8a5a12;font-weight:700',en?'New version '+v+', this cat is built on '+m.nen:'Có bản mới '+v+', mèo này đang trên nền '+m.nen),el('div','',en?'It is not merged yet.':'Nhắn Claude câu “lên nền mới” để ghép vào.'));for(const x of m.s.moi)o.append(el('div','','• '+x));}else o.append(el('div',m.s.luc&&!m.loi?'color:#2f7a3f':'',m.loi?(en?'Could not check: ':'Chưa xem được bản gốc: ')+m.loi:m.s.luc?(en?m.nen+', nothing newer':'Bản mới nhất là '+m.s.ver+', mèo này đã có đủ'):(en?'Not checked yet':'Chưa kiểm')));box.append(o);});");
// Hai mèo cùng lúc sẽ tranh nhau nút và phím: con nạp sau nhường, và nói cho người chơi biết
sua('nhường mèo khác', 'if(window.__HTT_DANG_CHAY)return;', "if(window.__HTT_DANG_CHAY){(window.tuTienMods||(window.tuTienMods=[])).push({id:VA_ID,name:'Mèo Bổ Túc',version:VER_GOC,apiVersion:1,ready(tt,mod){setTimeout(()=>{try{mod.ui.toast('Mèo Bổ Túc đang nhường cho Trợ Lý Mèo. Muốn dùng Mèo Bổ Túc thì tắt Trợ Lý Mèo trong Cấu hình › Mods rồi mở lại game.');}catch(e){}},6000);}});return;}");

// --- Phần thêm ---
sua('nối não', 'const m=HTT_CORE({goc:VER_GOC', "try{if(MB_LOI)throw MB_LOI;MB.noi(tt,mod,()=>{try{return JSON.parse(localStorage.getItem('mod:'+VA_ID+':cfg')||'{}').heLo===true;}catch(e){return false;}});}catch(e){ghiLoi('não',e);}const m=HTT_CORE({goc:VER_GOC");
sua('hai tab mới', 'const VIEWS={', 'const VIEWS={\n' + D('noi', 'tab_moi.js').replace(/^\/\/.*\n/gm, ''));
sua('nút tìm đồ hợp lưới ở tab Kinh mạch', "if(!K.tinhKinhMach||!K.validPlacements){a.append(card(_L[553],_L[3043],'vang'));return;}", "if(!K.tinhKinhMach||!K.validPlacements){a.append(card(_L[553],_L[3043],'vang'));return;}\nif(NN==='vi')a.append(btn('Tìm đồ hợp nhất cho lưới này ›',()=>botHoi('đồ nào hợp nhất với kinh mạch'),'nut-phu'),btn('Tìm cả bộ tu luyện nhanh nhất ›',()=>botHoi('tìm cả bộ công pháp cho tu luyện'),'nut-phu'));");
sua('hình khối phóng to', 'const VIEWS={', D('noi', 'hinh_to.js').replace(/^\/\/.*\n/gm, '') + 'const VIEWS={');
sua('ô Tìm hiểu loại, hệ, phẩm, cảnh giới', 'function timMon(ctx,q,loc,max,f){', D('noi', 'tim_loc.js').replace(/^\/\/.*\n/gm, '') + 'function timMon(ctx,q,loc,max,f){');
sua('ô Tìm: tính điểm theo loại, hệ', "if(!k&&q&&q.length>=4&&nMoTa(it).includes(q))k=0.5;if(!k)continue;", "if(!k&&q&&q.length>=4&&nMoTa(it).includes(q))k=0.5;if(k<3&&q){const m=mbKhop(ctx,it,q);if(m>k){k=m;cdu=safe(()=>khopCdu(it,mbTach(ctx,q).con),null);}}if(!k)continue;");
sua('ô Tìm: đếm theo loại, hệ', "if(!k&&q.length>=4&&nMoTa(it).includes(q))k=1;if(!k)continue;", "if(!k&&q.length>=4&&nMoTa(it).includes(q))k=1;if(!k)k=mbKhop(ctx,it,q);if(!k)continue;");
sua('bảng chú giải linh khí', "safe(()=>ui.addSlot('mapLayer',{id:ID+'_map'", D('noi', 'linh_khi_bang.js').replace(/^\/\/.*\n/gm, '') + D('noi', 'ngu_hanh.js').replace(/^\/\/.*\n/gm, '') + D('noi', 'lop_boss.js').replace(/^\/\/.*\n/gm, '') + "setInterval(()=>safe(mbQiBang),700);\nsafe(()=>ui.addSlot('mapLayer',{id:ID+'_map'");
sua('tab Học nghề', "{k:'pb',ten:_L[528]", "{k:'mbnghe',ten:'Học nghề',ic:'x_leaf',v:'mbnghe',whole:true,show:()=>NN==='vi'},\n{k:'pb',ten:_L[528]");
sua('tab Cẩm nang', "{k:'sl',ten:_L[544]", "{k:'mbcam',ten:'Cẩm nang',ic:'x_list',v:'mbcam',whole:true,show:()=>NN==='vi'},\n{k:'sl',ten:_L[544]");
sua('giữ lì vào ảnh món để xem chỉ số', 'hoverMo(w,()=>showTip(w,itemTipNode(id)));\n', 'hoverMo(w,()=>showTip(w,itemTipNode(id)));mbGiu(w,()=>showTip(w,itemTipNode(id)));\n');
sua('ảnh món ở từng dòng trả lời', 'const dongChu=(d)=>{const m1=', 'const dongChu=(d)=>mbAnhDong(dongChu0(d),d);const dongChu0=(d)=>{const m1=');
sua('ảnh món ở tên thẻ', "if(t.tieu!==cau)h.append(el('div','hb-tieu',t.tieu));", "{const an=mbAnhTen(t);if(an)h.append(an);else if(t.tieu!==cau)h.append(el('div','hb-tieu',t.tieu));}");
sua('nhãn trên nút ở thẻ hỏi lại', "b.append(mucNho(_L[5206]))", "b.append(mucNho(r.hoiLai?'Ý đạo hữu là':_L[5206]))");
// --- Chữa chỗ nền tính hoặc hiểu sai (đã kiểm trên game 0.3.5o) ---
sua('tính cả phần mài ải vào số năm', 'het+=R().tuViCan(cg(),i);return{moi,', 'het+=R().tuViCan(cg(),i);if(cg()>0)het+=safe(()=>MB.aiCon(n),0)||0;return{moi,');
sua('năm lịch luyện ở thẻ thời gian', "ll:thu(()=>K('progress/lich_luyen').namLichLuyenCon(n))", 'll:thu(()=>MB.namLL())');
sua('năm lịch luyện ở tab Tổng quan', "safe(()=>fn('progress/lich_luyen','namLichLuyenCon')(nv),null)", 'safe(()=>MB.namLL(),null)');
// Game đưa phẩm trên 8 (đan bậc cao của Vạn Giới) nhưng chỉ nhận lại 1–8: mèo không đổi phẩm nên đừng trả lại, game tự giữ số cũ
sua('ô vật phẩm bậc cao', "try{return THE_TILE?THE_TILE(h):h.value;}catch(e){return h.value;}", "try{const{pham,...x}=(THE_TILE?THE_TILE(h):null)||{};return x;}catch(e){return{};}");
sua('tuyệt mệnh không phải lời khen', 'gioi (qua|lam)|tuyet)/.test(q)', 'gioi (qua|lam)|tuyet( (voi|qua|lam))?$)/.test(q)');
sua('từ điển ghi sai thì trả câu đã kiểm', 'canhTen(Math.min(5,cg[1]))),v.nghia,v.giai_thich', "canhTen(Math.min(5,cg[1]))),o.loai==='tn'?safe(()=>MB.nghia(v),v.nghia):v.nghia,v.giai_thich");
sua('thọ ghi hai số khác nhau', 'find((x)=>bo(x.ten)===bo(g.ten)).nghia)', "find((x)=>bo(x.ten)===bo(g.ten)).nghia.replace(/ ?Thọ chừng [^.]*\\./,''))");
sua('thứ tự mua điểm luân hồi', "['mo_khoa.hanh_trang','mo_khoa.thien_tu','mo_khoa.tho','mo_khoa.linh_can','mo_khoa.tuc_tue'].includes(m.id)).map(", "MB_MUA.includes(m.id)).sort((a,b)=>MB_MUA.indexOf(a.id)-MB_MUA.indexOf(b.id)).map(");
sua('danh sách nên mua', 'const nghiaCG=(ctx,cg)=>', "const MB_MUA=['hanh_trang','tho','tuc_tue','linh_can','thien_tu'].map((x)=>'mo_khoa.'+x);\nconst nghiaCG=(ctx,cg)=>");
sua('rời tông không phải vào tông', '|\\btuyen do\\b|\\b(roi|bo) tong( mon)?\\b/', '|\\btuyen do\\b/');
sua('bọc bộ trả lời', 'const botDong=()=>{', D('noi', 'bot.js').replace(/^\/\/.*\n/gm, '') + 'const botDong=()=>{');
sua('dùng bộ đã bọc', 'BOT.k=veHoiBot(p,taoHoiBot({', 'BOT.k=veHoiBot(p,mbGhep(taoHoiBot({');
sua('đóng ngoặc bộ bọc', 'diem:()=>TT.state().meta.diemLuanHoi}}),{canh:botCanh', 'diem:()=>TT.state().meta.diemLuanHoi}})),{canh:botCanh');

function NAO() { const S = path.join(G, 'nao'); return fs.readdirSync(S).filter(f => f.endsWith('.js')).sort().map(f => D('nao', f).trimEnd()).join('\n'); }
// hai hàm cùng tên thì hàm sau lặng lẽ đè hàm trước: không cho ghép
function trungTen(s) { const co = new Set(), r = []; for (const m of s.matchAll(/^(?:async )?function\*? ([\w$]+)/gm)) co.has(m[1]) ? r.push(m[1]) : co.add(m[1]); if (r.length) { console.error('Trùng tên hàm trong nao/: ' + r.join(', ')); process.exit(1); } return s; }
if (loi.length) { console.error(`DỪNG: nền ${nenPB} đã đổi, ${loi.length} chỗ nối không khớp:\n- ` + loi.join('\n- ')); process.exit(1); }
if (js.split(TIN_GOC).length !== 2 || /anhluanqn1992-star|hop-thu\.anhluan/.test(js.replace(TIN_GOC, ''))) throw Error('Vẫn còn địa chỉ của tác giả gốc trong bản ghép');
new Function(js); fs.mkdirSync(ra, { recursive: true }); fs.writeFileSync(path.join(ra, 'main.js'), js); fs.writeFileSync(path.join(ra, 'mod.yaml'), yaml);
console.log(`xong bản ${PB} trên nền ${nenPB}, ${Math.round(Buffer.byteLength(js) / 1024)} KB → ${ra}`);
