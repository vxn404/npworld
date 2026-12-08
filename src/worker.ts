export interface Env {
  DB: D1Database;
  MEDIA?: R2Bucket;
  ASSETS: Fetcher;
  ENTRY_PASSWORD?: string;
  SESSION_SECRET?: string;
  ADMIN_SETUP_KEY?: string;
  SITE_TITLE?: string;
}

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,PATCH,DELETE,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Content-Type": "application/json; charset=utf-8"
};
const json = (data: unknown, status = 200, extra: Record<string,string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { ...headers, ...extra } });
const enc = new TextEncoder();
const b64 = (b: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const randomToken = () => b64(crypto.getRandomValues(new Uint8Array(32)).buffer);
async function digest(value: string) {
  return b64(await crypto.subtle.digest("SHA-256", enc.encode(value)));
}
async function hashPassword(value: string, salt: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(value), "PBKDF2", false, ["deriveBits"]);
  return b64(await crypto.subtle.deriveBits({ name:"PBKDF2", salt:enc.encode(salt), iterations:100000, hash:"SHA-256" }, key, 256));
}
function cookie(req: Request, name: string) {
  return (req.headers.get("Cookie") || "").split(";").map(x=>x.trim()).find(x=>x.startsWith(name+"="))?.slice(name.length+1);
}
const adminCookie = (token: string, age: number) => `olw_admin=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${age}`;
const entryCookie = (token: string, age: number) => `olw_entry=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${age}`;
async function currentUser(req: Request, env: Env) {
  const token = cookie(req,"olw_admin");
  if (!token) return null;
  return env.DB.prepare("SELECT users.id,users.username,users.display_name,users.role FROM sessions JOIN users ON users.id=sessions.user_id WHERE sessions.id_hash=? AND sessions.expires_at>?")
    .bind(await digest(token), Math.floor(Date.now()/1000)).first<any>();
}
async function hasEntry(req: Request, env: Env) {
  if (!env.SESSION_SECRET) return false;
  const value = cookie(req,"olw_entry");
  if (!value) return false;
  const [token,signature] = value.split(".");
  return !!token && !!signature && (await digest(token+env.SESSION_SECRET)) === signature;
}
const text = (v: unknown, max=4000) => String(v ?? "").trim().slice(0,max);
const published = (v: unknown) => v === false || v === 0 ? 0 : 1;
const tables: Record<string,{table:string,fields:string[],map:(b:any,u:string)=>unknown[]}> = {
  memories:{table:"memories",fields:["title","description","media_url","media_type","category","event_date","visibility","published","created_by"],map:(b,u)=>[text(b.title,160)||"Untitled",text(b.body??b.description),b.mediaUrl||null,b.mediaType||"text",text(b.category,80)||"special",b.eventDate||b.date||null,b.visibility||"both",published(b.published),u]},
  letters:{table:"letters",fields:["title","body","recipient","visibility","published","created_by"],map:(b,u)=>[text(b.title,160)||"Untitled",text(b.body),b.recipient||"both",b.visibility||"both",published(b.published),u]},
  diaries:{table:"diaries",fields:["owner","title","body","visibility"],map:(b)=>[text(b.owner,40)||"Nahid",text(b.title,160)||"Untitled",text(b.body),"both"]},
  events:{table:"events",fields:["title","event_date","event_type","description","published"],map:(b)=>[text(b.title,160)||"Untitled",b.eventDate||b.date||new Date().toISOString().slice(0,10),text(b.eventType,60)||"custom",text(b.body??b.description),published(b.published)]},
  songs:{table:"songs",fields:["title","artist","url","provider","sort_order"],map:(b)=>[text(b.title,160)||"Untitled",text(b.artist,160),text(b.url,1000),"external",Number(b.sortOrder)||0]},
  hidden:{table:"hidden_messages",fields:["title","body","published","created_by"],map:(b,u)=>[text(b.title,160)||"A little note",text(b.body),published(b.published),u]},
  scratch:{table:"scratch_cards",fields:["title","body","published","created_by"],map:(b,u)=>[text(b.title,160)||"A little surprise",text(b.body),published(b.published),u]},
  bucket:{table:"bucket_items",fields:["title","category","completed","sort_order","created_by"],map:(b,u)=>[text(b.title,240),text(b.category,80)||"Little dreams",b.completed?1:0,Number(b.sortOrder)||0,u]},
  timeline:{table:"timeline",fields:["title","event_date","description","created_by"],map:(b,u)=>[text(b.title,160),b.eventDate||b.date||new Date().toISOString().slice(0,10),text(b.body??b.description),u]}
};

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    if (req.method === "OPTIONS") return new Response(null,{headers:headers});
    const url = new URL(req.url), path = url.pathname;
    try {
      if (path === "/api/health") {
        return json({ok:true,site:env.SITE_TITLE||"Our Little World",database:!!env.DB,media:!!env.MEDIA,entryConfigured:!!env.ENTRY_PASSWORD,sessionConfigured:!!env.SESSION_SECRET});
      }

      if (path === "/api/entry" && req.method === "POST") {
        const body = await req.json<any>();
        if (!env.ENTRY_PASSWORD || !env.SESSION_SECRET || typeof body.password !== "string" || body.password.length>200 || body.password!==env.ENTRY_PASSWORD) return json({error:"Incorrect password or site access is not configured."},401);
        const token = randomToken(), signature = await digest(token+env.SESSION_SECRET);
        return json({ok:true},200,{"Set-Cookie":entryCookie(token+"."+signature,60*60*8)});
      }

      if (path === "/api/visitor/login" && req.method === "POST") {
        const body = await req.json<any>();
        const user = await env.DB.prepare("SELECT * FROM users WHERE username=?").bind(text(body.username,40)).first<any>();
        if (!user || user.role !== "content_admin" || typeof body.password !== "string") return json({error:"Invalid username or password."},401);
        const [salt,expected] = user.password_hash.split(":");
        if (!salt || await hashPassword(body.password,salt)!==expected) return json({error:"Invalid username or password."},401);
        const token = randomToken(), idHash = await digest(token);
        await env.DB.prepare("INSERT INTO sessions(id_hash,user_id,expires_at) VALUES(?,?,?)").bind(idHash,user.id,Math.floor(Date.now()/1000)+28800).run();
        return json({ok:true,user:{username:user.username,displayName:user.display_name,role:"viewer"}},200,{"Set-Cookie":adminCookie(token,28800)});
      }

      if (path === "/api/admin/setup" && req.method === "POST") {
        if (!env.ADMIN_SETUP_KEY) return json({error:"Admin setup is not enabled."},503);
        const count = await env.DB.prepare("SELECT COUNT(*) AS count FROM users").first<any>();
        const body = await req.json<any>();
        if (count?.count) return json({error:"An admin account already exists."},409);
        if (body.setupKey !== env.ADMIN_SETUP_KEY) return json({error:"Invalid setup key."},401);
        const username = text(body.username,40), password = typeof body.password==="string" ? body.password : "";
        if (!/^[a-zA-Z0-9_.-]{3,40}$/.test(username) || password.length<12 || password.length>200) return json({error:"Use a 3–40 character username and a 12–200 character password."},400);
        const salt = randomToken(), id = crypto.randomUUID();
        await env.DB.prepare("INSERT INTO users(id,username,display_name,password_hash,role) VALUES(?,?,?,?,?)")
          .bind(id,username,text(body.displayName,80)||username,salt+":"+await hashPassword(password,salt),"full_admin").run();
        return json({ok:true},201);
      }

      if (path === "/api/admin/login" && req.method === "POST") {
        const body = await req.json<any>();
        const user = await env.DB.prepare("SELECT * FROM users WHERE username=?").bind(text(body.username,40)).first<any>();
        if (!user || user.role !== "full_admin" || typeof body.password!=="string") return json({error:"Invalid login."},401);
        const [salt,expected] = user.password_hash.split(":");
        if (!salt || await hashPassword(body.password,salt)!==expected) return json({error:"Invalid login."},401);
        const token = randomToken(), idHash = await digest(token);
        await env.DB.prepare("INSERT INTO sessions(id_hash,user_id,expires_at) VALUES(?,?,?)").bind(idHash,user.id,Math.floor(Date.now()/1000)+28800).run();
        const response = json({ok:true,user:{username:user.username,displayName:user.display_name,role:user.role}},200,{"Set-Cookie":adminCookie(token,28800)});
        if (env.SESSION_SECRET) {
          const entryToken = randomToken();
          response.headers.append("Set-Cookie",entryCookie(entryToken+"."+await digest(entryToken+env.SESSION_SECRET),28800));
        }
        return response;
      }

      if (path === "/api/logout" && req.method === "POST") {
        const token = cookie(req,"olw_admin");
        if (token) await env.DB.prepare("DELETE FROM sessions WHERE id_hash=?").bind(await digest(token)).run();
        const response = json({ok:true});
        response.headers.append("Set-Cookie",adminCookie("",0));
        response.headers.append("Set-Cookie",entryCookie("",0));
        return response;
      }

      if (path === "/api/public" && req.method === "GET") {
        if (!(await hasEntry(req,env)) && !(await currentUser(req,env))) return json({error:"Private access required."},401);
        const [memories,letters,diaries,events,songs,hidden,scratch,bucket,timeline] = await Promise.all([
          env.DB.prepare("SELECT id,title,description AS body,media_url AS media,media_type AS mediaType,category,event_date AS date FROM memories WHERE published=1 AND visibility='both' ORDER BY event_date DESC LIMIT 100").all(),
          env.DB.prepare("SELECT id,title,body,created_at AS date FROM letters WHERE published=1 AND visibility='both' ORDER BY created_at DESC LIMIT 50").all(),
          env.DB.prepare("SELECT id,title,body,owner,created_at AS date FROM diaries ORDER BY created_at DESC LIMIT 50").all(),
          env.DB.prepare("SELECT id,title,description AS body,event_date AS date,event_type AS category FROM events WHERE published=1 ORDER BY event_date LIMIT 50").all(),
          env.DB.prepare("SELECT id,title,artist,url FROM songs ORDER BY sort_order,created_at LIMIT 50").all(),
          env.DB.prepare("SELECT id,title,body,0 AS revealed FROM hidden_messages WHERE published=1 ORDER BY created_at LIMIT 50").all(),
          env.DB.prepare("SELECT id,title,body,0 AS revealed FROM scratch_cards WHERE published=1 ORDER BY created_at LIMIT 50").all(),
          env.DB.prepare("SELECT id,title,category,completed FROM bucket_items ORDER BY sort_order,created_at LIMIT 100").all(),
          env.DB.prepare("SELECT id,title,description AS body,event_date AS date FROM timeline ORDER BY event_date LIMIT 100").all()
        ]);
        return json({memories:memories.results,letters:letters.results,diaries:diaries.results,events:events.results,songs:songs.results,hidden:hidden.results,scratch:scratch.results,bucket:bucket.results,timeline:timeline.results});
      }

      if (path.startsWith("/api/public/bucket/") && req.method === "PATCH") {
        const accessUser = await currentUser(req,env);
        if (!(await hasEntry(req,env)) && !accessUser) return json({error:"Private access required."},401);
        if (accessUser && accessUser.role !== "full_admin") return json({error:"View-only account."},403);
        const id = decodeURIComponent(path.slice("/api/public/bucket/".length));
        const body = await req.json<any>();
        await env.DB.prepare("UPDATE bucket_items SET completed=? WHERE id=?").bind(body.completed?1:0,id).run();
        return json({ok:true});
      }

      if (path.startsWith("/api/admin/")) {
        const user = await currentUser(req,env);
        if (!user) return json({error:"Admin login required."},401);
        if (user.role !== "full_admin") return json({error:"Full admin access required."},403);
        if (path === "/api/admin/me" && req.method === "GET") return json({user});
        if (path === "/api/admin/partner" && req.method === "POST") {
          const body = await req.json<any>(), password = typeof body.password === "string" ? body.password : "";
          if (password.length < 12 || password.length > 200) return json({error:"Puthi's password must be 12–200 characters."},400);
          const salt = randomToken(), hash = salt+":"+await hashPassword(password,salt);
          await env.DB.prepare("INSERT INTO users(id,username,display_name,password_hash,role) VALUES(?,?,?,?,?) ON CONFLICT(username) DO UPDATE SET display_name=excluded.display_name,password_hash=excluded.password_hash,role='content_admin'")
            .bind(crypto.randomUUID(),"puthi","Puthi",hash,"content_admin").run();
          await env.DB.prepare("DELETE FROM sessions WHERE user_id=(SELECT id FROM users WHERE username='puthi')").run();
          return json({ok:true,username:"puthi"});
        }
        if (path === "/api/admin/summary" && req.method === "GET") {
          const keys = Object.keys(tables);
          const counts = await Promise.all(keys.map(async key => {
            const table = tables[key].table;
            const row = await env.DB.prepare("SELECT COUNT(*) AS count FROM "+table).first<any>();
            return [key,row?.count||0];
          }));
          return json(Object.fromEntries(counts));
        }
        if (path === "/api/admin/content" && req.method === "GET") {
          const results:Record<string,unknown[]> = {};
          for (const [key,config] of Object.entries(tables)) {
            const rows = await env.DB.prepare("SELECT * FROM "+config.table+" ORDER BY created_at DESC LIMIT 200").all();
            results[key] = rows.results;
          }
          return json(results);
        }
        if (path === "/api/admin/content/songs/bulk-delete" && req.method === "POST") {
          const body = await req.json<any>();
          const ids = Array.isArray(body.ids) ? [...new Set(body.ids.map((id:unknown)=>text(id,80)).filter(Boolean))].slice(0,200) : [];
          if (!ids.length) return json({error:"Select at least one song."},400);
          const stmt = env.DB.prepare("DELETE FROM songs WHERE id=?");
          await env.DB.batch(ids.map(id=>stmt.bind(String(id))));
          return json({ok:true,deleted:ids.length});
        }
        if (path === "/api/admin/content/songs" && req.method === "DELETE") {
          const result = await env.DB.prepare("DELETE FROM songs").run();
          return json({ok:true,deleted:result.meta.changes||0});
        }
        const match = path.match(/^\/api\/admin\/content\/([a-z]+)(?:\/([^/]+))?$/);
        if (match) {
          const [,type,id] = match, config = tables[type];
          if (!config) return json({error:"Unknown content type."},404);
          if (req.method === "POST" && !id) {
            const body = await req.json<any>(), values = config.map(body,user.id), recordId = crypto.randomUUID();
            const columns = ["id",...config.fields], placeholders = columns.map(()=>"?").join(",");
            await env.DB.prepare("INSERT INTO "+config.table+"("+columns.join(",")+") VALUES("+placeholders+")").bind(recordId,...values).run();
            await env.DB.prepare("INSERT INTO activity_log(id,user_id,action,entity_type,entity_id) VALUES(?,?,?,?,?)").bind(crypto.randomUUID(),user.id,"created",type,recordId).run();
            return json({ok:true,id:recordId},201);
          }
          if (req.method === "PATCH" && id && type === "songs") {
            const body = await req.json<any>(), songUrl = text(body.url,1000);
            let parsed: URL | null = null;
            try { parsed = new URL(songUrl); } catch {}
            const host = parsed?.hostname.replace(/^www\./,"") || "";
            const videoId = host === "youtu.be" ? (parsed?.pathname.slice(1).split("/")[0] || "") :
              (host === "youtube.com" || host === "m.youtube.com" || host === "music.youtube.com") ?
              (parsed?.searchParams.get("v") || parsed?.pathname.match(/^\/(?:embed|shorts)\/([^/?]+)/)?.[1] || "") : "";
            const isAudio = parsed?.protocol === "https:" && /\.(mp3|m4a|ogg|wav|aac)(\?|#|$)/i.test(songUrl);
            if (parsed?.protocol !== "https:" || !(isAudio || /^[A-Za-z0-9_-]{11}$/.test(videoId))) return json({error:"Use a direct YouTube video URL or MP3 URL, not a search link."},400);
            await env.DB.prepare("UPDATE songs SET url=? WHERE id=?").bind(songUrl,decodeURIComponent(id)).run();
            return json({ok:true});
          }
          if (req.method === "DELETE" && id) {
            await env.DB.prepare("DELETE FROM "+config.table+" WHERE id=?").bind(decodeURIComponent(id)).run();
            return json({ok:true});
          }
        }
        if (path === "/api/admin/upload" && req.method === "POST") {
          const form = await req.formData(), file = form.get("file");
          if (!(file instanceof File)) return json({error:"Choose a file."},400);
          if (file.size>25*1024*1024) return json({error:"Maximum file size is 25 MB."},413);
          if (!["image/jpeg","image/png","image/webp","video/mp4","video/webm"].includes(file.type)) return json({error:"Unsupported file type."},415);
          if (!env.MEDIA) return json({error:"Media uploads are temporarily unavailable."},503);
          const key = "uploads/"+new Date().toISOString().slice(0,10)+"/"+crypto.randomUUID();
          await env.MEDIA.put(key,file.stream(),{httpMetadata:{contentType:file.type}});
          return json({ok:true,key});
        }
        return json({error:"Not found."},404);
      }

      if (path.startsWith("/media/") && req.method === "GET") {
        if (!(await hasEntry(req,env)) && !(await currentUser(req,env))) return new Response("Private access required.",{status:401});
        if (!env.MEDIA) return new Response("Media storage is temporarily unavailable.",{status:503});
        const key = decodeURIComponent(path.slice("/media/".length));
        const object = await env.MEDIA.get(key);
        if (!object) return new Response("Not found.",{status:404});
        const h = new Headers();
        object.writeHttpMetadata(h);
        h.set("etag",object.httpEtag);
        h.set("Cache-Control","private, max-age=3600");
        return new Response(object.body,{headers:h});
      }

      return env.ASSETS.fetch(req);
    } catch (error) {
      return json({error:"Server error.",detail:error instanceof Error?error.message:"Unknown error"},500);
    }
  }
};
