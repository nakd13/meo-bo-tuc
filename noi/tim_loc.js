// Ô Tìm hiểu câu có loại, hệ, phẩm, cảnh giới: "công pháp hệ lôi", "vũ khí hỏa trúc cơ". Nền chỉ so tên, công dụng và mô tả nên các câu này ra 0 món.
const MB_LOAI_THEM={cong_phap:['bí kíp','bí tịch'],phap_khi:['vũ khí','binh khí','pháp bảo'],dan_duoc:['thuốc','linh đan'],linh_duoc:['linh thảo','thảo dược'],trung_thu:['trứng'],phu_luc:['bùa']};
const MB_BO_TU='tìm các những một loại món đồ có của cho thuộc tính nào gì và hoặc là tôi ta với hợp căn linh cấp bậc'.split(' ');
let MB_TACH=null;
const mbTach=(ctx,q)=>{if(!q||NN!=='vi')return null;const goc=norm(TIM.q)===q?String(TIM.q):q;if(MB_TACH&&MB_TACH.g===goc&&MB_TACH.c===ctx.content)return MB_TACH.r;
const tho=goc.normalize('NFC').toLowerCase().replace(/[,.;:?!()]+/g,' ').trim().split(/\s+/).filter(Boolean),kd=tho.map(norm),dung=tho.map(()=>false);
const la=(i,chu)=>i>=0&&i<tho.length&&!dung[i]&&kd[i]===norm(chu)&&(tho[i]===kd[i]||tho[i]===chu.normalize('NFC').toLowerCase());
const cum=(t)=>{const w=String(t).split(/\s+/).filter(Boolean);if(!w.length)return false;for(let i=0;i+w.length<=tho.length;i++)if(w.every((x,j)=>la(i+j,x))){w.forEach((x,j)=>{dung[i+j]=true;});return true;}return false;};
const heO=(i)=>(TIM_HE.find(([k,t])=>k!=='vo_sac'&&la(i,t))||[])[0];const he=new Set();const an=(i)=>{const h=heO(i);if(h){he.add(h);dung[i]=true;}return!!h;};
if(cum('vô sắc'))he.add('vo_sac');
for(let i=0;i<tho.length;i++){if(!la(i,'hệ'))continue;let j=i+1,co=false;while(an(j)||(co&&(la(j,'và')||la(j,'hoặc'))&&heO(j+1))){co=true;j++;}if(!co&&an(i-1))co=true;if(co)dung[i]=true;}
const loai=new Set(),tenL=[];for(const l of timKinds(ctx).l)if(l!=='khac')for(const t of[loaiName(l),...(MB_LOAI_THEM[l]||[])])tenL.push([l,t]);
for(const[l,t]of tenL.sort((a,b)=>b[1].length-a[1].length))if(cum(t))loai.add(l);
const nhom=[];for(const l of timKinds(ctx).l)if(!loai.size||loai.has(l))for(const[k,t]of timSubs(ctx,l))if(!/^he_/.test(k)&&(loai.size||String(t).includes(' '))&&cum(t))nhom.push([l,k]);
let pham=0;for(let k=1;k<PHAM.length;k++)if(PHAM[k]){const t=PHAM[k].replace(/\s*phẩm$/i,'');if(cum(t+' phẩm')||cum('phẩm '+t))pham=k;}
let cg=null;for(let k=0;k<12;k++){const t=safe(()=>realmName(k,0).replace(DUOI_SK,''),'');if(t&&t.includes(' ')&&cum(t))cg=k;}
tho.forEach((x,i)=>{if(MB_BO_TU.some((t)=>la(i,t)))dung[i]=true;});
if(loai.size||nhom.length||pham||cg!==null){const c=tho.map((x,i)=>i).filter((i)=>!dung[i]);if(c.length&&c.every((i)=>heO(i)))c.forEach(an);}
const r=he.size||loai.size||nhom.length||pham||cg!==null?{he,loai,nhom,pham,cg,con:kd.filter((x,i)=>!dung[i]).join(' ')}:null;MB_TACH={g:goc,c:ctx.content,r};return r;};
const mbKhop=(ctx,it,q)=>{const t=mbTach(ctx,q);if(!t)return 0;if(t.loai.size&&!t.loai.has(it.loai))return 0;if(t.nhom.some(([l,k])=>it.loai!==l||!subKhop(it,l,k)))return 0;if(t.he.size&&!(Array.isArray(it.he)&&it.he.some((h)=>t.he.has(h))))return 0;if(t.pham&&it.pham_cap!==t.pham)return 0;if(t.cg!==null&&icOf(it)!==t.cg)return 0;
if(t.con&&!(khop(nItem(ctx,it),t.con)>=3||safe(()=>khopCdu(it,t.con),null)||(t.con.length>=4&&nMoTa(it).includes(t.con))))return 0;return t.he.size||t.nhom.length||t.pham||t.cg!==null||t.con?3:2;};
