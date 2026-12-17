let DB = { users:{}, secrets:{}, waitReply:{}, waitSupport:{}, waitBroadcast:{}, chattingWith:{}, waitingRandom:null, secretCount:0, refs:{}, referredBy:{}, myLinks:{} };
const ADMIN_ID = "6477524671";
const CHANNEL = "@PremiumNestNG";
const CHANNEL_URL = "https://t.me/PremiumNestNG";

function kbMain(){ return { inline_keyboard: [
  [{ text:"⭐ Get Premium", url:"https://t.me/PremiumNestNG_bot" }],
  [{ text:"✉️ Create", callback_data:"create" }, { text:"📥 Inbox", callback_data:"inbox" }],
  [{ text:"🔗 My Links", callback_data:"mylinks" }, { text:"💬 Chat", callback_data:"random" }],
  [{ text:"👥 Refer", callback_data:"refer" }, { text:"🏆 Top", callback_data:"top" }],
  [{ text:"🆘 Support", callback_data:"support" }, { text:"❓ How", callback_data:"howto" }]
]}; }
function txtMain(name, refCount){ return "<b>👻 AnonymousNest</b>\n\nHi "+name+" 👋\n\n<b>✍️ Type message OR voice note — I generate secret link instantly.</b>\n\n👥 Your Referrals: <b>"+(refCount||0)+"</b>\n🎁 Refer more = Unlock more secret links\n\n<b>✅ No name shown</b>\n<b>✅ Voice only - No call</b>"; }
async function call(TOKEN, method, body){ const r=await fetch("https://api.telegram.org/bot"+TOKEN+"/"+method,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}); return r.json(); }
async function isJoined(TOKEN, userId){
  try{
    const r=await call(TOKEN,"getChatMember",{chat_id:CHANNEL,user_id:userId});
    const s=r && r.result ? r.result.status : "";
    return ["member","administrator","creator"].includes(s);
  }catch(e){ return true; }
}
function kbForceJoin(){ return { inline_keyboard: [
  [{ text:"📢 Join Channel", url:CHANNEL_URL }],
  [{ text:"✅ I Joined", callback_data:"check_join" }]
]}; }
async function sleep(ms){ return new Promise(r=>setTimeout(r,ms)); }
async function animateLink(TOKEN, chatId, msgId){
  const frames=["⏳ Generating...","⌛ Creating link...","✨ Almost done...","✅ Link Ready!"];
  for(const f of frames){ try{ await call(TOKEN,"editMessageText",{chat_id:chatId,message_id:msgId,text:"<b>"+f+"</b>",parse_mode:"HTML"}); await sleep(500); }catch(e){} }
}

