// Mèo lo cập nhật cho các mod khác của Xa Vu. Danh mục ban3/mods.json phải có chữ ký của chủ mod; gói phải khớp mã băm trong danh mục.
// Chỉ đụng mod ĐÃ cài và cũ hơn. Không tự cài thêm, không bật hay tắt mod nào. Bản mới lỗi thì trả bản cũ rồi mở lại game.
// ls 'modcn': cho = đã ghi, chờ chạy thử; bo = bản hỏng, không tải lại; xong = vừa chạy tốt
const MCN=(()=>{
const s=Object.assign({cho:{},bo:{}},ls.get('modcn',null)||{});const luu=()=>ls.set('modcn',s);
const goc=()=>cnUrl().replace(/[^/]*$/,'');
const lay=async(ten)=>{const r=await fetch(goc()+ten+'?t='+Date.now(),{cache:'no-store'});if(!r.ok)throw new Error(ten+': mã '+r.status);return r;};
const dangBat=(id)=>{try{return(JSON.parse(localStorage.getItem('tu-tien:mods')||'{}').enabled||{})[id]===true;}catch(e){return false;}};
const dangChay=(id)=>(window.tuTienMods||[]).find((m)=>m&&m.id===id);
const noi=(t)=>{try{window.tuTien.ui.toast(t);}catch(e){}};
const bao=(id)=>{try{navigator.serviceWorker?.controller?.postMessage({type:'mod-changed',id});}catch(e){}};
const ban=()=>{try{const t=window.tuTien.state(),r=t.run;return!!(r&&(r.active||r.realmTrip||r.tran)||t.combat);}catch(e){return false;}};
const kho=async(f)=>{const db=await cnKho();try{return await f(db);}finally{db.close();}};
const rieng=async(mode,f)=>{const db=await cnRieng();try{return await cnTx(db,'ban',mode,f);}finally{db.close();}};
const doc=(id)=>kho((db)=>cnTx(db,'mods','readonly',(o)=>o.get(id)));
const ghi=async(rec)=>{await kho((db)=>cnTx(db,'mods','readwrite',(o)=>o.put(rec)));bao(rec.id);};
const quenCu=(id)=>rieng('readwrite',(o)=>o.delete('mod:'+id)).catch(()=>{});
const M={ds:[],loi:'',dang:0,doi:()=>{}};
const veLai=()=>{try{M.doi();}catch(e){}};
M.cho=()=>Object.keys(s.cho).filter((id)=>dangBat(id)&&dangChay(id)&&dangChay(id).version!==s.cho[id].toi).map((id)=>s.cho[id].ten+' '+s.cho[id].toi);
M.hong=(id)=>s.bo[id]||'';
async function danhMuc(){
const j=await(await lay('mods.json')).json();
if(!j||typeof j.goi!=='string'||!(await kyDung(j.ky,enc('MBT-MODS|'+j.goi),dsKhoa())))throw new Error('danh mục mod sai chữ ký');
return JSON.parse(j.goi).ds;}
async function capNhat(k){
const cu=await doc(k.id);if(!cu||cnSo(k.ver)<=cnSo(cu.version)||s.bo[k.id]===k.ver)return;
const buf=await(await lay('mods/'+k.id+'.zip')).arrayBuffer();
if((await sha(new Uint8Array(buf)))!==k.bam)throw new Error(k.name+': gói tải về không khớp chữ ký');
const f=await cnUnzip(buf);if(!f.get('mod.yaml')||!f.get('main.js'))throw new Error(k.name+': gói thiếu tệp');
const files={};for(const[ten,u8]of f)files[ten]=/\.webp$/i.test(ten)?new Blob([u8],{type:'image/webp'}):u8.slice().buffer;
for(let i=0;ban();i++){if(i>80)return;await new Promise((ok)=>setTimeout(ok,60000));}
const nay=await doc(k.id);if(!nay||nay.version!==cu.version)return;
if(!s.cho[k.id])await rieng('readwrite',(o)=>o.put(nay,'mod:'+k.id));
s.cho[k.id]={tu:s.cho[k.id]?s.cho[k.id].tu:nay.version,toi:k.ver,ten:k.name,moi:k.moi||[],lan:0};luu();
await ghi(Object.assign({},nay,{name:k.name,version:k.ver,files,updatedAt:Date.now()}));
if(dangChay(k.id))noi('Đã tải '+k.name+' '+k.ver+'. Mở lại game để dùng bản mới.');}
M.kiem=async()=>{if(M.dang||!navigator.onLine)return;M.dang=1;M.loi='';veLai();
try{const ds=await danhMuc(),co=[];
for(const k of ds){const r=await doc(k.id);if(r)co.push({id:k.id,name:k.name,ver:r.version,moi:k.ver});}
M.ds=co;veLai();
const tk=(()=>{try{return navigator.connection.saveData;}catch(e){return false;}})();
if(!tk)for(const k of ds){if(!co.some((x)=>x.id===k.id))continue;try{await capNhat(k);const r=await doc(k.id),x=co.find((y)=>y.id===k.id);if(r)x.ver=r.version;}catch(e){M.loi=String(e&&e.message||e);ghiLoi('cập nhật mod',e);}veLai();}
}catch(e){M.loi=String(e&&e.message||e);}
M.dang=0;veLai();};
async function lui(id,ly){const c=s.cho[id];s.bo[id]=c.toi;delete s.cho[id];luu();ghiLoi('mod '+id,ly);
const cu=await rieng('readonly',(o)=>o.get('mod:'+id));if(!cu)return false;
await ghi(Object.assign({},cu,{updatedAt:Date.now()}));await quenCu(id);return true;}
// Mèo nạp trước khi game gọi boot() của các mod, nên nghe được lỗi khởi động của chúng
// Mở lại giữa lúc game đang khởi động thì game tưởng mod làm sập và vào chế độ an toàn. Mod hỏng đã được thay rồi nên gỡ cờ đó.
const moLai=()=>{try{localStorage.removeItem('tu-tien:mods.booting');}catch(e){}location.reload();};
const loiMod={},cho0=Object.keys(s.cho);
if(cho0.length){
const ce=console.error;const nghe=function(...a){const m=/^\[mod ([^\]]+)\] (boot|ready):/.exec(String(a[0]));if(m)loiMod[m[1]]=m[2]+': '+String(a[1]&&a[1].message||a[1]);return ce.apply(this,a);};console.error=nghe;
for(const id of cho0)if(dangBat(id))s.cho[id].lan=(s.cho[id].lan||0)+1;luu();
const xet=async(cuoi)=>{let mo=false;
for(const id of cho0){const c=s.cho[id];if(!c)continue;const e=dangChay(id);
if(e&&e.version!==c.toi){const r=await doc(id);if(!r||r.version!==c.toi){delete s.cho[id];luu();await quenCu(id);}continue;}
if(!dangBat(id))continue;
const ly=loiMod[id]||(!e?'không nạp được':typeof e.ready!=='function'?'main.js hỏng':'');
if(ly){mo=(await lui(id,ly))||mo;continue;}
if(!cuoi)continue;
delete s.cho[id];luu();await quenCu(id);noi('Đã lên '+c.ten+' '+c.toi+(c.moi[0]?': '+c.moi[0]:''));}
if(mo)moLai();};
(async()=>{let mo=false;for(const id of cho0)if(s.cho[id]&&s.cho[id].lan>3)mo=(await lui(id,'game không vào được'))||mo;if(mo)moLai();})().catch((e)=>ghiLoi('lùi mod',e));
// Mod không nạp được thì game đứng ở hộp "Thiếu mod", chưa vào pha ready. Xét sớm một lần ở đó để trả bản cũ trước khi người chơi lỡ bấm bỏ nội dung mod.
let n=0,som=0;const t=setInterval(()=>{const tt=window.tuTien;if(tt&&!som){som=1;xet(false).catch((e)=>ghiLoi('thử mod',e));}
if(tt&&tt.phase==='ready'){clearInterval(t);setTimeout(()=>{if(console.error===nghe)console.error=ce;xet(true).catch((e)=>ghiLoi('thử mod',e));},400);}else if(++n>6000)clearInterval(t);},100);
}
return M;})();
window.__MBT_MOD=MCN;
