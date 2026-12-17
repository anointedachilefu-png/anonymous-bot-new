let DB = { users:{}, secrets:{}, waitReply:{}, waitSupport:{}, waitBroadcast:{}, chattingWith:{}, waitingRandom:null, secretCount:0, refs:{}, referredBy:{}, channels:["@PremiumNestNG"] };
const ADMIN_ID = "6477524671";
function kbMain(){ return { inline_keyboard: [
  [{ text:"⭐ Get Premium", url:"https://t.me/PremiumNestNG_bot" }],
  [{ text:"✉️ Create", callback_data:"create" }, { text:"📥 Inbox", callback_data:"inbox" }],
  [{ text:"🔗 My Links", callback_data:"mylinks" }, { text:"💬 Chat", callback_data:"random" }],
  [{ text:"👥 Refer", callback_data:"refer" }, { text:"🏆 Top", callback_data:"top" }],
  [{ text:"🆘 Support", callback_data:"support" }, { text:"❓ How", callback_data:"howto" }]
]}; }
function txtMain(name, refCount){ return "<b>👻 AnonymousNest</b>\n\nHi "+name+" 👋\n\n<b>✍️ Type message OR voice note — I generate secret link instantly.</b>\n\n👥 Referrals: <b>"+(refCount||0)+"</b>\n\n<b>✅ No name shown</b>\n<b>✅ Voice only - No call</b>"; }
async function call(TOKEN, method, body){ const r=await fetch("https://api.telegram.org/bot"+TOKEN+"/"+method,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}); return r.json(); }
async function checkAllJoined(TOKEN, userId){
  const notJoined=[];
  for(const ch of DB.channels){
    try{
      const r=await call(TOKEN,"getChatMember",{chat_id:ch,user_id:userId});
      const s=r && r.result ? r.result.status : "";
      if(!["member","administrator","creator"].includes(s)) notJoined.push(ch);
    }catch(e){ notJoined.push(ch); }
  }
  return notJoined;
}
function kbForceJoin(notJoined){
  const rows=notJoined.map(ch=>[{ text:"📢 Join "+ch, url:"https://t.me/"+ch.replace("@","") }]);
  rows.push([{ text:"✅ I Joined All", callback_data:"check_join" }]);
  return { inline_keyboard: rows };
}
function listChannels(){ return DB.channels.length ? DB.channels.map((c,i)=>"<b>"+(i+1)+".</b> "+c).join("\n") : "No channels yet"; }
async function sleep(ms){ return new Promise(r=>setTimeout(r,ms)); }
async function animateLink(TOKEN, chatId, msgId){
  const frames=["⏳ Generating...","⌛ Creating link...","✨ Almost done...","✅ Link Ready!"];
  for(const f of frames){ try{ await call(TOKEN,"editMessageText",{chat_id:chatId,message_id:msgId,text:"<b>"+f+"</b>",parse_mode:"HTML"}); await sleep(500); }catch(e){} }
}

