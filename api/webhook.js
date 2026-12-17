let DB = { users:{}, secrets:{}, waitReply:{}, waitSupport:{}, waitBroadcast:{}, chattingWith:{}, waitingRandom:null, secretCount:0, refs:{}, referredBy:{}, channels:["@PremiumNestNG"], pendingSecret:{} };
const ADMIN_ID = "6477524671";
const FREE_LIMIT = 100;
const MAX_PER_BOX = 100;

function kbMain(){ return { inline_keyboard: [
  [{ text:"⭐ 𝐆𝐄𝐓 𝐏𝐑𝐄𝐌𝐈𝐔𝐌", url:"https://t.me/PremiumNestNG_bot" }],
  [{ text:"✉️ 𝐂𝐑𝐄𝐀𝐓𝐄", callback_data:"create" }, { text:"📥 𝐈𝐍𝐁𝐎𝐗", callback_data:"inbox" }],
  [{ text:"🔗 𝐌𝐘 𝐋𝐈𝐍𝐊𝐒", callback_data:"mylinks" }, { text:"💬 𝐂𝐇𝐀𝐓", callback_data:"random" }],
  [{ text:"👥 𝐑𝐄𝐅𝐄𝐑", callback_data:"refer" }, { text:"🏆 𝐓𝐎𝐏", callback_data:"top" }],
  [{ text:"🆘 𝐒𝐔𝐏𝐏𝐎𝐑𝐓", callback_data:"support" }, { text:"❓ 𝐇𝐎𝐖", callback_data:"howto" }]
]}; }
function txtMain(name, refCount, used, limit){ return "<b>👻 𝐀𝐍𝐎𝐍𝐘𝐌𝐎𝐔𝐒𝐍𝐄𝐒𝐓</b>\n\nHi "+name+" 👋\n\n<b>✍️ Type ANY message — text, numbers, photo, voice — I make secret link.</b>\n\n🔗 <b>Links Used: "+used+" / "+limit+"</b>\n👥 <b>Referrals: "+refCount+"</b>\n📩 <b>Each link = 100 messages box</b>\n\n<b>✅ Photo opens on link</b>\n<b>✅ Voice only - No call</b>"; }
async function call(TOKEN, method, body){ try{ const r=await fetch("https://api.telegram.org/bot"+TOKEN+"/"+method,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}); return await r.json(); }catch(e){ return {}; } }
async function checkAllJoined(TOKEN, userId){
  if(String(userId)===String(ADMIN_ID)) return [];
  const notJoined=[];
  for(const ch of DB.channels){
    try{ const r=await call(TOKEN,"getChatMember",{chat_id:ch,user_id:userId}); const s=r && r.result ? r.result.status : ""; if(!["member","administrator","creator"].includes(s)) notJoined.push(ch); }catch(e){ notJoined.push(ch); }
  }
  return notJoined;
}
// CHANNEL 1, CHANNEL 2, CHANNEL 3 - as many as you add
function kbForceJoin(notJoined, allChannels){
  const rows=[];
  // Show ALL channels numbered - so user sees Channel 1, Channel 2...
  allChannels.forEach((ch, i)=>{
    const isMissing = notJoined.includes(ch);
    rows.push([{ text:(isMissing ? "🔒 " : "✅ ") + "𝐂𝐇𝐀𝐍𝐍𝐄𝐋 "+(i+1)+" — "+ch.replace("@","").toUpperCase(), url:"https://t.me/"+ch.replace("@","") }]);
  });
  rows.push([{ text:"✅ 𝐈 𝐉𝐎𝐈𝐍𝐄𝐃 𝐀𝐋𝐋", callback_data:"check_join" }]);
  return { inline_keyboard: rows };
}
function channelListText(channels){
  return channels.map((c,i)=>"<b>Channel "+(i+1)+":</b> @"+c.replace("@","")).join("\n");
}
function listChannels(){ return DB.channels.length ? DB.channels.map((c,i)=>"<b>Channel "+(i+1)+":</b> <b>"+c.replace("@","")+"</b>").join("\n") : "No channels yet"; }
function sleep(ms){ return new Promise(r=>setTimeout(r,ms)); }
async function animateLink(TOKEN, chatId, msgId){
  const frames=["⏳ 𝐆𝐄𝐍𝐄𝐑𝐀𝐓𝐈𝐍𝐆...","⌛ 𝐂𝐑𝐄𝐀𝐓𝐈𝐍𝐆 𝐋𝐈𝐍𝐊...","✅ 𝐋𝐈𝐍𝐊 𝐑𝐄𝐀𝐃𝐘!"];
  for(const f of frames){ try{ await call(TOKEN,"editMessageText",{chat_id:chatId,message_id:msgId,text:"<b>"+f+"</b>",parse_mode:"HTML"}); await sleep(300); }catch(e){} }
}
async function showSecret(TOKEN, chatId, sec){
  if(sec.type==="photo"){
    await call(TOKEN,"sendPhoto",{chat_id:chatId,photo:sec.file_id,caption:"<b>👻 𝐒𝐄𝐂𝐑𝐄𝐓 𝐏𝐇𝐎𝐓𝐎!</b>"+(sec.text?"\n\n<blockquote>"+sec.text+"</blockquote>":""),parse_mode:"HTML"});
  } else if(sec.type==="voice"){
    await call(TOKEN,"sendVoice",{chat_id:chatId,voice:sec.file_id,caption:"<b>👻 𝐒𝐄𝐂𝐑𝐄𝐓 𝐕𝐎𝐈𝐂𝐄!</b>"+(sec.text?"\n\n<blockquote>"+sec.text+"</blockquote>":""),parse_mode:"HTML"});
  } else {
    await call(TOKEN,"sendMessage",{chat_id:chatId,text:"<b>👻 𝐒𝐄𝐂𝐑𝐄𝐓 𝐌𝐄𝐒𝐒𝐀𝐆𝐄!</b>\n\n<blockquote>"+sec.text+"</blockquote>",parse_mode:"HTML"});
  }
}
async function openSecretBox(TOKEN, chatId, userId, code, sec){
  await showSecret(TOKEN, chatId, sec);
  DB.waitReply[userId]={owner:sec.owner,code:code};
  await call(TOKEN,"sendMessage",{chat_id:chatId,text:"<b>💬 𝐒𝐄𝐂𝐑𝐄𝐓 𝐁𝐎𝐗 𝐎𝐏𝐄𝐍!</b>\n\n<blockquote>Send up to 100 messages now — text, numbers, photo, voice. All anonymous.\n\nType and send, keep sending.</blockquote>",parse_mode:"HTML",reply_markup:{inline_keyboard:[[{text:"❌ 𝐂𝐋𝐎𝐒𝐄 𝐁𝐎𝐗",callback_data:"close_box"}],[{text:"✉️ 𝐂𝐑𝐄𝐀𝐓𝐄 𝐌𝐘 𝐎𝐖𝐍",callback_data:"create"}]]}});
  await call(TOKEN,"sendMessage",{chat_id:sec.owner,text:"<b>👀 𝐒𝐎𝐌𝐄𝐎𝐍𝐄 𝐎𝐏𝐄𝐍𝐄𝐃 𝐘𝐎𝐔𝐑 𝐋𝐈𝐍𝐊!</b>\n\n<blockquote>They can now send you 100 messages.</blockquote>",parse_mode:"HTML",reply_markup:{inline_keyboard:[[{text:"📥 𝐈𝐍𝐁𝐎𝐗",callback_data:"inbox"}]]}});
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
    const makeSecret=(ownerId, type, text, file_id)=>{ DB.secretCount++; const code="S"+DB.secretCount+"X"+String(ownerId).slice(-4); DB.secrets[code]={owner:ownerId,type:type,text:text||"",file_id:file_id||"",time:Date.now(),msgCount:0}; return {code:code, link:"https://t.me/AnonymousNestNG_bot?start=secret_"+code}; };
    const refLink=(userId)=> "https://t.me/AnonymousNestNG_bot?start=ref_"+userId;
    const clearStates=(userId)=>{ DB.waitReply[userId]=null; DB.waitSupport[userId]=false; DB.waitBroadcast[userId]=false; };
    async function checkLimit(chatId, userId){
      const used=mySecretsCount(userId); const limit=myLimit(userId);
      if(used >= limit){
        await send(chatId,"<b>🔒 𝐋𝐈𝐌𝐈𝐓 𝐑𝐄𝐀𝐂𝐇𝐄𝐃!</b>\n\n<b>You used "+used+" / "+limit+" links.</b>\n\n<blockquote>👥 Refer 1 friend = +1 extra link</blockquote>\n\n<code>"+refLink(userId)+"</code>",{inline_keyboard:[[{text:"👥 𝐑𝐄𝐅𝐄𝐑",callback_data:"refer"}],[{text:"𝐁𝐀𝐂𝐊",callback_data:"back"}]]});
        return false;
      }
      return true;
    }
    if(u.message){
      const m=u.message; const chatId=m.chat.id; const userId=m.from.id; const text=m.text||""; const caption=m.caption||"";
      const name=m.from.first_name||"Guest"; const uname=m.from.username?"@"+m.from.username:name;
      if(!DB.users[userId]) DB.users[userId]={name:name,username:uname,id:userId};
      if(text==="/cancel" || text==="/menu"){ clearStates(userId); delete DB.chattingWith[userId]; delete DB.pendingSecret[userId]; await send(chatId,txtMain(name, refCount(userId), mySecretsCount(userId), myLimit(userId)),kbMain()); return res.status(200).send("ok"); }
      if(isAdmin(userId) && text.startsWith("/addchannel")){ const ch=(text.split(" ")[1]||"").trim(); if(!ch.startsWith("@")){ await send(chatId,"<b>❌ Use:</b>\n<code>/addchannel @ChannelName</code>",kbMain()); return res.status(200).send("ok"); } if(!DB.channels.includes(ch)) DB.channels.push(ch); await send(chatId,"<b>✅ 𝐂𝐇𝐀𝐍𝐍𝐄𝐋 𝐀𝐃𝐃𝐄𝐃!</b>\n\n"+listChannels(),kbMain()); return res.status(200).send("ok"); }
      if(isAdmin(userId) && text.startsWith("/delchannel")){ const ch=(text.split(" ")[1]||"").trim(); DB.channels=DB.channels.filter(c=>c!==ch); await send(chatId,"<b>✅ 𝐂𝐇𝐀𝐍𝐍𝐄𝐋 𝐑𝐄𝐌𝐎𝐕𝐄𝐃!</b>\n\n"+listChannels(),kbMain()); return res.status(200).send("ok"); }
      if(isAdmin(userId) && text==="/channels"){ await send(chatId,"<b>📢 𝐅𝐎𝐑𝐂𝐄-𝐉𝐎𝐈𝐍 𝐂𝐇𝐀𝐍𝐍𝐄𝐋𝐒 ("+DB.channels.length+")</b>\n\n"+listChannels(),kbMain()); return res.status(200).send("ok"); }
      if(isAdmin(userId) && text==="/admin"){ await send(chatId,"<b>🔐 𝐀𝐃𝐌𝐈𝐍</b>\n\n👥 Users: "+Object.keys(DB.users).length+"\n✉️ Secrets: "+Object.keys(DB.secrets).length+"\n📢 Channels:\n"+listChannels(),{inline_keyboard:[[{text:"📢 𝐁𝐑𝐎𝐀𝐃𝐂𝐀𝐒𝐓",callback_data:"admin_broadcast"}],[{text:"𝐁𝐀𝐂𝐊",callback_data:"back"}]]}); return res.status(200).send("ok"); }
      if(text.startsWith("/reply") && isAdmin(userId)){ const parts=text.split(" "); const targetId=parts[1]; const replyMsg=parts.slice(2).join(" "); if(targetId && replyMsg){ await send(targetId,"<b>💬 𝐒𝐔𝐏𝐏𝐎𝐑𝐓 𝐑𝐄𝐏𝐋𝐘</b>\n\n<blockquote>"+replyMsg+"</blockquote>",{inline_keyboard:[[{text:"🆘 𝐑𝐄𝐏𝐋𝐘",callback_data:"support"}],[{text:"𝐁𝐀𝐂𝐊",callback_data:"back"}]]}); await send(chatId,"<b>✅ 𝐒𝐄𝐍𝐓</b>",kbMain()); } return res.status(200).send("ok"); }
      if(DB.waitBroadcast[userId] && text && !text.startsWith("/")){ DB.waitBroadcast[userId]=false; let sent=0; for(const uid of Object.keys(DB.users)){ try{ await send(uid,"<b>📢 𝐀𝐍𝐎𝐍𝐘𝐌𝐎𝐔𝐒𝐍𝐄𝐒𝐓</b>\n\n<blockquote>"+text+"</blockquote>",kbMain()); sent++; }catch(e){} } await send(chatId,"<b>✅ 𝐁𝐑𝐎𝐀𝐃𝐂𝐀𝐒𝐓 𝐓𝐎 "+sent+"</b>",kbMain()); return res.status(200).send("ok"); }
      if(DB.waitSupport[userId] && text && !text.startsWith("/")){ DB.waitSupport[userId]=false; await send(chatId,"<b>✅ 𝐒𝐄𝐍𝐓 𝐓𝐎 𝐒𝐔𝐏𝐏𝐎𝐑𝐓!</b>",{inline_keyboard:[[{text:"𝐁𝐀𝐂𝐊",callback_data:"back"}]]}); await send(ADMIN_ID,"<b>🆘 𝐒𝐔𝐏𝐏𝐎𝐑𝐓</b>\n\nFrom: "+uname+" ( <code>"+userId+"</code> )\n\n<blockquote>"+text+"</blockquote>\n\n<code>/reply "+userId+" your message</code>"); return res.status(200).send("ok"); }
      if(m.voice && DB.chattingWith[userId]){ await call(TOKEN,"sendVoice",{chat_id:DB.chattingWith[userId],voice:m.voice.file_id,caption:"<b>🎤 𝐀𝐍𝐎𝐍𝐘𝐌𝐎𝐔𝐒 𝐕𝐎𝐈𝐂𝐄</b>",parse_mode:"HTML",reply_markup:{inline_keyboard:[[{text:"❌ 𝐄𝐍𝐃",callback_data:"end_chat"}]]}}); return res.status(200).send("ok"); }
      if(DB.chattingWith[userId] && text && !text.startsWith("/")){ await send(DB.chattingWith[userId],"<b>👻 𝐀𝐍𝐎𝐍𝐘𝐌𝐎𝐔𝐒:</b>\n\n<blockquote>"+text+"</blockquote>",{inline_keyboard:[[{text:"❌ 𝐄𝐍𝐃",callback_data:"end_chat"}]]}); return res.status(200).send("ok"); }
      if(DB.waitReply[userId]){
        const info=DB.waitReply[userId]; const sec=DB.secrets[info.code];
        if(sec){
          sec.msgCount=(sec.msgCount||0)+1;
          if(sec.msgCount>MAX_PER_BOX){ await send(chatId,"<b>🔒 𝐓𝐇𝐈𝐒 𝐁𝐎𝐗 𝐑𝐄𝐀𝐂𝐇𝐄𝐃 100 𝐌𝐄𝐒𝐒𝐀𝐆𝐄𝐒</b>",kbMain()); DB.waitReply[userId]=null; return res.status(200).send("ok"); }
          if(text && !text.startsWith("/")){ await send(info.owner,"<b>💬 𝐒𝐄𝐂𝐑𝐄𝐓 𝐑𝐄𝐏𝐋𝐘 ("+sec.msgCount+"/100)</b>\n\n<blockquote>"+text+"</blockquote>",{inline_keyboard:[[{text:"💬 𝐑𝐄𝐏𝐋𝐘 𝐁𝐀𝐂𝐊",callback_data:"replyback_"+info.code}]]}); await send(chatId,"<b>✅ 𝐒𝐄𝐍𝐓 ("+sec.msgCount+"/100)</b>",{inline_keyboard:[[{text:"❌ 𝐂𝐋𝐎𝐒𝐄 𝐁𝐎𝐗",callback_data:"close_box"}]]}); return res.status(200).send("ok"); }
          if(m.photo){ const fid=m.photo[m.photo.length-1].file_id; await call(TOKEN,"sendPhoto",{chat_id:info.owner,photo:fid,caption:"<b>💬 𝐒𝐄𝐂𝐑𝐄𝐓 𝐏𝐇𝐎𝐓𝐎 ("+sec.msgCount+"/100)</b>"+(caption?"\n\n<blockquote>"+caption+"</blockquote>":""),parse_mode:"HTML",reply_markup:{inline_keyboard:[[{text:"💬 𝐑𝐄𝐏𝐋𝐘 𝐁𝐀𝐂𝐊",callback_data:"replyback_"+info.code}]]}}); await send(chatId,"<b>✅ 𝐏𝐇𝐎𝐓𝐎 𝐒𝐄𝐍𝐓 ("+sec.msgCount+"/100)</b>",{inline_keyboard:[[{text:"❌ 𝐂𝐋𝐎𝐒𝐄 𝐁𝐎𝐗",callback_data:"close_box"}]]}); return res.status(200).send("ok"); }
          if(m.voice){ await call(TOKEN,"sendVoice",{chat_id:info.owner,voice:m.voice.file_id,caption:"<b>💬 𝐒𝐄𝐂𝐑𝐄𝐓 𝐕𝐎𝐈𝐂𝐄 ("+sec.msgCount+"/100)</b>",parse_mode:"HTML",reply_markup:{inline_keyboard:[[{text:"💬 𝐑𝐄𝐏𝐋𝐘 𝐁𝐀𝐂𝐊",callback_data:"replyback_"+info.code}]]}}); await send(chatId,"<b>✅ 𝐕𝐎𝐈𝐂𝐄 𝐒𝐄𝐍𝐓 ("+sec.msgCount+"/100)</b>",{inline_keyboard:[[{text:"❌ 𝐂𝐋𝐎𝐒𝐄 𝐁𝐎𝐗",callback_data:"close_box"}]]}); return res.status(200).send("ok"); }
        }
      }
      if(text.startsWith("/start")){
        const param=(text.split(" ")[1]||"");
        if(!param){ clearStates(userId); delete DB.pendingSecret[userId]; }
        if(param.startsWith("ref_")){ const inviter=param.replace("ref_",""); if(String(inviter)!==String(userId) && !DB.referredBy[userId]){ DB.referredBy[userId]=inviter; DB.refs[inviter]=DB.refs[inviter]||[]; if(!DB.refs[inviter].includes(String(userId))) DB.refs[inviter].push(String(userId)); await send(inviter,"<b>🎉 𝐍𝐄𝐖 𝐑𝐄𝐅𝐄𝐑𝐑𝐀𝐋! +1 LINK UNLOCKED</b>",kbMain()); } }
        if(param.startsWith("secret_")){
          const code=param.replace("secret_",""); const sec=DB.secrets[code];
          if(!sec){ await send(chatId,"<b>❌ 𝐋𝐈𝐍𝐊 𝐄𝐗𝐏𝐈𝐑𝐄𝐃</b>",kbMain()); return res.status(200).send("ok"); }
          if(String(sec.owner)===String(userId)){ await send(chatId,"<b>👻 𝐘𝐎𝐔𝐑 𝐎𝐖𝐍 𝐋𝐈𝐍𝐊!</b>",kbMain()); return res.status(200).send("ok"); }
          // SAVE WHICH MESSAGE THEY CLICKED - so after join we open THIS message
          DB.pendingSecret[userId]=code;
          const notJoined=await checkAllJoined(TOKEN,userId);
          if(notJoined.length>0){
            await send(chatId,"<b>🔒 𝐉𝐎𝐈𝐍 𝐓𝐇𝐄 𝐂𝐇𝐀𝐍𝐍𝐄𝐋𝐒 𝐓𝐎 𝐕𝐈𝐄𝐖 𝐓𝐇𝐄 𝐌𝐄𝐒𝐒𝐀𝐆𝐄</b>\n\n<blockquote>Someone sent you a secret message. Join all channels below to unlock it.</blockquote>\n\n"+channelListText(DB.channels)+"\n\n<b>You are missing "+notJoined.length+" / "+DB.channels.length+" channels</b>",kbForceJoin(notJoined, DB.channels));
            return res.status(200).send("ok");
          }
          // Already joined - open message instantly
          delete DB.pendingSecret[userId];
          await openSecretBox(TOKEN, chatId, userId, code, sec);
          return res.status(200).send("ok");
        }
        const notJoined=await checkAllJoined(TOKEN,userId);
        if(notJoined.length>0){ await send(chatId,"<b>🔒 𝐉𝐎𝐈𝐍 𝐓𝐇𝐄 𝐂𝐇𝐀𝐍𝐍𝐄𝐋𝐒 𝐓𝐎 𝐂𝐎𝐍𝐓𝐈𝐍𝐔𝐄</b>\n\n"+channelListText(DB.channels),kbForceJoin(notJoined, DB.channels)); return res.status(200).send("ok"); }
        await send(chatId,txtMain(name, refCount(userId), mySecretsCount(userId), myLimit(userId)),kbMain()); return res.status(200).send("ok");
      }
      if(!isAdmin(userId) && !text.startsWith("/addchannel") && !text.startsWith("/delchannel") && text!=="/channels"){
        const notJoinedNow=await checkAllJoined(TOKEN,userId);
        if(notJoinedNow.length>0){ await send(chatId,"<b>🔒 𝐉𝐎𝐈𝐍 𝐓𝐇𝐄 𝐂𝐇𝐀𝐍𝐍𝐄𝐋𝐒 𝐓𝐎 𝐕𝐈𝐄𝐖 𝐓𝐇𝐄 𝐌𝐄𝐒𝐒𝐀𝐆𝐄</b>\n\n"+channelListText(DB.channels),kbForceJoin(notJoinedNow, DB.channels)); return res.status(200).send("ok"); }
      }
      if(m.photo){
        if(!(await checkLimit(chatId,userId))) return res.status(200).send("ok");
        const fid=m.photo[m.photo.length-1].file_id;
        const loading=await send(chatId,"<b>⏳ 𝐆𝐄𝐍𝐄𝐑𝐀𝐓𝐈𝐍𝐆...</b>",null);
        if(loading && loading.result) await animateLink(TOKEN, chatId, loading.result.message_id);
        const s=makeSecret(userId,"photo",caption||"",fid);
        const msg="<b>✅ 𝐒𝐄𝐂𝐑𝐄𝐓 𝐏𝐇𝐎𝐓𝐎 𝐋𝐈𝐍𝐊 𝐑𝐄𝐀𝐃𝐘!</b>\n\n<code>"+s.link+"</code>\n\n<b>When they open it, they see your photo.</b>\n<b>They can reply 100 messages.</b>";
        if(loading && loading.result) await edit(chatId, loading.result.message_id, msg,{inline_keyboard:[[{text:"📥 𝐈𝐍𝐁𝐎𝐗",callback_data:"inbox"}],[{text:"✉️ 𝐍𝐄𝐖",callback_data:"create"}],[{text:"👥 𝐑𝐄𝐅𝐄𝐑",callback_data:"refer"}]]});
        else await send(chatId,msg,kbMain());
        return res.status(200).send("ok");
      }
      if(m.voice){
        if(!(await checkLimit(chatId,userId))) return res.status(200).send("ok");
        const loading=await send(chatId,"<b>⏳ 𝐆𝐄𝐍𝐄𝐑𝐀𝐓𝐈𝐍𝐆...</b>",null);
        if(loading && loading.result) await animateLink(TOKEN, chatId, loading.result.message_id);
        const s=makeSecret(userId,"voice",caption||"",m.voice.file_id);
        const msg="<b>✅ 𝐒𝐄𝐂𝐑𝐄𝐓 𝐕𝐎𝐈𝐂𝐄 𝐋𝐈𝐍𝐊 𝐑𝐄𝐀𝐃𝐘!</b>\n\n<code>"+s.link+"</code>\n\n<b>They can reply 100 messages.</b>";
        if(loading && loading.result) await edit(chatId, loading.result.message_id, msg,{inline_keyboard:[[{text:"📥 𝐈𝐍𝐁𝐎𝐗",callback_data:"inbox"}],[{text:"✉️ 𝐍𝐄𝐖",callback_data:"create"}],[{text:"👥 𝐑𝐄𝐅𝐄𝐑",callback_data:"refer"}]]});
        else await send(chatId,msg,kbMain());
        return res.status(200).send("ok");
      }
      if(text && !text.startsWith("/")){
        if(!(await checkLimit(chatId,userId))) return res.status(200).send("ok");
        const loading=await send(chatId,"<b>⏳ 𝐆𝐄𝐍𝐄𝐑𝐀𝐓𝐈𝐍𝐆...</b>",null);
        if(loading && loading.result) await animateLink(TOKEN, chatId, loading.result.message_id);
        const s=makeSecret(userId,"text",text,"");
        const msg="<b>✅ 𝐒𝐄𝐂𝐑𝐄𝐓 𝐋𝐈𝐍𝐊 𝐑𝐄𝐀𝐃𝐘!</b>\n\n<code>"+s.link+"</code>\n\n<b>Your message:</b>\n<blockquote>"+text+"</blockquote>\n\n<b>They can reply 100 messages.</b>";
        if(loading && loading.result) await edit(chatId, loading.result.message_id, msg,{inline_keyboard:[[{text:"📥 𝐈𝐍𝐁𝐎𝐗",callback_data:"inbox"}],[{text:"✉️ 𝐍𝐄𝐖",callback_data:"create"}],[{text:"👥 𝐑𝐄𝐅𝐄𝐑",callback_data:"refer"}]]});
        else await send(chatId,msg,kbMain());
        return res.status(200).send("ok");
      }
      if(text==="/support"){ DB.waitSupport[userId]=true; await send(chatId,"<b>🆘 𝐒𝐔𝐏𝐏𝐎𝐑𝐓</b>\n\n<blockquote>Type message now.</blockquote>",{inline_keyboard:[[{text:"𝐁𝐀𝐂𝐊",callback_data:"back"}]]}); return res.status(200).send("ok"); }
    }
    if(u.callback_query){
      const q=u.callback_query; const chatId=q.message.chat.id; const userId=q.from.id; const data=q.data; const mid=q.message.message_id;
      const name=q.from.first_name||"Guest";
      if(!DB.users[userId]) DB.users[userId]={name:name,id:userId};
      if(data==="close_box"){ DB.waitReply[userId]=null; await edit(chatId,mid,"<b>❌ 𝐁𝐎𝐗 𝐂𝐋𝐎𝐒𝐄𝐃</b>",kbMain()); await ans(q.id); return res.status(200).send("ok"); }
      if(data==="check_join"){
        const notJoined=await checkAllJoined(TOKEN,userId);
        if(notJoined.length>0){ await ans(q.id,"❌ Join all first"); await edit(chatId,mid,"<b>🔒 𝐉𝐎𝐈𝐍 𝐓𝐇𝐄 𝐂𝐇𝐀𝐍𝐍𝐄𝐋𝐒 𝐓𝐎 𝐕𝐈𝐄𝐖 𝐓𝐇𝐄 𝐌𝐄𝐒𝐒𝐀𝐆𝐄</b>\n\n<blockquote>Join all channels below to unlock the message.</blockquote>\n\n"+channelListText(DB.channels)+"\n\n<b>Still missing "+notJoined.length+" / "+DB.channels.length+"</b>",kbForceJoin(notJoined, DB.channels)); return res.status(200).send("ok"); }
        // ALL JOINED - IF THEY CAME FROM A LINK, OPEN THAT MESSAGE NOW
        const pendingCode=DB.pendingSecret[userId];
        if(pendingCode){
          const sec=DB.secrets[pendingCode];
          delete DB.pendingSecret[userId];
          if(sec){ await ans(q.id,"✅ Verified! Opening message..."); await edit(chatId,mid,"<b>✅ 𝐀𝐋𝐋 𝐉𝐎𝐈𝐍𝐄𝐃 — 𝐎𝐏𝐄𝐍𝐈𝐍𝐆 𝐌𝐄𝐒𝐒𝐀𝐆𝐄...</b>",null); await openSecretBox(TOKEN, chatId, userId, pendingCode, sec); return res.status(200).send("ok"); }
        }
        await edit(chatId,mid,txtMain(name, refCount(userId), mySecretsCount(userId), myLimit(userId)),kbMain()); await ans(q.id,"✅ Verified!"); return res.status(200).send("ok");
      }
      if(data==="back"){ clearStates(userId); await edit(chatId,mid,txtMain(name, refCount(userId), mySecretsCount(userId), myLimit(userId)),kbMain()); await ans(q.id); return res.status(200).send("ok"); }
      if(data==="create"){ clearStates(userId); const used=mySecretsCount(userId); const limit=myLimit(userId); await edit(chatId,mid,"<b>✉️ 𝐂𝐑𝐄𝐀𝐓𝐄 𝐒𝐄𝐂𝐑𝐄𝐓</b>\n\n<b>Links: "+used+" / "+limit+"</b>\n\n<blockquote>Send text, numbers, photo, or voice now.</blockquote>",{inline_keyboard:[[{text:"𝐁𝐀𝐂𝐊",callback_data:"back"}]]}); await ans(q.id); return res.status(200).send("ok"); }
      if(data==="mylinks"){ const my=Object.entries(DB.secrets).filter(([c,s])=>String(s.owner)===String(userId)); if(my.length===0){ await edit(chatId,mid,"<b>🔗 𝐍𝐎 𝐋𝐈𝐍𝐊𝐒 𝐘𝐄𝐓</b>",{inline_keyboard:[[{text:"✉️ 𝐂𝐑𝐄𝐀𝐓𝐄",callback_data:"create"}],[{text:"𝐁𝐀𝐂𝐊",callback_data:"back"}]]}); } else{ let t="<b>🔗 𝐌𝐘 𝐋𝐈𝐍𝐊𝐒 ("+my.length+" / "+myLimit(userId)+")</b>\n\n"; my.slice(-10).forEach(([c,s])=>{ t+="• <code>https://t.me/AnonymousNestNG_bot?start=secret_"+c+"</code>\n"+(s.type==="photo"?"🖼️ Photo":s.type==="voice"?"🎤 Voice":"✉️ "+(s.text||"").slice(0,40))+" — 💬 "+(s.msgCount||0)+"/100\n\n"; }); await edit(chatId,mid,t,{inline_keyboard:[[{text:"✉️ 𝐍𝐄𝐖",callback_data:"create"}],[{text:"𝐁𝐀𝐂𝐊",callback_data:"back"}]]}); } await ans(q.id); return res.status(200).send("ok"); }
      if(data==="inbox"){ await edit(chatId,mid,"<b>📥 𝐈𝐍𝐁𝐎𝐗</b>\n\n<blockquote>Replies come here instantly. Each box holds 100 messages.</blockquote>",{inline_keyboard:[[{text:"🔗 𝐌𝐘 𝐋𝐈𝐍𝐊𝐒",callback_data:"mylinks"}],[{text:"𝐁𝐀𝐂𝐊",callback_data:"back"}]]}); await ans(q.id); return res.status(200).send("ok"); }
      if(data==="refer"){ await edit(chatId,mid,"<b>👥 𝐑𝐄𝐅𝐄𝐑 & 𝐔𝐍𝐋𝐎𝐂𝐊 𝐌𝐎𝐑𝐄 𝐋𝐈𝐍𝐊𝐒</b>\n\n<b>Links: "+mySecretsCount(userId)+" / "+myLimit(userId)+"</b>\nReferrals: <b>"+refCount(userId)+"</b>\n\n<code>"+refLink(userId)+"</code>\n\n<blockquote>🎁 100 links to start\n👥 1 friend joins = +1 extra link</blockquote>",{inline_keyboard:[[{text:"✉️ 𝐂𝐑𝐄𝐀𝐓𝐄",callback_data:"create"}],[{text:"🏆 𝐓𝐎𝐏",callback_data:"top"}],[{text:"𝐁𝐀𝐂𝐊",callback_data:"back"}]]}); await ans(q.id); return res.status(200).send("ok"); }
      if(data==="top"){ const sorted=Object.entries(DB.refs).sort((a,b)=>b[1].length-a[1].length).slice(0,5); let t="<b>🏆 𝐓𝐎𝐏 𝐑𝐄𝐅𝐄𝐑𝐑𝐄𝐑𝐒</b>\n\n"; if(sorted.length===0) t+="No referrals yet."; sorted.forEach(([uid,arr],i)=>{ t+="<b>"+(i+1)+".</b> <code>"+uid+"</code> — <b>"+arr.length+"</b>\n"; }); await edit(chatId,mid,t,{inline_keyboard:[[{text:"👥 𝐑𝐄𝐅𝐄𝐑",callback_data:"refer"}],[{text:"𝐁𝐀𝐂𝐊",callback_data:"back"}]]}); await ans(q.id); return res.status(200).send("ok"); }
      if(data==="howto"){ await edit(chatId,mid,"<b>𝐇𝐎𝐖 𝐈𝐓 𝐖𝐎𝐑𝐊𝐒</b>\n\n1. Send text / numbers / photo / voice\n2. Get link\n3. Share link — they join channels to view\n4. They can send you 100 messages in that box",{inline_keyboard:[[{text:"✉️ 𝐂𝐑𝐄𝐀𝐓𝐄",callback_data:"create"}],[{text:"𝐁𝐀𝐂𝐊",callback_data:"back"}]]}); await ans(q.id); return res.status(200).send("ok"); }
      if(data==="support"){ DB.waitSupport[userId]=true; await edit(chatId,mid,"<b>🆘 𝐒𝐔𝐏𝐏𝐎𝐑𝐓</b>\n\n<blockquote>Type message now. Or send /cancel to stop.</blockquote>",{inline_keyboard:[[{text:"𝐁𝐀𝐂𝐊",callback_data:"back"}]]}); await ans(q.id); return res.status(200).send("ok"); }
      if(data==="random"){ clearStates(userId); if(DB.chattingWith[userId]){ await edit(chatId,mid,"<b>💬 𝐀𝐋𝐑𝐄𝐀𝐃𝐘 𝐈𝐍 𝐂𝐇𝐀𝐓</b>",{inline_keyboard:[[{text:"❌ 𝐄𝐍𝐃",callback_data:"end_chat"}]]}); await ans(q.id); return res.status(200).send("ok"); } if(DB.waitingRandom && String(DB.waitingRandom)!==String(userId)){ const partner=DB.waitingRandom; DB.waitingRandom=null; DB.chattingWith[userId]=partner; DB.chattingWith[partner]=userId; await edit(chatId,mid,"<b>💬 𝐂𝐎𝐍𝐍𝐄𝐂𝐓𝐄𝐃!</b>",{inline_keyboard:[[{text:"❌ 𝐄𝐍𝐃",callback_data:"end_chat"}]]}); await send(partner,"<b>💬 𝐂𝐎𝐍𝐍𝐄𝐂𝐓𝐄𝐃!</b>",{inline_keyboard:[[{text:"❌ 𝐄𝐍𝐃",callback_data:"end_chat"}]]}); } else { DB.waitingRandom=userId; await edit(chatId,mid,"<b>⏳ 𝐒𝐄𝐀𝐑𝐂𝐇𝐈𝐍𝐆...</b>",{inline_keyboard:[[{text:"❌ 𝐂𝐀𝐍𝐂𝐄𝐋",callback_data:"end_chat"}]]}); } await ans(q.id); return res.status(200).send("ok"); }
      if(data==="end_chat"){ const partner=DB.chattingWith[userId]; if(DB.waitingRandom===userId) DB.waitingRandom=null; if(partner){ delete DB.chattingWith[partner]; delete DB.chattingWith[userId]; await send(partner,"<b>❌ 𝐄𝐍𝐃𝐄𝐃</b>",kbMain()); } else { delete DB.chattingWith[userId]; } await edit(chatId,mid,"<b>❌ 𝐄𝐍𝐃𝐄𝐃</b>",kbMain()); await ans(q.id); return res.status(200).send("ok"); }
      if(data.startsWith("replyback_")){ const code=data.replace("replyback_",""); const sec=DB.secrets[code]; if(sec){ DB.waitReply[userId]={owner:sec.owner,code:code}; await edit(chatId,mid,"<b>💬 𝐑𝐄𝐏𝐋𝐘 𝐁𝐀𝐂𝐊 — BOX OPEN (100)</b>\n\n<blockquote>Type now. Keep sending up to 100.</blockquote>",{inline_keyboard:[[{text:"❌ 𝐂𝐋𝐎𝐒𝐄 𝐁𝐎𝐗",callback_data:"close_box"}]]}); } await ans(q.id); return res.status(200).send("ok"); }
      if(data==="admin_broadcast" && isAdmin(userId)){ DB.waitBroadcast[userId]=true; await edit(chatId,mid,"<b>📢 𝐁𝐑𝐎𝐀𝐃𝐂𝐀𝐒𝐓</b>\n\n<blockquote>Type message now.</blockquote>",{inline_keyboard:[[{text:"𝐁𝐀𝐂𝐊",callback_data:"back"}]]}); await ans(q.id); return res.status(200).send("ok"); }
      await ans(q.id);
    }
    return res.status(200).send("ok");
  }catch(e){ return res.status(200).send("ok"); }
}
