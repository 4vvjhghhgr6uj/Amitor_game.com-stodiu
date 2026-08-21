(() => {
'use strict';
const c=document.getElementById('game'), ctx=c.getContext('2d');
let W=innerWidth,H=innerHeight,DPR=Math.min(devicePixelRatio||1,2);
function resize(){W=innerWidth;H=innerHeight;DPR=Math.min(devicePixelRatio||1,2);c.width=W*DPR;c.height=H*DPR;c.style.width=W+'px';c.style.height=H+'px';ctx.setTransform(DPR,0,0,DPR,0,0)}
addEventListener('resize',resize);resize();

const keys={}; let driving=false, jump=0, yaw=0;
addEventListener('keydown',e=>{const k=e.key.toLowerCase();keys[k]=true;if(k==='e')toggleCar();if(k===' ')jump=1});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
document.querySelectorAll('.t').forEach(b=>{
  const k=b.dataset.k;
  const down=e=>{e.preventDefault();keys[k]=true;if(k==='e')toggleCar()};
  const up=e=>{e.preventDefault();keys[k]=false};
  b.addEventListener('pointerdown',down);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('pointerleave',up);
});

const player={x:0,z:4,a:0};
const car={x:0,z:10,a:0,v:0};
const buildings=[];
for(let i=0;i<80;i++){
  const side=Math.random()<.5?-1:1;
  const x=side*(25+Math.random()*240);
  const z=(Math.random()-.5)*500;
  buildings.push({x,z,w:7+Math.random()*15,d:7+Math.random()*15,h:10+Math.random()*42});
}
const trees=[];
for(let i=0;i<90;i++){
  const x=(Math.random()-.5)*600,z=(Math.random()-.5)*600;
  if(Math.abs(x)<18||Math.abs(z)<18) continue;
  trees.push({x,z,s:1+Math.random()*1.5});
}
const traffic=[];
for(let i=0;i<12;i++) traffic.push({x:-70+i*12,z:(Math.random()-.5)*500,a:Math.PI/2,v:5+Math.random()*8});

function dist(a,b){return Math.hypot(a.x-b.x,a.z-b.z)}
function toggleCar(){
  if(!driving && dist(player,car)<7){
    driving=true; document.getElementById('status').textContent='داخل ماشین';
  } else if(driving){
    driving=false; player.x=car.x+4;player.z=car.z;player.a=car.a;
    document.getElementById('status').textContent='پیاده';
  }
}
function worldToCam(wx,wz,cam){
  const dx=wx-cam.x,dz=wz-cam.z;
  const cs=Math.cos(-cam.a),sn=Math.sin(-cam.a);
  return {x:dx*cs-dz*sn,z:dx*sn+dz*cs};
}
function project(p,cam){
  const q=worldToCam(p.x,p.z,cam);
  const f=520;
  if(q.z<=1)return null;
  return {x:W/2+q.x*f/q.z,y:H*.56-(p.y||0)*f/q.z,scale:f/q.z,z:q.z};
}
function poly(points,fill){ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);for(let i=1;i<points.length;i++)ctx.lineTo(points[i].x,points[i].y);ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
function drawBuilding(b,cam){
  const p=project({x:b.x,z:b.z,y:0},cam), t=project({x:b.x,z:b.z,y:b.h},cam);
  if(!p||!t)return;
  const sw=Math.max(2,b.w*p.scale/b.w*0.55), sh=p.y-t.y;
  const left=p.x-sw,right=p.x+sw;
  ctx.fillStyle='#777';
  ctx.fillRect(left,t.y,sw*2,sh);
  ctx.fillStyle='#555';
  ctx.fillRect(left,t.y,5,sh);
  ctx.fillStyle='#8e8e8e';
  ctx.fillRect(right-5,t.y,5,sh);
  for(let yy=t.y+12;yy<p.y-6;yy+=18){
    ctx.fillStyle='#b9d6e6';
    for(let xx=left+8;xx<right-5;xx+=18)ctx.fillRect(xx,yy,7,8);
  }
}
function drawTree(t,cam){
  const p=project({x:t.x,z:t.z,y:0},cam);const q=project({x:t.x,z:t.z,y:8*t.s},cam);
  if(!p||!q)return;
  const r=Math.max(3,28*p.scale/520*t.s);
  ctx.fillStyle='#5b3b22';ctx.fillRect(p.x-3,p.y-r*.2,6,r*1.3);
  ctx.fillStyle='#2e6b3b';ctx.beginPath();ctx.arc(q.x,q.y,r,0,Math.PI*2);ctx.fill();
}
function drawCar(obj,cam,scale=1){
  const p=project({x:obj.x,z:obj.z,y:0},cam);if(!p)return;
  const s=Math.max(6,p.scale*.075)*scale;
  ctx.save();ctx.translate(p.x,p.y-s*.25);ctx.rotate(-obj.a+cam.a);
  ctx.fillStyle='#1467d8';ctx.fillRect(-s*1.1,-s*.55,s*2.2,s*1.1);
  ctx.fillStyle='#17212d';ctx.fillRect(-s*.65,-s*.9,s*1.3,s*.45);
  ctx.fillStyle='#111';
  ctx.fillRect(-s*1.15,-s*.75,s*.25,s*.38);ctx.fillRect(s*.9,-s*.75,s*.25,s*.38);
  ctx.fillRect(-s*1.15,s*.38,s*.25,s*.38);ctx.fillRect(s*.9,s*.38,s*.25,s*.38);
  ctx.restore();
}
function drawPlayer(cam){
  const p=project({x:player.x,z:player.z,y:0},cam);if(!p)return;
  const s=Math.max(6,p.scale*.055);
  ctx.fillStyle='#26395e';ctx.fillRect(p.x-s*.55,p.y-s*2,s*1.1,s*1.5);
  ctx.fillStyle='#d7a276';ctx.beginPath();ctx.arc(p.x,p.y-s*2.35,s*.42,0,Math.PI*2);ctx.fill();
}
function update(dt){
  if(driving){
    car.v+=(keys.w?22:0)*dt;
    car.v-=(keys.s?16:0)*dt;
    car.v*=Math.pow(.86,dt*10);
    car.v=Math.max(-15,Math.min(45,car.v));
    if(keys.a)car.a+=2.0*dt*(.3+Math.abs(car.v)/20);
    if(keys.d)car.a-=2.0*dt*(.3+Math.abs(car.v)/20);
    car.x+=Math.sin(car.a)*car.v*dt;
    car.z+=Math.cos(car.a)*car.v*dt;
  }else{
    const sp=keys.shift?8:4.5;
    let dx=(keys.d?1:0)-(keys.a?1:0),dz=(keys.s?1:0)-(keys.w?1:0);
    if(dx||dz){const l=Math.hypot(dx,dz);dx/=l;dz/=l;player.x+=dx*sp*dt;player.z+=dz*sp*dt;player.a=Math.atan2(dx,dz)}
    if(jump>0){jump+=dt*3;if(jump>Math.PI)jump=0}
  }
  traffic.forEach(t=>{t.z+=t.v*dt;if(t.z>280)t.z=-280});
}
function render(){
  const cam=driving?{x:car.x,z:car.z-0.5,a:car.a}:{x:player.x,z:player.z,a:player.a};
  const sky=ctx.createLinearGradient(0,0,0,H*.62);sky.addColorStop(0,'#77b9ee');sky.addColorStop(1,'#d9edff');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
  ctx.fillStyle='#486b3e';ctx.fillRect(0,H*.55,W,H*.45);
  // roads
  const roadW=26;
  const p1=project({x:0,z:-800,y:0},cam),p2=project({x:0,z:800,y:0},cam);
  if(p1&&p2){ctx.fillStyle='#30343a';ctx.beginPath();ctx.moveTo(W/2-roadW*5,H*.56);ctx.lineTo(W/2+roadW*5,H*.56);ctx.lineTo(W*.72,H);ctx.lineTo(W*.28,H);ctx.closePath();ctx.fill()}
  const objs=[];
  buildings.forEach(b=>{const q=worldToCam(b.x,b.z,cam);if(q.z>2)objs.push({z:q.z,type:'b',o:b})});
  trees.forEach(t=>{const q=worldToCam(t.x,t.z,cam);if(q.z>2)objs.push({z:q.z,type:'t',o:t})});
  traffic.forEach(t=>{const q=worldToCam(t.x,t.z,cam);if(q.z>2)objs.push({z:q.z,type:'c',o:t})});
  if(!driving){const q=worldToCam(car.x,car.z,cam);if(q.z>2)objs.push({z:q.z,type:'car',o:car})}
  objs.sort((a,b)=>b.z-a.z);
  objs.forEach(x=>x.type==='b'?drawBuilding(x.o,cam):x.type==='t'?drawTree(x.o,cam):drawCar(x.o,cam,x.type==='c'?.75:1));
  if(!driving)drawPlayer(cam);
  if(driving){
    ctx.fillStyle='rgba(0,0,0,.3)';ctx.fillRect(W/2-75, H-48,150,30);
    ctx.fillStyle='#fff';ctx.font='13px Arial';ctx.textAlign='center';ctx.fillText(Math.round(Math.abs(car.v)*3.6)+' km/h',W/2,H-28);
  }
}
let last=performance.now();
function loop(now){const dt=Math.min(.05,(now-last)/1000);last=now;update(dt);render();requestAnimationFrame(loop)}
requestAnimationFrame(loop);
})();