let DB = { users:{}, secrets:{}, waitReply:{}, waitSupport:{}, waitBroadcast:{}, chattingWith:{}, waitingRandom:null, secretCount:0, refs:{}, referredBy:{}, channels:["@PremiumNestNG"] };
const ADMIN_ID = "6477524671";
const FREE_LIMIT = 3;
function kbMain(){ return { inline_keyboard: [
  [{ text:"⭐ 𝐆𝐄𝐓 𝐏𝐑𝐄𝐌𝐈𝐔𝐌", url:"https://t.me/PremiumNestNG_bot" }],
  [{ text:"✉️ 𝐂𝐑𝐄𝐀𝐓𝐄", callback_data:"create" }, { text:"📥 𝐈𝐍𝐁𝐎𝐗", callback_data:"inbox" }],
  [{ text:"🔗 𝐌𝐘 𝐋𝐈𝐍𝐊𝐒", callback_data:"mylinks" }, { text:"💬 𝐂𝐇𝐀𝐓", callback_data:"random" }],
  [{ text:"👥 𝐑𝐄𝐅𝐄𝐑", callback_data:"refer" }, { text:"🏆 𝐓𝐎𝐏", callback_data:"top" }],
  [{ text:"🆘 𝐒𝐔𝐏𝐏𝐎𝐑𝐓", callback_data:"support" }, { text:"❓ 𝐇𝐎𝐖", callback_data:"howto" }]
]}; }
function txtMain(name, refCount, used, limit){ return "<b>👻 𝐀𝐍𝐎𝐍𝐘𝐌𝐎𝐔𝐒𝐍𝐄𝐒𝐓</b>\n\nHi "+name+" 👋\n\n<b>✍️ Type message OR voice note — I generate secret link instantly.</b>\n\n🔗 <b>Links Used: "+used+" / "+limit+"</b>\n👥 <b>Referrals: "+refCount+"</b>\n🎁 <b>3 FREE links — Refer to get more!</b>\n\n<b>✅ No name shown</b>\n<b>✅ Voice only - No call</b>"; }
async function call(TOKEN, method, body){ const r=await fetch("https://api.telegram.org/bot"+TOKEN+"/"+method,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}); return r.json(); }
async function checkAllJoined(TOKEN, userId){
  if(String(userId)===String(ADMIN_ID)) return [];
  const notJoined=[];
  for(const ch of DB.channels){
    try{ const r=await call(TOKEN,"getChatMember",{chat_id:ch,user_id:userId}); const s=r && r.result ? r.result.status : ""; if(!["member","administrator","creator"].includes(s)) notJoined.push(ch); }catch(e){ notJoined.push(ch); }
  }
  return notJoined;
}
function kbForceJoin(notJoined){
  const rows=notJoined.map(ch=>[{ text:"📢 𝐉𝐎𝐈𝐍 "+ch.replace("@","").toUpperCase(), url:"https://t.me/"+ch.replace("@","") }]);
  rows.push([{ text:"✅ 𝐈 𝐉𝐎𝐈𝐍𝐄𝐃 𝐀𝐋𝐋", callback_data:"check_join" }]);
  return { inline_keyboard: rows };
}
function listChannels(){ return DB.channels.length ? DB.channels.map((c,i)=>"<b>"+(i+1)+".</b> <b>"+c.replace("@","")+"</b>").join("\n") : "No channels yet"; }
async function sleep(ms){ return new Promise(r=>setTimeout(r,ms)); }
async function animateLink(TOKEN, chatId, msgId){
  const frames=["⏳ 𝐆𝐄𝐍𝐄𝐑𝐀𝐓𝐈𝐍𝐆...","⌛ 𝐂𝐑𝐄𝐀𝐓𝐈𝐍𝐆 𝐋𝐈𝐍𝐊...","✨ 𝐀𝐋𝐌𝐎𝐒𝐓 𝐃𝐎𝐍𝐄...","✅ 𝐋𝐈𝐍𝐊 𝐑𝐄𝐀𝐃𝐘!"];
  for(const f of frames){ try{ await call(TOKEN,"editMessageText",{chat_id:chatId,message_id:msgId,text:"<b>"+f+"</b>",parse_mode:"HTML"}); await sleep(400); }catch(e){} }
}
module.exports = async (req,res)=>{
  const TOKEN = process.env.BOT_TOKEN || "";
  if(req.method==="GET"){ return res.status(200).json({ok:true,live:true,bot:"AnonymousNest",token:TOKEN?"FOUND":"MISSING",channels:DB.channels,uptime:"ALWAYS ACTIVE"}); }
  if(req.method!=="POST") return res.status(200).send("ok");
  try{
    const u=req.body||{};
    if(!TOKEN) return res.status(200).send("ok");
    const send=(c,t,k)=>call(TOKEN,"sendMessage",{chat_id:c,text:t,parse_mode:"HTML",reply_markup:k});
    const edit=(c,m,t,k)=>call(TOKEN,"editMessageText",{chat_id:c,message_id:m,text:t,parse_mode:"HTML",reply_markup:k});
    const ans=(id,t)=>call(TOKEN,"answerCallbackQuery",{callback_query_id:id,text:t||""});
    const isAdmin=(id)=>String(id)===String(ADMIN_ID);
    function refCount(userId){ return (DB.refs[userId]||[]).length; }
    function mySecretsCount(userId){ return Object.values(DB.secrets).filter(s=>String(s.owner)===String(userId)).length; }
    function myLimit(userId){ if(isAdmin(userId)) return 999; return FREE_LIMIT + refCount(userId); }
    function makeSecret(ownerId, type, text, file_id){ DB.secretCount++; const code="S"+DB.secretCount+"X"+String(ownerId).slice(-4); DB.secrets[code]={owner:ownerId,type:type,text:text||"",file_id:file_id||"",time:Date.now()}; return {code:code, link:"https://t.me/AnonymousNestNG_bot?start=secret_"+code}; }
    function refLink(userId){ return "https://t.me/AnonymousNestNG_bot?start=ref_"+userId; }
    function clearStates(userId){ DB.waitReply[userId]=null; DB.waitSupport[userId]=false; DB.waitBroadcast[userId]=false; }
    async function checkLimit(chatId, userId){
      const used=mySecretsCount(userId); const limit=myLimit(userId);
      if(used >= limit){
        await send(chatId,"<b>🔒 𝐅𝐑𝐄𝐄 𝐋𝐈𝐌𝐈𝐓 𝐑𝐄𝐀𝐂𝐇𝐄𝐃!</b>\n\n<b>You used "+used+" / "+limit+" links.</b>\n\n<blockquote>👥 Refer 1 friend = +1 extra link</blockquote>\n\n<b>Your Refer Link:</b>\n<code>"+refLink(userId)+"</code>",{inline_keyboard:[[{text:"👥 𝐑𝐄𝐅𝐄𝐑",callback_data:"refer"}],[{text:"𝐁𝐀𝐂𝐊",callback_data:"back"}]]});
        return false;
      }
      return true;
    }
    if(u.message){
      const m=u.message; const chatId=m.chat.id; const userId=m.from.id; const text=m.text||"";
      const name=m.from.first_name||"Guest"; const uname=m.from.username?"@"+m.from.username:name;
      if(!DB.users[userId]) DB.users[userId]={name:name,username:uname,id:userId};

      // RESET STUCK MODE - MOST IMPORTANT FIX
      if(text==="/cancel" || text==="/menu"){
        clearStates(userId); delete DB.chattingWith[userId];
        await send(chatId,txtMain(name, refCount(userId), mySecretsCount(userId), myLimit(userId)),kbMain()); return res.status(200).send("ok");
      }

      if(isAdmin(userId) && text.startsWith("/addchannel")){
        const ch=(text.split(" ")[1]||"").trim();
        if(!ch.startsWith("@")){ await send(chatId,"<b>❌ Use:</b>\n<code>/addchannel @ChannelName</code>",kbMain()); return res.status(200).send("ok"); }
        if(!DB.channels.includes(ch)) DB.channels.push(ch);
        await send(chatId,"<b>✅ 𝐂𝐇𝐀𝐍𝐍𝐄𝐋 𝐀𝐃𝐃𝐄𝐃!</b>\n\n"+listChannels(),kbMain()); return res.status(200).send("ok");
      }
      if(isAdmin(userId) && text.startsWith("/delchannel")){ const ch=(text.split(" ")[1]||"").trim(); DB.channels=DB.channels.filter(c=>c!==ch); await send(chatId,"<b>✅ 𝐂𝐇𝐀𝐍𝐍𝐄𝐋 𝐑𝐄𝐌𝐎𝐕𝐄𝐃!</b>\n\n"+listChannels(),kbMain()); return res.status(200).send("ok"); }
      if(isAdmin(userId) && text==="/channels"){ await send(chatId,"<b>📢 𝐅𝐎𝐑𝐂𝐄-𝐉𝐎𝐈𝐍 𝐂𝐇𝐀𝐍𝐍𝐄𝐋𝐒 ("+DB.channels.length+")</b>\n\n"+listChannels(),kbMain()); return res.status(200).send("ok"); }
      if(isAdmin(userId) && text==="/admin"){ await send(chatId,"<b>🔐 𝐀𝐃𝐌𝐈𝐍</b>\n\n👥 Users: "+Object.keys(DB.users).length+"\n✉️ Secrets: "+Object.keys(DB.secrets).length+"\n📢 Channels:\n"+listChannels(),{inline_keyboard:[[{text:"📢 𝐁𝐑𝐎𝐀𝐃𝐂𝐀𝐒𝐓",callback_data:"admin_broadcast"}],[{text:"𝐁𝐀𝐂𝐊",callback_data:"back"}]]}); return res.status(200).send("ok"); }
      if(text.startsWith("/reply") && isAdmin(userId)){
        const parts=text.split(" "); const targetId=parts[1]; const replyMsg=parts.slice(2).join(" ");
        if(targetId && replyMsg){ await send(targetId,"<b>💬 𝐒𝐔𝐏𝐏𝐎𝐑𝐓 𝐑𝐄𝐏𝐋𝐘</b>\n\n<blockquote>"+replyMsg+"</blockquote>",{inline_keyboard:[[{text:"🆘 𝐑𝐄𝐏𝐋𝐘",callback_data:"support"}],[{text:"𝐁𝐀𝐂𝐊",callback_data:"back"}]]}); await send(chatId,"<b>✅ 𝐒𝐄𝐍𝐓</b>",kbMain()); }
        return res.status(200).send("ok");
      }
      if(DB.waitBroadcast[userId] && text && !text.startsWith("/")){ DB.waitBroadcast[userId]=false; let sent=0; for(const uid of Object.keys(DB.users)){ try{ await send(uid,"<b>📢 𝐀𝐍𝐎𝐍𝐘𝐌𝐎𝐔𝐒𝐍𝐄𝐒𝐓</b>\n\n<blockquote>"+text+"</blockquote>",kbMain()); sent++; }catch(e){} } await send(chatId,"<b>✅ 𝐁𝐑𝐎𝐀𝐃𝐂𝐀𝐒𝐓 𝐓𝐎 "+sent+"</b>",kbMain()); return res.status(200).send("ok"); }
      if(DB.waitSupport[userId] && text && !text.startsWith("/")){
        DB.waitSupport[userId]=false; await send(chatId,"<b>✅ 𝐒𝐄𝐍𝐓 𝐓𝐎 𝐒𝐔𝐏𝐏𝐎𝐑𝐓!</b>",{inline_keyboard:[[{text:"𝐁𝐀𝐂𝐊",callback_data:"back"}]]});
        await send(ADMIN_ID,"<b>🆘 𝐒𝐔𝐏𝐏𝐎𝐑𝐓</b>\n\nFrom: "+uname+" ( <code>"+userId+"</code> )\n\n<blockquote>"+text+"</blockquote>\n\n<code>/reply "+userId+" your message</code>"); return res.status(200).send("ok");
      }
      if(m.voice && DB.chattingWith[userId]){ await call(TOKEN,"sendVoice",{chat_id:DB.chattingWith[userId],voice:m.voice.file_id,caption:"<b>🎤 𝐀𝐍𝐎𝐍𝐘𝐌𝐎𝐔𝐒 𝐕𝐎𝐈𝐂𝐄</b>",parse_mode:"HTML",reply_markup:{inline_keyboard:[[{text:"❌ 𝐄𝐍𝐃",callback_data:"end_chat"}]]}}); return res.status(200).send("ok"); }
      if(DB.chattingWith[userId] && text && !text.startsWith("/")){ await send(DB.chattingWith[userId],"<b>👻 𝐀𝐍𝐎𝐍𝐘𝐌𝐎𝐔𝐒:</b>\n\n<blockquote>"+text+"</blockquote>",{inline_keyboard:[[{text:"❌ 𝐄𝐍𝐃",callback_data:"end_chat"}]]}); return res.status(200).send("ok"); }

      // REPLY ONLY IF USER TAPPED REPLY BUTTON BEFORE
      if(DB.waitReply[userId] && text && !text.startsWith("/")){
        const info=DB.waitReply[userId]; DB.waitReply[userId]=null;
        await send(info.owner,"<b>💬 𝐑𝐄𝐏𝐋𝐘 𝐓𝐎 𝐒𝐄𝐂𝐑𝐄𝐓</b>\n\n<blockquote>"+text+"</blockquote>",{inline_keyboard:[[{text:"💬 𝐑𝐄𝐏𝐋𝐘",callback_data:"replyback_"+info.code}],[{text:"𝐁𝐀𝐂𝐊",callback_data:"back"}]]});
        await send(chatId,"<b>✅ 𝐑𝐄𝐏𝐋𝐘 𝐒𝐄𝐍𝐓!</b>",kbMain()); return res.status(200).send("ok");
      }
      if(m.voice && DB.waitReply[userId]){
        const info=DB.waitReply[userId]; DB.waitReply[userId]=null;
        await call(TOKEN,"sendVoice",{chat_id:info.owner,voice:m.voice.file_id,caption:"<b>💬 𝐕𝐎𝐈𝐂𝐄 𝐑𝐄𝐏𝐋𝐘</b>",parse_mode:"HTML",reply_markup:{inline_keyboard:[[{text:"💬 𝐑𝐄𝐏𝐋𝐘",callback_data:"replyback_"+info.code}]]}});
        await send(chatId,"<b>✅ 𝐕𝐎𝐈𝐂𝐄 𝐒𝐄𝐍𝐓!</b>",kbMain()); return res.status(200).send("ok");
      }

      if(text.startsWith("/start")){
        const param=(text.split(" ")[1]||"");
        // NORMAL /start WITHOUT LINK = RESET ALL STUCK MODES
        if(!param){ clearStates(userId); }
        if(param.startsWith("ref_")){
          const inviter=param.replace("ref_","");
          if(String(inviter)!==String(userId) && !DB.referredBy[userId]){ DB.referredBy[userId]=inviter; DB.refs[inviter]=DB.refs[inviter]||[]; if(!DB.refs[inviter].includes(String(userId))) DB.refs[inviter].push(String(userId)); await send(inviter,"<b>🎉 𝐍𝐄𝐖 𝐑𝐄𝐅𝐄𝐑𝐑𝐀𝐋! +1 LINK UNLOCKED</b>\n\nReferrals: <b>"+refCount(inviter)+"</b>\nLinks Now: <b>"+myLimit(inviter)+"</b>",kbMain()); }
        }
        if(param.startsWith("secret_")){
          const notJoined=await checkAllJoined(TOKEN,userId);
          if(notJoined.length>0){ await send(chatId,"<b>🔒 𝐉𝐎𝐈𝐍 𝐀𝐋𝐋 𝐂𝐇𝐀𝐍𝐍𝐄𝐋𝐒 𝐅𝐈𝐑𝐒𝐓</b>\n\n<b>👉 JOIN PremiumNestNG</b>\n\n<blockquote>Join "+notJoined.length+" channel(s) below then tap ✅ 𝐈 𝐉𝐎𝐈𝐍𝐄𝐃 𝐀𝐋𝐋.</blockquote>",kbForceJoin(notJoined)); return res.status(200).send("ok"); }
          const code=param.replace("secret_",""); const sec=DB.secrets[code];
          if(!sec){ await send(chatId,"<b>❌ 𝐋𝐈𝐍𝐊 𝐄𝐗𝐏𝐈𝐑𝐄𝐃</b>",kbMain()); return res.status(200).send("ok"); }
          if(String(sec.owner)===String(userId)){ await send(chatId,"<b>👻 𝐘𝐎𝐔𝐑 𝐎𝐖𝐍 𝐋𝐈𝐍𝐊!</b>",kbMain()); return res.status(200).send("ok"); }
          if(sec.type==="voice"){ await call(TOKEN,"sendVoice",{chat_id:chatId,voice:sec.file_id,caption:"<b>👻 𝐒𝐄𝐂𝐑𝐄𝐓 𝐕𝐎𝐈𝐂𝐄!</b>",parse_mode:"HTML"}); }
          else { await send(chatId,"<b>👻 𝐒𝐄𝐂𝐑𝐄𝐓 𝐌𝐄𝐒𝐒𝐀𝐆𝐄!</b>\n\n<blockquote>"+sec.text+"</blockquote>",null); }
          // FIX: DO NOT auto-set waitReply. User must tap REPLY button to reply.
          await send(chatId,"<b>💬 𝐑𝐄𝐏𝐋𝐘 𝐀𝐍𝐎𝐍𝐘𝐌𝐎𝐔𝐒𝐋𝐘?</b>\n\n<blockquote>Tap 💬 REPLY below to reply. If you just type, it will create YOUR OWN new secret link.</blockquote>",{inline_keyboard:[[{text:"💬 𝐑𝐄𝐏𝐋𝐘",callback_data:"replyback_"+code}],[{text:"✉️ 𝐂𝐑𝐄𝐀𝐓𝐄 𝐌𝐘 𝐎𝐖𝐍",callback_data:"create"}]]});
          await send(sec.owner,"<b>👀 𝐒𝐎𝐌𝐄𝐎𝐍𝐄 𝐎𝐏𝐄𝐍𝐄𝐃 𝐘𝐎𝐔𝐑 𝐋𝐈𝐍𝐊!</b>",{inline_keyboard:[[{text:"📥 𝐈𝐍𝐁𝐎𝐗",callback_data:"inbox"}]]});
          return res.status(200).send("ok");
        }
        const notJoined=await checkAllJoined(TOKEN,userId);
        if(notJoined.length>0){ await send(chatId,"<b>🔒 𝐉𝐎𝐈𝐍 𝐀𝐋𝐋 𝐂𝐇𝐀𝐍𝐍𝐄𝐋𝐒 𝐓𝐎 𝐂𝐎𝐍𝐓𝐈𝐍𝐔𝐄</b>\n\n<b>👉 JOIN PremiumNestNG</b>\n\n<blockquote>You must join "+notJoined.length+" channel(s).</blockquote>",kbForceJoin(notJoined)); return res.status(200).send("ok"); }
        await send(chatId,txtMain(name, refCount(userId), mySecretsCount(userId), myLimit(userId)),kbMain()); return res.status(200).send("ok");
      }
      if(!isAdmin(userId) && !text.startsWith("/addchannel") && !text.startsWith("/delchannel") && text!=="/channels"){
        const notJoinedNow=await checkAllJoined(TOKEN,userId);
        if(notJoinedNow.length>0){ await send(chatId,"<b>🔒 𝐉𝐎𝐈𝐍 𝐀𝐋𝐋 𝐂𝐇𝐀𝐍𝐍𝐄𝐋𝐒 𝐅𝐈𝐑𝐒𝐓</b>\n\n<b>👉 JOIN PremiumNestNG</b>",kbForceJoin(notJoinedNow)); return res.status(200).send("ok"); }
      }

      // CREATE SECRET - VOICE = ALWAYS GENERATE LINK (unless in reply/support/chat above)
      if(m.voice){
        if(!(await checkLimit(chatId,userId))) return res.status(200).send("ok");
        const loading=await send(chatId,"<b>⏳ 𝐆𝐄𝐍𝐄𝐑𝐀𝐓𝐈𝐍𝐆...</b>",null);
        await animateLink(TOKEN, chatId, loading.result.message_id);
        const s=makeSecret(userId,"voice","",m.voice.file_id);
        await edit(chatId, loading.result.message_id, "<b>✅ 𝐒𝐄𝐂𝐑𝐄𝐓 𝐕𝐎𝐈𝐂𝐄 𝐋𝐈𝐍𝐊 𝐑𝐄𝐀𝐃𝐘!</b>\n\n<code>"+s.link+"</code>\n\n<b>Links Left: "+(myLimit(userId)-mySecretsCount(userId))+" / "+myLimit(userId)+"</b>",{inline_keyboard:[[{text:"📥 𝐈𝐍𝐁𝐎𝐗",callback_data:"inbox"}],[{text:"✉️ 𝐍𝐄𝐖",callback_data:"create"}],[{text:"👥 𝐑𝐄𝐅𝐄𝐑",callback_data:"refer"}]]});
        return res.status(200).send("ok");
      }
      // CREATE SECRET - TEXT = ALWAYS GENERATE LINK
      if(text && !text.startsWith("/")){
        if(!(await checkLimit(chatId,userId))) return res.status(200).send("ok");
        const loading=await send(chatId,"<b>⏳ 𝐆𝐄𝐍𝐄𝐑𝐀𝐓𝐈𝐍𝐆...</b>",null);
        await animateLink(TOKEN, chatId, loading.result.message_id);
        const s=makeSecret(userId,"text",text,"");
        await edit(chatId, loading.result.message_id, "<b>✅ 𝐒𝐄𝐂𝐑𝐄𝐓 𝐋𝐈𝐍𝐊 𝐑𝐄𝐀𝐃𝐘!</b>\n\n<code>"+s.link+"</code>\n\n<b>Your message:</b>\n<blockquote>"+text+"</blockquote>\n\n<b>Links Left: "+(myLimit(userId)-mySecretsCount(userId))+" / "+myLimit(userId)+"</b>",{inline_keyboard:[[{text:"📥 𝐈𝐍𝐁𝐎𝐗",callback_data:"inbox"}],[{text:"✉️ 𝐍𝐄𝐖",callback_data:"create"}],[{text:"👥 𝐑𝐄𝐅𝐄𝐑",callback_data:"refer"}]]});
        return res.status(200).send("ok");
      }
      if(text==="/support"){ DB.waitSupport[userId]=true; await send(chatId,"<b>🆘 𝐒𝐔𝐏𝐏𝐎𝐑𝐓</b>\n\n<blockquote>Type message now.</blockquote>",{inline_keyboard:[[{text:"𝐁𝐀𝐂𝐊",callback_data:"back"}]]}); return res.status(200).send("ok"); }
    }
    if(u.callback_query){
      const q=u.callback_query; const chatId=q.message.chat.id; const userId=q.from.id; const data=q.data; const mid=q.message.message_id;
      const name=q.from.first_name||"Guest";
      if(!DB.users[userId]) DB.users[userId]={name:name,id:userId};
      if(data==="check_join"){
        const notJoined=await checkAllJoined(TOKEN,userId);
        if(notJoined.length>0){ await ans(q.id,"❌ Join all first"); await edit(chatId,mid,"<b>🔒 𝐒𝐓𝐈𝐋𝐋 𝐌𝐈𝐒𝐒𝐈𝐍𝐆 "+notJoined.length+" 𝐂𝐇𝐀𝐍𝐍𝐄𝐋(𝐒)</b>\n\n<b>👉 JOIN PremiumNestNG</b>",kbForceJoin(notJoined)); return res.status(200).send("ok"); }
        await edit(chatId,mid,txtMain(name, refCount(userId), mySecretsCount(userId), myLimit(userId)),kbMain()); await ans(q.id,"✅ Verified!"); return res.status(200).send("ok");
      }
      if(data==="back"){ clearStates(userId); await edit(chatId,mid,txtMain(name, refCount(userId), mySecretsCount(userId), myLimit(userId)),kbMain()); await ans(q.id); return res.status(200).send("ok"); }
      if(data==="create"){
        clearStates(userId);
        const used=mySecretsCount(userId); const limit=myLimit(userId);
        await edit(chatId,mid,"<b>✉️ 𝐂𝐑𝐄𝐀𝐓𝐄 𝐒𝐄𝐂𝐑𝐄𝐓</b>\n\n<b>Links: "+used+" / "+limit+"</b>\n\n<blockquote>Type message OR voice note now. It WILL generate link.</blockquote>",{inline_keyboard:[[{text:"𝐁𝐀𝐂𝐊",callback_data:"back"}]]}); await ans(q.id); return res.status(200).send("ok");
      }
      if(data==="mylinks"){
        const my=Object.entries(DB.secrets).filter(([c,s])=>String(s.owner)===String(userId));
        if(my.length===0){ await edit(chatId,mid,"<b>🔗 𝐍𝐎 𝐋𝐈𝐍𝐊𝐒 𝐘𝐄𝐓</b>\n\n<b>Free: 3 links</b>",{inline_keyboard:[[{text:"✉️ 𝐂𝐑𝐄𝐀𝐓𝐄",callback_data:"create"}],[{text:"𝐁𝐀𝐂𝐊",callback_data:"back"}]]}); }
        else{ let t="<b>🔗 𝐌𝐘 𝐋𝐈𝐍𝐊𝐒 ("+my.length+" / "+myLimit(userId)+")</b>\n\n"; my.slice(-5).forEach(([c,s])=>{ t+="• <code>https://t.me/AnonymousNestNG_bot?start=secret_"+c+"</code>\n"+(s.type==="voice"?"🎤 Voice":"✉️ "+s.text.slice(0,40))+"\n\n"; }); await edit(chatId,mid,t,{inline_keyboard:[[{text:"✉️ 𝐍𝐄𝐖",callback_data:"create"}],[{text:"𝐁𝐀𝐂𝐊",callback_data:"back"}]]}); }
        await ans(q.id); return res.status(200).send("ok");
      }
      if(data==="inbox"){ await edit(chatId,mid,"<b>📥 𝐈𝐍𝐁𝐎𝐗</b>\n\n<blockquote>Replies come here instantly.</blockquote>",{inline_keyboard:[[{text:"🔗 𝐌𝐘 𝐋𝐈𝐍𝐊𝐒",callback_data:"mylinks"}],[{text:"𝐁𝐀𝐂𝐊",callback_data:"back"}]]}); await ans(q.id); return res.status(200).send("ok"); }
      if(data==="refer"){ await edit(chatId,mid,"<b>👥 𝐑𝐄𝐅𝐄𝐑 & 𝐔𝐍𝐋𝐎𝐂𝐊 𝐌𝐎𝐑𝐄 𝐋𝐈𝐍𝐊𝐒</b>\n\n<b>Links: "+mySecretsCount(userId)+" / "+myLimit(userId)+"</b>\nReferrals: <b>"+refCount(userId)+"</b>\n\n<code>"+refLink(userId)+"</code>\n\n<blockquote>🎁 3 FREE links to start\n👥 1 friend joins = +1 extra link</blockquote>",{inline_keyboard:[[{text:"✉️ 𝐂𝐑𝐄𝐀𝐓𝐄",callback_data:"create"}],[{text:"🏆 𝐓𝐎𝐏",callback_data:"top"}],[{text:"𝐁𝐀𝐂𝐊",callback_data:"back"}]]}); await ans(q.id); return res.status(200).send("ok"); }
      if(data==="top"){
        const sorted=Object.entries(DB.refs).sort((a,b)=>b[1].length-a[1].length).slice(0,5);
        let t="<b>🏆 𝐓𝐎𝐏 𝐑𝐄𝐅𝐄𝐑𝐑𝐄𝐑𝐒</b>\n\n"; if(sorted.length===0) t+="No referrals yet.";
        sorted.forEach(([uid,arr],i)=>{ t+="<b>"+(i+1)+".</b> <code>"+uid+"</code> — <b>"+arr.length+"</b>\n"; });
        await edit(chatId,mid,t,{inline_keyboard:[[{text:"👥 𝐑𝐄𝐅𝐄𝐑",callback_data:"refer"}],[{text:"𝐁𝐀𝐂𝐊",callback_data:"back"}]]}); await ans(q.id); return res.status(200).send("ok");
      }
      if(data==="howto"){ await edit(chatId,mid,"<b>𝐇𝐎𝐖 𝐈𝐓 𝐖𝐎𝐑𝐊𝐒</b>\n\n1. Type message / voice\n2. Get link (3 FREE)\n3. After 3, refer 1 friend = +1 link\n4. Share link, opener sees instantly",{inline_keyboard:[[{text:"✉️ 𝐂𝐑𝐄𝐀𝐓𝐄",callback_data:"create"}],[{text:"𝐁𝐀𝐂𝐊",callback_data:"back"}]]}); await ans(q.id); return res.status(200).send("ok"); }
      if(data==="support"){ DB.waitSupport[userId]=true; await edit(chatId,mid,"<b>🆘 𝐒𝐔𝐏𝐏𝐎𝐑𝐓</b>\n\n<blockquote>Type message now. Or send /cancel to stop.</blockquote>",{inline_keyboard:[[{text:"𝐁𝐀𝐂𝐊",callback_data:"back"}]]}); await ans(q.id); return res.status(200).send("ok"); }
      if(data==="random"){
        clearStates(userId);
        if(DB.chattingWith[userId]){ await edit(chatId,mid,"<b>💬 𝐀𝐋𝐑𝐄𝐀𝐃𝐘 𝐈𝐍 𝐂𝐇𝐀𝐓</b>",{inline_keyboard:[[{text:"❌ 𝐄𝐍𝐃",callback_data:"end_chat"}]]}); await ans(q.id); return res.status(200).send("ok"); }
        if(DB.waitingRandom && String(DB.waitingRandom)!==String(userId)){
          const partner=DB.waitingRandom; DB.waitingRandom=null; DB.chattingWith[userId]=partner; DB.chattingWith[partner]=userId;
          await edit(chatId,mid,"<b>💬 𝐂𝐎𝐍𝐍𝐄𝐂𝐓𝐄𝐃!</b>",{inline_keyboard:[[{text:"❌ 𝐄𝐍𝐃",callback_data:"end_chat"}]]});
          await send(partner,"<b>💬 𝐂𝐎𝐍𝐍𝐄𝐂𝐓𝐄𝐃!</b>",{inline_keyboard:[[{text:"❌ 𝐄𝐍𝐃",callback_data:"end_chat"}]]});
        } else { DB.waitingRandom=userId; await edit(chatId,mid,"<b>⏳ 𝐒𝐄𝐀𝐑𝐂𝐇𝐈𝐍𝐆...</b>",{inline_keyboard:[[{text:"❌ 𝐂𝐀𝐍𝐂𝐄𝐋",callback_data:"end_chat"}]]}); }
        await ans(q.id); return res.status(200).send("ok");
      }
      if(data==="end_chat"){
        const partner=DB.chattingWith[userId];
        if(DB.waitingRandom===userId) DB.waitingRandom=null;
        if(partner){ delete DB.chattingWith[partner]; delete DB.chattingWith[userId]; await send(partner,"<b>❌ 𝐄𝐍𝐃𝐄𝐃</b>",kbMain()); } else { delete DB.chattingWith[userId]; }
        await edit(chatId,mid,"<b>❌ 𝐄𝐍𝐃𝐄𝐃</b>",kbMain()); await ans(q.id); return res.status(200).send("ok");
      }
      if(data.startsWith("replyback_")){
        const code=data.replace("replyback_",""); const sec=DB.secrets[code];
        if(sec){ DB.waitReply[userId]={owner:sec.owner,code:code}; await edit(chatId,mid,"<b>💬 𝐑𝐄𝐏𝐋𝐘 𝐁𝐀𝐂𝐊</b>\n\n<blockquote>Type your reply now - next message will go as reply. Or send /cancel to stop.</blockquote>",{inline_keyboard:[[{text:"𝐁𝐀𝐂𝐊",callback_data:"back"}]]}); }
        await ans(q.id); return res.status(200).send("ok");
      }
      if(data==="admin_broadcast" && isAdmin(userId)){ DB.waitBroadcast[userId]=true; await edit(chatId,mid,"<b>📢 𝐁𝐑𝐎𝐀𝐃𝐂𝐀𝐒𝐓</b>\n\n<blockquote>Type message now.</blockquote>",{inline_keyboard:[[{text:"𝐁𝐀𝐂𝐊",callback_data:"back"}]]}); await ans(q.id); return res.status(200).send("ok"); }
      await ans(q.id);
    }
    return res.status(200).send("ok");
  }catch(e){ return res.status(200).send("ok"); }
};
