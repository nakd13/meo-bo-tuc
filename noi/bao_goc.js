// Báo khi Trợ Lý Mèo gốc của Mèo Lão Tổ có bản mới hơn phần nền đang dùng. CHỈ ĐỌC một tệp tin chữ công khai để biết số bản; không tải, không cài, không gửi gì.
// Cập nhật của mèo này vẫn chỉ đi từ kho của chủ mod. ls 'goc': ver, moi, luc = lần xem gần nhất; bao = bản đã hiện thông báo; an = bản đã bấm ẩn
const MBG=(()=>{
const URL_TIN='@@TIN@@',NEN='@@NEN@@';
const s=Object.assign({ver:'',moi:[],luc:0,bao:'',an:''},ls.get('goc',null)||{});const luu=()=>ls.set('goc',s);
const M={nen:NEN,loi:'',s,dang:0};
M.co=()=>cnSo(s.ver)>cnSo(NEN)?s.ver:'';
M.nhac=()=>{const v=M.co();return v&&s.an!==v?v:'';};
M.an=()=>{s.an=s.ver;luu();};
M.doc=(t)=>{const d=String(t).split('\n').map((x)=>x.trim()).filter(Boolean),m=/\d+\.\d+\.\d+/.exec(d[0]||'');if(!m)return null;
const a=d.findIndex((x)=>/CÓ GÌ MỚI/i.test(x)),moi=[];if(a>=0)for(const x of d.slice(a+1)){if(/WHAT'S NEW/i.test(x))break;if(/^•/.test(x)&&moi.length<8)moi.push(x.replace(/^•\s*/,'').replace(/\*\*/g,'').slice(0,160));}
return{ver:m[0],moi};};
M.kiem=async()=>{if(M.dang||!navigator.onLine)return;M.dang=1;
try{const r=await fetch(URL_TIN+'?t='+Math.floor(Date.now()/300000),{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout?AbortSignal.timeout(15000):undefined});if(!r.ok)throw new Error('mã '+r.status);
const k=M.doc(await r.text());if(!k)throw new Error('không thấy số bản');
s.ver=k.ver;s.moi=k.moi;s.luc=Date.now();M.loi='';
if(M.nhac()&&s.bao!==s.ver){s.bao=s.ver;try{window.tuTien.ui.toast('Trợ Lý Mèo gốc có bản mới '+s.ver+'. Nhắn Claude “lên nền mới” để ghép vào mèo.');}catch(e){}}
luu();}catch(e){M.loi=String(e&&e.message||e);}
M.dang=0;};
return M;})();
window.__MBT_GOC=MBG;
