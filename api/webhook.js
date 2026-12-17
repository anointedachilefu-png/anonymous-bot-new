module.exports = async (req,res)=>{
  const TOKEN = process.env.BOT_TOKEN || "";
  if(req.method==="GET"){ return res.status(200).json({ok:true,token:TOKEN?"FOUND":"MISSING"}); }
  try{
    const u=req.body||{};
    if(u.message){
      const chatId=u.message.chat.id;
      const text=u.message.text||"voice";
      // ALWAYS REPLY - NO CHECKS, NO FORCE JOIN, NO LIMIT, NO STUCK MODE
      await fetch("https://api.telegram.org/bot"+TOKEN+"/sendMessage",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({chat_id:chatId,text:"✅ BOT GOT YOUR MESSAGE: "+text+"\n\n🔗 YOUR TEST LINK:\nhttps://t.me/AnonymousNestNG_bot?start=secret_TEST123",parse_mode:"HTML"})});
    }
    return res.status(200).send("ok");
  }catch(e){ return res.status(200).send("ok"); }
};
