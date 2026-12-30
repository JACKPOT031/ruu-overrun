'use strict';

const $=id=>document.getElementById(id),W=2592,H=1458,cr=(x,l,h)=>Math.min(h,Math.max(l,x)),pad=n=>String(n).padStart(3,'0');
const frame=$('frame'),art=$('art'),ink=$('ink'),paint=ink.getContext('2d'),search=$('search'),num=$('number'),list=$('list');
const byID=new Map(data.map(g=>[g.n,g])),mask=new Image(),reduced=matchMedia('(prefers-reduced-motion: reduce)');
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[\s.,・:()_‐‑–—＝=&\-]/gu,'').replace(/[ぁ-ゖ]/gu,k=>String.fromCharCode(k.charCodeAt(0)+96));
const parse=s=>{const v=norm(s).match(/^(?:no|#|g|第)?0*(\d+)(?:番目|番)?$/);return v?Number(v[1]):null};
const applyTile=(el,d)=>{el.style.backgroundPosition=(d.tile%10*100/9)+"% "+(Math.floor(d.tile/10)*100/12)+"%"}
let active=null,labels=false,found=data,pixels,glow,view={z:1,u:.5,v:.5},lastPosition=null,frameHandle=0,delay=0,reading=false;
const message='1〜131を入力。No.100は記念イラストです。';
function notice(s=message,error=false){$('notice').textContent=s;$('notice').classList.toggle('error',error);num.setAttribute('aria-invalid',String(error))}
function getCanvas(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
function makeGlow(d){
 if(!pixels||!d){glow=null;return}
 const w=d.x1-d.x0+1,h=d.y1-d.y0+1
 const shape=getCanvas(w,h),ctx=shape.getContext('2d'),alpha=ctx.createImageData(w,h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(pixels[(d.y0+y)*W+d.x0+x]===d.n){
  let j=4*(x+y*w);alpha.data[j]=255;alpha.data[j+1]=236;alpha.data[j+2]=161;alpha.data[j+3]=255
 }
 ctx.putImageData(alpha,0,0);glow=shape
}
mask.onload=()=>{
 const t=getCanvas(W,H).getContext('2d');t.drawImage(mask,0,0);
 const rgba=t.getImageData(0,0,W,H).data;pixels=new Uint8Array(W*H);
 for(let j=0;j<pixels.length;j++)pixels[j]=rgba[4*j];
 makeGlow(active);draw()
};
const maskSrc='silhouettes.png?v=2';
function setLabels(on){
 labels=on;frame.classList.toggle('annotated',on)
 $('intro').textContent=on?'番号から選ぶ':'気になる一丁を探す'
 $('guide').textContent=on?'番号をタップして選択。小さいときは拡大できます。':'絵の中の銃をタップするか、番号を入力してください。'
 $('all').setAttribute('aria-pressed',String(on));
 $('allText').textContent=on?'番号を隠す':'番号を表示';syncLink();draw()
}
function bounds(d,z){
 const l=(d.x0/W-view.u)*z+.5,t=(d.y0/H-view.v)*z+.5;
 return [l*frame.clientWidth,t*frame.clientHeight,(d.x1-d.x0+1)*frame.clientWidth*z/W,(d.y1-d.y0+1)*frame.clientHeight*z/H]
}
function draw(){
 const w=frame.clientWidth,h=frame.clientHeight,z=view.z,dpr=Math.min(devicePixelRatio||1,2)
 if(!w||!h)return
 const sw=Math.round(w*dpr),sh=Math.round(h*dpr)
 if(ink.width!==sw||ink.height!==sh){ink.width=sw;ink.height=sh}
 const scale=w*z/W,ox=w*(.5-view.u*z),oy=h*(.5-view.v*z);
 art.style.transform='translate('+ox+'px,'+oy+'px) scale('+z+')'
 paint.setTransform(sw/w,0,0,sh/h,0,0);paint.clearRect(0,0,w,h)
 if(reading)return
 if(active){
  const [x,y,a,b]=bounds(active,z),m=paint;
  m.save();m.fillStyle='rgba(6,9,13,.46)';m.fillRect(0,0,w,h);
  if(glow){
   m.save();m.shadowColor='#ffd664';m.shadowBlur=9*dpr;m.drawImage(glow,x,y,a,b);m.restore();
   m.globalCompositeOperation='destination-out';m.drawImage(glow,x,y,a,b);m.globalCompositeOperation='source-over'
  }
  const padX=Math.max(6,(33-a)*.5),padY=Math.max(6,(28-b)*.5);
  const left=Math.max(3,x-padX),top=Math.max(3,y-padY),right=Math.min(w-3,x+a+padX),bottom=Math.min(h-3,y+b+padY)
  if(right>left+3&&bottom>top+3){
   const s=Math.min(19,(right-left)*.28,(bottom-top)*.28)
   m.beginPath()
   for(const [u,v,i,j] of [[left,top,1,1],[right,top,-1,1],[right,bottom,-1,-1],[left,bottom,1,-1]]){
    m.moveTo(u+i*s,v);m.lineTo(u,v);m.lineTo(u,v+j*s)
   }
   m.lineJoin='round';m.lineWidth=4.5;m.strokeStyle='#281109da';m.stroke();m.lineWidth=2.5;m.strokeStyle='#ffefb5';m.stroke()
   if(!labels){
    const mx=cr((left+right)/2,35,w-35),my=top>31?top-16:bottom<h-30?bottom+16:Math.max(14,top+14)
    m.fillStyle='#a52d1b';m.strokeStyle='#ffdca0';m.lineWidth=1;m.fillRect(mx-31,my-11,62,22);m.strokeRect(mx-31,my-11,62,22)
    m.fillStyle='#fff6df';m.font='bold 13px Georgia,serif';m.textAlign='center';m.textBaseline='middle';m.fillText('No.'+pad(active.n),mx,my+.7)
   }
  }
  m.restore()
 }
 if(labels){
  paint.save()
  const fs=cr(scale*18.5,6.5,16);paint.font='bold '+fs+'px Arial,sans-serif';paint.textAlign='center';paint.textBaseline='middle'
  for(const g of data){
   const x=g.lx*scale+ox,y=g.ly*scale+oy;if(x<-22||x>w+22||y<-19||y>h+19)continue
   const tx=g.tx*scale+ox,ty=g.ty*scale+oy
   paint.strokeStyle='#fff1c4';paint.lineWidth=1.2;paint.beginPath();paint.moveTo(tx,ty);paint.lineTo(x,y);paint.stroke()
   paint.fillStyle=active===g?'#ab261a':'#100f0d';paint.fillRect(x-fs,y-.61*fs,2*fs,1.22*fs)
   paint.strokeStyle=active===g?'#ffecac':'#e9c77d';paint.lineWidth=.7;paint.strokeRect(x-fs,y-.61*fs,2*fs,1.22*fs)
   paint.fillStyle='#fff9ed';paint.fillText(pad(g.n),x,y+.4,1.79*fs)
  }
  paint.restore()
 }
 $('locate').hidden=z<1.08||!art.naturalWidth
 if(!$('locate').hidden){
  const m=$('tiny').getContext('2d'),x=active?active.x/W:.5,y=active?active.y/H:.5
  $('locate').classList.toggle('west',!!active&&x>view.u&&y>view.v)
  m.drawImage(art,0,0,480,270)
  const l=480*(view.u-.5/z),t=270*(view.v-.5/z)
  m.beginPath();m.rect(0,0,480,270);m.rect(l,t,480/z,270/z);m.fillStyle='#05070976';m.fill('evenodd')
  m.lineWidth=5;m.strokeStyle='#ffedbd';m.strokeRect(l,t,480/z,270/z)
  if(active){m.beginPath();m.arc(480*x,270*y,12,0,2*Math.PI);m.fillStyle='#d8391c';m.fill();m.strokeStyle='#fffbea';m.lineWidth=6;m.stroke()}
 }
 frame.classList.toggle('large',z>1.005)
 $('zoomIn').disabled=z>=11.999;$('zoomOut').disabled=z<=1.001;$('home').textContent=z>1.001?Math.round(z*100)+'%':'全体'
}

function restrict(z,u,v){z=cr(z,1,12);const p=.5/z;return {z,u:cr(u,p,1-p),v:cr(v,p,1-p)}}
function setView(z=1,u=.5,v=.5,animate=true){
 cancelAnimationFrame(frameHandle);$('hint').hidden=true;if(z>1.05)loadDetail()
 const target=restrict(z,u,v),from=view;
 if(!animate||reduced.matches||reading){view=target;draw();return}
 const start=performance.now()
 function update(t){
   const a=Math.min(1,Math.max(0,(t-start)/400)),q=a*a*(3-2*a)
   const k=from.z*(1-q)+target.z*q
   view=restrict(k,(from.u*from.z*(1-q)+target.u*target.z*q)/k,(from.v*from.z*(1-q)+target.v*target.z*q)/k)
   draw()
   if(a<1)frameHandle=requestAnimationFrame(update)
 }
 frameHandle=requestAnimationFrame(update)
}
function zoomTo(d,animate=true){
 const area=Math.max((d.x1-d.x0+1)/W,(d.y1-d.y0+1)/H)
 const z=cr((frame.clientWidth<600?.43:.35)/area,1.42,frame.clientWidth<600?11:7)
 setView(z,(d.x0+d.x1+1)/2/W,(d.y0+d.y1+1)/2/H,animate)
}
function resetSelection(){
 if(active)$('line'+active.n).setAttribute('aria-pressed','false')
 active=null;glow=null;$('selected').hidden=true;$('summary').hidden=false;$('title').textContent='';$('current').textContent=''
 syncLink()
}
function clearAll(){
 clearTimeout(delay);resetSelection();search.value='';num.value='';filterList();notice();setLabels(false);list.scrollTop=0;setView()
}
function show(d,source){
 if(!d)return
 clearTimeout(delay);notice()
 if(active)$('line'+active.n).setAttribute('aria-pressed','false')
 if(!found.includes(d)){search.value='';filterList()}
 active=d;makeGlow(d);
 if(source!=='live')num.value=pad(d.n)
 $('current').textContent='No.'+pad(d.n);$('title').textContent=d.title;applyTile($('sample'),d)
 $('summary').hidden=true;$('selected').hidden=false
 const el=$('line'+d.n);el.setAttribute('aria-pressed','true')
 const row=el.getBoundingClientRect(),container=list.getBoundingClientRect()
 if(row.bottom>container.bottom||row.top<container.top)list.scrollTop+=row.top-container.top-list.clientHeight/2+row.height/2
 if(labels)setLabels(false)
 syncLink()
 zoomTo(d)
 if(source!=='live'&&source!=='query'&&window.innerWidth<=970&&frame.getBoundingClientRect().top<0)document.querySelector('header').scrollIntoView({block:'start',behavior:'instant'})
}
function jump(live){
 clearTimeout(delay);
 if(!num.value.trim()){if(live){resetSelection();notice();setView()}else num.focus();return}
 const n=parse(num.value),d=byID.get(n)
 if(!d){
  resetSelection();setView();
  if(n===100)notice('No.100は100回記念のイラストで、銃はありません。',true)
  else if(live&&/^0{1,2}$/.test(norm(num.value)))notice();
  else notice('1〜131の番号を入力してください。',true)
  return
 }
 search.value='';filterList();show(d,live?'live':'input')
}
function schedule(){
 clearTimeout(delay);notice()
 const s=norm(num.value);
 if(!s||/\d{3}/.test(s)){jump(true);return}
 delay=setTimeout(()=>jump(true),305)
}
num.oninput=e=>{if(!e.isComposing)schedule()};num.oncompositionend=schedule
num.onfocus=()=>num.select();num.onclick=()=>{if(num.value.length>1&&num.selectionStart===num.selectionEnd)num.select()}
$('lookup').onsubmit=e=>{e.preventDefault();jump(false);num.blur()}
function filterList(){
 const s=norm(search.value),n=parse(search.value)
 found=data.filter(d=>!s||n===d.n||norm(d.title).includes(s)||pad(d.n)===s);
 for(const d of data)$('line'+d.n).hidden=!found.includes(d)
 $('count').textContent=s?found.length+' / 130 種':'全 130 種'
 $('empty').hidden=found.length>0
 $('empty').textContent=n===100?'No.100は記念イラストです。':'一致する銃名がありません。'
 list.scrollTop=0
}
function populate(){
 for(const d of data){
  const el=document.createElement('button');el.type='button';el.id='line'+d.n;el.setAttribute('aria-pressed','false')
  const k=document.createElement('b'),label=document.createElement('span'),pic=document.createElement('i')
  k.textContent=pad(d.n);label.textContent=d.title;pic.className='relic';pic.setAttribute('aria-hidden','true');applyTile(pic,d)
  el.append(k,label,pic);el.onclick=()=>{search.blur();show(d,'list')};list.append(el)
 }
 const p=document.createElement('p');p.id='empty';list.append(p);filterList()
}
search.oninput=e=>{clearTimeout(delay);filterList();if(!e.isComposing&&found.length===1&&norm(search.value))show(found[0],'query')}
search.onkeydown=e=>{
 if(e.key==='Enter'&&!e.isComposing&&found.length){e.preventDefault();search.blur();show(found.find(g=>norm(g.title)===norm(search.value)||g.n===parse(search.value))||found[0],'list')}
 if(e.key==='Escape'){search.value='';filterList()}
}
function step(delta){
 const seq=found.length>1?found:data,t=seq.indexOf(active)
 show(seq[t<0?(delta===1?0:seq.length-1):(t+seq.length+delta)%seq.length],'step')
}
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
$('dice').onclick=()=>{const bag=data.filter(d=>d!==active);show(bag[Math.floor(Math.random()*bag.length)],'dice')}
$('reset').onclick=$('resetMobile').onclick=clearAll
$('all').onclick=()=>{const on=!labels;if(on){resetSelection();search.value='';filterList();num.value='';clearTimeout(delay);notice();setView()}setLabels(on)}
$('home').onclick=()=>setView()
$('locate').onclick=e=>{e.stopPropagation();setView()}
function zoomBy(f,atX=.5,atY=.5,ani=true){
 const z=cr(view.z*f,1,12)
 const u=view.u+(atX-.5)*(1/view.z-1/z),v=view.v+(atY-.5)*(1/view.z-1/z)
 if(ani&&active&&atX===.5&&atY===.5){setView(z,active.x/W,active.y/H);return}
 setView(z,u,v,ani)
}
$('zoomIn').onclick=()=>zoomBy(1.5);$('zoomOut').onclick=()=>zoomBy(1/1.5)
function hit(x,y){
 const k=frame.clientWidth*view.z/W
 if(labels){
  const f=cr(k*18.5,6.5,16)
  let tag=null,dist=Infinity
  for(const g of data){
   const dx=Math.abs(g.lx-x)*k,dy=Math.abs(g.ly-y)*k
   if(dx<f+2&&dy<f*.63+2&&dx+dy<dist){dist=dx+dy;tag=g}
  }
  if(tag)return tag
 }
 const ix=Math.floor(x),iy=Math.floor(y)
 if(pixels&&ix>=0&&ix<W&&iy>=0&&iy<H){
  const exact=byID.get(pixels[ix+iy*W]);if(exact)return exact
  const r=Math.min(42,Math.max(3,Math.ceil(10/k)))
  let nearest=0,distance=r*r+1
  for(let j=Math.max(0,iy-r);j<=Math.min(H-1,iy+r);j++)for(let i=Math.max(0,ix-r);i<=Math.min(W-1,ix+r);i++){
   let n=pixels[i+W*j];if(!n)continue
   let d=(i-ix)**2+(j-iy)**2;if(d<distance){nearest=n;distance=d}
  }
  if(nearest)return byID.get(nearest)
 }
 return data.find(d=>Math.abs(d.x-x)<5&&Math.abs(d.y-y)<5)
}
let drag=null,moved=false,pointers=new Map(),pinch=null;
function coords(x,y){const r=frame.getBoundingClientRect();return [(x-r.left)/r.width,(y-r.top)/r.height]}
frame.onpointerdown=e=>{
 $('hint').hidden=true;if(reading||e.button!==0||$('locate').contains(e.target))return
 pointers.set(e.pointerId,[e.clientX,e.clientY]);frame.setPointerCapture(e.pointerId)
 if(pointers.size===1){moved=false;drag={x:e.clientX,y:e.clientY,base:view};pinch=null}
 else if(pointers.size===2){
  const [a,b]=Array.from(pointers.values()),[x,y]=coords((a[0]+b[0])/2,(a[1]+b[1])/2)
  pinch={base:view,dist:Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1])),x,y};moved=true;drag=null
 }
}
frame.onpointermove=e=>{
 if(!pointers.has(e.pointerId)){if(e.pointerType==='mouse')hoverHint(e);return}
 pointers.set(e.pointerId,[e.clientX,e.clientY])
 if(pinch&&pointers.size===2){
  const [a,b]=Array.from(pointers.values()),[x,y]=coords((a[0]+b[0])/2,(a[1]+b[1])/2)
  const z=cr(pinch.base.z*Math.hypot(a[0]-b[0],a[1]-b[1])/pinch.dist,1,12),v=pinch.base
  setView(z,v.u+(pinch.x-.5)/v.z-(x-.5)/z,v.v+(pinch.y-.5)/v.z-(y-.5)/z,false)
 }else if(drag){
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y,base=drag.base
  if(Math.hypot(dx,dy)>5)moved=true
  if(!moved||base.z<=1)return
  frame.classList.add('moving')
  setView(base.z,base.u-dx/(frame.clientWidth*base.z),base.v-dy/(frame.clientHeight*base.z),false)
 }
}
frame.onpointerup=frame.onpointercancel=frame.onlostpointercapture=e=>{
 pointers.delete(e.pointerId);if(pointers.size<2)pinch=null;if(!pointers.size){drag=null;frame.classList.remove('moving')}
}
frame.onclick=e=>{
 if($('locate').contains(e.target))return
 if(reading){pure(false);return}
 if(moved)return
 const [u,v]=coords(e.clientX,e.clientY)
 const d=hit(W*(view.u+(u-.5)/view.z),H*(view.v+(v-.5)/view.z))
 if(d)show(d,'art')
 else if(active&&view.z<1.01)clearAll()
 else if(view.z>1.01)setView()
}
frame.addEventListener('wheel',e=>{
 if(reading||e.ctrlKey||e.metaKey)return
 if(window.innerWidth<=970&&view.z<=1)return
 e.preventDefault()
 const [x,y]=coords(e.clientX,e.clientY)
 zoomBy(Math.exp(-cr(e.deltaY*.002,-.38,.38)),x,y,false)
},{passive:false})
let timer=0
function wake(){
 if(!reading)return
 $('exit').classList.remove('fade');clearTimeout(timer);timer=setTimeout(()=>$('exit').classList.add('fade'),2300)
}
function pure(on){
 reading=on;$('hint').hidden=true;if(on)loadDetail();document.body.classList.toggle('pure',on);$('exit').hidden=!on
 if(on){lastPosition=view;setView(1,.5,.5,false);wake();$('exit').focus({preventScroll:true})}
 else{setView(lastPosition.z,lastPosition.u,lastPosition.v,false);$('view').focus({preventScroll:true})}
}
$('view').onclick=()=>pure(true);$('exit').onclick=()=>pure(false)
document.addEventListener('pointermove',wake)
document.addEventListener('keydown',e=>{
 if(reading){if(e.key==='Escape')pure(false);return}
 if($('sheet').open||$('postDialog').open||e.target?.closest?.('#credits')||e.target===num||e.target===search||e.ctrlKey||e.metaKey||e.altKey)return
 if(e.key==='Escape')clearAll()
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}
 if(e.key==='+'||e.key==='=')zoomBy(1.5)
 if(e.key==='-')zoomBy(1/1.5)
})
window.addEventListener('resize',()=>{$('hint').hidden=true;draw()})
art.onload=draw;populate();notice();mask.src=maskSrc;draw()


// Keep the first view light. Only the detail and artwork views need the full painting.
let detailImage=null,toastID=0
function loadDetail(){
 if(detailImage)return
 const img=detailImage=new Image()
 img.decoding='async'
 img.onload=async()=>{
  try{await img.decode()}catch{}
  art.srcset=img.src+' 1x'
  art.src=img.src
  art.removeAttribute('sizes')
  draw()
 }
 img.onerror=()=>{detailImage=null}
 img.src='suikyo-3200.webp'
}
function hoverHint(e){
 const h=$('hint')
 if(reading||drag||pinch||$('locate').contains(e.target)||!pixels){h.hidden=true;return}
 const [u,v]=coords(e.clientX,e.clientY)
 const d=hit(W*(view.u+(u-.5)/view.z),H*(view.v+(v-.5)/view.z))
 if(!d||active===d){h.hidden=true;return}
 h.hidden=false
 h.textContent='No.'+pad(d.n)+'　'+d.title
 h.style.left=cr(u*frame.clientWidth-h.offsetWidth*.5,6,frame.clientWidth-h.offsetWidth-6)+'px'
 const y=v*frame.clientHeight
 h.style.top=(y<h.offsetHeight+18?y+14:y-h.offsetHeight-14)+'px'
}
frame.addEventListener('pointerleave',()=>$('hint').hidden=true)
function toast(msg){
 const t=$('toast')
 t.textContent=msg;t.hidden=false
 clearTimeout(toastID);toastID=setTimeout(()=>t.hidden=true,2800)
}
// Each selection has its own static Open Graph & X metadata, even without JS.
const exhibit=new URL('./',location.href)
function shareLink(){
 const u=new URL(active?pad(active.n)+'.html':'./',exhibit)
 if(!active&&labels)u.searchParams.set('view','index')
 return u.href
}
function syncLink(){
 document.title=(active?'No.'+pad(active.n)+' '+active.title+'｜':'')+'水鏡 ― 百三十の銃｜るーちゃんが撃ってみた'
 const url=shareLink()
 if(url!==location.href&&/^https?:$/.test(exhibit.protocol)){
  try{window.history.replaceState(null,'',url)}catch{}
 }
}
$('copy').onclick=async()=>{
 const link=shareLink(),name=active?'No.'+pad(active.n):labels?'番号入りの絵':'展示ページ'
 try{
  await navigator.clipboard.writeText(link)
  toast(name+'のリンクをコピーしました')
 }catch{
  const input=$('address')
  input.value=link;$('sheet').showModal();input.focus();input.select()
 }
}
$('address').onclick=()=>$('address').select()
$('closeSheet').onclick=()=>$('sheet').close()
const post=$('postDialog'),preview=$('cardPreview'),statusLine=$('postStatus')
const statusText=msg=>{statusLine.textContent=msg}
$('closePost').onclick=()=>post.close()
preview.onerror=()=>statusText('画像を読み込めませんでした。通信環境を確認してから、もう一度お試しください。')
// Prepare a file only for this dialog. Native sharing needs a user gesture.
let postSession=0
async function prepareFile(session,src,filename,text,url){
 const button=$('fileShare')
 if(!navigator.canShare||!navigator.share||typeof File==='undefined')return
 try{
  const res=await fetch(src)
  if(!res.ok||session!==postSession||!post.open)return
  const photo=new File([await res.blob()],filename,{type:'image/jpeg'})
  const payload={files:[photo],text:text+'\n'+url}
  if(session!==postSession||!post.open||!navigator.canShare(payload))return
  button.onclick=async()=>{
   try{await navigator.share(payload)}
   catch(e){if(e.name!=='AbortError'&&session===postSession)statusText('この端末では共有できませんでした。「画像を保存」をお試しください。')}
  }
  button.hidden=false
  $('copyCard').hidden=true
 }catch{}
}
function previewPng(){
 const canvas=getCanvas(1200,600)
 canvas.getContext('2d').drawImage(preview,0,0)
 return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(),'image/png'))
}
$('shareX').onclick=()=>{
 if(!active||post.open)return
 clearTimeout(delay)
 const session=++postSession,key=pad(active.n),name='No.'+key+'「'+active.title+'」'
 const text='私が選んだのは、'+name+'！\n#るーちゃんが撃ってみた #水鏡'
 const url=shareLink(),src=new URL('cards/'+key+'.jpg',exhibit).href
 const filename='Ruu_Suikyo_No.'+key+'.jpg'
 const intent=new URL('https://x.com/intent/tweet')
 intent.searchParams.set('text',text+'\n')
 intent.searchParams.set('url',url)
 $('intent').href=intent.href
 $('postText').textContent=text
 $('postUrl').textContent=url
 $('copyPost').setAttribute('aria-label',name+'のリンクをコピー')
 $('copyPost').onclick=async()=>{
  try{await navigator.clipboard.writeText(url);if(session===postSession)statusText('この一丁のリンクをコピーしました。')}
  catch{$('address').value=url;$('sheet').showModal();$('address').focus();$('address').select()}
 }
 $('saveCard').href=src;$('saveCard').download=filename
 $('fileShare').hidden=true;$('fileShare').onclick=null
 $('copyCard').hidden=!(navigator.clipboard?.write&&typeof ClipboardItem!=='undefined')
 $('copyCard').disabled=true
 $('copyCard').onclick=async()=>{
  try{
   await navigator.clipboard.write([new ClipboardItem({'image/png':previewPng()})])
   if(session===postSession)statusText('画像をコピーしました。Xの投稿画面に貼り付けてください。')
  }catch{if(session===postSession)statusText('画像をコピーできませんでした。「画像を保存」をお試しください。')}
 }
 statusText('')
 preview.alt=name+'の図案と白組のルー'
 preview.onload=()=>{$('copyCard').disabled=false}
 preview.src=src
 post.showModal()
 prepareFile(session,src,filename,text,url)
}
const parameters=new URLSearchParams(location.search)
const linkedNo=parse(location.pathname.match(/\/(\d{3})\.html$/)?.[1]||parameters.get('no')||'')
if(byID.has(linkedNo))show(byID.get(linkedNo),'url')
else if(linkedNo===100){num.value='100';jump(false)}
else if(parameters.get('view')==='index')setLabels(true)
if(!linkedNo&&frame.clientWidth*devicePixelRatio>2050&&!(navigator.connection&&navigator.connection.saveData)){
 window.addEventListener('load',()=>setTimeout(loadDetail,500),{once:true})
}
