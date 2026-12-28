// Bọc bộ trả lời của phần nền: nền trả lời trước như cũ, não của Mèo Bổ Túc lo xếp hạng món và những câu nền không biết hoặc chỉ đoán.
// Hai bên cùng biết thì kèm nút xem cách trả lời còn lại.
function mbGhep(bot){
if(NN!=='vi')return bot;
let truoc='nen';
const noi=(r,cau)=>{truoc='mb';return{loai:'tra',the:r.the.slice(0,2),cau};};
const NOI= /(^|\s)(nó|no|món này|mon nay|cái này|cai nay|cái đó|cai do|con này|con nay)(\s|$)/i;
// "Món nào hợp với tôi", "nên dùng món nào": não tính theo linh căn, cảnh giới, túi đồ của đúng nhân vật này nên được trả lời trước
const HOP= /(hợp|hop)\s+((với|voi)\s+)?(tôi|toi|ta|mình|minh|em|tớ|to)(\s|$|[?.!,])|(nên|nen)\s+(dùng|dung|chọn|chon|đeo|deo|lấy|lay|mua|lắp|lap)\s.*(nào|nao|gì|gi)(\s|$|[?.!,])/i;
const hoi=(cau)=>{
const n=safe(()=>MB.hoi(cau),null);
if(n&&(n.uuTien||n.loai==='xep_hang'||n.loai==='tu_van'&&!n.ngo&&!n.gan&&HOP.test(cau)||truoc==='mb'&&NOI.test(cau)&&!n.ngo))return noi(n);
let r=null;try{r=bot.hoi(cau);}catch(e){note(e);}
const yeu=!r||!r.the||!r.the.length||r.loai==='gan'||r.loai==='bi';
if(r&&r.loai==='giau')return r;
if(yeu&&n&&!(n.ngo&&r&&r.the&&r.the.length))return noi(n);
if(!r)return{loai:'bi',the:[]};
truoc='nen';
if(!yeu&&n&&!n.ngo&&!n.gan&&n.diem>=0.6&&n.loai!=='the'&&n.loai!=='mon'&&!r.the.some((t)=>t.cham)){const t=r.the[r.the.length-1];t.goi=[{hoi:'Xem cách trả lời khác',ma:{loai:'mb',cau}},...(t.goi||[])];}
return r;};
const hoiMa=(ma,cau)=>{if(ma&&ma.loai==='mb'){const r=safe(()=>ma.cau?MB.hoi(ma.cau):MB.hoiMa(ma),null);return r?noi(r):{loai:'bi',the:[]};}truoc='nen';return bot.hoiMa(ma,cau);};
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
function mbAnhDong(x,d){if(!d.mon||x.classList.contains('hb-luoi'))return x;const s=[...x.children].find((c)=>c.tagName==='SPAN'&&!c.classList.contains('hb-so'));if(!s)return x;const cho=document.createComment('');s.replaceWith(cho);const h=mbHangAnh(d.mon,30,s);cho.replaceWith(h||s);return x;}
function mbAnhTen(t){if((t.mon||[]).length!==1||!t.tieu)return null;const n=el('div','',t.tieu);n.className='hb-tieu';const h=mbHangAnh(t.mon[0],40,n);if(h)h.classList.add('mb-anh-ten');return h;}
