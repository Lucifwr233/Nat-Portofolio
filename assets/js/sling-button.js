// Vanilla adaptation of the supplied SlingButton, directed upward for Back to top.
document.addEventListener('DOMContentLoaded', () => {
 const root=document.querySelector('.sling-button');
 const pad=root.querySelector('.sling-button__pad');
 const move=root.querySelector('.sling-button__move');
 const icon=root.querySelector('.sling-button__icon');
 const band=root.querySelector('.sling-button__band');
 const hot=root.querySelector('.sling-button__band--hot');
 const arc=root.querySelector('.sling-button__arc');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let grip=null, x=0,y=0,vx=0,vy=0,frame=0,last=0,skipClick=false,flash;
 const dots=Array.from({length:14},()=> {
  const dot=document.createElement('span');
  dot.className='sling-button__dot'; dot.setAttribute('aria-hidden','true');
  root.append(dot); return dot;
 });
 function paint() {
  move.style.transform='translate('+x+'px,'+y+'px)';
  const d=Math.hypot(x,y), power=Math.min(1,Math.max(0,y/48));
  let path='';
  if(d>.5) {
   const a=Math.atan2(y,x), b=Math.acos(Math.min(1,8.5/d));
   path=[a+b,a-b].map(t=>'M'+35*Math.cos(t)+','+35*Math.sin(t)+'L'+(x+26.5*Math.cos(t))+','+(y+26.5*Math.sin(t))).join('');
  }
  band.setAttribute('d',path); hot.setAttribute('d',path);
  band.style.opacity=Math.min(1,d/6);
  hot.style.opacity=power;
  arc.style.opacity=power;
  arc.setAttribute('stroke-dasharray',power+' '+(1-power));
  arc.setAttribute('stroke-dashoffset',String(power/2));
  arc.setAttribute('transform','rotate(-90)');
  root.toggleAttribute('data-armed',!!grip && y>=48);
 }
 function recoil(now) {
  frame=0;
  const dt=Math.min(1/30,(now-last)/1000||1/60); last=now;
  for(let left=dt;left>0;) {
   const h=Math.min(left,1/120);
   vx+=(-340*x-26*vx)*h; vy+=(-340*y-26*vy)*h;
   x+=vx*h;y+=vy*h;left-=h;
  }
  paint();
  if(Math.abs(x)+Math.abs(y)+Math.abs(vx)+Math.abs(vy)>.1) frame=requestAnimationFrame(recoil);
  else { x=y=vx=vy=0;paint(); }
 }
 function settle() {
  if(reduced.matches) {x=y=vx=vy=0;paint();return;}
  last=performance.now();frame=requestAnimationFrame(recoil);
 }
 function send() {
  clearTimeout(flash); root.setAttribute('data-sent','');
  flash=setTimeout(()=>root.removeAttribute('data-sent'),250);
  if(!reduced.matches) {
   dots.forEach((dot,i)=>{
    const angle=-Math.PI/2+(Math.random()-.5)*Math.PI/3;
    const reach=60+Math.random()*70;
    dot.animate([{transform:'translate(0,0) scale(1)',opacity:1},
     {transform:'translate('+Math.cos(angle)*reach+'px,'+Math.sin(angle)*reach+'px) scale(.2)',opacity:0}],
     {duration:300+Math.random()*100,easing:'cubic-bezier(.23,1,.32,1)'});
   });
   icon.animate([{transform:'translateY(0)',opacity:1},{transform:'translateY(-26px)',opacity:0},
    {transform:'translateY(10px)',opacity:0},{transform:'translateY(0)',opacity:1}],{duration:420});
  }
  window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});
 }
 pad.addEventListener('dragstart',event=>event.preventDefault());
 pad.addEventListener('pointerdown',event=>{
  if(event.button!==0||grip)return;
  cancelAnimationFrame(frame);
  grip={id:event.pointerId,x:event.clientX,y:event.clientY,startX:x,startY:y,moved:false,slop:event.pointerType==='touch'?8:4};
  pad.setPointerCapture(event.pointerId);pad.setAttribute('data-held','');
 });
 pad.addEventListener('pointermove',event=>{
  if(!grip||event.pointerId!==grip.id)return;
  const dx=event.clientX-grip.x,dy=event.clientY-grip.y;
  if(Math.hypot(dx,dy)>grip.slop)grip.moved=true;
  if(!grip.moved)return;
  // Downward pull launches upward. Horizontal movement stays within the footer.
  const rawX=grip.startX+dx,rawY=grip.startY+dy;
  x=rawX*14/(14+Math.abs(rawX));
  y=160*rawY/(160+Math.abs(rawY));
  paint();
 });
 function release(event,cancelled=false) {
  if(!grip||event.pointerId!==grip.id)return;
  const previous=grip;grip=null;
  pad.removeAttribute('data-held');root.removeAttribute('data-armed');
  if(pad.hasPointerCapture(previous.id))pad.releasePointerCapture(previous.id);
  const fire=!cancelled&&(!previous.moved||y>=48);
  if(fire)send();
  vx=0;vy=fire?-Math.min(2600,Math.abs(y)*25):0;
  settle();skipClick=true;setTimeout(()=>skipClick=false,0);
 }
 pad.addEventListener('pointerup',event=>release(event));
 ['pointercancel','lostpointercapture'].forEach(name=>pad.addEventListener(name,event=>release(event,true)));
 pad.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&grip) {event.preventDefault();release({pointerId:grip.id},true);}
  if(event.key===' ') {event.preventDefault();send();}
 });
 pad.addEventListener('click',event=>{
  event.preventDefault();
  if(!skipClick)send();
  skipClick=false;
 });
 paint();
});
