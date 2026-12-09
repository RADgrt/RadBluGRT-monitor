import {getStore} from "@netlify/blobs";
import crypto from "node:crypto";
import seed from "./seed.json";
const DEFN=[{"id":"cn2025-03","from":"2025-03-01","to":"2025-03-31","kind":"chem","text":"Chemicals not added for 0 day(s) this month (as per monthly sheet)"},{"id":"cn2025-04","from":"2025-04-01","to":"2025-04-30","kind":"chem","text":"Chemicals not added for 0 day(s) this month (as per monthly sheet)"},{"id":"cn2025-05","from":"2025-05-01","to":"2025-05-31","kind":"chem","text":"Chemicals not added for 0 day(s) this month (as per monthly sheet)"},{"id":"cn2025-06","from":"2025-06-01","to":"2025-06-30","kind":"chem","text":"Chemicals not added for 2 day(s) this month (as per monthly sheet)"},{"id":"cn2025-07","from":"2025-07-01","to":"2025-07-31","kind":"chem","text":"Chemicals not added for 0 day(s) this month (as per monthly sheet)"},{"id":"cn2025-08","from":"2025-08-01","to":"2025-08-31","kind":"chem","text":"Chemicals not added for 5 day(s) this month (as per monthly sheet)"},{"id":"cn2025-09","from":"2025-09-01","to":"2025-09-30","kind":"chem","text":"Chemicals not added for 7 day(s) this month (as per monthly sheet)"},{"id":"cn2025-10","from":"2025-10-01","to":"2025-10-31","kind":"chem","text":"Chemicals not added for 2 day(s) this month (as per monthly sheet)"},{"id":"cn2025-11","from":"2025-11-01","to":"2025-11-30","kind":"chem","text":"Chemicals not added for 0 day(s) this month (as per monthly sheet)"},{"id":"cn2025-12","from":"2025-12-01","to":"2025-12-31","kind":"chem","text":"Chemicals not added for 13 day(s) this month (as per monthly sheet)"},{"id":"cn2026-01","from":"2026-01-01","to":"2026-01-31","kind":"chem","text":"Chemicals not added for 0 day(s) this month (as per monthly sheet)"},{"id":"cn2026-02","from":"2026-02-01","to":"2026-02-28","kind":"chem","text":"Chemicals not added for 9 day(s) this month (as per monthly sheet)"},{"id":"cn2026-03","from":"2026-03-01","to":"2026-03-31","kind":"chem","text":"Chemicals not added for 0 day(s) this month (as per monthly sheet)"},{"id":"cn2026-04","from":"2026-04-01","to":"2026-04-30","kind":"chem","text":"Chemicals not added for 6 day(s) this month (as per monthly sheet)"}];
const DEFCHW={params:[],samples:{}};
const DEF={open:{date:"2026-11-30"},sup:[]};
export const config={path:"/api"};
const hp=(p,s)=>crypto.scryptSync(p,s,32).toString("hex");
const mk=p=>{const s=crypto.randomBytes(8).toString("hex");return{s,h:hp(p,s)}};
const ist=(o=0)=>new Date(Date.now()+19800000-o*864e5).toISOString().slice(0,10);
export default async req=>{
  const b=await req.json().catch(()=>({})),st=getStore("atria"),J=(o,c=200)=>Response.json(o,{status:c});
  let users=await st.get("users",{type:"json"}),cfg=await st.get("cfg",{type:"json"});
  if(!users||!cfg){users={admin:mk("Grt@Adm26"),tech:mk("Grt@Tech26"),customer:mk("Grt@Cust26")};
    cfg={sec:crypto.randomBytes(24).toString("hex"),sug:{},rep:{}};
    await st.setJSON("users",users);await st.setJSON("cfg",cfg);await st.setJSON("recs",seed)}
  const sg=d=>crypto.createHmac("sha256",cfg.sec).update(d).digest("hex");
  if(b.a==="login"){const u=users[b.role];
    if(!u||hp(String(b.pw||""),u.s)!==u.h)return J({e:"Wrong password"},401);
    const p=Buffer.from(JSON.stringify({r:b.role,x:Date.now()+12*36e5})).toString("base64");
    return J({t:p+"."+sg(p),role:b.role})}
  let role;try{const[p,s]=String(b.t).split(".");if(sg(p)!==s)throw 0;const d=JSON.parse(Buffer.from(p,"base64"));if(d.x<Date.now())throw 0;role=d.r}catch{return J({e:"auth"},401)}
  const adm=role==="admin",recs=await st.get("recs",{type:"json"})||[];
  if(b.a==="get")return J({role,recs:role==="tech"?recs.filter(r=>r.date>=ist(1)):recs,sug:cfg.sug,chw:role==="tech"?undefined:(cfg.chw||DEFCHW),notes:role==="tech"?undefined:(cfg.notes||DEFN),stk:role==="tech"?undefined:(cfg.stk||structuredClone(DEF)),rep:Object.keys(cfg.rep).sort()});
  if(b.a==="rep")return J({d:await st.get("rep-"+b.m)});
  if(b.a==="save"&&(adm||role==="tech")){const r=b.r;
    if(!r||!/^\d{4}-\d{2}-\d{2}$/.test(r.date))return J({e:"Bad date"},400);
    if(!adm&&r.date!==ist()&&r.date!==ist(1))return J({e:"Tech can only enter today's or yesterday's data"},403);
    const o=recs.filter(x=>x.date!==r.date);o.push({date:r.date,c:r.c||{},v:r.v||{},notes:String(r.notes||"")});
    o.sort((x,y)=>x.date<y.date?-1:1);await st.setJSON("recs",o);return J({ok:1})}
  if(!adm)return J({e:"Not allowed"},403);
  if(b.a==="del"){await st.setJSON("recs",recs.filter(x=>x.date!==b.date));return J({ok:1})}
  if(b.a==="pw"){if(!users[b.role]||String(b.pw||"").length<6)return J({e:"Password min 6 characters"},400);
    users[b.role]=mk(b.pw);await st.setJSON("users",users);return J({ok:1})}
  if(b.a==="sug"){cfg.sug[b.m]=String(b.text||"");await st.setJSON("cfg",cfg);return J({ok:1})}
  if(b.a==="up"){if(!/^\d{4}-\d{2}$/.test(b.m)||b.d.length>5.5e6)return J({e:"Bad month or file over ~4 MB"},400);
    await st.set("rep-"+b.m,b.d);cfg.rep[b.m]=1;await st.setJSON("cfg",cfg);return J({ok:1})}
  const SK=()=>cfg.stk=cfg.stk||structuredClone(DEF),DT=/^\d{4}-\d{2}-\d{2}$/;
  if(b.a==="stk"){const o=b.open||{};if(!DT.test(o.date))return J({e:"Bad date"},400);
    const n={date:o.date};for(const k of["org","alg","algp","phr","bio","sch","bch"])if(o[k]!=null&&isFinite(+o[k]))n[k]=+o[k];
    SK().open=n;await st.setJSON("cfg",cfg);return J({ok:1,stk:cfg.stk})}
  if(b.a==="sup"){const u=b.u||{};if(!DT.test(u.date)||!["org","alg","algp","phr","bio","sch","bch"].includes(u.chem)||!(+u.qty>0))return J({e:"Bad entry"},400);
    SK().sup.push({id:crypto.randomUUID(),date:u.date,chem:u.chem,qty:+u.qty,note:String(u.note||"").slice(0,100)});await st.setJSON("cfg",cfg);return J({ok:1,stk:cfg.stk})}
  if(b.a==="supdel"){SK().sup=cfg.stk.sup.filter(x=>x.id!==b.id);await st.setJSON("cfg",cfg);return J({ok:1,stk:cfg.stk})}
  const NT=()=>cfg.notes=cfg.notes||structuredClone(DEFN);
  if(b.a==="note"){const u=b.u||{};if(!DT.test(u.from)||!DT.test(u.to)||!String(u.text||"").trim())return J({e:"Bad entry"},400);
    NT().push({id:crypto.randomUUID(),from:u.from,to:u.to,kind:["chem","visit","other"].includes(u.kind)?u.kind:"other",text:String(u.text).slice(0,300)});await st.setJSON("cfg",cfg);return J({ok:1,notes:cfg.notes})}
  if(b.a==="notedel"){cfg.notes=NT().filter(x=>x.id!==b.id);await st.setJSON("cfg",cfg);return J({ok:1,notes:cfg.notes})}
  if(b.a==="chw"){const c=b.chw||{};if(!c.samples||typeof c.samples!=="object"||Object.keys(c.samples).length>400)return J({e:"Bad file"},400);
    const old=cfg.chw||structuredClone(DEFCHW),sm={...old.samples};for(const[d,v]of Object.entries(c.samples))if(DT.test(d)&&v&&typeof v==="object")sm[d]=v;
    cfg.chw={params:Array.isArray(c.params)&&c.params.length?c.params.slice(0,30):old.params,samples:sm,uploaded:new Date().toISOString().slice(0,10)};await st.setJSON("cfg",cfg);return J({ok:1,chw:cfg.chw})}
  return J({e:"Unknown"},400)};
