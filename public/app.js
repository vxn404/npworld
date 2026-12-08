const $=s=>document.querySelector(s);
const show=e=>e&&e.classList.remove('hidden'),hide=e=>e&&e.classList.add('hidden');
const empty='<div class="empty glass">Nothing here yet. Add something from the Admin space.</div>';
let viewerMode=false;
let data={memories:[],letters:[],diaries:[],events:[],songs:[],hidden:[],scratch:[],bucket:[],timeline:[]};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function api(path,options={}){const res=await fetch(path,{credentials:'same-origin',...options,headers:{...(options.body instanceof FormData?{}:{'Content-Type':'application/json'}),...(options.headers||{})}});let body;try{body=await res.json()}catch{throw new Error('The private server is not connected to this website yet. Please try again later.')}if(!res.ok)throw new Error(body.error||'Something went wrong.');return body}
let n=0;const timer=setInterval(()=>{n=Math.min(100,n+5);$('#progress').style.width=n+'%';$('#progressText').textContent=n+'%';if(n===100){clearInterval(timer);setTimeout(()=>{hide($('#loader'));show($('#app'));},120)}},90);
function counter(){const start=new Date('2026-08-04T13:44:00+06:00');function tick(){let s=Math.max(0,Math.floor((Date.now()-start)/1000)),d=Math.floor(s/86400),y=Math.floor(d/365.2425),m=Math.floor((d-y*365.2425)/30.436875),rd=Math.floor(d-y*365.2425-m*30.436875),v=[y,m,rd,Math.floor(s/3600)%24,Math.floor(s/60)%60,s%60];$('#counter').innerHTML=v.map((x,i)=>`<div><b>${String(x).padStart(2,'0')}</b><span>${['YEARS','MONTHS','DAYS','HOURS','MINUTES','SECONDS'][i]}</span></div>`).join('')}tick();setInterval(tick,1000)}
function safeMediaUrl(value){try{const u=new URL(String(value||''),location.origin);return ['http:','https:'].includes(u.protocol)?u.href:''}catch{return ''}}
function cards(arr,kind){return arr.length?arr.map(x=>`<article class="${kind}-card"><small>${esc(x.date||x.category||'A LITTLE MOMENT')}</small><h3>${esc(x.title)}</h3><p>${esc(x.body||x.description||'')}</p></article>`).join(''):empty}
function render(){
 const memories=data.memories.length?data.memories.map(x=>{const url=safeMediaUrl(x.media);const media=url?( /\.(mp4|webm)(\?|#|$)/i.test(url)?`<video class="memory-media" src="${esc(url)}" controls preload="metadata" playsinline></video>`:`<a class="memory-media-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer"><img class="memory-media" src="${esc(url)}" alt="${esc(x.title||'Memory photo')}" loading="lazy"></a>`):'';return `<article class="memory-card"><small>${esc(x.date||x.category||'A LITTLE MOMENT')}</small>${media}<h3>${esc(x.title)}</h3><p>${esc(x.body||'')}</p></article>`}).join(''):empty;
 $('#letterList').innerHTML=cards(data.letters,'letter');$('#diaryList').innerHTML=cards(data.diaries,'letter');$('#eventList').innerHTML=cards(data.events,'event');
 const hidden=$('#hiddenGrid');if(hidden)hidden.innerHTML=data.hidden.length?data.hidden.map((x,i)=>`<article class="hidden-note glass"><div class="hidden-note-mark">♡</div><small>${esc(x.title)}</small><p>${x.revealed?esc(x.body):'A little message is waiting for you.'}</p><button type="button" class="text-button" data-hidden="${i}">${x.revealed?'Read again':'Tap to reveal'} ↗</button></article>`).join(''):empty;
 renderScratch();
 const done=data.bucket.filter(x=>x.completed).length,total=data.bucket.length;$('#bucketProgressText').textContent=`${done} / ${total} completed`;$('#bucketProgressFill').style.width=(total?done/total*100:0)+'%';
 $('#bucketList').innerHTML=total?Object.entries(data.bucket.reduce((g,x,i)=>{(g[x.category||'Little dreams']||=[]).push({...x,_i:i});return g},{})).map(([category,items])=>`<section class="bucket-group glass"><h3>${esc(category)}</h3><ul>${items.map(x=>`<li><label><input type="checkbox" data-bucket="${x.id}" ${x.completed?'checked':''} ${viewerMode?'disabled':''}><span>${esc(x.title)}</span></label></li>`).join('')}</ul></section>`).join(''):empty;
 const timeline=[...data.timeline].sort((a,b)=>String(a.date||'').localeCompare(String(b.date||'')));
 $('#timelineList').innerHTML=timeline.length?timeline.map(x=>`<article class="timeline-item"><span class="timeline-dot"></span><small>${esc(x.date)}</small><h3>${esc(x.title)}</h3><p>${esc(x.body||'')}</p></article>`).join(''):empty;
 reveal();
}
function renderScratch(){
 const host=$('#scratchGrid');if(!host)return;
 const wasRevealed=x=>{try{return x.revealed||localStorage.getItem('olw_scratch_revealed_'+x.id)==='1'}catch{return !!x.revealed}};
 host.innerHTML=data.scratch.length?data.scratch.map((x,i)=>{const done=wasRevealed(x);return `<article class="scratch-card glass ${done?'is-revealed':''}"><div class="scratch-surface"><div class="scratch-message"><small>${esc(x.title)}</small><p>${esc(x.body)}</p></div>${done?'':`<canvas class="scratch-cover" width="320" height="150" data-scratch-index="${i}" aria-label="Scratch to reveal"></canvas>`}</div><small class="scratch-hint">${done?'A little something for you ♡':'Use your finger to scratch the card'}</small></article>`}).join(''):empty;
 document.querySelectorAll('canvas[data-scratch-index]').forEach(canvas=>{
  const ctx=canvas.getContext('2d');if(!ctx)return;
  const w=320,h=150,dpr=Math.min(window.devicePixelRatio||1,2);
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  const g=ctx.createLinearGradient(0,0,w,h);
  g.addColorStop(0,'#d9a8b8');g.addColorStop(.5,'#f1d7df');g.addColorStop(1,'#b77d93');
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#54283b';ctx.font='600 15px sans-serif';ctx.textAlign='center';
  ctx.fillText('SCRATCH TO REVEAL ♡',w/2,h/2+5);
  let drawing=false,last=null,distance=0,revealed=false;
  const point=e=>{const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*w/r.width,y:(e.clientY-r.top)*h/r.height}};
  const scratch=e=>{
   if(!drawing||revealed)return;
   const p=point(e);
   ctx.globalCompositeOperation='destination-out';
   ctx.lineWidth=40;ctx.lineCap='round';ctx.lineJoin='round';
   if(!last){ctx.beginPath();ctx.arc(p.x,p.y,20,0,Math.PI*2);ctx.fill()}
   else{
    const dx=p.x-last.x,dy=p.y-last.y,step=Math.hypot(dx,dy);
    distance+=step;
    ctx.beginPath();ctx.moveTo(last.x,last.y);
    const midX=(last.x+p.x)/2,midY=(last.y+p.y)/2;
    ctx.quadraticCurveTo(last.x,last.y,midX,midY);
    ctx.lineTo(p.x,p.y);ctx.stroke();
   }
   last=p;
   if(distance>=390){
    revealed=true;drawing=false;
    const index=Number(canvas.dataset.scratchIndex);
    if(data.scratch[index]){data.scratch[index].revealed=true;try{localStorage.setItem('olw_scratch_revealed_'+data.scratch[index].id,'1')}catch{}}
    canvas.classList.add('scratch-clearing');
    setTimeout(()=>renderScratch(),420);
   }
  };
  canvas.addEventListener('pointerdown',e=>{if(revealed)return;e.preventDefault();drawing=true;last=point(e);canvas.setPointerCapture?.(e.pointerId);scratch(e)});
  canvas.addEventListener('pointermove',scratch);
  const stop=()=>{drawing=false;last=null};
  canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',stop);
 });
}
async function loadData(){data=await api('/api/public');for(const k of ['memories','letters','diaries','events','songs','hidden','scratch','bucket','timeline'])data[k]||=[];const saved=(()=>{try{return localStorage.getItem(songChoiceKey)}catch{return null}})();const savedIndex=data.songs.findIndex(song=>String(song.id)===saved);songIndex=savedIndex>=0?savedIndex:0;setSong();renderSongLibrary();render()}
function enterSite(){hide($('#gate'));hide($('#intro'));show($('#site'));document.body.classList.remove('gate-active');render();counter();requestAnimationFrame(()=>reveal())}
$('#entryForm').addEventListener('submit',async e=>{e.preventDefault();$('#entryError').textContent='';const btn=e.target.querySelector('button');btn.disabled=true;try{const username=$('#entryUsername').value.trim();if(username){await api('/api/visitor/login',{method:'POST',body:JSON.stringify({username,password:$('#entryPassword').value})});viewerMode=true;const adminLink=$('.admin-link');if(adminLink)adminLink.hidden=true}else{viewerMode=false;await api('/api/entry',{method:'POST',body:JSON.stringify({password:$('#entryPassword').value})})}await loadData();hide($('#gate'));show($('#intro'))}catch(err){$('#entryError').textContent=err.message}finally{btn.disabled=false}});
$('#continueBtn').onclick=()=>{hide($('#intro'));show($('#site'));document.body.classList.remove('gate-active');render();counter();requestAnimationFrame(()=>reveal(true))};
$('#logoutBtn').onclick=async()=>{try{await api('/api/logout',{method:'POST',body:'{}'})}finally{location.reload()}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-hidden]');if(b){const x=data.hidden[Number(b.dataset.hidden)];if(x){x.revealed=!x.revealed;render()}}});
document.addEventListener('change',async e=>{const box=e.target.closest('[data-bucket]');if(!box)return;try{await api('/api/public/bucket/'+encodeURIComponent(box.dataset.bucket),{method:'PATCH',body:JSON.stringify({completed:box.checked})});const x=data.bucket.find(v=>v.id===box.dataset.bucket);if(x)x.completed=box.checked;render()}catch(err){box.checked=!box.checked;alert(err.message)}});
let songIndex=0,musicPlaying=false;const audio=$('#audio'),yt=$('#youtubePlayer');
const songChoiceKey='olw_personal_song_v1';
function currentSong(){return data.songs[songIndex]||null}
function saveSongChoice(){const s=currentSong();try{if(s)localStorage.setItem(songChoiceKey,String(s.id));}catch{}}
function renderSongLibrary(){
 const host=$('#songLibrary');if(!host)return;
 const query=($('#songSearch')?.value||'').trim().toLowerCase();
 const matches=data.songs.map((song,index)=>({song,index})).filter(({song})=>(String(song.title||'')+' '+String(song.artist||'')).toLowerCase().includes(query));
 $('#songCount').textContent=data.songs.length+' songs';
 host.innerHTML=matches.length?matches.map(({song,index})=>`<article class="song-row ${index===songIndex?'is-selected':''}"><div class="song-row-copy"><strong>${esc(song.title||'Untitled song')}</strong><span>${esc(song.artist||'Unknown artist')}</span></div><button type="button" class="song-row-play" data-song-play="${index}" aria-label="Play ${esc(song.title||'song')}">${index===songIndex&&musicPlaying?'Ⅱ':'▶'}</button></article>`).join(''):'<p class="song-library-empty">No songs found. Try another title or artist.</p>';
}
$('#songSearch')?.addEventListener('input',renderSongLibrary);
$('#songLibrary')?.addEventListener('click',event=>{
 const button=event.target.closest('[data-song-play]');if(!button)return;
 songIndex=Number(button.dataset.songPlay);saveSongChoice();setSong(true);renderSongLibrary();
});
function youtubeId(url){try{const u=new URL(url);if(u.hostname.includes('youtu.be'))return u.pathname.slice(1).split('/')[0];if(u.searchParams.get('v'))return u.searchParams.get('v');const m=u.pathname.match(/\/(?:embed|shorts)\/([^/?]+)/);return m?m[1]:''}catch{return ''}}
function isDirectAudio(url){return /\.(mp3|m4a|ogg|wav|aac)(\?|#|$)/i.test(url||'')}
function setSong(autoplay=false){const s=currentSong();audio.pause();audio.removeAttribute('src');audio.load();yt.src='';yt.classList.add('hidden');musicPlaying=false;$('#playSong').textContent='▶';if(!s){$('#songTitle').textContent='Add your first song in Admin';$('#songArtist').textContent='Our little playlist';return}$('#songTitle').textContent=s.title||'Untitled song';$('#songArtist').textContent=s.artist||'Unknown artist';if(isDirectAudio(s.url)){audio.src=s.url;if(autoplay)playCurrent()}else if(youtubeId(s.url)&&autoplay)playCurrent();renderSongLibrary()}
function playCurrent(){const s=currentSong();if(!s)return;if(isDirectAudio(s.url)){audio.play().then(()=>{$('#playSong').textContent='Ⅱ';musicPlaying=true}).catch(()=>{$('#playSong').textContent='▶';musicPlaying=false})}else{const id=youtubeId(s.url);if(!id){$('#songArtist').textContent='Please add a valid MP3 or YouTube link';return}yt.classList.remove('hidden');yt.src=`https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`;musicPlaying=true;$('#playSong').textContent='Ⅱ'}}
$('#playSong').onclick=()=>{if(!currentSong())return;if(musicPlaying){audio.pause();yt.src='';yt.classList.add('hidden');musicPlaying=false;$('#playSong').textContent='▶'}else playCurrent()};
function changeSong(step){if(!data.songs.length)return;songIndex=(songIndex+step+data.songs.length)%data.songs.length;saveSongChoice();setSong(musicPlaying);renderSongLibrary()}
$('#nextSong').onclick=()=>changeSong(1);$('#prevSong').onclick=()=>changeSong(-1);audio.addEventListener('ended',()=>changeSong(1));audio.addEventListener('pause',()=>{if(audio.src){musicPlaying=false;$('#playSong').textContent='▶'}});audio.addEventListener('play',()=>{musicPlaying=true;$('#playSong').textContent='Ⅱ'});$('#musicToggle').onclick=()=>$('#music').scrollIntoView({behavior:'smooth'});setSong();

// Always show the private entry screen when the site is opened.
// Data is loaded only after the visitor submits the entry password.


// Reliable section reveal animation and responsive navigation.
let revealObserver = null;
function reveal(){
  const targets=document.querySelectorAll('#site > .hero, #site > .main-panel, #site > footer');
  if(!('IntersectionObserver' in window)){
    targets.forEach(el=>el.classList.add('motion-reveal','is-visible'));
    return;
  }
  if(!revealObserver){
    revealObserver=new IntersectionObserver(entries=>{
      entries.forEach(entry=>{
        entry.target.classList.toggle('is-visible',entry.isIntersecting);
      });
    },{threshold:0.04,rootMargin:'-6% 0px -6% 0px'});
  }
  targets.forEach(el=>{
    if(!el.classList.contains('motion-reveal')){
      el.classList.add('motion-reveal');
      revealObserver.observe(el);
    }
  });
}
(()=>{
  const nav=document.querySelector('.topbar nav');
  if(!nav)return;
  const links=[...nav.querySelectorAll('a[href^="#"]')];
  const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
  const activate=link=>{
    links.forEach(item=>{
      const active=item===link;
      item.classList.toggle('is-active',active);
      if(active)item.setAttribute('aria-current','location');
      else item.removeAttribute('aria-current');
    });
    const left=link.offsetLeft-(nav.clientWidth-link.offsetWidth)/2;
    nav.scrollTo({left:Math.max(0,left),behavior:'smooth'});
  };
  links.forEach(link=>link.addEventListener('click',event=>{
    const target=document.querySelector(link.getAttribute('href'));
    if(!target)return;
    event.preventDefault();
    activate(link);
    const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(reduce){target.scrollIntoView({block:'start'});}
    else{
      const startY=window.scrollY;
      const dest=target.getBoundingClientRect().top+startY-120;
      const distance=dest-startY;
      const duration=Math.min(1150,Math.max(650,Math.abs(distance)*.38));
      let began;
      const step=now=>{
        if(began===undefined)began=now;
        const progress=Math.min(1,(now-began)/duration);
        window.scrollTo(0,startY+distance*ease(progress));
        if(progress<1)requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
    history.replaceState(null,'',link.getAttribute('href'));
  }));
  const initial=links.find(link=>link.getAttribute('href')===location.hash);
  if(initial)activate(initial);
  const sections=links.map(link=>document.querySelector(link.getAttribute('href'))).filter(Boolean);
  if('IntersectionObserver' in window){
    const sectionObserver=new IntersectionObserver(entries=>{
      const visible=entries.filter(entry=>entry.isIntersecting).sort((a,b)=>b.intersectionRatio-a.intersectionRatio)[0];
      if(visible){
        const link=links.find(item=>item.getAttribute('href')==='#'+visible.target.id);
        if(link)activate(link);
      }
    },{rootMargin:'-20% 0px -65% 0px',threshold:[0,.1,.3]});
    sections.forEach(section=>sectionObserver.observe(section));
  }
})();
