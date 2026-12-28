// Bọc bộ trả lời của phần nền: nền trả lời trước như cũ, não của Mèo Bổ Túc lo xếp hạng món và những câu nền không biết hoặc chỉ đoán.
// Hai bên cùng biết thì kèm nút xem cách trả lời còn lại.
function mbGhep(bot){
if(NN!=='vi')return bot;
let truoc='nen';
const noi=(r,cau)=>{truoc='mb';return{loai:'tra',the:r.the.slice(0,2),cau};};
const NOI= /(^|\s)(nó|no|món này|mon nay|cái này|cai nay|cái đó|cai do|con này|con nay)(\s|$)/i;
const hoi=(cau)=>{
const n=safe(()=>MB.hoi(cau),null);
if(n&&(n.loai==='xep_hang'||truoc==='mb'&&NOI.test(cau)&&!n.ngo))return noi(n);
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
