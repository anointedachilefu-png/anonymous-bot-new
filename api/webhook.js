let DB = { users:{}, secrets:{}, inbox:{}, waitCreate:{}, waitReply:{}, waitSupport:{}, waitBroadcast:{}, chattingWith:{}, waitingRandom:null, secretCount:0 };
const ADMIN_ID = "6477524671";
function kbMain(){ return { inline_keyboard: [
  [{ text:"⭐ Get Premium", url:"https://t.me/PremiumNestNG_bot" }],
  [{ text:"✉️ Create Secret", callback_data:"create" }, { text:"📥 My Inbox", callback_data:"inbox" }],
  [{ text:"🔗 My Links", callback_data:"mylinks" }, { text:"💬 Random Chat", callback_data:"random" }],
  [{ text:"🆘 Support", callback_data:"support" }, { text:"❓ How It Works", callback_data:"howto" }]
]}; }
function txtMain(name){ return "<b>👻 AnonymousNest</b>\n\nHi "+name+" 👋\n\n<b>✍️ Just type a message OR send a voice note here — I will generate a secret link for it.</b>\n\nShare that link. Anyone who opens it will see your message immediately and can reply you anonymously.\n\n<b>✅ No username shown</b>\n<b>✅ Voice message only - No call</b>"; }
async function call(TOKEN, method, body){ const r=await fetch("https://api.telegram.org/bot"+TOKEN+"/"+method,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}); return r.json(); }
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
      DB.secretCount++;
      const code="S"+DB.secretCount+"X"+String(ownerId).slice(-4);
      DB.secrets[code]={owner:ownerId,type:type,text:text||"",file_id:file_id||"",time:Date.now()};
      return {code:code, link:"https://t.me/AnonymousNestNG_bot?start=secret_"+code};
    }

    if(u.message){
      const m=u.message; const chatId=m.chat.id; const userId=m.from.id; const text=m.text||"";
      const name=m.from.first_name||"Guest"; const uname=m.from.username?"@"+m.from.username:name;
      if(!DB.users[userId]) DB.users[userId]={name:name,username:uname,id:userId};

      // ADMIN REPLY TO SUPPORT
      if(text.startsWith("/reply") && isAdmin(userId)){
        const parts=text.split(" "); const targetId=parts[1]; const replyMsg=parts.slice(2).join(" ");
        if(targetId && replyMsg){ await send(targetId,"<b>💬 Support Reply</b>\n\n<blockquote>"+replyMsg+"</blockquote>",{inline_keyboard:[[{text:"🆘 Reply Again",callback_data:"support"}],[{text:"Back",callback_data:"back"}]]}); await send(chatId,"<b>✅ Reply Sent</b>",kbMain()); }
        return res.status(200).send("ok");
      }
      // BROADCAST
      if(DB.waitBroadcast[userId] && text && !text.startsWith("/")){
        DB.waitBroadcast[userId]=false; let sent=0;
        for(const uid of Object.keys(DB.users)){ try{ await send(uid,"<b>📢 AnonymousNest</b>\n\n<blockquote>"+text+"</blockquote>",kbMain()); sent++; }catch(e){} }
        await send(chatId,"<b>✅ Broadcast Sent To "+sent+"</b>",kbMain()); return res.status(200).send("ok");
      }
      // SUPPORT MESSAGE
      if(DB.waitSupport[userId] && text && !text.startsWith("/")){
        DB.waitSupport[userId]=false;
        await send(chatId,"<b>✅ Sent To Support!</b>",{inline_keyboard:[[{text:"Back",callback_data:"back"}]]});
        await send(ADMIN_ID,"<b>🆘 SUPPORT - AnonymousNest</b>\n\nFrom: "+uname+" ( <code>"+userId+"</code> )\n\n<blockquote>"+text+"</blockquote>\n\n<code>/reply "+userId+" your message</code>");
        return res.status(200).send("ok");
      }
      // RANDOM CHAT - VOICE
      if(m.voice && DB.chattingWith[userId]){
        await call(TOKEN,"sendVoice",{chat_id:DB.chattingWith[userId],voice:m.voice.file_id,caption:"<b>🎤 Anonymous Voice</b>",parse_mode:"HTML",reply_markup:{inline_keyboard:[[{text:"❌ End Chat",callback_data:"end_chat"}]]}});
        return res.status(200).send("ok");
      }
      // RANDOM CHAT - TEXT
      if(DB.chattingWith[userId] && text && !text.startsWith("/")){
        await send(DB.chattingWith[userId],"<b>👻 Anonymous:</b>\n\n<blockquote>"+text+"</blockquote>",{inline_keyboard:[[{text:"❌ End Chat",callback_data:"end_chat"}]]}); return res.status(200).send("ok");
      }
      // REPLY TO A SECRET (when someone opened your link and replies)
      if(DB.waitReply[userId] && text && !text.startsWith("/")){
        const info=DB.waitReply[userId]; DB.waitReply[userId]=null;
        await send(info.owner,"<b>💬 Reply To Your Secret</b>\n\n<blockquote>"+text+"</blockquote>\n\n<i>Anonymous reply</i>",{inline_keyboard:[[{text:"💬 Reply Back",callback_data:"replyback_"+info.code}],[{text:"Back",callback_data:"back"}]]});
        await send(chatId,"<b>✅ Reply Sent Anonymously!</b>",kbMain()); return res.status(200).send("ok");
      }
      if(m.voice && DB.waitReply[userId]){
        const info=DB.waitReply[userId]; DB.waitReply[userId]=null;
        await call(TOKEN,"sendVoice",{chat_id:info.owner,voice:m.voice.file_id,caption:"<b>💬 Anonymous Voice Reply</b>",parse_mode:"HTML",reply_markup:{inline_keyboard:[[{text:"💬 Reply Back",callback_data:"replyback_"+info.code}]]}});
        await send(chatId,"<b>✅ Voice Reply Sent!</b>",kbMain()); return res.status(200).send("ok");
      }
      // REPLY BACK (owner replies to someone who replied to his secret)
      if(DB.waitReply[userId] && false){ return res.status(200).send("ok"); }

      // ===== START WITH SECRET LINK =====
      if(text.startsWith("/start")){
        const param=(text.split(" ")[1]||"");
        if(param.startsWith("secret_")){
          const code=param.replace("secret_",""); const sec=DB.secrets[code];
          if(!sec){ await send(chatId,"<b>❌ Link Expired</b>",kbMain()); return res.status(200).send("ok"); }
          if(String(sec.owner)===String(userId)){ await send(chatId,"<b>👻 This Is Your Own Secret Link!</b>\n\nShare it with others.",kbMain()); return res.status(200).send("ok"); }
          // SHOW MESSAGE IMMEDIATELY
          if(sec.type==="voice"){
            await call(TOKEN,"sendVoice",{chat_id:chatId,voice:sec.file_id,caption:"<b>👻 Someone Sent You A Secret Voice!</b>\n\n<blockquote>Listen above 👆</blockquote>",parse_mode:"HTML"});
          } else {
            await send(chatId,"<b>👻 Someone Sent You A Secret Message!</b>\n\n<blockquote>"+sec.text+"</blockquote>",null);
          }
          DB.waitReply[userId]={owner:sec.owner, code:code};
          await send(chatId,"<b>💬 Reply Anonymously Now</b>\n\n<blockquote>Type your reply OR send a voice note. Owner will NOT see your name.</blockquote>",{inline_keyboard:[[{text:"Back",callback_data:"back"}]]});
          // ALSO NOTIFY OWNER THAT LINK WAS OPENED
          await send(sec.owner,"<b>👀 Someone Opened Your Secret Link!</b>\n\n<blockquote>They saw your message. Waiting for their reply...</blockquote>",{inline_keyboard:[[{text:"📥 My Inbox",callback_data:"inbox"}]]});
          return res.status(200).send("ok");
        }
        await send(chatId,txtMain(name),kbMain()); return res.status(200).send("ok");
      }

      // ===== CREATE SECRET - VOICE NOTE =====
      if(m.voice){
        // If user sent voice note, GENERATE LINK for it
        const s=makeSecret(userId,"voice","",m.voice.file_id);
        await send(chatId,"<b>✅ Secret Voice Link Generated!</b>\n\n<code>"+s.link+"</code>\n\n<blockquote>Share this link. Anyone who opens it will hear your voice note immediately and can reply you anonymously.</blockquote>",{inline_keyboard:[[{text:"📥 My Inbox",callback_data:"inbox"}],[{text:"✉️ Create Another",callback_data:"create"}]]});
        return res.status(200).send("ok");
      }

      // ===== CREATE SECRET - TEXT MESSAGE =====
      // If user just types any message (not command), GENERATE LINK for it
      if(text && !text.startsWith("/")){
        const s=makeSecret(userId,"text",text,"");
        await send(chatId,"<b>✅ Secret Link Generated!</b>\n\n<code>"+s.link+"</code>\n\n<b>Your message:</b>\n<blockquote>"+text+"</blockquote>\n\n<blockquote>Share this link. Anyone who opens it will see this message immediately and can reply you anonymously.</blockquote>",{inline_keyboard:[[{text:"📥 My Inbox",callback_data:"inbox"}],[{text:"✉️ Create Another",callback_data:"create"}]]});
        return res.status(200).send("ok");
      }

      if(text==="/support"){ DB.waitSupport[userId]=true; await send(chatId,"<b>🆘 Support - Inside Bot</b>\n\n<blockquote>Type your message now.</blockquote>",{inline_keyboard:[[{text:"Back",callback_data:"back"}]]}); return res.status(200).send("ok"); }
      if(text==="/admin" && isAdmin(userId)){ await send(chatId,"<b>🔐 Admin</b>\n\n👥 Users: "+Object.keys(DB.users).length+"\n✉️ Secrets: "+Object.keys(DB.secrets).length,{inline_keyboard:[[{text:"📢 Broadcast",callback_data:"admin_broadcast"}],[{text:"Back",callback_data:"back"}]]}); return res.status(200).send("ok"); }
    }

    if(u.callback_query){
      const q=u.callback_query; const chatId=q.message.chat.id; const userId=q.from.id; const data=q.data; const mid=q.message.message_id;
      const name=q.from.first_name||"Guest";
      if(!DB.users[userId]) DB.users[userId]={name:name,id:userId};
      if(data==="back"){ await edit(chatId,mid,txtMain(name),kbMain()); await ans(q.id); return res.status(200).send("ok"); }
      if(data==="create"){ await edit(chatId,mid,"<b>✉️ Create Secret</b>\n\n<blockquote>Just type a message OR send a voice note now. I will generate a secret link for it instantly.</blockquote>",{inline_keyboard:[[{text:"Back",callback_data:"back"}]]}); await ans(q.id); return res.status(200).send("ok"); }
      if(data==="mylinks"){
        const my=Object.entries(DB.secrets).filter(([c,s])=>String(s.owner)===String(userId));
        if(my.length===0){ await edit(chatId,mid,"<b>🔗 No Links Yet</b>\n\n<blockquote>Just type a message or send voice note to generate your first link.</blockquote>",{inline_keyboard:[[{text:"✉️ Create Secret",callback_data:"create"}],[{text:"Back",callback_data:"back"}]]}); }
        else{ let t="<b>🔗 My Secret Links ("+my.length+")</b>\n\n"; my.slice(-5).forEach(([c,s])=>{ t+="• <code>https://t.me/AnonymousNestNG_bot?start=secret_"+c+"</code>\n"+(s.type==="voice"?"🎤 Voice":"✉️ "+s.text.slice(0,40))+"\n\n"; }); await edit(chatId,mid,t,{inline_keyboard:[[{text:"✉️ Create New",callback_data:"create"}],[{text:"Back",callback_data:"back"}]]}); }
        await ans(q.id); return res.status(200).send("ok");
      }
      if(data==="inbox"){ await edit(chatId,mid,"<b>📥 My Inbox</b>\n\n<blockquote>Replies to your secrets will come here directly as messages. No need to open inbox — reply comes instantly to you.</blockquote>",{inline_keyboard:[[{text:"🔗 My Links",callback_data:"mylinks"}],[{text:"Back",callback_data:"back"}]]}); await ans(q.id); return res.status(200).send("ok"); }
      if(data==="howto"){ await edit(chatId,mid,"<b>How It Works</b>\n\n1. Type a message OR send voice note here\n2. Bot generates secret link for that message\n3. Share link anywhere\n4. Opener sees your message IMMEDIATELY\n5. Opener replies anonymously\n6. You get reply instantly here\n\nVoice only - No call.",{inline_keyboard:[[{text:"✉️ Create Secret",callback_data:"create"}],[{text:"Back",callback_data:"back"}]]}); await ans(q.id); return res.status(200).send("ok"); }
      if(data==="support"){ DB.waitSupport[userId]=true; await edit(chatId,mid,"<b>🆘 Support - Inside Bot</b>\n\n<blockquote>Type your message now.</blockquote>",{inline_keyboard:[[{text:"Back",callback_data:"back"}]]}); await ans(q.id); return res.status(200).send("ok"); }
      if(data==="random"){
        if(DB.chattingWith[userId]){ await edit(chatId,mid,"<b>💬 Already In Chat</b>",{inline_keyboard:[[{text:"❌ End Chat",callback_data:"end_chat"}]]}); await ans(q.id); return res.status(200).send("ok"); }
        if(DB.waitingRandom && String(DB.waitingRandom)!==String(userId)){
          const partner=DB.waitingRandom; DB.waitingRandom=null; DB.chattingWith[userId]=partner; DB.chattingWith[partner]=userId;
          await edit(chatId,mid,"<b>💬 Connected To Stranger!</b>\n\n<blockquote>Type anything.</blockquote>",{inline_keyboard:[[{text:"❌ End Chat",callback_data:"end_chat"}]]});
          await send(partner,"<b>💬 Connected To Stranger!</b>",{inline_keyboard:[[{text:"❌ End Chat",callback_data:"end_chat"}]]});
        } else { DB.waitingRandom=userId; await edit(chatId,mid,"<b>⏳ Searching...</b>",{inline_keyboard:[[{text:"❌ Cancel",callback_data:"end_chat"}]]}); }
        await ans(q.id); return res.status(200).send("ok");
      }
      if(data==="end_chat"){
        const partner=DB.chattingWith[userId];
        if(DB.waitingRandom===userId) DB.waitingRandom=null;
        if(partner){ delete DB.chattingWith[partner]; delete DB.chattingWith[userId]; await send(partner,"<b>❌ Stranger Ended Chat</b>",kbMain()); } else { delete DB.chattingWith[userId]; }
        await edit(chatId,mid,"<b>❌ Chat Ended</b>",kbMain()); await ans(q.id); return res.status(200).send("ok");
      }
      if(data.startsWith("replyback_")){
        const code=data.replace("replyback_",""); const sec=DB.secrets[code];
        if(sec){ DB.waitReply[userId]={owner:sec.owner,code:code}; await edit(chatId,mid,"<b>💬 Reply Back Anonymously</b>\n\n<blockquote>Type reply or send voice note.</blockquote>",{inline_keyboard:[[{text:"Back",callback_data:"back"}]]}); }
        await ans(q.id); return res.status(200).send("ok");
      }
      if(data==="admin_broadcast" && isAdmin(userId)){ DB.waitBroadcast[userId]=true; await edit(chatId,mid,"<b>📢 Broadcast</b>\n\n<blockquote>Type message now.</blockquote>",{inline_keyboard:[[{text:"Back",callback_data:"back"}]]}); await ans(q.id); return res.status(200).send("ok"); }
      await ans(q.id);
    }
    return res.status(200).send("ok");
  }catch(e){ return res.status(200).send("ok"); }
};
