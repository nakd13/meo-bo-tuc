// Hình khối phóng to: trỏ chuột vào món đồ (túi, tiệm, thẻ món) thì hiện ngay các ô nó chiếm trên lưới kinh mạch, mỗi ô tô màu hệ. Trên điện thoại: mở thẻ món rồi chạm vào ảnh.
// Đọc lại đúng hình nhỏ game đã vẽ sẵn (.km-hinh) nên món do mod khác thêm vào cũng có, không phải tính lại hình.
const mbHinhTo=(()=>{let khung=null,chu=null,hen=0;
const tat=()=>{clearTimeout(hen);hen=0;if(khung){khung.remove();khung=null;}chu=null;};
const tim=(t)=>{const h=t&&t.closest&&t.closest('[data-ui="item_tile"],.bnv-o,.bnv-tt-anh');return h&&!h.closest('.mb-hinh-to')&&h.querySelector('.km-hinh')?h:null;};
const dat=()=>{if(!khung||!chu)return;if(!chu.isConnected){tat();return;}const r=chu.getBoundingClientRect(),w=khung.offsetWidth,h=khung.offsetHeight,W=window.innerWidth,H=window.innerHeight;
// chú thích đen của game (nếu có) thì đứng sát dưới hoặc trên nó, không che nhau và không che món đang trỏ
const t=[...document.querySelectorAll('.ui-hover-tip')].pop(),q=t&&t.getClientRects().length?t.getBoundingClientRect():null;let x,y;
if(q&&q.width){x=q.right<=r.left+4?q.right-w:q.left;y=q.bottom+6;if(y+h>H-6)y=q.top-h-6;}else{x=r.left-w-10;if(x<6)x=r.right+10;y=r.top+r.height/2-h/2;}
x=Math.max(6,Math.min(W-w-6,x));y=Math.max(6,Math.min(H-h-6,y));
if(x<r.right&&x+w>r.left&&y<r.bottom&&y+h>r.top){x=r.left-w-10>=6?r.left-w-10:Math.min(W-w-6,r.right+10);if(x<r.right&&x+w>r.left)y=r.bottom+h+8<H?r.bottom+8:Math.max(6,r.top-h-8);}
khung.style.left=x+'px';khung.style.top=y+'px';};
const mo=(h)=>{const g=h.querySelector('.km-hinh');if(!g)return;tat();chu=h;const cot=+g.style.getPropertyValue('--w')||1,o=[...g.children].map((s)=>(/(?:^|\s)he-(\w+)/.exec(s.className)||[])[1]||'');
const dem=new Map();for(const k of o)if(k)dem.set(k,(dem.get(k)||0)+1);const tong=[...dem.values()].reduce((a,b)=>a+b,0);if(!tong)return tat();
const ten=(k)=>safe(()=>C('kernel/labels').TEN_HE[k],k)||k,co=cot>5?26:34;
khung=el('div','position:fixed;left:0;top:0;z-index:2147482550;pointer-events:none;padding:10px 12px 8px;border-radius:6px;background:var(--giay,#f3ead6);border:1px solid var(--vien-muc,#6b5a45);box-shadow:0 4px 14px rgba(0,0,0,.35);color:var(--muc,#2a241d);display:grid;justify-items:center;gap:7px;max-width:240px;text-align:center;'+F(13));khung.className='mb-hinh-to';
const l=el('div',`display:grid;gap:2px;grid-template-columns:repeat(${cot},${co}px);grid-auto-rows:${co}px`);
for(const k of o){const c=el('span',k?'border-radius:3px;box-shadow:inset 0 0 0 1.5px rgba(30,20,10,.6)':'border-radius:3px;box-shadow:inset 0 0 0 1px rgba(60,45,30,.13)');if(k)c.className='he-'+k;l.append(c);}
const en=NN==='en';khung.append(l,el('div','',dem.size>1?`${tong} ${en?'cells':'ô'}: `+[...dem].map(([k,n])=>`${n} ${ten(k)}`).join(', '):`${tong} ${en?'cells':'ô'} · ${ten([...dem.keys()][0])}`));
document.body.append(khung);dat();for(const m of[60,180,350])setTimeout(dat,m);};
return()=>{if(window.__MBT_HINH)return;window.__MBT_HINH=true;
document.addEventListener('pointerover',(e)=>{if(e.pointerType!=='mouse'||e.buttons)return;const h=tim(e.target);if(h===chu&&h)return;if(!h){if(chu||hen)tat();return;}tat();hen=setTimeout(()=>safe(()=>{hen=0;if(h.isConnected)mo(h);}),110);},true);
document.addEventListener('pointerdown',()=>tat(),true);document.addEventListener('wheel',()=>tat(),{capture:true,passive:true});document.addEventListener('keydown',()=>tat(),true);document.documentElement.addEventListener('mouseleave',()=>tat());
document.addEventListener('click',(e)=>{const h=e.target.closest&&e.target.closest('.bnv-tt-anh');if(h&&e.pointerType!=='mouse'&&tim(h))safe(()=>mo(h));},true);
setInterval(()=>{if(chu&&!chu.isConnected)tat();},400);};})();
safe(()=>mbHinhTo());
