let DB={users:{},links:{},inbox:{},refs:{},referredBy:{},waitCreate:{},waitReply:{},sentCount:{},channels:[{name:"channel1",id:"@PremiumNestNG",url:"https://t.me/PremiumNestNG"}],activity:[]};
const ADMIN_ID="6477524671";
const BOT_USER="AnonymousNestNG_bot";
const BOT_NAME="𝖠𝖭𝖮𝖭𝖸𝖬𝖮𝖴𝖲𝖭𝖤𝖲𝖳";
const DESC="🤫 Create secret link, receive anonymous messages. Nobody go know who send am.";
const BACK={text:"🔙 𝖡𝖠𝖢𝖪",callback_data:"back"};
async function call(T,m,b){try{const r=await fetch("https://api.telegram.org/bot"+T+"/"+m,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(b)});return await r.json()}catch(e){return{}}}
function log(t,uid,name,x){DB.activity.unshift({t,uid:String(uid),name:name||"",x:x||"",at:new Date().toISOString()});DB.activity=DB.activity.slice(0,300)}
function user(id,name){id=String(id);if(!DB.users[id])DB.users[id]={id,name:name||"",bonusLinks:0};if(name)DB.users[id].name=name;return DB.users[id]}
function myLinks(id){return Object.values(DB.links).filter(l=>l.owner===String(id))}
function linkLimit(u){return 3+u.bonusLinks}
function leftLinks(u){return Math.max(0,linkLimit(u)-myLinks(u.id).length)}
function code(){return Math.random().toString(36).slice(2,10)}
function mainKb(){return{inline_keyboard:[
[{text:"🔗 𝖢𝖱𝖤𝖠𝖳𝖤 𝖫𝖨𝖭𝖪",callback_data:"create"},{text:"📂 𝖬𝖸 𝖫𝖨𝖭𝖪𝖲",callback_data:"mylinks"}],
[{text:"📥 𝖨𝖭𝖡𝖮𝖷",callback_data:"inbox"},{text:"👥 𝖱𝖤𝖥𝖤𝖱",callback_data:"refer"}]
]}}
function mainTxt(name,u){return "<b>🤫 "+BOT_NAME+"</b> ✅\n\nHi "+name+" 👋\n\n<blockquote>"+DESC+"</blockquote>\n\n🔗 <b>𝖫𝗂𝗇𝗄𝗌 𝗅𝖾𝖿𝗍: "+leftLinks(u)+"</b>\n📥 <b>𝖬𝖾𝗌𝗌𝖺𝗀𝖾𝗌: "+(DB.inbox[u.id]||[]).length+"</b>\n👥 <b>𝖱𝖾𝖿𝖾𝗋𝗋𝖺𝗅𝗌: "+(DB.refs[u.id]||[]).length+" / 3</b>"}
function createTxt(u){return "<b>🔗 𝖢𝖱𝖤𝖠𝖳𝖤 𝖲𝖤𝖢𝖱𝖤𝖳 𝖫𝖨𝖭𝖪</b>\n\n<blockquote>Type anything now, text, numbers, photo or voice note.\nYour secret link go generate immediately ✅</blockquote>\n\n🔗 𝖫𝗂𝗇𝗄𝗌 𝗅𝖾𝖿𝗍: <b>"+leftLinks(u)+"</b>"}
async function joinedAll(T,id){
 if(String(id)===ADMIN_ID)return true;
 for(const c of DB.channels){let r=await call(T,"getChatMember",{chat_id:c.id,user_id:id});if(!["member","administrator","creator"].includes(r.result?.status))return false}
 return true;
}
function joinKb(){
 let rows=DB.channels.map((c,i)=>[{text:"🔒 channel"+(i+1),url:c.url}]);
 rows.push([{text:"✅ 𝖨 𝖩𝖮𝖨𝖭𝖤𝖣",callback_data:"check_join"}]);
 return{inline_keyboard:rows};
}
function joinTxt(){return "<b>🔒 𝖩𝖮𝖨𝖭 𝖢𝖧𝖠𝖭𝖭𝖤𝖫 𝖳𝖮 𝖴𝖲𝖤 𝖡𝖮𝖳</b>\n\n<blockquote>"+DESC+"</blockquote>"}
async function setCommands(T){await call(T,"setMyCommands",{commands:[{command:"start",description:"🤫 Start bot"},{command:"create",description:"🔗 Create secret link"},{command:"mylinks",description:"📂 My links"},{command:"inbox",description:"📥 Inbox"}]})}
export default async function handler(req,res){
try{
 const T=process.env.BOT_TOKEN||"";
 if(req.method==="GET"){
  if(T)await call(T,"setWebhook",{url:"https://anonymous-bot-new.vercel.app/api/webhook",drop_pending_updates:false,allowed_updates:["message","callback_query"]});
  if(T)await setCommands(T);
  return res.status(200).json({ok:true,active:true,bot:BOT_USER,token:T?"FOUND":"MISSING"});
 }
 if(req.method!=="POST")return res.status(200).send("ok");
 const u=req.body||{};
 const send=(c,t,k)=>call(T,"sendMessage",{chat_id:c,text:t,parse_mode:"HTML",reply_markup:k});
 const edit=(c,m,t,k)=>call(T,"editMessageText",{chat_id:c,message_id:m,text:t,parse_mode:"HTML",reply_markup:k});
 const ans=id=>call(T,"answerCallbackQuery",{callback_query_id:id});
 const isAdmin=id=>String(id)===ADMIN_ID;
 if(u.callback_query)await ans(u.callback_query.id);
 if(u.message){
  const m=u.message,chatId=m.chat.id,uid=String(m.from.id),text=m.text||"",name=m.from.first_name||"Guest";
  let me=user(uid,name);
  if(text==="/cancel"||text==="/menu"){DB.waitCreate[uid]=false;delete DB.waitReply[uid];await send(chatId,mainTxt(name,me),mainKb());return res.status(200).send("ok")}
  if(isAdmin(uid)&&text==="/admin"){await send(chatId,"<b>🔐 𝖠𝖣𝖬𝖨𝖭</b>\n\n👥 Users: "+Object.keys(DB.users).length+"\n🔗 Links: "+Object.keys(DB.links).length+"\n📢 Channels: "+DB.channels.length+"\n\n<code>/addchannel @username https://t.me/username</code>\n<code>/channels</code>\n<code>/broadcast message</code>",{inline_keyboard:[[BACK]]});return res.status(200).send("ok")}
  if(isAdmin(uid)&&text.startsWith("/addchannel")){let p=text.split(" ");if(p[1]&&p[2]){DB.channels.push({name:"channel"+(DB.channels.length+1),id:p[1],url:p[2]});await send(chatId,"<b>✅ 𝖢𝖧𝖠𝖭𝖭𝖤𝖫 𝖠𝖣𝖣𝖤𝖣</b>\n\nTotal: "+DB.channels.length)}else await send(chatId,"<code>/addchannel @username https://t.me/username</code>");return res.status(200).send("ok")}
  if(isAdmin(uid)&&text==="/channels"){await send(chatId,"<b>📢 𝖢𝖧𝖠𝖭𝖭𝖤𝖫𝖲</b>\n\n"+DB.channels.map((c,i)=>"channel"+(i+1)+": "+c.id).join("\n"));return res.status(200).send("ok")}
  if(isAdmin(uid)&&text.startsWith("/broadcast")){let msg=text.replace("/broadcast","").trim();for(const id of Object.keys(DB.users))await send(id,"<b>📢 𝖠𝖭𝖭𝖮𝖴𝖭𝖢𝖤𝖬𝖤𝖭𝖳</b>\n\n<blockquote>"+msg+"</blockquote>",mainKb());await send(chatId,"<b>✅ 𝖡𝖱𝖮𝖠𝖣𝖢𝖠𝖲𝖳 𝖲𝖤𝖭𝖳</b>");return res.status(200).send("ok")}
  if(text.startsWith("/start")){
   setCommands(T);log("start",uid,name,text);
   let param=text.split(" ")[1]||"";
   if(param.startsWith("ref_")){let inv=param.replace("ref_","");if(inv!==uid&&!DB.referredBy[uid]){DB.referredBy[uid]=inv;DB.refs[inv]=DB.refs[inv]||[];if(!DB.refs[inv].includes(uid))DB.refs[inv].push(uid);let c=DB.refs[inv].length;if(c%3===0){user(inv).bonusLinks+=3;await send(inv,"<b>🎉 3 𝖱𝖤𝖥𝖤𝖱𝖱𝖠𝖫𝖲!</b>\n\n<blockquote>+3 extra links ✅</blockquote>",mainKb())}else await send(inv,"<b>🎉 𝖱𝖤𝖥𝖤𝖱𝖱𝖠𝖫 "+c+"/3</b>",mainKb())}}
   if(!(await joinedAll(T,uid))){await send(chatId,joinTxt(),joinKb());return res.status(200).send("ok")}
   if(param.startsWith("msg_")){
    let c=param.replace("msg_",""),link=DB.links[c];
    if(!link){await send(chatId,"<b>❌ 𝖫𝖨𝖭𝖪 𝖭𝖮𝖳 𝖥𝖮𝖴𝖭𝖣</b>",mainKb());return res.status(200).send("ok")}
    if(link.owner===uid){await send(chatId,"<b>🔗 𝖳𝖧𝖨𝖲 𝖭𝖠 𝖸𝖮𝖴𝖱 𝖫𝖨𝖭𝖪</b>\n\n<code>https://t.me/"+BOT_USER+"?start=msg_"+c+"</code>",mainKb());return res.status(200).send("ok")}
    DB.waitReply[uid]={to:link.owner,code:c,anonymous:true};
    await send(chatId,"<b>🤫 𝖲𝖤𝖭𝖣 𝖠𝖭𝖮𝖭𝖸𝖬𝖮𝖴𝖲 𝖬𝖤𝖲𝖲𝖠𝖦𝖤</b>\n\n<blockquote>"+(link.title||"Send me anonymous message")+"\n\nType text, numbers, photo or voice now.\nOwner no go know who send am.\nYou fit send up to 100 messages.</blockquote>",{inline_keyboard:[[BACK]]});
    return res.status(200).send("ok");
   }
   await send(chatId,mainTxt(name,me),mainKb());return res.status(200).send("ok");
  }
  if(!(await joinedAll(T,uid))){await send(chatId,joinTxt(),joinKb());return res.status(200).send("ok")}
  if(text==="/create"){if(leftLinks(me)<=0){await send(chatId,"<b>🔒 𝖥𝖱𝖤𝖤 𝖫𝖨𝖭𝖪𝖲 𝖥𝖨𝖭𝖨𝖲𝖧𝖤𝖣</b>\n\n<blockquote>Refer 3 people to earn +3 links.</blockquote>",{inline_keyboard:[[{text:"👥 𝖱𝖤𝖥𝖤𝖱",callback_data:"refer"}],[BACK]]})}else{DB.waitCreate[uid]=true;await send(chatId,createTxt(me),{inline_keyboard:[[BACK]]})}return res.status(200).send("ok")}
  if(text==="/mylinks"){let ls=myLinks(uid);await send(chatId,"<b>📂 𝖬𝖸 𝖫𝖨𝖭𝖪𝖲</b>\n\n"+(ls.length?ls.map((l,i)=>(i+1)+". <blockquote>"+l.title+"</blockquote>\n<code>https://t.me/"+BOT_USER+"?start=msg_"+l.code+"</code>").join("\n\n"):"<blockquote>No link yet. Create one.</blockquote>"),{inline_keyboard:[[{text:"🔗 𝖢𝖱𝖤𝖠𝖳𝖤 𝖫𝖨𝖭𝖪",callback_data:"create"}],[BACK]]});return res.status(200).send("ok")}
  if(text==="/inbox"){let box=DB.inbox[uid]||[];await send(chatId,"<b>📥 𝖨𝖭𝖡𝖮𝖷</b>\n\n"+(box.length?box.slice(0,20).map((x,i)=>(i+1)+". <blockquote>"+x.text+"</blockquote>").join("\n\n"):"<blockquote>No message yet.</blockquote>"),{inline_keyboard:[[BACK]]});return res.status(200).send("ok")}
  if(DB.waitCreate[uid]){
   DB.waitCreate[uid]=false;
   if(leftLinks(me)<=0){await send(chatId,"<b>🔒 𝖥𝖱𝖤𝖤 𝖫𝖨𝖭𝖪𝖲 𝖥𝖨𝖭𝖨𝖲𝖧𝖤𝖣</b>",{inline_keyboard:[[{text:"👥 𝖱𝖤𝖥𝖤𝖱",callback_data:"refer"}],[BACK]]});return res.status(200).send("ok")}
   let title=text||m.caption||(m.photo?"📷 Photo":m.voice?"🎤 Voice note":"Secret message");
   let c=code();DB.links[c]={code:c,owner:uid,ownerName:name,title:title.slice(0,120),at:new Date().toISOString()};
   log("link_created",uid,name,c);
   await send(chatId,"<b>✅ 𝖸𝖮𝖴𝖱 𝖲𝖤𝖢𝖱𝖤𝖳 𝖫𝖨𝖭𝖪 𝖱𝖤𝖠𝖣𝖸</b>\n\n<blockquote>"+title.slice(0,120)+"</blockquote>\n\n<code>https://t.me/"+BOT_USER+"?start=msg_"+c+"</code>\n\n<blockquote>Copy link, post am for status. Anybody wey open am fit send you anonymous message immediately.</blockquote>",{inline_keyboard:[[{text:"📂 𝖬𝖸 𝖫𝖨𝖭𝖪𝖲",callback_data:"mylinks"}],[BACK]]});
   return res.status(200).send("ok");
  }
  if(DB.waitReply[uid]){
   let target=DB.waitReply[uid],countKey=uid+"_"+target.code;
   if(target.anonymous){
    DB.sentCount[countKey]=(DB.sentCount[countKey]||0)+1;
    if(DB.sentCount[countKey]>100){await send(chatId,"<b>🔒 100 𝖬𝖤𝖲𝖲𝖠𝖦𝖤𝖲 𝖥𝖨𝖭𝖨𝖲𝖧𝖤𝖣</b>",mainKb());delete DB.waitReply[uid];return res.status(200).send("ok")}
   }
   let msgId=code()+Date.now().toString(36);
   let content=text||m.caption||(m.photo?"📷 Photo":m.voice?"🎤 Voice note":"Message");
   DB.inbox[target.to]=DB.inbox[target.to]||[];
   DB.inbox[target.to].unshift({id:msgId,from:uid,text:content,at:new Date().toISOString()});
   log(target.anonymous?"anonymous_sent":"reply_sent",uid,name,target.to);
   let kb={inline_keyboard:[[{text:"↩️ 𝖱𝖤𝖯𝖫𝖸",callback_data:"reply_"+msgId+"_"+uid}]]};
   if(m.photo)await call(T,"sendPhoto",{chat_id:target.to,photo:m.photo[m.photo.length-1].file_id,caption:"<b>🤫 𝖭𝖤𝖶 𝖠𝖭𝖮𝖭𝖸𝖬𝖮𝖴𝖲 𝖬𝖤𝖲𝖲𝖠𝖦𝖤</b>\n\n<blockquote>"+content+"</blockquote>",parse_mode:"HTML",reply_markup:kb});
   else if(m.voice)await call(T,"sendVoice",{chat_id:target.to,voice:m.voice.file_id,caption:"<b>🤫 𝖭𝖤𝖶 𝖠𝖭𝖮𝖭𝖸𝖬𝖮𝖴𝖲 𝖵𝖮𝖨𝖢𝖤</b>",parse_mode:"HTML",reply_markup:kb});
   else await send(target.to,"<b>🤫 𝖭𝖤𝖶 𝖠𝖭𝖮𝖭𝖸𝖬𝖮𝖴𝖲 𝖬𝖤𝖲𝖲𝖠𝖦𝖤</b>\n\n<blockquote>"+content+"</blockquote>",kb);
   await send(chatId,"<b>✅ 𝖲𝖤𝖭𝖳 𝖠𝖭𝖮𝖭𝖸𝖬𝖮𝖴𝖲𝖫𝖸</b>"+(target.anonymous?"\n\n<blockquote>You fit send another one, up to 100.</blockquote>":""),mainKb());
   if(!target.anonymous)delete DB.waitReply[uid];
   return res.status(200).send("ok");
  }
  if(text&&!text.startsWith("/")){
   DB.waitCreate[uid]=true;
   m.text=text;
   DB.waitCreate[uid]=false;
   if(leftLinks(me)>0){
    let c=code();DB.links[c]={code:c,owner:uid,ownerName:name,title:text.slice(0,120),at:new Date().toISOString()};
    await send(chatId,"<b>✅ 𝖸𝖮𝖴𝖱 𝖲𝖤𝖢𝖱𝖤𝖳 𝖫𝖨𝖭𝖪 𝖱𝖤𝖠𝖣𝖸</b>\n\n<blockquote>"+text.slice(0,120)+"</blockquote>\n\n<code>https://t.me/"+BOT_USER+"?start=msg_"+c+"</code>",{inline_keyboard:[[{text:"📂 𝖬𝖸 𝖫𝖨𝖭𝖪𝖲",callback_data:"mylinks"}],[BACK]]});
   }else await send(chatId,mainTxt(name,me),mainKb());
   return res.status(200).send("ok");
  }
 }
 if(u.callback_query){
  const q=u.callback_query,chatId=q.message.chat.id,uid=String(q.from.id),data=q.data,mid=q.message.message_id,name=q.from.first_name||"Guest";
  let me=user(uid,name);
  if(data.startsWith("reply_")){
   let parts=data.split("_"),to=parts[parts.length-1];
   DB.waitReply[uid]={to,code:"reply",anonymous:false};
   await send(chatId,"<b>↩️ 𝖱𝖤𝖯𝖫𝖸 𝖠𝖭𝖮𝖭𝖸𝖬𝖮𝖴𝖲𝖫𝖸</b>\n\n<blockquote>Type your reply now, text, photo or voice.</blockquote>",{inline_keyboard:[[BACK]]});
   return res.status(200).send("ok");
  }
  if(data==="check_join"){
   if(!(await joinedAll(T,uid)))await send(chatId,"<b>❌ 𝖩𝖮𝖨𝖭 𝖠𝖫𝖫 𝖢𝖧𝖠𝖭𝖭𝖤𝖫𝖲 𝖥𝖨𝖱𝖲𝖳</b>",joinKb());
   else await edit(chatId,mid,mainTxt(name,me),mainKb());
   return res.status(200).send("ok");
  }
  if(!(await joinedAll(T,uid))){await edit(chatId,mid,joinTxt(),joinKb());return res.status(200).send("ok")}
  if(data==="back"){DB.waitCreate[uid]=false;delete DB.waitReply[uid];await edit(chatId,mid,mainTxt(name,me),mainKb());return res.status(200).send("ok")}
  if(data==="create"){
   if(leftLinks(me)<=0)await edit(chatId,mid,"<b>🔒 𝖥𝖱𝖤𝖤 𝖫𝖨𝖭𝖪𝖲 𝖥𝖨𝖭𝖨𝖲𝖧𝖤𝖣</b>\n\n<blockquote>Refer 3 people to earn +3 links.</blockquote>",{inline_keyboard:[[{text:"👥 𝖱𝖤𝖥𝖤𝖱",callback_data:"refer"}],[BACK]]});
   else{DB.waitCreate[uid]=true;await edit(chatId,mid,createTxt(me),{inline_keyboard:[[BACK]]})}
   return res.status(200).send("ok");
  }
  if(data==="mylinks"){let ls=myLinks(uid);await edit(chatId,mid,"<b>📂 𝖬𝖸 𝖫𝖨𝖭𝖪𝖲</b>\n\n"+(ls.length?ls.map((l,i)=>(i+1)+". <blockquote>"+l.title+"</blockquote>\n<code>https://t.me/"+BOT_USER+"?start=msg_"+l.code+"</code>").join("\n\n"):"<blockquote>No link yet. Create one.</blockquote>"),{inline_keyboard:[[{text:"🔗 𝖢𝖱𝖤𝖠𝖳𝖤 𝖫𝖨𝖭𝖪",callback_data:"create"}],[BACK]]});return res.status(200).send("ok")}
  if(data==="inbox"){let box=DB.inbox[uid]||[];await edit(chatId,mid,"<b>📥 𝖨𝖭𝖡𝖮𝖷</b>\n\n"+(box.length?box.slice(0,20).map((x,i)=>(i+1)+". <blockquote>"+x.text+"</blockquote>").join("\n\n"):"<blockquote>No message yet.</blockquote>"),{inline_keyboard:[[BACK]]});return res.status(200).send("ok")}
  if(data==="refer"){await edit(chatId,mid,"<b>👥 𝖱𝖤𝖥𝖤𝖱 3 = +3 𝖫𝖨𝖭𝖪𝖲</b>\n\n<code>https://t.me/"+BOT_USER+"?start=ref_"+uid+"</code>\n\n👥 𝖱𝖾𝖿𝖾𝗋𝗋𝖺𝗅𝗌: <b>"+(DB.refs[uid]||[]).length+"</b>",{inline_keyboard:[[BACK]]});return res.status(200).send("ok")}
 }
 return res.status(200).send("ok");
}catch(e){return res.status(200).send("ok")}
}
