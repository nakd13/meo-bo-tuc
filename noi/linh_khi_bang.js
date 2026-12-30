// Lớp "Linh khí" của bản đồ: game tô bốn mức cùng một màu xanh nhòe nên không phân biệt được. Vẽ lại bằng bốn màu khác hẳn, có viền; ô tick vẫn là của game.
// Tầm nhìn: như game (quanh nhân vật, theo thần thức); bật Hé lộ thì thấy cả bản đồ. Bảng chú giải chỉ hiện khi lớp này đang bật, trỏ vào đâu báo mức ở đó.
const MB_QM=[[112,100,106,150],[242,150,28,140],[92,176,68,130],[24,92,228,160]],MB_QT=[['Rất loãng','×0,7'],['Loãng','×0,85'],['Trung bình','×1'],['Dồi dào','×1,25']],MB_QN=4;let MB_QB=null;
const mbQiVe=(q,x0,y0,tam,muc)=>{if(!q.grid)q.setup();const w=q.cols,h=q.rows,W=w*MB_QN,H=h*MB_QN,g=q.grid,R=CFG.heLo?Infinity:tam/8*MB_QN,X=x0/8*MB_QN,Y=y0/8*MB_QN;
const cv=q._mbCv||(q._mbCv=Object.assign(document.createElement('canvas'),{width:W,height:H})),a=new Int8Array(W*H).fill(-1);
for(let y=0;y<H;y++){const fy=Math.min(h-1,Math.max(0,(y+.5)/MB_QN-.5)),j=Math.min(h-2,fy|0),v=fy-j;for(let x=0;x<W;x++){if(R!==Infinity&&Math.hypot(x+.5-X,y+.5-Y)>=R)continue;const fx=Math.min(w-1,Math.max(0,(x+.5)/MB_QN-.5)),i=Math.min(w-2,fx|0),u=fx-i,k=j*w+i;
const n=(g[k]*(1-u)+g[k+1]*u)*(1-v)+(g[k+w]*(1-u)+g[k+w+1]*u)*v-muc;a[y*W+x]=n<-1.5?0:n<-.5?1:n<.5?2:3;}}
const im=new ImageData(W,H),d=im.data;for(let y=0,k=0;y<H;y++)for(let x=0;x<W;x++,k++){const t=a[k];if(t<0)continue;const vien=(x+1<W&&a[k+1]!==t)||(y+1<H&&a[k+W]!==t)||(x&&a[k-1]<0)||(y&&a[k-W]<0),c=vien?[48,34,26,190]:MB_QM[t];d.set(c,k*4);}
cv.getContext('2d').putImageData(im,0,0);if(!q._mbTex){q._mbTex=TT.pixi.Texture.from(cv);q._mbTex.source.scaleMode='linear';}else q._mbTex.source.update();q.root.texture=q._mbTex;q.root.width=w*8;q.root.height=h*8;};
const mbQiGan=(q)=>{if(q._mb||typeof q.redraw!=='function'||!TT.pixi?.Texture)return;const goc=q.redraw.bind(q);q._mb=1;q.redraw=(...a)=>{if(q._mb!==2)try{return mbQiVe(q,...a);}catch(e){q._mb=2;ghiLoi0('màu linh khí',e);if(q.texture)q.root.texture=q.texture;}return goc(...a);};q.key='';q.lastRun=undefined;TT.map.requestRender();};
const ghiLoi0=(n,e)=>safe(()=>window.__HTT_LOI(n,e));
const mbQiMuc=(c,e)=>{const m=TT.map,r=m.app.canvas.getBoundingClientRect(),[x,y]=m.cam.screenToWorld(e.clientX-r.left,e.clientY-r.top),nv=c.run.nhanVat,s=c.world.slot(c.run.viTri);
const mo=fn('world/suong','slotDaMo');let gan=null,xa=14/(m.cam.scale||1);for(const z of c.world.slots){const d=Math.hypot(z.x-x,z.y-y);if(d<xa&&(CFG.heLo||!mo||safe(()=>mo(c,z.id),false))){xa=d;gan=z;}}
if(gan){const l=safe(()=>fn('progress/be_quan','linhKhiTai')(c,gan.id),null);if(l&&l.ten)return[placeName(c,gan.id),l.ten,l.heSo];}
if(!CFG.heLo&&Math.hypot(x-s.x,y-s.y)>=fn('world/spirit_qi','qiSenseRadius')(nv,c.content))return['Chỗ trỏ','ngoài tầm cảm nhận'];const t=MB_QT[fn('world/spirit_qi','qiTierAt')(c,x,y)];return['Chỗ trỏ',t[0]];};
const mbQiBang=()=>{const m=TT.map,q=m&&m.qi;if(q)mbQiGan(q);if(q&&q._mb===1&&q._hl!==!!CFG.heLo){q._hl=!!CFG.heLo;q.key='';q.lastRun=undefined;m.requestRender();}
const hien=!!(q&&q.root&&q.root.visible&&!m.realmMode&&ctxNow());
if(m&&m.air&&m.air.wash){const a=hien?0:1;if(m.air.wash.alpha!==a){m.air.wash.alpha=a;safe(()=>m.requestRender());}}
if(!hien||NN!=='vi'){if(MB_QB){MB_QB.o.remove();removeEventListener('pointermove',MB_QB.f,true);removeEventListener('pointerdown',MB_QB.f,true);MB_QB=null;}return;}
if(!MB_QB){const o=el('div','position:fixed;z-index:1;pointer-events:none;background:var(--giay,#f3ead6);color:var(--muc,#2b2b2b);border:1px solid var(--vien-hud,#8d7a55);padding:6px 9px;display:grid;gap:2px;width:212px;box-sizing:border-box;line-height:1.35;'+F(12.5));o.id='mb-linh-khi';const than=el('div','display:grid;gap:2px');than.append(el('div','font-weight:700;color:var(--chu-do,#7a1f1a)','Linh khí · tốc độ tu'));
MB_QT.forEach(([t,x],i)=>{const r=el('div','display:flex;gap:7px;align-items:center');r.append(el('span',`width:16px;height:12px;flex:0 0 auto;border:1px solid #32241a;background:rgb(${MB_QM[i].slice(0,3)})`),el('span','flex:1',t),el('span','font-weight:700',x));than.append(r);});
than.append(el('div',S.sub,'Ngồi ngoài hoang dã tối đa ×1, trừ khi bày trận'));const day=el('div',''),tro=el('div','font-weight:700');than.append(day,tro);o.append(than);mbNhMuc(o,than);document.body.append(o);
let hen=0;const f=(e)=>{if(e.target!==TT.map?.app?.canvas){tro.textContent='';return;}const n=performance.now();if(e.type==='pointermove'&&n-hen<80)return;hen=n;safe(()=>{const k=mbQiMuc(ctxNow(),e);tro.textContent=k[0]+': '+k[1];});};
addEventListener('pointermove',f,true);addEventListener('pointerdown',f,true);MB_QB={o,f,day};}
{const r=MB_QB.o.getBoundingClientRect(),cv=m.app.canvas,ho=[[.1,.1],[.9,.1],[.5,.5],[.1,.9],[.9,.9]].map(([a,b])=>document.elementFromPoint(r.left+r.width*a,r.top+r.height*b)).every((e)=>e===cv||MB_QB.o.contains(e));MB_QB.o.style.visibility=ho?'visible':'hidden';}   // có cửa sổ nào của game mở đè lên thì nhường
const hep=innerWidth<700;MB_QB.o.style.left=hep?'8px':'12px';MB_QB.o.style.bottom=hep?'122px':'64px';safe(MB_QB.o._cao);
const c=ctxNow(),k=c.run.viTri+'|'+c.run.nhanVat.canhGioi+'|'+c.run.nhanVat.tieuCanhGioi;if(MB_QB.k!==k){MB_QB.k=k;const l=safe(()=>fn('progress/be_quan','linhKhiTai')(c,c.run.viTri),null),vi=safe(()=>fn('world/spirit_qi','spiritQiSource')(c,c.run.viTri),'');MB_QB.day.textContent=l&&l.ten?'Đang đứng: '+l.ten+(vi?' ('+vi+')':''):'';}};
