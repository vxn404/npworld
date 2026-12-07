export interface Env {
 DB: D1Database; MEDIA: R2Bucket; ASSETS: Fetcher; ENTRY_PASSWORD: string; SESSION_SECRET: string; SITE_TITLE?: string;
}
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Content-Type': 'application/json' };
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: cors });
const enc = new TextEncoder();
const b64 = (b: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
async function digest(value: string) { return b64(await crypto.subtle.digest('SHA-256', enc.encode(value))); }
async function hashPassword(value: string, salt: string) {
 const key = await crypto.subtle.importKey('raw', enc.encode(value), 'PBKDF2', false, ['deriveBits']);
 return b64(await crypto.subtle.deriveBits({ name:'PBKDF2', salt:enc.encode(salt), iterations:210000, hash:'SHA-256' }, key, 256));
}
function cookie(req: Request, name: string) { return (req.headers.get('Cookie') || '').split(';').map(x=>x.trim()).find(x=>x.startsWith(name+'='))?.slice(name.length+1); }
async function currentUser(req: Request, env: Env) {
 const token = cookie(req,'olw_admin'); if (!token) return null;
 const row = await env.DB.prepare('SELECT users.id, users.username, users.display_name, users.role FROM sessions JOIN users ON users.id=sessions.user_id WHERE sessions.id_hash=? AND sessions.expires_at>?').bind(await digest(token), Math.floor(Date.now()/1000)).first<any>();
 return row || null;
}
const adminCookie = (token: string, maxAge: number) => `olw_admin=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${maxAge}`;
const entryCookie = (token: string, maxAge: number) => `olw_entry=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${maxAge}`;
async function hasEntry(req: Request, env: Env) { const value=cookie(req,'olw_entry'); if(!value) return false; const [token,signature]=value.split('.'); if(!token||!signature) return false; return (await digest(token+env.SESSION_SECRET))===signature; }
async function requireAdmin(req: Request, env: Env) { return currentUser(req,env); }
export default {
 async fetch(req: Request, env: Env): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null,{headers:cors});
  const url = new URL(req.url), path = url.pathname;
  try {
   if (path === '/api/health') return json({ok:true,site:env.SITE_TITLE || 'Our Little World'});
   if (path === '/api/entry' && req.method === 'POST') {
    const {password} = await req.json<any>();
    if (!env.ENTRY_PASSWORD || typeof password !== 'string' || password.length > 200 || password !== env.ENTRY_PASSWORD) return json({error:'Incorrect password'},401);
    const token = b64(crypto.getRandomValues(new Uint8Array(32)).buffer);
    const signed = await digest(token + env.SESSION_SECRET);
    return new Response(JSON.stringify({ok:true}),{headers:{...cors,'Set-Cookie':entryCookie(token+'.'+signed,60*60*8)}});
   }
   if (path === '/api/admin/login' && req.method === 'POST') {
    const {username,password} = await req.json<any>();
    const user = await env.DB.prepare('SELECT * FROM users WHERE username=?').bind(String(username||'')).first<any>();
    if (!user || typeof password !== 'string') return json({error:'Invalid login'},401);
    const [salt, expected] = user.password_hash.split(':');
    if (await hashPassword(password,salt) !== expected) return json({error:'Invalid login'},401);
    const token = b64(crypto.getRandomValues(new Uint8Array(32)).buffer), idHash = await digest(token);
    await env.DB.prepare('INSERT INTO sessions(id_hash,user_id,expires_at) VALUES(?,?,?)').bind(idHash,user.id,Math.floor(Date.now()/1000)+60*60*8).run();
    return new Response(JSON.stringify({ok:true,user:{username:user.username,displayName:user.display_name,role:user.role}}),{headers:{...cors,'Set-Cookie':adminCookie(token,60*60*8)}});
   }
   if (path === '/api/logout' && req.method === 'POST') {
    const token=cookie(req,'olw_admin'); if(token) await env.DB.prepare('DELETE FROM sessions WHERE id_hash=?').bind(await digest(token)).run().catch(()=>{});
    return new Response(JSON.stringify({ok:true}),{headers:{...cors,'Set-Cookie':adminCookie('',0)+'; '+entryCookie('',0)}});
   }
   if (path === '/api/public') { if(!(await hasEntry(req,env))) return json({error:'Private access required'},401); }
   if (path.startsWith('/api/admin/')) {
    const user=await requireAdmin(req,env); if(!user) return json({error:'Admin login required'},401);
    if (path === '/api/admin/me') return json({user});
    if (path === '/api/admin/memories' && req.method === 'POST') {
     const body=await req.json<any>(); const id=crypto.randomUUID();
     await env.DB.prepare('INSERT INTO memories(id,title,description,media_url,media_type,category,event_date,visibility,published,created_by) VALUES(?,?,?,?,?,?,?,?,?,?)').bind(id,String(body.title||'Untitled').slice(0,160),String(body.description||''),body.mediaUrl||null,body.mediaType||'text',body.category||'special',body.eventDate||null,body.visibility||'both',body.published?1:0,user.id).run();
     await env.DB.prepare('INSERT INTO activity_log(id,user_id,action,entity_type,entity_id) VALUES(?,?,?,?,?)').bind(crypto.randomUUID(),user.id,'created','memory',id).run(); return json({ok:true,id},201);
    }
    if (path === '/api/admin/upload' && req.method === 'POST') {
     if(!env.MEDIA) return json({error:'R2 bucket is not configured'},503);
     const form=await req.formData(), file=form.get('file'); if(!(file instanceof File)) return json({error:'Choose a file'},400);
     if(file.size>25*1024*1024) return json({error:'Maximum file size is 25 MB'},413);
     if(!['image/jpeg','image/png','image/webp','video/mp4','video/webm'].includes(file.type)) return json({error:'Unsupported file type'},415);
     const key=`uploads/${new Date().toISOString().slice(0,10)}/${crypto.randomUUID()}`;
     await env.MEDIA.put(key,file.stream(),{httpMetadata:{contentType:file.type}}); return json({ok:true,key});
    }
    if (path === '/api/admin/summary') {
     const [mem,letters,diaries,events,logs]=await Promise.all(['memories','letters','diaries','events','activity_log'].map(t=>env.DB.prepare(`SELECT COUNT(*) AS count FROM ${t}`).first<any>()));
     return json({memories:mem?.count||0,letters:letters?.count||0,diaries:diaries?.count||0,events:events?.count||0,activity:logs?.count||0});
    }
    return json({error:'Not found'},404);
   }
   if (path === '/api/public') {
    const [memories,letters,events,songs]=await Promise.all([
     env.DB.prepare("SELECT id,title,description,media_url AS mediaUrl,media_type AS mediaType,category,event_date AS eventDate FROM memories WHERE published=1 AND visibility='both' ORDER BY event_date DESC LIMIT 100").all(),
     env.DB.prepare("SELECT id,title,body,created_at AS createdAt FROM letters WHERE published=1 AND visibility='both' ORDER BY created_at DESC LIMIT 30").all(),
     env.DB.prepare('SELECT id,title,event_date AS eventDate,event_type AS eventType,description FROM events WHERE published=1 ORDER BY event_date LIMIT 30').all(),
     env.DB.prepare('SELECT id,title,artist,url,provider FROM songs ORDER BY sort_order').all()
    ]); return json({memories:memories.results,letters:letters.results,events:events.results,songs:songs.results});
   }
   return env.ASSETS.fetch(req);
  } catch(e) { return json({error:'Server error',detail: e instanceof Error ? e.message : 'Unknown error'},500); }
 }
};
