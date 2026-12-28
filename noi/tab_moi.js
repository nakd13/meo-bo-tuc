// Chèn vào đầu VIEWS của phần nền. Dùng đúng thẻ, nút, mục gập của nền nên nhìn y như các tab khác.
mbnghe(a,ctx,again){
const D=MB.nghe(CFG.mbNghe);const x=D.x;
a.append(chonNut(D.ds.map((n)=>[n.id,n.ten+(n.co?' ●':'')]),(v)=>v===D.id,(v)=>{CFG.mbNghe=v;saveCfg();act('học nghề '+v);again();}));
if(!x){a.append(card('Chưa đọc được nghề này','Bản game đang chạy đã đổi phần nghề. Các tab khác vẫn dùng được.','vang'));return;}
const dong=(b,t,ma)=>{const r=el('div',S.txt+(ma?';padding-left:10px;border-left:3px solid '+MUC[ma]:''),t);b.append(r);return r;};
const so=(b,L)=>L.forEach((t,i)=>{const r=el('div','display:flex;gap:8px;min-width:0;'+S.txt);r.append(el('span','flex:0 0 20px;height:20px;border-radius:50%;display:grid;place-items:center;background:var(--chu-do,#7a1f1a);color:#fff;font-weight:700;'+F(11.5),String(i+1)),el('span','flex:1;min-width:0',t));b.append(r);});
const mon=(b,ten,phu,phai,id)=>{const r=el('div','display:flex;gap:8px;align-items:center;border-bottom:1px solid var(--vien-hud,#cbbd9f);padding:4px 0');const t=el('div','flex:1;min-width:0');t.append(el('div','font-weight:700;color:var(--muc);'+F(13),ten),el('div',S.sub,phu));const ic=id?safe(()=>icon(id,30),null):null;if(ic){ic.style.flex='0 0 auto';r.append(ic);mbXem(r,ic,id);}r.append(t,el('span','flex:0 0 auto;font-weight:700;color:var(--muc);'+F(12.5),phai));b.append(r);};
const st=x.st;const dau=(D.nv?'Đạo hữu: '+x.tenBac:'Chưa có nhân vật')+(st&&x.can?' · kinh nghiệm '+D.so(x.kn,0)+'/'+D.so(x.can,0):'')+(x.lo?' · đang đeo '+x.lo.ten:'');
const c=card(x.ten,dau,st?'xanh':'vang',null,inkIcon('x_leaf',24));if(D.kl)c.append(el('div',S.txt,D.kl));
if(D.nv){const w=el('div','display:flex;flex-wrap:wrap;gap:4px;margin-top:4px');const nay=x.buoc===0?1:x.buoc>=3?x.buoc+1:x.buoc+1;D.cacBuoc.forEach((t,i)=>{const xong=i+1<nay,dang=i+1===nay;w.append(el('span','border-radius:12px;padding:2px 9px;'+F(12)+';'+(dang?'background:var(--chu-do,#7a1f1a);color:#fff;font-weight:700':xong?'background:#dcefd9;color:#24532c':'border:1px solid var(--vien-hud,#cbbd9f);color:var(--muc-nhat)'),(xong?'✓ ':(i+1)+'. ')+t));});c.append(w);}
a.append(c);
if(x.ke.length)a.append(section('mb_ke','Việc kế tiếp của đạo hữu',(b)=>so(b,x.ke),true));
const chu=(m,co)=>[...m.chu.map((y)=>co?y.ten+' '+y.co+'/'+y.so:y.so+' '+y.ten),...m.phu,co&&m.tien?D.so(m.tien)+' linh thạch':''].filter(Boolean).join(', ');
if(x.luyen.length)a.append(section('mb_luyen','Món đã học, vừa tay nghề nhất',(b)=>{for(const m of x.luyen)mon(b,m.ten+' ('+D.tenPham(m.pham)+')',chu(m,true),m.hong!==undefined?'hỏng '+D.pt(m.hong):'?',m.ra);b.append(el('div',S.sub,'Tỉ lệ hỏng tính với lửa nhỏ, tại nơi đang đứng.'));},true));
if(x.goiY.length)a.append(section('mb_goiy',x.luyen.length?'Nên học thêm':'Công thức đầu tiên nên học',(b)=>{for(const m of x.goiY)mon(b,m.ten+' ('+D.tenPham(m.pham)+')',chu(m,false),D.so(m.von)+' → '+D.so(m.gia),m.ra);b.append(el('div',S.sub,'Vốn → bán theo giá gốc, chưa tính phụ liệu và mẻ hỏng. Bán thật thường được ít hơn.'));},!x.luyen.length));
if(D.buoc.length)a.append(section('mb_buoc','Làm từng bước',(b)=>{so(b,D.buoc);if(D.vi)b.append(el('div',S.sub,D.vi));},!st));
a.append(section('mb_bac','Lên bậc và khảo hạch',(b)=>{
for(const[t,kn,cg]of x.bacs)mon(b,t,'cần '+cg,kn);
dong(b,'Khảo hạch ở: '+(x.noi.length?x.noi.join(', '):'chưa đọc được nơi thi, thử Phường thị tu sĩ hoặc tông môn')+'.'+(x.phi?' Lệ phí '+D.so(x.phi)+' linh thạch.':'')+(x.odds?.pass?' Lửa nhỏ đỗ chừng '+D.pt(x.odds.pass)+'.':''));
if(x.chan?.length)dong(b,'Còn vướng: '+x.chan.join('; ')+'.','vang');else if(x.chan&&st)dong(b,'Đủ điều kiện thi.','xanh');
if(x.chiSo.length)dong(b,'Chỉ số cần: '+x.chiSo.map(D.tenCS).join(', sau đó là ')+'. Dụng cụ: '+x.dc+(x.dcRe.length?' ('+x.dcRe.slice(0,4).map((i)=>i.ten+' '+D.so(i.gia)).join(', ')+')':'')+'.');
},false));
if(x.loi.length)a.append(section('mb_loi','Lỗi hay gặp',(b)=>{for(const t of x.loi)dong(b,t,'do');},false));
a.append(row(...[['vao_nghe','Vào nghề'],['khao_hach','Khảo hạch'],['luyen_hong','Sao hay hỏng'],['bi_phuong','Bí phương'],['nguyen_lieu','Nguyên liệu']].map(([id,t])=>btn(t+' ›',()=>botHoi(t,{loai:'mb',bai:id}),'nut-phu'))));
},
mbcam(a,ctx,again){
const o=el('input',O_TIM);o.type='text';o.placeholder='Tìm trong cẩm nang, có dấu hay không đều được';o.setAttribute('aria-label','Tìm trong cẩm nang');
const kq=el('div','display:grid;gap:5px');const mo=(x)=>btn(x.ten+' ›',()=>botHoi(x.ten,{loai:'mb',bai:x.id}),'nut-phu');const rong=(b)=>{b.style.cssText+=';text-align:left;white-space:normal;min-height:38px;border-radius:6px';return b;};
let hen=0;o.oninput=()=>{clearTimeout(hen);hen=setTimeout(()=>{const L=o.value.trim().length>1?MB.timBai(o.value):[];kq.replaceChildren(...L.map((x)=>rong(mo(x))));if(!L.length&&o.value.trim().length>1)kq.append(el('div',S.sub,'Chưa có bài nào gần câu này. Thử hỏi ở tab Hỏi Bot Mèo.'));},180);};
a.append(o,kq);
MB.camNang().forEach(([n,L],i)=>a.append(section('mb_cam_'+n,n,(b)=>{for(const x of L)b.append(rong(mo(x)));},i===0,L.length+' bài')));
},