module.exports = async (req,res)=>{
  const TOKEN = process.env.BOT_TOKEN || "";
  if(req.method==="GET"){ return res.status(200).json({ok:true,live:true,bot:"AnonymousNest",token:TOKEN?"FOUND":"MISSING",channels:DB.channels}); }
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

      // ===== ADMIN - MANY CHANNELS =====
      if(isAdmin(userId) && text.startsWith("/addchannel")){
        const ch=(text.split(" ")[1]||"").trim();
        if(!ch.startsWith("@")){ await send(chatId,"<b>❌ Use like:</b>\n<code>/addchannel @ChannelName</code>",kbMain()); return res.status(200).send("ok"); }
        if(!DB.channels.includes(ch)) DB.channels.push(ch);
        await send(chatId,"<b>✅ Channel Added!</b>\n\n"+listChannels()+"\n\n<blockquote>Users must now join ALL channels.</blockquote>",kbMain()); return res.status(200).send("ok");
      }
      if(isAdmin(userId) && text.startsWith("/delchannel")){
        const ch=(text.split(" ")[1]||"").trim();
        DB.channels=DB.channels.filter(c=>c!==ch);
        await send(chatId,"<b>✅ Channel Removed!</b>\n\n"+listChannels(),kbMain()); return res.status(200).send("ok");
      }
      if(isAdmin(userId) && text==="/channels"){
        await send(chatId,"<b>📢 Force-Join Channels ("+DB.channels.length+")</b>\n\n"+listChannels()+"\n\n<b>Add:</b>\n<code>/addchannel @ChannelName</code>\n\n<b>Remove:</b>\n<code>/delchannel @ChannelName</code>",kbMain()); return res.status(200).send("ok");
      }
      if(isAdmin(userId) && text==="/admin"){
        await send(chatId,"<b>🔐 Admin</b>\n\n👥 Users: "+Object.keys(DB.users).length+"\n✉️ Secrets: "+Object.keys(DB.secrets).length+"\n📢 Channels:\n"+listChannels()+"\n\n<code>/addchannel @Name</code>\n<code>/delchannel @Name</code>\n<code>/channels</code>",{inline_keyboard:[[{text:"📢 Broadcast",callback_data:"admin_broadcast"}],[{text:"Back",callback_data:"back"}]]}); return res.status(200).send("ok");
      }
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
        if(param.startsWith("ref_")){
          const inviter=param.replace("ref_","");
          if(String(inviter)!==String(userId) && !DB.referredBy[userId]){
            DB.referredBy[userId]=inviter; DB.refs[inviter]=DB.refs[inviter]||[];
            if(!DB.refs[inviter].includes(String(userId))) DB.refs[inviter].push(String(userId));
            await send(inviter,"<b>🎉 New Referral!</b>\n\nReferrals: <b>"+refCount(inviter)+"</b>",kbMain());
          }
        }
        if(param.startsWith("secret_")){
          const notJoined=await checkAllJoined(TOKEN,userId);
          if(notJoined.length>0){ await send(chatId,"<b>🔒 Join All Channels First</b>\n\n<blockquote>Join "+notJoined.length+" channel(s) below then tap ✅ I Joined All.</blockquote>",kbForceJoin(notJoined)); return res.status(200).send("ok"); }
          const code=param.replace("secret_",""); const sec=DB.secrets[code];
          if(!sec){ await send(chatId,"<b>❌ Link Expired</b>",kbMain()); return res.status(200).send("ok"); }
          if(String(sec.owner)===String(userId)){ await send(chatId,"<b>👻 Your Own Link!</b>",kbMain()); return res.status(200).send("ok"); }
          if(sec.type==="voice"){ await call(TOKEN,"sendVoice",{chat_id:chatId,voice:sec.file_id,caption:"<b>👻 Secret Voice!</b>",parse_mode:"HTML"}); }
          else { await send(chatId,"<b>👻 Secret Message!</b>\n\n<blockquote>"+sec.text+"</blockquote>",null); }
          DB.waitReply[userId]={owner:sec.owner, code:code};
          await send(chatId,"<b>💬 Reply Anonymously</b>\n\n<blockquote>Type reply OR voice note.</blockquote>",{inline_keyboard:[[{text:"Back",callback_data:"back"}]]});
          await send(sec.owner,"<b>👀 Someone Opened Your Link!</b>",{inline_keyboard:[[{text:"📥 Inbox",callback_data:"inbox"}]]});
          return res.status(200).send("ok");
        }
        const notJoined=await checkAllJoined(TOKEN,userId);
        if(notJoined.length>0){ await send(chatId,"<b>🔒 Join All Channels To Continue</b>\n\n<blockquote>You must join "+notJoined.length+" channel(s).</blockquote>",kbForceJoin(notJoined)); return res.status(200).send("ok"); }
        await send(chatId,txtMain(name, refCount(userId)),kbMain()); return res.status(200).send("ok");
      }

      // FORCE JOIN FOR OTHER MESSAGES TOO (skip admin commands already handled)
      if(!text.startsWith("/addchannel") && !text.startsWith("/delchannel") && text!=="/channels"){
        const notJoinedNow=await checkAllJoined(TOKEN,userId);
        if(notJoinedNow.length>0){ await send(chatId,"<b>🔒 Join All Channels First</b>",kbForceJoin(notJoinedNow)); return res.status(200).send("ok"); }
      }

      if(m.voice){
        const loading=await send(chatId,"<b>⏳ Generating...</b>",null);
        await animateLink(TOKEN, chatId, loading.result.message_id);
        const s=makeSecret(userId,"voice","",m.voice.file_id);
        await edit(chatId, loading.result.message_id, "<b>✅ Secret Voice Link Ready!</b>\n\n<code>"+s.link+"</code>",{inline_keyboard:[[{text:"📥 Inbox",callback_data:"inbox"}],[{text:"✉️ New",callback_data:"create"}],[{text:"👥 Refer",callback_data:"refer"}]]});
        return res.status(200).send("ok");
      }
      if(text && !text.startsWith("/")){
        const loading=await send(chatId,"<b>⏳ Generating...</b>",null);
        await animateLink(TOKEN, chatId, loading.result.message_id);
        const s=makeSecret(userId,"text",text,"");
        await edit(chatId, loading.result.message_id, "<b>✅ Secret Link Ready!</b>\n\n<code>"+s.link+"</code>\n\n<b>Your message:</b>\n<blockquote>"+text+"</blockquote>",{inline_keyboard:[[{text:"📥 Inbox",callback_data:"inbox"}],[{text:"✉️ New",callback_data:"create"}],[{text:"👥 Refer",callback_data:"refer"}]]});
        return res.status(200).send("ok");
      }
      if(text==="/support"){ DB.waitSupport[userId]=true; await send(chatId,"<b>🆘 Support</b>\n\n<blockquote>Type message now.</blockquote>",{inline_keyboard:[[{text:"Back",callback_data:"back"}]]}); return res.status(200).send("ok"); }
    }

    if(u.callback_query){
      const q=u.callback_query; const chatId=q.message.chat.id; const userId=q.from.id; const data=q.data; const mid=q.message.message_id;
      const name=q.from.first_name||"Guest";
      if(!DB.users[userId]) DB.users[userId]={name:name,id:userId};
      if(data==="check_join"){
        const notJoined=await checkAllJoined(TOKEN,userId);
        if(notJoined.length>0){ await ans(q.id,"❌ Join all "+notJoined.length+" channels first"); await edit(chatId,mid,"<b>🔒 Still Missing "+notJoined.length+" Channel(s)</b>\n\n<blockquote>Join them all then tap again.</blockquote>",kbForceJoin(notJoined)); return res.status(200).send("ok"); }
        await edit(chatId,mid,txtMain(name, refCount(userId)),kbMain()); await ans(q.id,"✅ Verified!"); return res.status(200).send("ok");
      }
      if(data==="back"){ await edit(chatId,mid,txtMain(name, refCount(userId)),kbMain()); await ans(q.id); return res.status(200).send("ok"); }
      if(data==="create"){ await edit(chatId,mid,"<b>✉️ Create Secret</b>\n\n<blockquote>Type message OR voice note now.</blockquote>",{inline_keyboard:[[{text:"Back",callback_data:"back"}]]}); await ans(q.id); return res.status(200).send("ok"); }
      if(data==="mylinks"){
        const my=Object.entries(DB.secrets).filter(([c,s])=>String(s.owner)===String(userId));
        if(my.length===0){ await edit(chatId,mid,"<b>🔗 No Links Yet</b>",{inline_keyboard:[[{text:"✉️ Create",callback_data:"create"}],[{text:"Back",callback_data:"back"}]]}); }
        else{ let t="<b>🔗 My Links ("+my.length+")</b>\n\n"; my.slice(-5).forEach(([c,s])=>{ t+="• <code>https://t.me/AnonymousNestNG_bot?start=secret_"+c+"</code>\n"+(s.type==="voice"?"🎤 Voice":"✉️ "+s.text.slice(0,40))+"\n\n"; }); await edit(chatId,mid,t,{inline_keyboard:[[{text:"✉️ New",callback_data:"create"}],[{text:"Back",callback_data:"back"}]]}); }
        await ans(q.id); return res.status(200).send("ok");
      }
      if(data==="inbox"){ await edit(chatId,mid,"<b>📥 Inbox</b>\n\n<blockquote>Replies come here instantly.</blockquote>",{inline_keyboard:[[{text:"🔗 My Links",callback_data:"mylinks"}],[{text:"Back",callback_data:"back"}]]}); await ans(q.id); return res.status(200).send("ok"); }
      if(data==="refer"){ await edit(chatId,mid,"<b>👥 Refer & Unlock</b>\n\nReferrals: <b>"+refCount(userId)+"</b>\n\n<code>"+refLink(userId)+"</code>\n\n<blockquote>1 friend = +1 link\n3 friends = Unlimited\n5 friends = Top badge 🏆</blockquote>",{inline_keyboard:[[{text:"✉️ Create",callback_data:"create"}],[{text:"🏆 Top",callback_data:"top"}],[{text:"Back",callback_data:"back"}]]}); await ans(q.id); return res.status(200).send("ok"); }
      if(data==="top"){
        const sorted=Object.entries(DB.refs).sort((a,b)=>b[1].length-a[1].length).slice(0,5);
        let t="<b>🏆 Top Referrers</b>\n\n"; if(sorted.length===0) t+="No referrals yet.";
        sorted.forEach(([uid,arr],i)=>{ t+="<b>"+(i+1)+".</b> <code>"+uid+"</code> — <b>"+arr.length+"</b>\n"; });
        await edit(chatId,mid,t,{inline_keyboard:[[{text:"👥 Refer",callback_data:"refer"}],[{text:"Back",callback_data:"back"}]]}); await ans(q.id); return res.status(200).send("ok");
      }
      if(data==="howto"){ await edit(chatId,mid,"<b>How It Works</b>\n\n1. Type message / voice\n2. Animation + link\n3. Share link\n4. Opener sees it instantly\n5. Reply anonymously\n6. Refer friends",{inline_keyboard:[[{text:"✉️ Create",callback_data:"create"}],[{text:"Back",callback_data:"back"}]]}); await ans(q.id); return res.status(200).send("ok"); }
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
