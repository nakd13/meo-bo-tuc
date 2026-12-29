// Bọc bộ trả lời của phần nền: nền trả lời trước như cũ, não của Mèo Bổ Túc lo xếp hạng món và những câu nền không biết hoặc chỉ đoán.
// Hai bên cùng biết thì kèm nút xem cách trả lời còn lại.
function mbGhep(bot){
if(NN!=='vi')return bot;
let truoc='nen';
const noi=(r,cau)=>{truoc='mb';return{loai:'tra',the:r.the.slice(0,2),cau};};
// Khi nào não được trả lời thay thẻ nền đã có. Thẻ đang tính dở (cham), thẻ tính theo đúng nhân vật, thẻ món: luôn giữ của nền.
const nhuong=(r,n,cau)=>{
if(!n||n.ngo||n.gan||r.the.some((t)=>t.cham))return false;
const t=r.the[0],p=String(t.phu||''),bai=n.loai==='bai',tv=n.loai==='tu_van',chu=(t.dong||[]).map((d)=>d.t||'').join(' ');
if(/^(Thuật ngữ|Sự kiện|Thế cục|Hệ phái)/.test(p)||/^Theo lời game/.test(p)&&/Có thể tìm hiểu:|Trong túi đang có:/.test(chu))return(bai||tv)&&n.diem>=0.6;
if(/^Cảnh giới$/.test(p))return !/(thọ|tho|tỉ lệ|ti le).{0,20}(bao nhiêu|bao nhieu|mấy|may)/i.test(cau)&&(bai&&n.diem>=0.6||tv);
if(/^Không có chi/.test(t.tieu||''))return false;
if(/^(Bot suy xét|Soi nhân vật|Theo save|Bế quan ở|Xem trước|Đang |Còn |\d)/.test(p)||/phẩm ·/.test(p))return false;
// thẻ nền loại khác: đếm chữ trong câu có trên đầu đề mỗi bên, bên nào sát câu hơn thì được
const a=MB.trung(cau,t.tieu||''),b=MB.trung(cau,n.the[0].tieu||'');
return bai&&(n.diem>=0.8&&b>=a||b>a)||tv&&(b>a||a===0);};
const nutNen=(k,cau)=>{const t=k.the[k.the.length-1];t.goi=[{hoi:'Xem cách trả lời khác',ma:{loai:'nen',cau}},...(t.goi||[])];return k;};
const NOI= /(^|\s)(nó|no|món này|mon nay|cái này|cai nay|cái đó|cai do|con này|con nay)(\s|$)/i;
// "Món nào hợp với tôi", "nên dùng món nào": não tính theo linh căn, cảnh giới, túi đồ của đúng nhân vật này nên được trả lời trước
const HOP= /(hợp|hop)\s+((với|voi)\s+)?(tôi|toi|ta|mình|minh|em|tớ|to)(\s|$|[?.!,])|(nên|nen)\s+(dùng|dung|chọn|chon|đeo|deo|lấy|lay|mua|lắp|lap)\s.*(nào|nao|gì|gi)(\s|$|[?.!,])/i;
let nCu=null;const hoiCu=(cau)=>{
const n=nCu=safe(()=>MB.hoi(cau),null);
if(n&&(n.uuTien||n.noiTiep&&!n.ngo&&!n.gan||n.loai==='xep_hang'||n.loai==='tu_van'&&!n.ngo&&!n.gan&&HOP.test(cau)||truoc==='mb'&&NOI.test(cau)&&!n.ngo))return noi(n);
let r=null;try{r=bot.hoi(cau);}catch(e){note(e);}
const yeu=!r||!r.the||!r.the.length||r.loai==='gan'||r.loai==='bi';
if(r&&r.loai==='giau')return r;
if(!yeu&&safe(()=>nhuong(r,n,cau),false))return nutNen(noi(n),cau);
if(yeu&&n&&!(n.ngo&&r&&r.the&&r.the.length))return noi(n);
if(!r)return{loai:'bi',the:[]};
for(const t of r.the)for(const d of t.dong||[])if(typeof d.t==='string'&&d.t.includes('{'))d.t=d.t.replace(/\(?\{[^{}]*\}?\)?/g,'…').replace(/…(\s*…)+/g,'…').replace(/\s+([,.])/g,'$1');
truoc='nen';
if(!yeu&&n&&!n.ngo&&!n.gan&&n.diem>=0.6&&n.loai!=='the'&&n.loai!=='mon'&&!r.the.some((t)=>t.cham)){const t=r.the[r.the.length-1];t.goi=[{hoi:'Xem cách trả lời khác',ma:{loai:'mb',cau}},...(t.goi||[])];}
if(r&&r.the&&r.the[0])safe(()=>MB.nho(r.the[0],n));
return r;};
const hoi=(cau)=>{
const r=hoiCu(cau);if(!r||['giau','ngoai','trong'].includes(r.loai)||r.hieu||nCu&&nCu.noiTiep)return r;   // câu nối tiếp câu trước: để máy cũ lo
const c=safe(()=>MB.chon(cau,r,nCu),null);if(!c)return r;
const nut=(ds)=>ds.map((x)=>({hoi:x.ten,ma:x.bai?{loai:'mb',bai:x.bai}:{loai:'cau',cau:x.hoi}}));
if(c.hoiLai)return{loai:'tra',the:[{tieu:'Đạo hữu muốn hỏi chuyện nào?',phu:'Mèo chưa chắc ý câu này. Bấm đúng ý, hoặc hỏi lại rõ hơn.',dong:[],goi:nut(c.hoiLai),mon:[]}],hoiLai:true};
let k=r;if(!c.giu){k=c.hoi?hoiCu(c.hoi):safe(()=>MB.hoiMa(c),null);if(!k||!k.the||!k.the.length)return r;truoc='mb';k={loai:'tra',the:k.the.slice(0,2),cau};}
const t=k.the[0];if(t&&!t.cham)t.goi=[...(c.hay?nut(c.hay):[]),...(c.giu||!r.the.length?[]:[{hoi:'Xem cách trả lời khác',ma:{loai:'cu',cau}}]),...(t.goi||[])];
if(t&&c.hay&&!t.phu)t.phu='Mèo chưa chắc ý này. Không phải thì bấm nút bên dưới.';return k;};
const hoiMa=(ma,cau)=>{if(ma&&(ma.loai==='cau'||ma.loai==='cu'))return hoiCu(ma.cau);if(ma&&ma.loai==='mb'){const r=safe(()=>ma.cau?MB.hoi(ma.cau):MB.hoiMa(ma),null);return r?noi(r):{loai:'bi',the:[]};}truoc='nen';if(ma&&ma.loai==='nen')return bot.hoi(ma.cau);return bot.hoiMa(ma,cau);};
return Object.assign({},bot,{hoi,hoiMa});
}
// Ảnh món lấy từ kho ảnh của game (gồm cả món do mod thêm); chạm vào ảnh là xem thẻ món. Không có ảnh thì để chữ như cũ.
const mbHangAnh=(id,co,nd)=>{const ic=safe(()=>icon(id,co),null);if(!ic)return null;ic.style.flex='0 0 auto';const h=el('div','display:flex;align-items:center;gap:8px;min-width:0');nd.style.minWidth='0';h.append(ic,nd);mbXem(h,ic,id);return h;};
// Cả hàng ảnh + tên đều xem được chỉ số: rê chuột, chạm, hoặc giữ lì trên điện thoại
function mbXem(h,ic,id){ic.style.pointerEvents='none';h.style.cursor='pointer';h.dataset.mbMon=id;const mo=()=>showTip(h,itemTipNode(id));hoverMo(h,mo);mbGiu(h,mo);h.onclick=(e)=>{e.stopPropagation();mo();};}
function mbGiu(w,mo){let t=0,x=0,y=0,da=0;const thoi=()=>{clearTimeout(t);t=0;};w.style.webkitTouchCallout='none';w.style.userSelect='none';w.style.webkitUserSelect='none';
w.addEventListener('pointerdown',(e)=>{if(e.pointerType==='mouse')return;thoi();x=e.clientX;y=e.clientY;t=setTimeout(()=>{t=0;da=Date.now();safe(()=>{if(!(TIP&&TIP_SRC===w))mo();});},380);});
w.addEventListener('pointermove',(e)=>{if(t&&Math.hypot(e.clientX-x,e.clientY-y)>10)thoi();});for(const k of['pointerup','pointercancel','pointerleave'])w.addEventListener(k,()=>{thoi();if(da)da=Date.now();});
w.addEventListener('contextmenu',(e)=>{if(t||da)e.preventDefault();});w.addEventListener('click',(e)=>{if(da&&Date.now()-da<700){e.stopImmediatePropagation();e.stopPropagation();e.preventDefault();}da=0;},true);}
// Hình lưới thu nhỏ: chỉ đúng chỗ đặt món. o = [cột, hàng, dan|dat|co|trong, hệ màu ô]
function mbVeLuoi(o){const X=o.map((a)=>a[0]),Y=o.map((a)=>a[1]),x0=Math.min(...X),y0=Math.min(...Y),w=Math.max(...X)-x0+1,g=el('div',`display:grid;grid-template-columns:repeat(${w},18px);grid-auto-rows:18px;gap:2px;margin:6px 0 4px 38px;justify-content:start`);g.className='mb-luoi';g.setAttribute('role','img');g.setAttribute('aria-label',o.some((a)=>a[2]==='so')?'Hình lưới kinh mạch, số trong ô là số thứ tự của món':'Hình lưới kinh mạch, ô viền đỏ là chỗ đặt');
for(const[x,y,k,h,m]of o){const c=el('span',`grid-column:${x-x0+1};grid-row:${y-y0+1};border-radius:3px;display:grid;place-items:center;font-size:11px;line-height:1;box-sizing:border-box;`+(k==='dat'?'border:3px solid #b8322a;':k==='dan'?'border:1px solid #6b5a45;background:#fff;color:#b8322a;font-weight:700;':k==='co'?'background:rgba(60,45,30,.42);':k==='so'?`background:hsl(${m*137%360} 55% ${m%2?82:72}%);color:#2a1f14;font-weight:700;border:1px solid rgba(60,45,30,.55);`:'border:1px solid rgba(60,45,30,.35);'),k==='dan'?'丹':k==='so'?String(m):null);if(k==='dat'||k==='trong')c.className='he-'+(h||'vo_sac');g.append(c);}return g;}
function mbAnhDong(x,d){const y=mbAnhDong0(x,d);if(d.luoi){const v=safe(()=>mbVeLuoi(d.luoi),null);if(v)y.append(v);}return y;}
function mbAnhDong0(x,d){if(!d.mon||x.classList.contains('hb-luoi'))return x;const s=[...x.children].find((c)=>c.tagName==='SPAN'&&!c.classList.contains('hb-so'));if(!s)return x;const cho=document.createComment('');s.replaceWith(cho);const h=mbHangAnh(d.mon,30,s);cho.replaceWith(h||s);return x;}
function mbAnhTen(t){if((t.mon||[]).length!==1||!t.tieu)return null;const n=el('div','',t.tieu);n.className='hb-tieu';const h=mbHangAnh(t.mon[0],40,n);if(h)h.classList.add('mb-anh-ten');return h;}