module.exports = async (req,res)=>{
  const TOKEN = process.env.BOT_TOKEN || "";
  if(req.method==="GET"){ return res.status(200).json({ok:true,live:true,bot:"AnonymousNest",token:TOKEN?"FOUND":"MISSING"}); }
  if(req.method!=="POST") return res.status(200).send("ok");
  try{
    const u=req.body||{};
    if(!TOKEN) return res.status(200).send("ok");
    const send=(c,t,k)=>call(TOKEN,"sendMessage",{chat_id:c,text:t,parse_mode:"HTML",reply_markup:k});
    const edit=(c,m,t,k)=>call(TOKEN,"editMessageText",{chat_id:c,message_id:m,text:t,parse_mode:"HTML",reply_markup:k});
    const ans=(id,t)=>call(TOKEN,"answerCallbackQuery",{callback_query_id:id,text:t||""});
    const isAdmin=(id)=>String(id)===String(ADMIN_ID);
    function makeSecret(ownerId, type, text, file_id){
      DB.secretCount++; const code="S"+DB.secretCount+"X"+String(ownerId).slice(-4);
      DB.secrets[code]={owner:ownerId,type:type,text:text||"",file_id:file_id||"",time:Date.now()};
      return {code:code, link:"https://t.me/AnonymousNestNG_bot?start=secret_"+code};
    }
    function refLink(userId){ return "https://t.me/AnonymousNestNG_bot?start=ref_"+userId; }
    function refCount(userId){ return (DB.refs[userId]||[]).length; }

    if(u.message){
      const m=u.message; const chatId=m.chat.id; const userId=m.from.id; const text=m.text||"";
      const name=m.from.first_name||"Guest"; const uname=m.from.username?"@"+m.from.username:name;
      if(!DB.users[userId]) DB.users[userId]={name:name,username:uname,id:userId};

      if(text.startsWith("/reply") && isAdmin(userId)){
        const parts=text.split(" "); const targetId=parts[1]; const replyMsg=parts.slice(2).join(" ");
        if(targetId && replyMsg){ await send(targetId,"<b>💬 Support Reply</b>\n\n<blockquote>"+replyMsg+"</blockquote>",{inline_keyboard:[[{text:"🆘 Reply",callback_data:"support"}],[{text:"Back",callback_data:"back"}]]}); await send(chatId,"<b>✅ Sent</b>",kbMain()); }
        return res.status(200).send("ok");
      }
      if(DB.waitBroadcast[userId] && text && !text.startsWith("/")){
        DB.waitBroadcast[userId]=false; let sent=0;
        for(const uid of Object.keys(DB.users)){ try{ await send(uid,"<b>📢 AnonymousNest</b>\n\n<blockquote>"+text+"</blockquote>",kbMain()); sent++; }catch(e){} }
        await send(chatId,"<b>✅ Broadcast To "+sent+"</b>",kbMain()); return res.status(200).send("ok");
      }
      if(DB.waitSupport[userId] && text && !text.startsWith("/")){
        DB.waitSupport[userId]=false;
        await send(chatId,"<b>✅ Sent To Support!</b>",{inline_keyboard:[[{text:"Back",callback_data:"back"}]]});
        await send(ADMIN_ID,"<b>🆘 SUPPORT</b>\n\nFrom: "+uname+" ( <code>"+userId+"</code> )\n\n<blockquote>"+text+"</blockquote>\n\n<code>/reply "+userId+" your message</code>");
        return res.status(200).send("ok");
      }
      if(m.voice && DB.chattingWith[userId]){ await call(TOKEN,"sendVoice",{chat_id:DB.chattingWith[userId],voice:m.voice.file_id,caption:"<b>🎤 Anonymous Voice</b>",parse_mode:"HTML",reply_markup:{inline_keyboard:[[{text:"❌ End",callback_data:"end_chat"}]]}}); return res.status(200).send("ok"); }
      if(DB.chattingWith[userId] && text && !text.startsWith("/")){ await send(DB.chattingWith[userId],"<b>👻 Anonymous:</b>\n\n<blockquote>"+text+"</blockquote>",{inline_keyboard:[[{text:"❌ End",callback_data:"end_chat"}]]}); return res.status(200).send("ok"); }

      // REPLY TO SECRET
      if(DB.waitReply[userId] && text && !text.startsWith("/")){
        const info=DB.waitReply[userId]; DB.waitReply[userId]=null;
        await send(info.owner,"<b>💬 Reply To Secret</b>\n\n<blockquote>"+text+"</blockquote>",{inline_keyboard:[[{text:"💬 Reply",callback_data:"replyback_"+info.code}],[{text:"Back",callback_data:"back"}]]});
        await send(chatId,"<b>✅ Reply Sent!</b>",kbMain()); return res.status(200).send("ok");
      }
      if(m.voice && DB.waitReply[userId]){
        const info=DB.waitReply[userId]; DB.waitReply[userId]=null;
        await call(TOKEN,"sendVoice",{chat_id:info.owner,voice:m.voice.file_id,caption:"<b>💬 Voice Reply</b>",parse_mode:"HTML",reply_markup:{inline_keyboard:[[{text:"💬 Reply",callback_data:"replyback_"+info.code}]]}});
        await send(chatId,"<b>✅ Voice Sent!</b>",kbMain()); return res.status(200).send("ok");
      }

      if(text.startsWith("/start")){
        const param=(text.split(" ")[1]||"");
        // REFER
        if(param.startsWith("ref_")){
          const inviter=param.replace("ref_","");
          if(String(inviter)!==String(userId) && !DB.referredBy[userId]){
            DB.referredBy[userId]=inviter; DB.refs[inviter]=DB.refs[inviter]||[];
            if(!DB.refs[inviter].includes(String(userId))) DB.refs[inviter].push(String(userId));
            await send(inviter,"<b>🎉 New Referral!</b>\n\n<blockquote>Someone joined with your link!\nYour referrals: <b>"+refCount(inviter)+"</b>\nKeep inviting to unlock more secret links!</blockquote>",kbMain());
          }
          // fall through to force join check below
        }
        // SECRET LINK
        if(param.startsWith("secret_")){
          const joined=await isJoined(TOKEN,userId);
          if(!joined){ await send(chatId,"<b>🔒 Join Channel First</b>\n\n<blockquote>Join to unlock secret messages.</blockquote>",kbForceJoin()); return res.status(200).send("ok"); }
          const code=param.replace("secret_",""); const sec=DB.secrets[code];
          if(!sec){ await send(chatId,"<b>❌ Link Expired</b>",kbMain()); return res.status(200).send("ok"); }
          if(String(sec.owner)===String(userId)){ await send(chatId,"<b>👻 Your Own Link!</b>",kbMain()); return res.status(200).send("ok"); }
          if(sec.type==="voice"){ await call(TOKEN,"sendVoice",{chat_id:chatId,voice:sec.file_id,caption:"<b>👻 Secret Voice!</b>",parse_mode:"HTML"}); }
          else { await send(chatId,"<b>👻 Secret Message!</b>\n\n<blockquote>"+sec.text+"</blockquote>",null); }
          DB.waitReply[userId]={owner:sec.owner, code:code};
          await send(chatId,"<b>💬 Reply Anonymously</b>\n\n<blockquote>Type reply OR voice note. No name shown.</blockquote>",{inline_keyboard:[[{text:"Back",callback_data:"back"}]]});
          await send(sec.owner,"<b>👀 Someone Opened Your Link!</b>",{inline_keyboard:[[{text:"📥 Inbox",callback_data:"inbox"}]]});
          return res.status(200).send("ok");
        }
        // NORMAL START - FORCE JOIN
        const joined=await isJoined(TOKEN,userId);
        if(!joined){ await send(chatId,"<b>🔒 Join Channel To Continue</b>\n\n<blockquote>Join "+CHANNEL+" then tap ✅ I Joined.</blockquote>",kbForceJoin()); return res.status(200).send("ok"); }
        await send(chatId,txtMain(name, refCount(userId)),kbMain()); return res.status(200).send("ok");
      }

      // FORCE JOIN CHECK FOR ANY OTHER MESSAGE
      const joinedNow=await isJoined(TOKEN,userId);
      if(!joinedNow){ await send(chatId,"<b>🔒 Join Channel First</b>",kbForceJoin()); return res.status(200).send("ok"); }

      // CREATE SECRET - VOICE
      if(m.voice){
        const loading=await send(chatId,"<b>⏳ Generating...</b>",null);
        await animateLink(TOKEN, chatId, loading.result.message_id);
        const s=makeSecret(userId,"voice","",m.voice.file_id);
        await edit(chatId, loading.result.message_id, "<b>✅ Secret Voice Link Ready!</b>\n\n<code>"+s.link+"</code>\n\n<blockquote>Opener hears your voice immediately.</blockquote>",{inline_keyboard:[[{text:"📥 Inbox",callback_data:"inbox"}],[{text:"✉️ New",callback_data:"create"}],[{text:"👥 Refer",callback_data:"refer"}]]});
        return res.status(200).send("ok");
      }
      // CREATE SECRET - TEXT (any message = generate link)
      if(text && !text.startsWith("/")){
        const loading=await send(chatId,"<b>⏳ Generating...</b>",null);
        await animateLink(TOKEN, chatId, loading.result.message_id);
        const s=makeSecret(userId,"text",text,"");
        await edit(chatId, loading.result.message_id, "<b>✅ Secret Link Ready!</b>\n\n<code>"+s.link+"</code>\n\n<b>Your message:</b>\n<blockquote>"+text+"</blockquote>\n\n<blockquote>Opener sees it immediately.</blockquote>",{inline_keyboard:[[{text:"📥 Inbox",callback_data:"inbox"}],[{text:"✉️ New",callback_data:"create"}],[{text:"👥 Refer",callback_data:"refer"}]]});
        return res.status(200).send("ok");
      }
      if(text==="/support"){ DB.waitSupport[userId]=true; await send(chatId,"<b>🆘 Support</b>\n\n<blockquote>Type message now.</blockquote>",{inline_keyboard:[[{text:"Back",callback_data:"back"}]]}); return res.status(200).send("ok"); }
      if(text==="/admin" && isAdmin(userId)){ await send(chatId,"<b>🔐 Admin</b>\n\n👥 Users: "+Object.keys(DB.users).length+"\n✉️ Secrets: "+Object.keys(DB.secrets).length+"\n👥 Total Refs: "+Object.values(DB.refs).reduce((a,b)=>a+b.length,0),{inline_keyboard:[[{text:"📢 Broadcast",callback_data:"admin_broadcast"}],[{text:"Back",callback_data:"back"}]]}); return res.status(200).send("ok"); }
    }

    if(u.callback_query){
      const q=u.callback_query; const chatId=q.message.chat.id; const userId=q.from.id; const data=q.data; const mid=q.message.message_id;
      const name=q.from.first_name||"Guest";
      if(!DB.users[userId]) DB.users[userId]={name:name,id:userId};

      if(data==="check_join"){
        const joined=await isJoined(TOKEN,userId);
        if(!joined){ await ans(q.id,"❌ You have not joined yet"); return res.status(200).send("ok"); }
        await edit(chatId,mid,txtMain(name, refCount(userId)),kbMain()); await ans(q.id,"✅ Verified!"); return res.status(200).send("ok");
      }
      if(data==="back"){ await edit(chatId,mid,txtMain(name, refCount(userId)),kbMain()); await ans(q.id); return res.status(200).send("ok"); }
      if(data==="create"){ await edit(chatId,mid,"<b>✉️ Create Secret</b>\n\n<blockquote>Type message OR voice note now. Link generates with animation.</blockquote>",{inline_keyboard:[[{text:"Back",callback_data:"back"}]]}); await ans(q.id); return res.status(200).send("ok"); }
      if(data==="mylinks"){
        const my=Object.entries(DB.secrets).filter(([c,s])=>String(s.owner)===String(userId));
        if(my.length===0){ await edit(chatId,mid,"<b>🔗 No Links Yet</b>",{inline_keyboard:[[{text:"✉️ Create",callback_data:"create"}],[{text:"Back",callback_data:"back"}]]}); }
        else{ let t="<b>🔗 My Links ("+my.length+")</b>\n\n"; my.slice(-5).forEach(([c,s])=>{ t+="• <code>https://t.me/AnonymousNestNG_bot?start=secret_"+c+"</code>\n"+(s.type==="voice"?"🎤 Voice":"✉️ "+s.text.slice(0,40))+"\n\n"; }); await edit(chatId,mid,t,{inline_keyboard:[[{text:"✉️ New",callback_data:"create"}],[{text:"Back",callback_data:"back"}]]}); }
        await ans(q.id); return res.status(200).send("ok");
      }
      if(data==="inbox"){ await edit(chatId,mid,"<b>📥 Inbox</b>\n\n<blockquote>Replies come here instantly as messages.</blockquote>",{inline_keyboard:[[{text:"🔗 My Links",callback_data:"mylinks"}],[{text:"Back",callback_data:"back"}]]}); await ans(q.id); return res.status(200).send("ok"); }
      if(data==="refer"){
        await edit(chatId,mid,"<b>👥 Refer & Unlock More</b>\n\nYour referrals: <b>"+refCount(userId)+"</b>\n\n<b>Your Refer Link:</b>\n<code>"+refLink(userId)+"</code>\n\n<blockquote>Share it. When friends join:\n• 1 friend = +1 secret link slot\n• 3 friends = Unlimited secrets\n• 5 friends = Top badge 🏆\n\nMore referrals = More people send you anonymous messages!</blockquote>",{inline_keyboard:[[{text:"✉️ Create",callback_data:"create"}],[{text:"🏆 Top",callback_data:"top"}],[{text:"Back",callback_data:"back"}]]}); await ans(q.id); return res.status(200).send("ok");
      }
      if(data==="top"){
        const sorted=Object.entries(DB.refs).sort((a,b)=>b[1].length-a[1].length).slice(0,5);
        let t="<b>🏆 Top Referrers</b>\n\n"; if(sorted.length===0) t+="No referrals yet. Be first!";
        sorted.forEach(([uid,arr],i)=>{ t+="<b>"+(i+1)+".</b> User <code>"+uid+"</code> — <b>"+arr.length+"</b> refs\n"; });
        await edit(chatId,mid,t,{inline_keyboard:[[{text:"👥 Refer",callback_data:"refer"}],[{text:"Back",callback_data:"back"}]]}); await ans(q.id); return res.status(200).send("ok");
      }
      if(data==="howto"){ await edit(chatId,mid,"<b>How It Works</b>\n\n1. Type message / voice\n2. Bot animates + generates link\n3. Share link\n4. Opener sees it instantly\n5. Opener replies anonymously\n6. Refer friends to get more messages",{inline_keyboard:[[{text:"✉️ Create",callback_data:"create"}],[{text:"Back",callback_data:"back"}]]}); await ans(q.id); return res.status(200).send("ok"); }
      if(data==="support"){ DB.waitSupport[userId]=true; await edit(chatId,mid,"<b>🆘 Support</b>\n\n<blockquote>Type message now.</blockquote>",{inline_keyboard:[[{text:"Back",callback_data:"back"}]]}); await ans(q.id); return res.status(200).send("ok"); }
      if(data==="random"){
        if(DB.chattingWith[userId]){ await edit(chatId,mid,"<b>💬 Already In Chat</b>",{inline_keyboard:[[{text:"❌ End",callback_data:"end_chat"}]]}); await ans(q.id); return res.status(200).send("ok"); }
        if(DB.waitingRandom && String(DB.waitingRandom)!==String(userId)){
          const partner=DB.waitingRandom; DB.waitingRandom=null; DB.chattingWith[userId]=partner; DB.chattingWith[partner]=userId;
          await edit(chatId,mid,"<b>💬 Connected!</b>",{inline_keyboard:[[{text:"❌ End",callback_data:"end_chat"}]]});
          await send(partner,"<b>💬 Connected!</b>",{inline_keyboard:[[{text:"❌ End",callback_data:"end_chat"}]]});
        } else { DB.waitingRandom=userId; await edit(chatId,mid,"<b>⏳ Searching...</b>",{inline_keyboard:[[{text:"❌ Cancel",callback_data:"end_chat"}]]}); }
        await ans(q.id); return res.status(200).send("ok");
      }
      if(data==="end_chat"){
        const partner=DB.chattingWith[userId];
        if(DB.waitingRandom===userId) DB.waitingRandom=null;
        if(partner){ delete DB.chattingWith[partner]; delete DB.chattingWith[userId]; await send(partner,"<b>❌ Ended</b>",kbMain()); } else { delete DB.chattingWith[userId]; }
        await edit(chatId,mid,"<b>❌ Ended</b>",kbMain()); await ans(q.id); return res.status(200).send("ok");
      }
      if(data.startsWith("replyback_")){
        const code=data.replace("replyback_",""); const sec=DB.secrets[code];
        if(sec){ DB.waitReply[userId]={owner:sec.owner,code:code}; await edit(chatId,mid,"<b>💬 Reply Back</b>\n\n<blockquote>Type reply or voice.</blockquote>",{inline_keyboard:[[{text:"Back",callback_data:"back"}]]}); }
        await ans(q.id); return res.status(200).send("ok");
      }
      if(data==="admin_broadcast" && isAdmin(userId)){ DB.waitBroadcast[userId]=true; await edit(chatId,mid,"<b>📢 Broadcast</b>\n\n<blockquote>Type message now.</blockquote>",{inline_keyboard:[[{text:"Back",callback_data:"back"}]]}); await ans(q.id); return res.status(200).send("ok"); }
      await ans(q.id);
    }
    return res.status(200).send("ok");
  }catch(e){ return res.status(200).send("ok"); }
};
