let DB = { users:{}, secrets:{}, inbox:{}, waitReply:{}, waitSupport:{}, waitBroadcast:{}, chattingWith:{}, waitingRandom:null, secretCount:0, refs:{}, referredBy:{}, channels:["@PremiumNestNG"], pendingSecret:{} };
const ADMIN_ID = "6477524671";
const FREE_LIMIT = 100;
const MAX_PER_BOX = 100;
const BOT_USER = "AnonymousNestNG_bot";
const BOT_DESC = "👻 AnonymousNest — Send secret messages, photos & voice notes. No name shown. Join channels to view message. Reply 100 times, both ways.";

function kbMain(){ return { inline_keyboard: [
  [{ text:"⭐ 𝐆𝐄𝐓 𝐏𝐑𝐄𝐌𝐈𝐔𝐌", url:"https://t.me/PremiumNestNG_bot" }],
  [{ text:"✉️ 𝐂𝐑𝐄𝐀𝐓𝐄", callback_data:"create" }, { text:"📥 𝐈𝐍𝐁𝐎𝐗", callback_data:"inbox" }],
  [{ text:"🔗 𝐌𝐘 𝐋𝐈𝐍𝐊𝐒", callback_data:"mylinks" }, { text:"💬 𝐂𝐇𝐀𝐓", callback_data:"random" }],
  [{ text:"👥 𝐑𝐄𝐅𝐄𝐑", callback_data:"refer" }, { text:"🏆 𝐓𝐎𝐏", callback_data:"top" }],
  [{ text:"🆘 𝐒𝐔𝐏𝐏𝐎𝐑𝐓", callback_data:"support" }, { text:"❓ 𝐇𝐎𝐖", callback_data:"howto" }]
]}; }
const BACK_BTN = { text:"🔙 𝐁𝐀𝐂𝐊", callback_data:"back" };
function txtMain(name, refCount, used, limit){ return "<b>👻 𝐀𝐍𝐎𝐍𝐘𝐌𝐎𝐔𝐒𝐍𝐄𝐒𝐓</b>\n\nHi "+name+" 👋\n\n<blockquote>"+BOT_DESC+"</blockquote>\n\n<b>✍️ Type ANY message — text, numbers, photo, voice — I make secret link.</b>\n\n🔗 <b>Links: "+used+" / "+limit+"</b>\n👥 <b>Referrals: "+refCount+"</b>\n📩 <b>Each link = 100 + 100 replies both ways</b>"; }
async function call(TOKEN, method, body){ try{ const r=await fetch("https://api.telegram.org/bot"+TOKEN+"/"+method,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}); return await r.json(); }catch(e){ return {}; } }
async function checkAllJoined(TOKEN, userId){ if(String(userId)===String(ADMIN_ID)) return []; const notJoined=[]; for(const ch of DB.channels){ try{ const r=await call(TOKEN,"getChatMember",{chat_id:ch,user_id:userId}); const s=r && r.result ? r.result.status : ""; if(!["member","administrator","creator"].includes(s)) notJoined.push(ch); }catch(e){ notJoined.push(ch); } } return notJoined; }
function kbForceJoin(notJoined, allChannels){ const rows=[]; allChannels.forEach((ch, i)=>{ const isMissing = notJoined.includes(ch); rows.push([{ text:(isMissing ? "🔒 " : "✅ ") + "channel"+(i+1), url:"https://t.me/"+ch.replace("@","") }]); }); rows.push([{ text:"✅ 𝐈 𝐉𝐎𝐈𝐍𝐄𝐃 𝐀𝐋𝐋", callback_data:"check_join" }]); return { inline_keyboard: rows }; }
function channelListText(channels){ return channels.map((c,i)=>"<b>channel"+(i+1)+"</b>").join("\n"); }
function listChannels(){ return DB.channels.length ? DB.channels.map((c,i)=>"<b>channel"+(i+1)+"</b>").join("\n") : "No channels yet"; }
function sleep(ms){ return new Promise(r=>setTimeout(r,ms)); }
async function animateLink(TOKEN, chatId, msgId){ const frames=["⏳ 𝐆𝐄𝐍𝐄𝐑𝐀𝐓𝐈𝐍𝐆...","⌛ 𝐂𝐑𝐄𝐀𝐓𝐈𝐍𝐆 𝐋𝐈𝐍𝐊...","✅ 𝐋𝐈𝐍𝐊 𝐑𝐄𝐀𝐃𝐘!"]; for(const f of frames){ try{ await call(TOKEN,"editMessageText",{chat_id:chatId,message_id:msgId,text:"<b>"+f+"</b>",parse_mode:"HTML"}); await sleep(300); }catch(e){} } }
function encodeTxt(t){ try{ return Buffer.from(t,"utf-8").toString("base64").replace(/\+/g,"-").replace(/\//g,"_").replace(/=/g,""); }catch(e){ return ""; } }
function decodeTxt(s){ try{ let b=s.replace(/-/g,"+").replace(/_/g,"/"); while(b.length%4) b+="="; return Buffer.from(b,"base64").toString("utf-8"); }catch(e){ return ""; } }
function saveToInbox(ownerId, code, kind, text){ if(!DB.inbox[ownerId]) DB.inbox[ownerId]=[]; DB.inbox[ownerId].push({code:code, kind:kind, text:text||"", time:Date.now()}); if(DB.inbox[ownerId].length>50) DB.inbox[ownerId]=DB.inbox[ownerId].slice(-50); }
async function showSecret(TOKEN, chatId, sec){
  if(sec.type==="photo"){ await call(TOKEN,"sendPhoto",{chat_id:chatId,photo:sec.file_id,caption:"<b>👻 𝐒𝐄𝐂𝐑𝐄𝐓 𝐏𝐇𝐎𝐓𝐎!</b>\n\n<blockquote>"+BOT_DESC+"</blockquote>"+(sec.text?"\n\n<blockquote>"+sec.text+"</blockquote>":""),parse_mode:"HTML"}); }
  else if(sec.type==="voice"){ await call(TOKEN,"sendVoice",{chat_id:chatId,voice:sec.file_id,caption:"<b>👻 𝐒𝐄𝐂𝐑𝐄𝐓 𝐕𝐎𝐈𝐂𝐄!</b>\n\n<blockquote>"+BOT_DESC+"</blockquote>",parse_mode:"HTML"}); }
  else { await call(TOKEN,"sendMessage",{chat_id:chatId,text:"<b>👻 𝐒𝐄𝐂𝐑𝐄𝐓 𝐌𝐄𝐒𝐒𝐀𝐆𝐄!</b>\n\n<blockquote>"+BOT_DESC+"</blockquote>\n\n<blockquote>"+sec.text+"</blockquote>",parse_mode:"HTML"}); }
}
async function openSecretBox(TOKEN, chatId, userId, code, sec){
  await showSecret(TOKEN, chatId, sec);
  DB.waitReply[userId]={owner:sec.owner,code:code,who:"opener"};
  await call(TOKEN,"sendMessage",{chat_id:chatId,text:"<b>💬 𝐒𝐄𝐂𝐑𝐄𝐓 𝐁𝐎𝐗 𝐎𝐏𝐄𝐍!</b>\n\n<blockquote>"+BOT_DESC+"</blockquote>\n\n<blockquote>Send up to 100 messages now — text, numbers, photo, voice. Owner can reply back.</blockquote>",parse_mode:"HTML",reply_markup:{inline_keyboard:[[{text:"❌ 𝐂𝐋𝐎𝐒𝐄 𝐁𝐎𝐗",callback_data:"close_box"}],[{text:"✉️ 𝐂𝐑𝐄𝐀𝐓𝐄 𝐌𝐘 𝐎𝐖𝐍",callback_data:"create"}]]}});
  if(sec.owner && String(sec.owner)!==String(userId)) await call(TOKEN,"sendMessage",{chat_id:sec.owner,text:"<b>👀 𝐒𝐎𝐌𝐄𝐎𝐍𝐄 𝐎𝐏𝐄𝐍𝐄𝐃 𝐘𝐎𝐔𝐑 𝐋𝐈𝐍𝐊!</b>\n\n<blockquote>They can now send you 100 messages. Check 📥 INBOX.</blockquote>",parse_mode:"HTML",reply_markup:{inline_keyboard:[[{text:"📥 𝐈𝐍𝐁𝐎𝐗",callback_data:"inbox"}]]}});
}

export default async function handler(req, res){
  try{
    const TOKEN = process.env.BOT_TOKEN || "";
    if(req.method==="GET"){ return res.status(200).json({ok:true,live:true,bot:"AnonymousNest",token:TOKEN?"FOUND":"MISSING"}); }
    if(req.method!=="POST") return res.status(200).send("ok");
    const u=req.body||{};
    if(!TOKEN) return res.status(200).send("ok");
    const send=(c,t,k)=>call(TOKEN,"sendMessage",{chat_id:c,text:t,parse_mode:"HTML",reply_markup:k});
    const edit=(c,m,t,k)=>call(TOKEN,"editMessageText",{chat_id:c,message_id:m,text:t,parse_mode:"HTML",reply_markup:k});
    const ans=(id,t)=>call(TOKEN,"answerCallbackQuery",{callback_query_id:id,text:t||""});
    const isAdmin=(id)=>String(id)===String(ADMIN_ID);
    const refCount=(userId)=> (DB.refs[userId]||[]).length;
    const mySecretsCount=(userId)=> Object.values(DB.secrets).filter(s=>String(s.owner)===String(userId)).length;
    const myLimit=(userId)=> isAdmin(userId) ? 9999 : FREE_LIMIT + refCount(userId);
    const makeSecret=(ownerId, type, text, file_id)=>{ DB.secretCount++; const code="S"+DB.secretCount+"X"+String(ownerId).slice(-4); DB.secrets[code]={owner:ownerId,type:type,text:text||"",file_id:file_id||"",time:Date.now(),msgCount:0,lastSender:null}; return {code:code, link:"https://t.me/"+BOT_USER+"?start=secret_"+code}; };
    const refLink=(userId)=> "https://t.me/"+BOT_USER+"?start=ref_"+userId;
    const clearStates=(userId)=>{ DB.waitReply[userId]=null; DB.waitSupport[userId]=false; DB.waitBroadcast[userId]=false; };
    async function checkLimit(chatId, userId){ const used=mySecretsCount(userId); const limit=myLimit(userId); if(used >= limit){ await send(chatId,"<b>🔒 𝐋𝐈𝐌𝐈𝐓 𝐑𝐄𝐀𝐂𝐇𝐄𝐃!</b>\n\n<b>You used "+used+" / "+limit+" links.</b>\n\n<code>"+refLink(userId)+"</code>",{inline_keyboard:[[{text:"👥 𝐑𝐄𝐅𝐄𝐑",callback_data:"refer"}],[BACK_BTN]]}); return false; } return true; }
    if(u.message){
      const m=u.message; const chatId=m.chat.id; const userId=m.from.id; const text=m.text||""; const caption=m.caption||"";
      const name=m.from.first_name||"Guest"; const uname=m.from.username?"@"+m.from.username:name;
      if(!DB.users[userId]) DB.users[userId]={name:name,username:uname,id:userId};
      if(text==="/cancel" || text==="/menu"){ clearStates(userId); delete DB.chattingWith[userId]; delete DB.pendingSecret[userId]; await send(chatId,txtMain(name, refCount(userId), mySecretsCount(userId), myLimit(userId)),kbMain()); return res.status(200).send("ok"); }
      if(isAdmin(userId) && text.startsWith("/addchannel")){ const ch=(text.split(" ")[1]||"").trim(); if(!ch.startsWith("@")){ await send(chatId,"<b>❌ Use:</b>\n<code>/addchannel @ChannelName</code>",kbMain()); return res.status(200).send("ok"); } if(!DB.channels.includes(ch)) DB.channels.push(ch); await send(chatId,"<b>✅ 𝐂𝐇𝐀𝐍𝐍𝐄𝐋 𝐀𝐃𝐃𝐄𝐃!</b>\n\n"+listChannels(),kbMain()); return res.status(200).send("ok"); }
      if(isAdmin(userId) && text.startsWith("/delchannel")){ const ch=(text.split(" ")[1]||"").trim(); DB.channels=DB.channels.filter(c=>c!==ch); await send(chatId,"<b>✅ 𝐂𝐇𝐀𝐍𝐍𝐄𝐋 𝐑𝐄𝐌𝐎𝐕𝐄𝐃!</b>\n\n"+listChannels(),kbMain()); return res.status(200).send("ok"); }
      if(isAdmin(userId) && text==="/channels"){ await send(chatId,"<b>📢 𝐅𝐎𝐑𝐂𝐄-𝐉𝐎𝐈𝐍 𝐂𝐇𝐀𝐍𝐍𝐄𝐋𝐒 ("+DB.channels.length+")</b>\n\n"+listChannels(),kbMain()); return res.status(200).send("ok"); }
      if(isAdmin(userId) && text==="/admin"){ await send(chatId,"<b>🔐 𝐀𝐃𝐌𝐈𝐍</b>\n\n👥 Users: "+Object.keys(DB.users).length+"\n✉️ Secrets: "+Object.keys(DB.secrets).length+"\n📢 Channels:\n"+listChannels(),{inline_keyboard:[[{text:"📢 𝐁𝐑𝐎𝐀𝐃𝐂𝐀𝐒𝐓",callback_data:"admin_broadcast"}],[BACK_BTN]]}); return res.status(200).send("ok"); }
      if(text.startsWith("/reply") && isAdmin(userId)){ const parts=text.split(" "); const targetId=parts[1]; const replyMsg=parts.slice(2).join(" "); if(targetId && replyMsg){ await send(targetId,"<b>💬 𝐒𝐔𝐏𝐏𝐎𝐑𝐓 𝐑𝐄𝐏𝐋𝐘</b>\n\n<blockquote>"+replyMsg+"</blockquote>",{inline_keyboard:[[{text:"🆘 𝐑𝐄𝐏𝐋𝐘",callback_data:"support"}],[BACK_BTN]]}); await send(chatId,"<b>✅ 𝐒𝐄𝐍𝐓</b>",kbMain()); } return res.status(200).send("ok"); }
      if(DB.waitBroadcast[userId] && text && !text.startsWith("/")){ DB.waitBroadcast[userId]=false; let sent=0; for(const uid of Object.keys(DB.users)){ try{ await send(uid,"<b>📢 𝐀𝐍𝐎𝐍𝐘𝐌𝐎𝐔𝐒𝐍𝐄𝐒𝐓</b>\n\n<blockquote>"+text+"</blockquote>",kbMain()); sent++; }catch(e){} } await send(chatId,"<b>✅ 𝐁𝐑𝐎𝐀𝐃𝐂𝐀𝐒𝐓 𝐓𝐎 "+sent+"</b>",kbMain()); return res.status(200).send("ok"); }
      if(DB.waitSupport[userId] && text && !text.startsWith("/")){ DB.waitSupport[userId]=false; await send(chatId,"<b>✅ 𝐒𝐄𝐍𝐓 𝐓𝐎 𝐒𝐔𝐏𝐏𝐎𝐑𝐓!</b>",{inline_keyboard:[[BACK_BTN]]}); await send(ADMIN_ID,"<b>🆘 𝐒𝐔𝐏𝐏𝐎𝐑𝐓</b>\n\nFrom: "+uname+" ( <code>"+userId+"</code> )\n\n<blockquote>"+text+"</blockquote>\n\n<code>/reply "+userId+" your message</code>"); return res.status(200).send("ok"); }
      if(m.voice && DB.chattingWith[userId]){ await call(TOKEN,"sendVoice",{chat_id:DB.chattingWith[userId],voice:m.voice.file_id,caption:"<b>🎤 𝐀𝐍𝐎𝐍𝐘𝐌𝐎𝐔𝐒 𝐕𝐎𝐈𝐂𝐄</b>",parse_mode:"HTML",reply_markup:{inline_keyboard:[[{text:"❌ 𝐄𝐍𝐃",callback_data:"end_chat"}]]}}); return res.status(200).send("ok"); }
      if(DB.chattingWith[userId] && text && !text.startsWith("/")){ await send(DB.chattingWith[userId],"<b>👻 𝐀𝐍𝐎𝐍𝐘𝐌𝐎𝐔𝐒:</b>\n\n<blockquote>"+text+"</blockquote>",{inline_keyboard:[[{text:"❌ 𝐄𝐍𝐃",callback_data:"end_chat"}]]}); return res.status(200).send("ok"); }
      if(DB.waitReply[userId]){
        const info=DB.waitReply[userId]; const sec=DB.secrets[info.code]; const targetId = info.owner; const cnt = sec ? ((sec.msgCount=(sec.msgCount||0)+1)) : 1;
        if(sec && cnt>MAX_PER_BOX*2){ await send(chatId,"<b>🔒 𝐁𝐎𝐗 𝐅𝐔𝐋𝐋</b>",kbMain()); DB.waitReply[userId]=null; return res.status(200).send("ok"); }
        if(sec) sec.lastSender=userId; const isOwnerReply = String(userId)===String(sec ? sec.owner : ""); const label = isOwnerReply ? "💬 𝐎𝐖𝐍𝐄𝐑 𝐑𝐄𝐏𝐋𝐘" : "💬 𝐒𝐄𝐂𝐑𝐄𝐓 𝐑𝐄𝐏𝐋𝐘";
        if(text && !text.startsWith("/")){ saveToInbox(targetId, info.code, "text", text); await send(targetId,"<b>"+label+" ("+cnt+")</b>\n\n<blockquote>"+text+"</blockquote>\n\n<blockquote>Tap 📥 INBOX to see all. Tap 💬 REPLY BACK to reply.</blockquote>",{inline_keyboard:[[{text:"💬 𝐑𝐄𝐏𝐋𝐘 𝐁𝐀𝐂𝐊",callback_data:"replyback_"+info.code}],[{text:"📥 𝐈𝐍𝐁𝐎𝐗",callback_data:"inbox"}]]}); await send(chatId,"<b>✅ 𝐑𝐄𝐏𝐋𝐘 𝐒𝐄𝐍𝐓 ("+cnt+")</b>\n\n<blockquote>Keep typing to reply again. Send /cancel to create new link.</blockquote>",{inline_keyboard:[[{text:"❌ 𝐂𝐋𝐎𝐒𝐄 𝐁𝐎𝐗",callback_data:"close_box"}]]}); return res.status(200).send("ok"); }
        if(m.photo){ const fid=m.photo[m.photo.length-1].file_id; saveToInbox(targetId, info.code, "photo", caption||"Photo"); await call(TOKEN,"sendPhoto",{chat_id:targetId,photo:fid,caption:"<b>"+label+" — 𝐏𝐇𝐎𝐓𝐎 ("+cnt+")</b>"+(caption?"\n\n<blockquote>"+caption+"</blockquote>":""),parse_mode:"HTML",reply_markup:{inline_keyboard:[[{text:"💬 𝐑𝐄𝐏𝐋𝐘 𝐁𝐀𝐂𝐊",callback_data:"replyback_"+info.code}],[{text:"📥 𝐈𝐍𝐁𝐎𝐗",callback_data:"inbox"}]]}}); await send(chatId,"<b>✅ 𝐏𝐇𝐎𝐓𝐎 𝐑𝐄𝐏𝐋𝐘 𝐒𝐄𝐍𝐓 ("+cnt+")</b>",{inline_keyboard:[[{text:"❌ 𝐂𝐋𝐎𝐒𝐄 𝐁𝐎𝐗",callback_data:"close_box"}]]}); return res.status(200).send("ok"); }
        if(m.voice){ saveToInbox(targetId, info.code, "voice", "Voice note"); await call(TOKEN,"sendVoice",{chat_id:targetId,voice:m.voice.file_id,caption:"<b>"+label+" — 𝐕𝐎𝐈𝐂𝐄 ("+cnt+")</b>",parse_mode:"HTML",reply_markup:{inline_keyboard:[[{text:"💬 𝐑𝐄𝐏𝐋𝐘 𝐁𝐀𝐂𝐊",callback_data:"replyback_"+info.code}],[{text:"📥 𝐈𝐍𝐁𝐎𝐗",callback_data:"inbox"}]]}}); await send(chatId,"<b>✅ 𝐕𝐎𝐈𝐂𝐄 𝐑𝐄𝐏𝐋𝐘 𝐒𝐄𝐍𝐓 ("+cnt+")</b>",{inline_keyboard:[[{text:"❌ 𝐂𝐋𝐎𝐒𝐄 𝐁𝐎𝐗",callback_data:"close_box"}]]}); return res.status(200).send("ok"); }
      }
      // ===== AUTO-START: /start with param opens DIRECTLY, no extra press =====
      if(text.startsWith("/start")){
        const param=(text.split(" ")[1]||"").trim();
        // --- INVITE LINK: start=ref_xxx -> auto start + count referral + show menu ---
        if(param.startsWith("ref_")){
          const inviter=param.replace("ref_","");
          if(String(inviter)!==String(userId) && !DB.referredBy[userId]){
            DB.referredBy[userId]=inviter; DB.refs[inviter]=DB.refs[inviter]||[];
            if(!DB.refs[inviter].includes(String(userId))) DB.refs[inviter].push(String(userId));
            await send(inviter,"<b>🎉 𝐍𝐄𝐖 𝐑𝐄𝐅𝐄𝐑𝐑𝐀𝐋! +1 LINK UNLOCKED</b>",kbMain());
          }
          // AUTO-START: show menu immediately, don't wait for another press
          const notJoinedRef=await checkAllJoined(TOKEN,userId);
          if(notJoinedRef.length>0){ await send(chatId,"<b>🔒 𝐉𝐎𝐈𝐍 𝐓𝐇𝐄 𝐂𝐇𝐀𝐍𝐍𝐄𝐋𝐒 𝐓𝐎 𝐂𝐎𝐍𝐓𝐈𝐍𝐔𝐄</b>\n\n<blockquote>"+BOT_DESC+"</blockquote>\n\n"+channelListText(DB.channels),kbForceJoin(notJoinedRef, DB.channels)); return res.status(200).send("ok"); }
          await send(chatId,txtMain(name, refCount(userId), mySecretsCount(userId), myLimit(userId)),kbMain());
          await send(chatId,"<b>🎉 𝐖𝐄𝐋𝐂𝐎𝐌𝐄! +1 LINK FOR YOUR FRIEND UNLOCKED</b>\n\n<blockquote>Type any message now to create your own secret link.</blockquote>",{inline_keyboard:[[{text:"✉️ 𝐂𝐑𝐄𝐀𝐓𝐄",callback_data:"create"}],[BACK_BTN]]});
          return res.status(200).send("ok");
        }
        // --- SHORT TEXT LINK: start=txt_xxx -> auto open secret ---
        if(param.startsWith("txt_")){
          const decoded=decodeTxt(param.replace("txt_",""));
          const code="TXT"+Date.now(); DB.secrets[code]={owner:"0",type:"text",text:decoded,file_id:"",time:Date.now(),msgCount:0,lastSender:null};
          DB.pendingSecret[userId]="TXT:"+decoded;
          const notJoined=await checkAllJoined(TOKEN,userId);
          if(notJoined.length>0){ await send(chatId,"<b>🔒 𝐉𝐎𝐈𝐍 𝐓𝐇𝐄 𝐂𝐇𝐀𝐍𝐍𝐄𝐋𝐒 𝐓𝐎 𝐕𝐈𝐄𝐖 𝐓𝐇𝐄 𝐌𝐄𝐒𝐒𝐀𝐆𝐄</b>\n\n<blockquote>"+BOT_DESC+"</blockquote>\n\n"+channelListText(DB.channels),kbForceJoin(notJoined, DB.channels)); return res.status(200).send("ok"); }
          delete DB.pendingSecret[userId];
          await openSecretBox(TOKEN, chatId, userId, code, DB.secrets[code]);
          return res.status(200).send("ok");
        }
        // --- SECRET LINK: start=secret_xxx -> auto open secret ---
        if(param.startsWith("secret_")){
          const code=param.replace("secret_",""); const sec=DB.secrets[code];
          if(!sec){ await send(chatId,"<b>❌ 𝐋𝐈𝐍𝐊 𝐄𝐗𝐏𝐈𝐑𝐄𝐃 — Ask sender to send new link</b>",kbMain()); return res.status(200).send("ok"); }
          if(String(sec.owner)===String(userId)){ await send(chatId,"<b>👻 𝐘𝐎𝐔𝐑 𝐎𝐖𝐍 𝐋𝐈𝐍𝐊!</b>\n\n<blockquote>Share this link to others. Check 🔗 MY LINKS.</blockquote>",kbMain()); return res.status(200).send("ok"); }
          DB.pendingSecret[userId]=code;
          const notJoined=await checkAllJoined(TOKEN,userId);
          if(notJoined.length>0){ await send(chatId,"<b>🔒 𝐉𝐎𝐈𝐍 𝐓𝐇𝐄 𝐂𝐇𝐀𝐍𝐍𝐄𝐋𝐒 𝐓𝐎 𝐕𝐈𝐄𝐖 𝐓𝐇𝐄 𝐌𝐄𝐒𝐒𝐀𝐆𝐄</b>\n\n<blockquote>"+BOT_DESC+"</blockquote>\n\n<blockquote>Someone sent you a secret message. Join all channels below to unlock it.</blockquote>\n\n"+channelListText(DB.channels)+"\n\n<b>Missing "+notJoined.length+" / "+DB.channels.length+"</b>",kbForceJoin(notJoined, DB.channels)); return res.status(200).send("ok"); }
          delete DB.pendingSecret[userId];
          await openSecretBox(TOKEN, chatId, userId, code, sec);
          return res.status(200).send("ok");
        }
        // --- PLAIN /start -> auto show menu ---
        clearStates(userId); delete DB.pendingSecret[userId];
        const notJoined=await checkAllJoined(TOKEN,userId); if(notJoined.length>0){ await send(chatId,"<b>🔒 𝐉𝐎𝐈𝐍 𝐓𝐇𝐄 𝐂𝐇𝐀𝐍𝐍𝐄𝐋𝐒 𝐓𝐎 𝐂𝐎𝐍𝐓𝐈𝐍𝐔𝐄</b>\n\n<blockquote>"+BOT_DESC+"</blockquote>\n\n"+channelListText(DB.channels),kbForceJoin(notJoined, DB.channels)); return res.status(200).send("ok"); }
        await send(chatId,txtMain(name, refCount(userId), mySecretsCount(userId), myLimit(userId)),kbMain());
        return res.status(200).send("ok");
      }
      if(!isAdmin(userId) && !text.startsWith("/addchannel") && !text.startsWith("/delchannel") && text!=="/channels"){ const notJoinedNow=await checkAllJoined(TOKEN,userId); if(notJoinedNow.length>0){ await send(chatId,"<b>🔒 𝐉𝐎𝐈𝐍 𝐓𝐇𝐄 𝐂𝐇𝐀𝐍𝐍𝐄𝐋𝐒 𝐓𝐎 𝐕𝐈𝐄𝐖 𝐓𝐇𝐄 𝐌𝐄𝐒𝐒𝐀𝐆𝐄</b>\n\n<blockquote>"+BOT_DESC+"</blockquote>\n\n"+channelListText(DB.channels),kbForceJoin(notJoinedNow, DB.channels)); return res.status(200).send("ok"); } }
      if(m.photo){ if(!(await checkLimit(chatId,userId))) return res.status(200).send("ok"); const fid=m.photo[m.photo.length-1].file_id; const loading=await send(chatId,"<b>⏳ 𝐆𝐄𝐍𝐄𝐑𝐀𝐓𝐈𝐍𝐆...</b>",null); if(loading && loading.result) await animateLink(TOKEN, chatId, loading.result.message_id); const s=makeSecret(userId,"photo",caption||"",fid); const msg="<b>✅ 𝐒𝐄𝐂𝐑𝐄𝐓 𝐏𝐇𝐎𝐓𝐎 𝐋𝐈𝐍𝐊 𝐑𝐄𝐀𝐃𝐘!</b>\n\n<code>"+s.link+"</code>\n\n<blockquote>"+BOT_DESC+"</blockquote>\n\n<b>Now check 🔗 MY LINKS — your link is saved there.</b>"; if(loading && loading.result) await edit(chatId, loading.result.message_id, msg,{inline_keyboard:[[{text:"🔗 𝐌𝐘 𝐋𝐈𝐍𝐊𝐒",callback_data:"mylinks"}],[{text:"📥 𝐈𝐍𝐁𝐎𝐗",callback_data:"inbox"}],[BACK_BTN]]}); else await send(chatId,msg,kbMain()); return res.status(200).send("ok"); }
      if(m.voice){ if(!(await checkLimit(chatId,userId))) return res.status(200).send("ok"); const loading=await send(chatId,"<b>⏳ 𝐆𝐄𝐍𝐄𝐑𝐀𝐓𝐈𝐍𝐆...</b>",null); if(loading && loading.result) await animateLink(TOKEN, chatId, loading.result.message_id); const s=makeSecret(userId,"voice",caption||"",m.voice.file_id); const msg="<b>✅ 𝐒𝐄𝐂𝐑𝐄𝐓 𝐕𝐎𝐈𝐂𝐄 𝐋𝐈𝐍𝐊 𝐑𝐄𝐀𝐃𝐘!</b>\n\n<code>"+s.link+"</code>\n\n<blockquote>"+BOT_DESC+"</blockquote>\n\n<b>Now check 🔗 MY LINKS — your link is saved there.</b>"; if(loading && loading.result) await edit(chatId, loading.result.message_id, msg,{inline_keyboard:[[{text:"🔗 𝐌𝐘 𝐋𝐈𝐍𝐊𝐒",callback_data:"mylinks"}],[{text:"📥 𝐈𝐍𝐁𝐎𝐗",callback_data:"inbox"}],[BACK_BTN]]}); else await send(chatId,msg,kbMain()); return res.status(200).send("ok"); }
      if(text && !text.startsWith("/")){ if(!(await checkLimit(chatId,userId))) return res.status(200).send("ok"); const loading=await send(chatId,"<b>⏳ 𝐆𝐄𝐍𝐄𝐑𝐀𝐓𝐈𝐍𝐆...</b>",null); if(loading && loading.result) await animateLink(TOKEN, chatId, loading.result.message_id); let link=""; let s=null; if(text.length<=35){ const enc=encodeTxt(text); link="https://t.me/"+BOT_USER+"?start=txt_"+enc; } else { s=makeSecret(userId,"text",text,""); link=s.link; } if(!s && text.length<=35){ DB.secretCount++; const code="S"+DB.secretCount+"X"+String(userId).slice(-4); DB.secrets[code]={owner:userId,type:"text",text:text,file_id:"",time:Date.now(),msgCount:0,lastSender:null}; s={link:link,code:code}; } const msg="<b>✅ 𝐒𝐄𝐂𝐑𝐄𝐓 𝐋𝐈𝐍𝐊 𝐑𝐄𝐀𝐃𝐘!</b>\n\n<code>"+link+"</code>\n\n<b>Your message:</b>\n<blockquote>"+text+"</blockquote>\n\n<blockquote>"+BOT_DESC+"</blockquote>\n\n<b>Now check 🔗 MY LINKS — your link is saved there.</b>"; if(loading && loading.result) await edit(chatId, loading.result.message_id, msg,{inline_keyboard:[[{text:"🔗 𝐌𝐘 𝐋𝐈𝐍𝐊𝐒",callback_data:"mylinks"}],[{text:"📥 𝐈𝐍𝐁𝐎𝐗",callback_data:"inbox"}],[BACK_BTN]]}); else await send(chatId,msg,kbMain()); return res.status(200).send("ok"); }
      if(text==="/support"){ DB.waitSupport[userId]=true; await send(chatId,"<b>🆘 𝐒𝐔𝐏𝐏𝐎𝐑𝐓</b>\n\n<blockquote>Type message now.</blockquote>",{inline_keyboard:[[BACK_BTN]]}); return res.status(200).send("ok"); }
    }
    if(u.callback_query){
      const q=u.callback_query; const chatId=q.message.chat.id; const userId=q.from.id; const data=q.data; const mid=q.message.message_id; const name=q.from.first_name||"Guest";
      if(!DB.users[userId]) DB.users[userId]={name:name,id:userId};
      if(data==="close_box"){ DB.waitReply[userId]=null; await edit(chatId,mid,"<b>❌ 𝐁𝐎𝐗 𝐂𝐋𝐎𝐒𝐄𝐃</b>\n\n<blockquote>Send /cancel to create new link.</blockquote>",kbMain()); await ans(q.id); return res.status(200).send("ok"); }
      if(data==="check_join"){ const notJoined=await checkAllJoined(TOKEN,userId); if(notJoined.length>0){ await ans(q.id,"❌ Join all first"); await edit(chatId,mid,"<b>🔒 𝐉𝐎𝐈𝐍 𝐓𝐇𝐄 𝐂𝐇𝐀𝐍𝐍𝐄𝐋𝐒 𝐓𝐎 𝐕𝐈𝐄𝐖 𝐓𝐇𝐄 𝐌𝐄𝐒𝐒𝐀𝐆𝐄</b>\n\n<blockquote>"+BOT_DESC+"</blockquote>\n\n"+channelListText(DB.channels)+"\n\n<b>Still missing "+notJoined.length+" / "+DB.channels.length+"</b>",kbForceJoin(notJoined, DB.channels)); return res.status(200).send("ok"); } const pending=DB.pendingSecret[userId]; if(pending){ delete DB.pendingSecret[userId]; if(String(pending).startsWith("TXT:")){ const txt=pending.replace("TXT:",""); const code="TXT"+Date.now(); DB.secrets[code]={owner:"0",type:"text",text:txt,file_id:"",time:Date.now(),msgCount:0,lastSender:null}; await ans(q.id,"✅ Verified! Opening..."); await edit(chatId,mid,"<b>✅ 𝐀𝐋𝐋 𝐉𝐎𝐈𝐍𝐄𝐃 — 𝐎𝐏𝐄𝐍𝐈𝐍𝐆 𝐌𝐄𝐒𝐒𝐀𝐆𝐄...</b>",null); await openSecretBox(TOKEN, chatId, userId, code, DB.secrets[code]); return res.status(200).send("ok"); } const sec=DB.secrets[pending]; if(sec){ await ans(q.id,"✅ Verified! Opening..."); await edit(chatId,mid,"<b>✅ 𝐀𝐋𝐋 𝐉𝐎𝐈𝐍𝐄𝐃 — 𝐎𝐏𝐄𝐍𝐈𝐍𝐆 𝐌𝐄𝐒𝐒𝐀𝐆𝐄...</b>",null); await openSecretBox(TOKEN, chatId, userId, pending, sec); return res.status(200).send("ok"); } } await edit(chatId,mid,txtMain(name, refCount(userId), mySecretsCount(userId), myLimit(userId)),kbMain()); await ans(q.id,"✅ Verified!"); return res.status(200).send("ok"); }
      if(data==="back"){ clearStates(userId); await edit(chatId,mid,txtMain(name, refCount(userId), mySecretsCount(userId), myLimit(userId)),kbMain()); await ans(q.id); return res.status(200).send("ok"); }
      if(data==="create"){ clearStates(userId); const used=mySecretsCount(userId); const limit=myLimit(userId); await edit(chatId,mid,"<b>✉️ 𝐂𝐑𝐄𝐀𝐓𝐄 𝐒𝐄𝐂𝐑𝐄𝐓</b>\n\n<blockquote>"+BOT_DESC+"</blockquote>\n\n<b>Links: "+used+" / "+limit+"</b>\n\n<blockquote>Send text, numbers, photo, or voice now.</blockquote>",{inline_keyboard:[[BACK_BTN]]}); await ans(q.id); return res.status(200).send("ok"); }
      if(data==="mylinks"){ const my=Object.entries(DB.secrets).filter(([c,s])=>String(s.owner)===String(userId)); if(my.length===0){ await edit(chatId,mid,"<b>🔗 𝐌𝐘 𝐋𝐈𝐍𝐊𝐒</b>\n\n<blockquote>"+BOT_DESC+"</blockquote>\n\n<b>No links yet. Type a message to create one.</b>",{inline_keyboard:[[{text:"✉️ 𝐂𝐑𝐄𝐀𝐓𝐄",callback_data:"create"}],[BACK_BTN]]}); } else{ let t="<b>🔗 𝐌𝐘 𝐋𝐈𝐍𝐊𝐒 ("+my.length+" / "+myLimit(userId)+")</b>\n\n<blockquote>"+BOT_DESC+"</blockquote>\n\n"; my.slice(-10).forEach(([c,s])=>{ t+="• <code>https://t.me/"+BOT_USER+"?start=secret_"+c+"</code>\n"+(s.type==="photo"?"🖼️ Photo":s.type==="voice"?"🎤 Voice":"✉️ "+(s.text||"").slice(0,40))+" — 💬 "+(s.msgCount||0)+" replies\n\n"; }); await edit(chatId,mid,t,{inline_keyboard:[[{text:"✉️ 𝐍𝐄𝐖",callback_data:"create"}],[{text:"📥 𝐈𝐍𝐁𝐎𝐗",callback_data:"inbox"}],[BACK_BTN]]}); } await ans(q.id); return res.status(200).send("ok"); }
      if(data==="inbox"){ const list=DB.inbox[userId]||[]; if(list.length===0){ await edit(chatId,mid,"<b>📥 𝐈𝐍𝐁𝐎𝐗 (0)</b>\n\n<blockquote>"+BOT_DESC+"</blockquote>\n\n<b>No messages yet.</b>\n\n<blockquote>When someone opens your link and sends message, it shows here.</blockquote>",{inline_keyboard:[[{text:"🔗 𝐌𝐘 𝐋𝐈𝐍𝐊𝐒",callback_data:"mylinks"}],[BACK_BTN]]}); } else{ let t="<b>📥 𝐈𝐍𝐁𝐎𝐗 ("+list.length+")</b>\n\n<blockquote>"+BOT_DESC+"</blockquote>\n\n"; list.slice(-10).forEach((it,i)=>{ if(it.kind==="photo") t+="<b>"+(i+1)+".</b> 🖼️ Photo\n"; else if(it.kind==="voice") t+="<b>"+(i+1)+".</b> 🎤 Voice note\n"; else t+="<b>"+(i+1)+".</b> <blockquote>"+(it.text||"").slice(0,100)+"</blockquote>\n"; t+="💬 <code>Reply with button below</code>\n\n"; }); const last=list[list.length-1]; await edit(chatId,mid,t,{inline_keyboard:[[{text:"💬 𝐑𝐄𝐏𝐋𝐘 𝐁𝐀𝐂𝐊",callback_data:"replyback_"+last.code}],[{text:"🔗 𝐌𝐘 𝐋𝐈𝐍𝐊𝐒",callback_data:"mylinks"}],[BACK_BTN]]}); } await ans(q.id); return res.status(200).send("ok"); }
      if(data==="refer"){ await edit(chatId,mid,"<b>👥 𝐑𝐄𝐅𝐄𝐑</b>\n\n<blockquote>"+BOT_DESC+"</blockquote>\n\n<code>"+refLink(userId)+"</code>",{inline_keyboard:[[{text:"✉️ 𝐂𝐑𝐄𝐀𝐓𝐄",callback_data:"create"}],[BACK_BTN]]}); await ans(q.id); return res.status(200).send("ok"); }
      if(data==="top"){ const sorted=Object.entries(DB.refs).sort((a,b)=>b[1].length-a[1].length).slice(0,5); let t="<b>🏆 𝐓𝐎𝐏</b>\n\n"; if(sorted.length===0) t+="No referrals yet."; sorted.forEach(([uid,arr],i)=>{ t+="<b>"+(i+1)+".</b> <code>"+uid+"</code> — <b>"+arr.length+"</b>\n"; }); await edit(chatId,mid,t,{inline_keyboard:[[{text:"👥 𝐑𝐄𝐅𝐄𝐑",callback_data:"refer"}],[BACK_BTN]]}); await ans(q.id); return res.status(200).send("ok"); }
      if(data==="howto"){ await edit(chatId,mid,"<b>𝐇𝐎𝐖 𝐈𝐓 𝐖𝐎𝐑𝐊𝐒</b>\n\n<blockquote>"+BOT_DESC+"</blockquote>\n\n1. Send text / photo / voice → Link → Saved in MY LINKS\n2. They click link → Start → Join channel1, channel2 → Message opens\n3. They reply → Saved in your INBOX\n4. You tap 💬 REPLY BACK → Reply to any message",{inline_keyboard:[[{text:"✉️ 𝐂𝐑𝐄𝐀𝐓𝐄",callback_data:"create"}],[BACK_BTN]]}); await ans(q.id); return res.status(200).send("ok"); }
      if(data==="support"){ DB.waitSupport[userId]=true; await edit(chatId,mid,"<b>🆘 𝐒𝐔𝐏𝐏𝐎𝐑𝐓</b>\n\n<blockquote>Type message now.</blockquote>",{inline_keyboard:[[BACK_BTN]]}); await ans(q.id); return res.status(200).send("ok"); }
      if(data==="random"){ clearStates(userId); if(DB.chattingWith[userId]){ await edit(chatId,mid,"<b>💬 𝐀𝐋𝐑𝐄𝐀𝐃𝐘 𝐈𝐍 𝐂𝐇𝐀𝐓</b>",{inline_keyboard:[[{text:"❌ 𝐄𝐍𝐃",callback_data:"end_chat"}]]}); await ans(q.id); return res.status(200).send("ok"); } if(DB.waitingRandom && String(DB.waitingRandom)!==String(userId)){ const partner=DB.waitingRandom; DB.waitingRandom=null; DB.chattingWith[userId]=partner; DB.chattingWith[partner]=userId; await edit(chatId,mid,"<b>💬 𝐂𝐎𝐍𝐍𝐄𝐂𝐓𝐄𝐃!</b>",{inline_keyboard:[[{text:"❌ 𝐄𝐍𝐃",callback_data:"end_chat"}]]}); await send(partner,"<b>💬 𝐂𝐎𝐍𝐍𝐄𝐂𝐓𝐄𝐃!</b>",{inline_keyboard:[[{text:"❌ 𝐄𝐍𝐃",callback_data:"end_chat"}]]}); } else { DB.waitingRandom=userId; await edit(chatId,mid,"<b>⏳ 𝐒𝐄𝐀𝐑𝐂𝐇𝐈𝐍𝐆...</b>",{inline_keyboard:[[{text:"❌ 𝐂𝐀𝐍𝐂𝐄𝐋",callback_data:"end_chat"}]]}); } await ans(q.id); return res.status(200).send("ok"); }
      if(data==="end_chat"){ const partner=DB.chattingWith[userId]; if(DB.waitingRandom===userId) DB.waitingRandom=null; if(partner){ delete DB.chattingWith[partner]; delete DB.chattingWith[userId]; await send(partner,"<b>❌ 𝐄𝐍𝐃𝐄𝐃</b>",kbMain()); } else { delete DB.chattingWith[userId]; } await edit(chatId,mid,"<b>❌ 𝐄𝐍𝐃𝐄𝐃</b>",kbMain()); await ans(q.id); return res.status(200).send("ok"); }
      if(data.startsWith("replyback_")){ const code=data.replace("replyback_",""); const sec=DB.secrets[code]; if(sec){ let target = sec.owner; if(String(userId)===String(sec.owner) && sec.lastSender){ target = sec.lastSender; } if(String(userId)!==String(sec.owner)){ target = sec.owner; } DB.waitReply[userId]={owner:target,code:code,who: String(userId)===String(sec.owner) ? "owner" : "opener"}; await edit(chatId,mid,"<b>💬 𝐑𝐄𝐏𝐋𝐘 𝐁𝐀𝐂𝐊 — BOX OPEN</b>\n\n<blockquote>"+BOT_DESC+"</blockquote>\n\n<blockquote>Type now. You can reply to ANY message — keep typing, it keeps sending. Send /cancel to stop.</blockquote>",{inline_keyboard:[[{text:"❌ 𝐂𝐋𝐎𝐒𝐄 𝐁𝐎𝐗",callback_data:"close_box"}],[BACK_BTN]]}); } await ans(q.id); return res.status(200).send("ok"); }
      if(data==="admin_broadcast" && isAdmin(userId)){ DB.waitBroadcast[userId]=true; await edit(chatId,mid,"<b>📢 𝐁𝐑𝐎𝐀𝐃𝐂𝐀𝐒𝐓</b>",{inline_keyboard:[[BACK_BTN]]}); await ans(q.id); return res.status(200).send("ok"); }
      await ans(q.id);
    }
    return res.status(200).send("ok");
  }catch(e){ return res.status(200).send("ok"); }
}
