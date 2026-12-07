const $=s=>document.querySelector(s),show=e=>e.classList.remove('hidden'),hide=e=>e.classList.add('hidden');
const KEY='owl_demo_content_v2',PASS='CHANGE_ME_LOCAL_PREVIEW_PASSWORD';let data=JSON.parse(localStorage.getItem(KEY)||'{"memories":[],"letters":[],"diaries":[],"events":[],"songs":[]}');
const save=()=>localStorage.setItem(KEY,JSON.stringify(data));
let n=0;const timer=setInterval(()=>{n=Math.min(100,n+5);$('#progress').style.width=n+'%';$('#progressText').textContent=n+'%';if(n===100){clearInterval(timer);setTimeout(()=>{hide($('#loader'));show($('#app'));},120)}},90);
const ENTRY_SESSION='owl_demo_entry_unlocked',ADMIN_SESSION='owl_demo_admin_session';
function enterSite(){hide($('#gate'));hide($('#intro'));show($('#site'));render();counter();reveal()}
if(Number(localStorage.getItem(ENTRY_SESSION)||0)>Date.now()||Number(localStorage.getItem(ADMIN_SESSION)||0)>Date.now()){localStorage.setItem(ENTRY_SESSION,String(Math.max(Number(localStorage.getItem(ENTRY_SESSION)||0),Number(localStorage.getItem(ADMIN_SESSION)||0))));enterSite()}
$('#entryForm').addEventListener('submit',e=>{e.preventDefault();$('#entryError').textContent='';if($('#entryPassword').value!==PASS){$('#entryError').textContent='That password does not match. Try again.';return}localStorage.setItem(ENTRY_SESSION,String(Date.now()+8*60*60*1000));hide($('#gate'));show($('#intro'))});
$('#continueBtn').onclick=()=>{hide($('#intro'));show($('#site'));render();counter();reveal();};$('#logoutBtn').onclick=()=>{localStorage.removeItem(ENTRY_SESSION);localStorage.removeItem(ADMIN_SESSION);location.reload()};
function counter(){const start=new Date('2026-08-04T13:44:00+06:00');function tick(){let s=Math.max(0,Math.floor((Date.now()-start)/1000)),d=Math.floor(s/86400),y=Math.floor(d/365.2425),m=Math.floor((d-y*365.2425)/30.436875),rd=Math.floor(d-y*365.2425-m*30.436875),v=[y,m,rd,Math.floor(s/3600)%24,Math.floor(s/60)%60,s%60];$('#counter').innerHTML=v.map((x,i)=>`<div><b>${String(x).padStart(2,'0')}</b><span>${['YEARS','MONTHS','DAYS','HOURS','MINUTES','SECONDS'][i]}</span></div>`).join('')}tick();setInterval(tick,1000)}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function safeMediaUrl(value){try{const u=new URL(String(value||''));return ['http:','https:'].includes(u.protocol)?u.href:''}catch{return ''}}
function render(){const cards=(arr,kind)=>arr.length?arr.map(x=>`<article class="${kind}-card"><small>${esc(x.date||x.category||x.type||'A LITTLE MOMENT')}</small><h3>${esc(x.title)}</h3><p>${esc(x.body||x.description||'')}</p></article>`).join(''):`<div class="empty glass">Nothing here yet. Add something from the Admin space.</div>`;const memories=data.memories.length?data.memories.map(x=>{const url=safeMediaUrl(x.media);const media=url?( /\.(mp4|webm)(\?|#|$)/i.test(url)?`<video class="memory-media" src="${esc(url)}" controls preload="metadata" playsinline></video>`:`<a class="memory-media-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer"><img class="memory-media" src="${esc(url)}" alt="${esc(x.title||'Memory photo')}" loading="lazy"></a>`):'';return `<article class="memory-card"><small>${esc(x.date||x.category||'A LITTLE MOMENT')}</small>${media}<h3>${esc(x.title)}</h3><p>${esc(x.body||'')}</p></article>`}).join(''):`<div class="empty glass">Nothing here yet. Add something from the Admin space.</div>`;$('#memoryGrid').innerHTML=memories;$('#letterList').innerHTML=cards(data.letters,'letter');$('#diaryList').innerHTML=cards(data.diaries,'letter');$('#eventList').innerHTML=cards(data.events,'event');}
function reveal(){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visible');io.unobserve(e.target)}}),{threshold:.12});document.querySelectorAll('.reveal').forEach(x=>io.observe(x))}
let songIndex=0, musicPlaying=false;
function currentSong(){return data.songs[songIndex]||null}
const audio=$('#audio'),yt=$('#youtubePlayer');
function youtubeId(url){try{const u=new URL(url);if(u.hostname.includes('youtu.be'))return u.pathname.slice(1).split('/')[0];if(u.searchParams.get('v'))return u.searchParams.get('v');const m=u.pathname.match(/\/(?:embed|shorts)\/([^/?]+)/);return m?m[1]:''}catch{return ''}}
function isDirectAudio(url){return /\.(mp3|m4a|ogg|wav|aac)(\?|#|$)/i.test(url||'')}
function setSong(autoplay=false){const s=currentSong();audio.pause();audio.removeAttribute('src');audio.load();yt.src='';yt.classList.add('hidden');musicPlaying=false;$('#playSong').textContent='▶';if(!s){$('#songTitle').textContent='Add your first song in Admin';$('#songArtist').textContent='Our little playlist';return}$('#songTitle').textContent=s.title||'Untitled song';$('#songArtist').textContent=s.artist||'Unknown artist';if(isDirectAudio(s.url)){audio.src=s.url;if(autoplay)playCurrent()}else if(youtubeId(s.url)){if(autoplay)playCurrent()} }
function playCurrent(){const s=currentSong();if(!s)return;if(isDirectAudio(s.url)){audio.play().then(()=>{musicPlaying=true;$('#playSong').textContent='Ⅱ'}).catch(()=>{musicPlaying=false;$('#playSong').textContent='▶'})}else{const id=youtubeId(s.url);if(!id){$('#songArtist').textContent='Please add a valid MP3 or YouTube link';return}yt.classList.remove('hidden');yt.src=`https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`;musicPlaying=true;$('#playSong').textContent='Ⅱ'}}
$('#playSong').onclick=()=>{if(!currentSong())return;if(musicPlaying){audio.pause();yt.src='';yt.classList.add('hidden');musicPlaying=false;$('#playSong').textContent='▶'}else playCurrent()};
function changeSong(step){if(!data.songs.length)return;songIndex=(songIndex+step+data.songs.length)%data.songs.length;setSong(musicPlaying)}
$('#nextSong').onclick=()=>changeSong(1);$('#prevSong').onclick=()=>changeSong(-1);audio.addEventListener('ended',()=>changeSong(1));audio.addEventListener('pause',()=>{if(audio.src){musicPlaying=false;$('#playSong').textContent='▶'}});audio.addEventListener('play',()=>{musicPlaying=true;$('#playSong').textContent='Ⅱ'});
$('#musicToggle').onclick=()=>$('#music').scrollIntoView({behavior:'smooth'});setSong();

/* Extra couple-space sections: hidden notes, scratch cards, bucket list and timeline. */
data.hidden ||= [];
data.scratch ||= [];
data.bucket ||= [];
data.timeline ||= [];
const baseRender=render;
function renderHidden(){
 const host=$('#hiddenGrid'); if(!host)return;
 host.innerHTML=data.hidden.length?data.hidden.map((x,i)=>`<article class="hidden-note glass ${x.revealed?'is-open':''}"><div class="hidden-note-mark">♡</div><small>${esc(x.title||'A LITTLE NOTE')}</small><p>${x.revealed?esc(x.body):'A little message is waiting for you.'}</p><button type="button" class="text-button" data-hidden-reveal="${i}">${x.revealed?'Read again':'Tap to reveal'} ↗</button></article>`).join(''):'<div class="empty glass">Hidden messages will appear here once added from Admin.</div>';
}
function initScratchCards(){
 document.querySelectorAll('canvas[data-scratch-index]').forEach(canvas=>{
  if(canvas.dataset.ready)return; canvas.dataset.ready='1';
  const ctx=canvas.getContext('2d'); if(!ctx)return;
  const grad=ctx.createLinearGradient(0,0,canvas.width,canvas.height);
  grad.addColorStop(0,'#d9a8b8');grad.addColorStop(.5,'#f1d7df');grad.addColorStop(1,'#b77d93');
  ctx.fillStyle=grad;ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle='#54283b';ctx.font='600 15px sans-serif';ctx.textAlign='center';ctx.fillText('SCRATCH TO REVEAL ♡',canvas.width/2,canvas.height/2);
  let strokes=0,drawing=false;
  const erase=e=>{
   if(!drawing)return;
   const rect=canvas.getBoundingClientRect(),x=(e.clientX-rect.left)*canvas.width/rect.width,y=(e.clientY-rect.top)*canvas.height/rect.height;
   ctx.globalCompositeOperation='destination-out';ctx.beginPath();ctx.arc(x,y,19,0,Math.PI*2);ctx.fill();strokes++;
   if(strokes>24){const index=Number(canvas.dataset.scratchIndex);if(data.scratch[index]){data.scratch[index].revealed=true;save()}renderScratch();}
  };
  canvas.addEventListener('pointerdown',e=>{drawing=true;canvas.setPointerCapture?.(e.pointerId);erase(e)});
  canvas.addEventListener('pointermove',erase);
  ['pointerup','pointercancel','pointerleave'].forEach(name=>canvas.addEventListener(name,()=>drawing=false));
 });
}
function renderScratch(){
 const host=$('#scratchGrid');if(!host)return;
 host.innerHTML=data.scratch.length?data.scratch.map((x,i)=>`<article class="scratch-card glass ${x.revealed?'is-revealed':''}"><div class="scratch-surface"><div class="scratch-message"><small>${esc(x.title||'A LITTLE SURPRISE')}</small><p>${esc(x.body)}</p></div>${x.revealed?'':`<canvas class="scratch-cover" width="320" height="150" data-scratch-index="${i}" aria-label="Scratch to reveal the message"></canvas>`}</div><small class="scratch-hint">${x.revealed?'A little something for you ♡':'Use your finger to scratch the card'}</small></article>`).join(''):'<div class="empty glass">Scratch cards will appear here once added from Admin.</div>';
 initScratchCards();
}
function renderBucket(){
 const host=$('#bucketList');if(!host)return;
 const done=data.bucket.filter(x=>x.completed).length,total=data.bucket.length;
 const label=$('#bucketProgressText'),fill=$('#bucketProgressFill');
 if(label)label.textContent=`${done} / ${total} completed`;
 if(fill)fill.style.width=(total?done/total*100:0)+'%';
 if(!total){host.innerHTML='<div class="empty glass">Our dreams will appear here once added from Admin.</div>';return}
 const groups={};data.bucket.forEach((x,i)=>{const c=x.category||'Little dreams';(groups[c] ||= []).push({...x,_index:i})});
 host.innerHTML=Object.entries(groups).map(([category,items])=>`<section class="bucket-group glass"><h3>${esc(category)}</h3><ul>${items.map(x=>`<li><label><input type="checkbox" data-bucket-index="${x._index}" ${x.completed?'checked':''}><span>${esc(x.title)}</span></label></li>`).join('')}</ul></section>`).join('');
}
function renderTimeline(){
 const host=$('#timelineList');if(!host)return;
 const items=[...data.timeline].sort((a,b)=>String(a.date||'').localeCompare(String(b.date||'')));
 host.innerHTML=items.length?items.map(x=>`<article class="timeline-item"><span class="timeline-dot"></span><small>${esc(x.date||'A MOMENT TO REMEMBER')}</small><h3>${esc(x.title)}</h3><p>${esc(x.body||'')}</p></article>`).join(''):'<div class="empty glass">Timeline moments will appear here once added from Admin.</div>';
}
function renderExtras(){renderHidden();renderScratch();renderBucket();renderTimeline()}
render=function(){baseRender();renderExtras()};
document.addEventListener('click',e=>{
 const revealBtn=e.target.closest('[data-hidden-reveal]');
 if(revealBtn){const item=data.hidden[Number(revealBtn.dataset.hiddenReveal)];if(item){item.revealed=!item.revealed;save();renderHidden()}}
});
document.addEventListener('change',e=>{
 const box=e.target.closest('[data-bucket-index]');
 if(box){const item=data.bucket[Number(box.dataset.bucketIndex)];if(item){item.completed=box.checked;save();renderBucket()}}
});
if($('#site')&&!$('#site').classList.contains('hidden'))render();
