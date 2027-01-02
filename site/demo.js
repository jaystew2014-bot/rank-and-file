/* Marketing player: only precomputed demo trajectories and drawing functions.
   The Rank & File drill-solving engine is not shipped with this page. */
(() => {
'use strict';
const D=window.Drill,R=window.RF3D,SAMPLES=window.RANK_SAMPLE_DATA;
const $=s=>document.querySelector(s);
const stage=$('#stage'),chart=$('#chart'),slider=$('#position'),move=$('#move-select'),play=$('#play'),heroPlay=$('#hero-play'),status=$('#renderer-status'),views=[...document.querySelectorAll('[data-view]')],sizes=[...document.querySelectorAll('[data-size]')];
const cache=new Map();let sample=null,frames=null,poses=[],t=22.35,playing=false,dirty=true,first=true,ok=false,view='perspective',visible=true,loading=true,loaded=false,frameTime=0,startTime=0,startCount=0,loadId=0;
const compact=()=>matchMedia('(max-width:800px)').matches;
const ANG=x=>((x+180)%360+360)%360-180;
function setAt(c){let i=0;while(i<sample.sets.length-1&&c>=sample.starts[i+1])i++;return i;}
async function decode(s){
 if(cache.has(s.n))return cache.get(s.n);
 const raw=atob(s.frames),u=new Uint8Array(raw.length);for(let i=0;i<u.length;i++)u[i]=raw.charCodeAt(i);
 const b=s.compression==='gzip'?await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():u.buffer;
 if(b.byteLength!==(s.total*s.framesPerCount+1)*s.n*s.stride*2)throw new Error('Sample data length mismatch');
 const f=new Int16Array(b);cache.set(s.n,f);return f;
}
function poseAt(c,i,body=false){const a=Math.min(sample.total*sample.framesPerCount,c*sample.framesPerCount),f=Math.floor(a),u=a-f,j=(f*sample.n+i)*sample.stride,k=Math.min(f+1,sample.total*sample.framesPerCount)*sample.n*sample.stride+i*sample.stride;
 const lerp=o=>frames[j+o]+(frames[k+o]-frames[j+o])*u;
 if(!body)return [lerp(7)/100,lerp(8)/100];
 const p=poses[i];p.x=lerp(0)/100;p.y=lerp(1)/100;p.h=frames[j+2]/100+ANG((frames[k+2]-frames[j+2])/100)*u;p.v=frames[j+3]/1000;p.st=sample.states[frames[j+4]];p.par=frames[j+5];p.mt=!!frames[j+6];return p;
}
function bodyAt(c){for(let i=0;i<sample.n;i++)poseAt(c,i,true);return poses;}
function boxAt(c){let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;for(let i=0;i<sample.n;i++){const p=poseAt(c,i);x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1]);}return[x0,x1,y0,y1];}
function update(){if(!sample)return;const i=setAt(t),c=Math.min(sample.sets[i].counts,Math.floor(t-sample.starts[i])+1);move.value=i;slider.value=t;$('#move-name').textContent=sample.sets[i].name;$('#display-count').textContent=String(c).padStart(2,'0')+' / '+sample.sets[i].counts;$('#count-label').textContent='Count '+c+' of '+sample.sets[i].counts;$('#total-label').textContent=sample.total+' counts';}
function setPlay(value){
 if(loading||!sample)value=false;
 if(value&&t>=sample.total-.01)t=0;
 playing=value;startTime=performance.now();startCount=t;
 play.setAttribute('aria-label',value?'Pause drill':'Play drill');
 const path=value?'M5 4h4v12H5zM11 4h4v12h-4z':'M6 4l12 6-12 6z';
 play.querySelector('path').setAttribute('d',path);heroPlay.querySelector('path').setAttribute('d',path);heroPlay.querySelector('span').textContent=value?'Pause the demo':'Play the free demo';heroPlay.setAttribute('aria-pressed',String(value));dirty=true;
}
function chartDraw(w,h){
 const dp=Math.min(devicePixelRatio||1,2);if(chart.width!==Math.round(w*dp)||chart.height!==Math.round(h*dp)){chart.width=Math.round(w*dp);chart.height=Math.round(h*dp);}
 const g=chart.getContext('2d');g.setTransform(dp,0,0,dp,0,0);const wide=!compact(),b=boxAt(t),cx=(b[0]+b[1])/2,cy=(b[2]+b[3])/2,k=Math.min((wide?w*.6:w-30)/(b[1]-b[0]+25),(h-37)/(b[3]-b[2]+18),w/45),ox=w*(wide?.72:.5),oy=h*.5,X=x=>ox+(x-cx)*k,Y=y=>oy-(y-cy)*k;g.fillStyle='#1c392a';g.fillRect(0,0,w,h);
 for(let i=-12;i<12;i++){g.fillStyle=i%2?'#315d40':'#3a6847';g.fillRect(X(i*5),Y(D.W),5*k+.5,D.W*k);}
 g.strokeStyle='#e2f0deaa';g.lineWidth=1;g.beginPath();for(let i=-10;i<=10;i++){g.moveTo(X(i*5),Y(0));g.lineTo(X(i*5),Y(D.W));}g.stroke();D.paint(g,X,Y,k,{ink:'#f3f3e6bd'});const rad=Math.max(1.7,Math.min(5.5,k*.25));
 for(let i=0;i<sample.n;i++){const p=poseAt(t,i);g.beginPath();g.arc(X(p[0]),Y(p[1]),rad,0,Math.PI*2);g.fillStyle='#f1f3d9';g.fill();g.strokeStyle='#11251b';g.lineWidth=.6;g.stroke();}
}
function switchView(v){view=v==='perspective'&&ok?'perspective':'chart';stage.dataset.view=view;chart.hidden=view!=='chart';if(R.canvas())R.canvas().hidden=view!=='perspective';views.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));status.textContent=view==='perspective'?'Interactive 3D demo':ok?'Live drill chart':'Drill chart · 3D unavailable';first=true;dirty=true;}
let softV=null;function soft(){if(softV===null){softV=false;try{const c=R.canvas(),g=c&&(c.getContext('webgl2')||c.getContext('webgl')),e=g&&g.getExtension('WEBGL_debug_renderer_info');softV=!!e&&/swiftshader|llvmpipe|software|basic render/i.test(g.getParameter(e.UNMASKED_RENDERER_WEBGL))}catch(x){}}return softV}
function layout(){const w=stage.clientWidth;stage.style.setProperty('--field-h',Math.round(Math.max(245,Math.min(390,w*.67)))+'px');if(ok&&sample)R.setQuality(soft()||compact()||sample.n>150?'performance':'auto');dirty=true;first=true;}
function draw(){
 if(!sample||loading)return;const w=stage.clientWidth,h=compact()?parseFloat(stage.style.getPropertyValue('--field-h')):stage.clientHeight;if(w<10||h<10)return;
 if(view==='perspective'&&ok){try{
 const wide=!compact(),big=sample.n>150,renderScale=playing?(big?.67:wide?.85:.83):1;
 R.frame({t,t0:sample.starts[setAt(t)],box:boxAt(t),who:null,flip:false,playing,press:false,first,cine:{az:.33,el:wide?.38:.54,fit:wide?(big?1.18:1.06):(big?1.13:1.02),sx:wide?-.14:0,sy:wide?0:-.035},marchers:bodyAt(t)},Math.round(w*renderScale),Math.round(h*renderScale));
 first=false;
 }catch(err){console.error('3D demo did not render:',err);ok=false;views[0].disabled=true;switchView('chart');chartDraw(w,h);}}
 else chartDraw(w,h);update();
}
function enableControls(b){for(const el of [move,slider,play,heroPlay,...sizes])el.disabled=!b;for(const el of views)el.disabled=!b||(el.dataset.view==='perspective'&&!ok);}
function initRenderer(){
 try{ok=R.init(stage);if(ok){R.setUni({coat:'#e8e8db',pants:'#26322c',trim:'#263a2f',hat:'#26332b',plume:'#f3f0e4'});R.onChange=()=>{dirty=true};R.canvas().addEventListener('webglcontextlost',e=>{e.preventDefault();ok=false;views[0].disabled=true;switchView('chart');});}}
 catch(e){console.warn('WebGL unavailable:',e);ok=false;}
 loaded=true;
}
async function loadSample(n,initial=false){
 const target=SAMPLES.find(a=>a.n===n);if(!target)return;const previousView=view,previousMove=sample?setAt(t):1,previousOffset=sample?t-sample.starts[previousMove]:10.35;const run=++loadId;setPlay(false);loading=true;enableControls(false);status.textContent='Preparing '+n+' marchers';
 try{
 const decoded=await decode(target);if(run!==loadId)return;
 sample=target;frames=decoded;poses=sample.marchers.map(m=>({...m}));
 if(!loaded)initRenderer();loading=false;move.replaceChildren();sample.sets.forEach((s,i)=>{const o=document.createElement('option');o.value=i;o.textContent=s.name;move.append(o);});slider.max=sample.total;const newMove=Math.min(previousMove,sample.sets.length-1);t=sample.starts[newMove]+Math.min(previousOffset,sample.sets[newMove].counts-.01);
 sizes.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.size===n)));$('#formation-meta').textContent=n+' marchers · 6-to-5';
 switchView(ok?previousView:'chart');layout();enableControls(true);makeProof();draw();dirty=false;
 }catch(e){
 console.error('Unable to prepare demo:',e);loading=false;status.textContent='Interactive demo unavailable in this browser';stage.classList.add('poster-fallback');enableControls(false);$('#hero-play span').textContent='Demo unavailable';if(sample){enableControls(true);switchView(previousView);draw();status.textContent='Could not switch sample. Showing '+sample.n+' marchers';}
 }
}
function fillRows(el,rows){el.replaceChildren();for(const row of rows){const tr=document.createElement('tr');for(const val of row){const td=document.createElement('td');td.textContent=val;tr.append(td);}el.append(tr);}}
function makeProof(){
 fillRows($('#sample-coords'),sample.rows);fillRows($('#guide-coords'),sample.rows);
 $('.paper-chart figcaption').textContent='Moving diamonds · count 11 · '+sample.n+' marchers';
 const c=$('#staff-chart'),w=780,h=350;c.width=w;c.height=h;const g=c.getContext('2d'),k=Math.min((w-38)/120,(h-26)/D.W),X=x=>w/2+x*k,Y=y=>h/2+(D.W/2-y)*k;g.fillStyle='#f9faf5';g.fillRect(0,0,w,h);g.strokeStyle='#aab3a8';g.lineWidth=.8;g.beginPath();for(let i=-10;i<=10;i++){g.moveTo(X(i*5),Y(0));g.lineTo(X(i*5),Y(D.W));}g.stroke();D.paint(g,X,Y,k,{ink:'#536659',lw:1});for(let i=0;i<sample.n;i++){const p=poseAt(22,i);g.beginPath();g.arc(X(p[0]),Y(p[1]),sample.n>150?2.2:2.8,0,Math.PI*2);g.fillStyle=i===Math.floor(sample.n/2)?'#a45431':'#1b3728';g.fill();}
}
function chooseMove(i){if(!sample||loading)return;setPlay(false);t=sample.starts[Math.min(i,sample.sets.length-1)]+.25;first=true;dirty=true;update();}
play.addEventListener('click',()=>setPlay(!playing));heroPlay.addEventListener('click',()=>setPlay(!playing));
move.addEventListener('change',()=>chooseMove(+move.value));slider.addEventListener('input',()=>{setPlay(false);t=+slider.value;dirty=true;first=true;update();});
views.forEach(b=>b.addEventListener('click',()=>switchView(b.dataset.view)));sizes.forEach(b=>b.addEventListener('click',()=>{if(+b.dataset.size!==sample?.n)loadSample(+b.dataset.size)}));
document.querySelectorAll('.demo-jump').forEach(b=>b.addEventListener('click',()=>{window.scrollTo({top:0,behavior:'instant'});heroPlay.focus();}));
document.querySelectorAll('.guide-demo').forEach(b=>b.addEventListener('click',()=>{chooseMove(+b.dataset.demoMove);stage.scrollIntoView({behavior:'instant',block:'start'});play.focus();}));
new ResizeObserver(layout).observe(stage);new IntersectionObserver(e=>{visible=e[0].isIntersecting;if(!visible&&playing)setPlay(false);if(visible)dirty=true;},{threshold:0}).observe(stage);document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)setPlay(false);});
function tick(now){
 if(playing&&visible&&sample){t=Math.min(sample.total,startCount+(now-startTime)/1000*1.85);if(t>=sample.total)setPlay(false);dirty=true;}
 const interval=sample?.n>150?85:compact()?60:42;
 if(dirty&&visible&&!loading&&now-frameTime>interval){dirty=false;frameTime=now;draw();}
 requestAnimationFrame(tick);
}
requestAnimationFrame(tick);enableControls(false);layout();loadSample(96,true);
})();
