let DB = {
  users: {},
  links: {},
  inbox: {},
  waitMsg: {},
  waitReply: {},
  waitSupport: {},
  chattingWith: {},
  waitingRandom: null,
  linkCount: 0
};

const ADMIN_ID = "6477524671";

function kbMain() {
  return {
    inline_keyboard: [
      [{ text: "⭐ Get Premium", url: "https://t.me/PremiumNestNG_bot" }],
      [{ text: "🔗 My Secret Link", callback_data: "mylink" }, { text: "📥 My Inbox", callback_data: "inbox" }],
      [{ text: "💬 Random Chat", callback_data: "random" }, { text: "🆘 Support", callback_data: "support" }],
      [{ text: "❓ How It Works", callback_data: "howto" }]
    ]
  };
}

function txtMain(name) {
  return "<b>👻 AnonymousNest</b>\n\nHi " + name + " 👋\n\nSend & receive <b>secret anonymous messages</b>.\n\n<b>✅ No username shown</b>\n<b>✅ No match needed</b>\n<b>✅ Reply goes instantly</b>\n<b>✅ Voice message only - No call</b>\n\n<blockquote>Tap <b>🔗 My Secret Link</b> to get your link, share it, and receive secrets.</blockquote>";
}

async function call(TOKEN, method, body) {
  const r = await fetch("https://api.telegram.org/bot" + TOKEN + "/" + method, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  return r.json();
}

module.exports = async (req, res) => {
  const TOKEN = process.env.BOT_TOKEN || "";

  if (req.method === "GET") {
    return res.status(200).json({ ok: true, live: true, bot: "AnonymousNest", time: new Date().toISOString(), token: TOKEN ? "FOUND" : "MISSING" });
  }
  if (req.method !== "POST") return res.status(200).send("ok");

  try {
    const u = req.body || {};
    if (!TOKEN) return res.status(200).send("ok");

    const send = (c, t, k) => call(TOKEN, "sendMessage", { chat_id: c, text: t, parse_mode: "HTML", reply_markup: k });
    const edit = (c, m, t, k) => call(TOKEN, "editMessageText", { chat_id: c, message_id: m, text: t, parse_mode: "HTML", reply_markup: k });
    const ans = (id, t) => call(TOKEN, "answerCallbackQuery", { callback_query_id: id, text: t || "" });
    const isAdmin = (id) => String(id) === String(ADMIN_ID);

    function getLink(userId) {
      if (!DB.links[userId]) {
        DB.linkCount++;
        const code = "A" + DB.linkCount + "X" + String(userId).slice(-4);
        DB.links[userId] = code;
        DB.inbox[userId] = DB.inbox[userId] || [];
      }
      return "https://t.me/AnonymousNestNG_bot?start=secret_" + DB.links[userId];
    }

    function findOwnerByCode(code) {
      for (const uid of Object.keys(DB.links)) {
        if (DB.links[uid] === code) return uid;
      }
      return null;
    }

    if (u.message) {
      const m = u.message;
      const chatId = m.chat.id;
      const userId = m.from.id;
      const text = m.text || "";
      const name = m.from.first_name || "Guest";
      const uname = m.from.username ? "@" + m.from.username : name;
      if (!DB.users[userId]) DB.users[userId] = { name: name, username: uname, id: userId };

      if (text.startsWith("/reply") && isAdmin(userId)) {
        const parts = text.split(" ");
        const targetId = parts[1];
        const replyMsg = parts.slice(2).join(" ");
        if (targetId && replyMsg) {
          await send(targetId, "<b>💬 Support Reply</b>\n\n<blockquote>" + replyMsg + "</blockquote>", { inline_keyboard: [[{ text: "🆘 Reply Again", callback_data: "support" }], [{ text: "Back", callback_data: "back" }]] });
          await send(chatId, "<b>✅ Reply Sent</b>", kbMain());
        }
        return res.status(200).send("ok");
      }

      if (DB.waitSupport[userId] && text && !text.startsWith("/")) {
        DB.waitSupport[userId] = false;
        await send(chatId, "<b>✅ Message Sent To Support!</b>\n\n<blockquote>Admin will reply you here inside this bot.</blockquote>", { inline_keyboard: [[{ text: "Back", callback_data: "back" }]] });
        await send(ADMIN_ID, "<b>🆘 NEW SUPPORT - AnonymousNest</b>\n\nFrom: " + uname + " ( <code>" + userId + "</code> )\n\n<blockquote>" + text + "</blockquote>\n\n<b>Reply:</b>\n<code>/reply " + userId + " your message</code>");
        return res.status(200).send("ok");
      }

      if (m.voice && DB.chattingWith[userId]) {
        const partner = DB.chattingWith[userId];
        await call(TOKEN, "sendVoice", { chat_id: partner, voice: m.voice.file_id, caption: "<b>🎤 Anonymous Voice</b>\n\n<blockquote>Voice message only - No call</blockquote>", parse_mode: "HTML", reply_markup: { inline_keyboard: [[{ text: "💬 Reply Voice", callback_data: "reply_chat" }], [{ text: "❌ End Chat", callback_data: "end_chat" }]] } });
        return res.status(200).send("ok");
      }

      if (m.voice && DB.waitMsg[userId]) {
        const ownerId = DB.waitMsg[userId];
        DB.waitMsg[userId] = null;
        const msgId = "MSG" + Date.now();
        DB.inbox[ownerId] = DB.inbox[ownerId] || [];
        DB.inbox[ownerId].push({ id: msgId, from: userId, type: "voice", file_id: m.voice.file_id, time: Date.now() });
        await call(TOKEN, "sendVoice", { chat_id: ownerId, voice: m.voice.file_id, caption: "<b>👻 New Secret Voice!</b>\n\n<blockquote>Someone sent you a secret voice message anonymously.</blockquote>", parse_mode: "HTML", reply_markup: { inline_keyboard: [[{ text: "💬 Reply Anonymously", callback_data: "reply_" + msgId }], [{ text: "📥 My Inbox", callback_data: "inbox" }]] } });
        await send(chatId, "<b>✅ Secret Voice Sent Anonymously!</b>\n\n<blockquote>Owner will see it immediately. If they reply, you will get it here.</blockquote>", kbMain());
        return res.status(200).send("ok");
      }

      if (DB.waitReply[userId] && text && !text.startsWith("/")) {
        const msgId = DB.waitReply[userId];
        DB.waitReply[userId] = null;
        let found = null;
        let ownerId = null;
        for (const uid of Object.keys(DB.inbox)) {
          const f = (DB.inbox[uid] || []).find(x => x.id === msgId);
          if (f) { found = f; ownerId = uid; break; }
        }
        if (found) {
          await send(found.from, "<b>💬 Reply To Your Secret Message</b>\n\n<blockquote>" + text + "</blockquote>\n\n<i>Reply is anonymous - sender identity hidden.</i>", { inline_keyboard: [[{ text: "💬 Reply Back", callback_data: "reply_back_" + msgId }], [{ text: "Back", callback_data: "back" }]] });
          await send(chatId, "<b>✅ Reply Sent Instantly!</b>", kbMain());
        }
        return res.status(200).send("ok");
      }

      if (DB.waitMsg[userId] && text && !text.startsWith("/")) {
        const ownerId = DB.waitMsg[userId];
        DB.waitMsg[userId] = null;
        const msgId = "MSG" + Date.now();
        DB.inbox[ownerId] = DB.inbox[ownerId] || [];
        DB.inbox[ownerId].push({ id: msgId, from: userId, type: "text", text: text, time: Date.now() });
        await send(ownerId, "<b>👻 New Secret Message!</b>\n\n<blockquote>" + text + "</blockquote>\n\n<i>Sent anonymously - no name, no username.</i>", { inline_keyboard: [[{ text: "💬 Reply Anonymously", callback_data: "reply_" + msgId }], [{ text: "📥 My Inbox", callback_data: "inbox" }] });
        await send(chatId, "<b>✅ Secret Sent Anonymously!</b>\n\n<blockquote>Owner will see it immediately. If they reply, you will get it here instantly.</blockquote>", { inline_keyboard: [[{ text: "🔗 Get My Link", callback_data: "mylink" }], [{ text: "💬 Random Chat", callback_data: "random" }]] });
        return res.status(200).send("ok");
      }

      if (DB.chattingWith[userId] && text && !text.startsWith("/")) {
        const partner = DB.chattingWith[userId];
        await send(partner, "<b>👻 Anonymous:</b>\n\n<blockquote>" + text + "</blockquote>", { inline_keyboard: [[{ text: "💬 Reply", callback_data: "reply_chat" }], [{ text: "❌ End Chat", callback_data: "end_chat" }]] });
        return res.status(200).send("ok");
      }

      if (text.startsWith("/start")) {
        const parts = text.split(" ");
        const param = parts[1] || "";
        if (param.startsWith("secret_")) {
          const code = param.replace("secret_", "");
          const ownerId = findOwnerByCode(code);
          if (!ownerId) { await send(chatId, "<b>❌ Link Expired</b>\n\nAsk owner for new link.", kbMain()); return res.status(200).send("ok"); }
          if (String(ownerId) === String(userId)) { await send(chatId, "<b>👻 This Is Your Own Link!</b>\n\nShare it with others to receive secrets.", kbMain()); return res.status(200).send("ok"); }
          DB.waitMsg[userId] = ownerId;
          await send(chatId, "<b>👻 Send Secret Message Anonymously</b>\n\n<blockquote>Type your secret message now, or send a voice message.\nOwner will NOT see your name or username.\nOwner will see message immediately.</blockquote>", { inline_keyboard: [[{ text: "Back", callback_data: "back" }]] });
          return res.status(200).send("ok");
        }
        await send(chatId, txtMain(name), kbMain());
        return res.status(200).send("ok");
      }

      if (text === "/mylink" || text === "/link") {
        const link = getLink(userId);
        await send(chatId, "<b>🔗 Your Secret Link</b>\n\n<code>" + link + "</code>\n\n<blockquote>Share this link anywhere - WhatsApp, TikTok, Instagram, Telegram.\nAnyone who opens it can send you a secret message anonymously.</blockquote>", { inline_keyboard: [[{ text: "📥 My Inbox", callback_data: "inbox" }], [{ text: "Back", callback_data: "back" }]] });
        return res.status(200).send("ok");
      }
      if (text === "/inbox") {
        const list = DB.inbox[userId] || [];
        if (list.length === 0) { await send(chatId, "<b>📥 Inbox Empty</b>\n\nShare your link to get secrets.", kbMain()); }
        else {
          let t = "<b>📥 My Inbox (" + list.length + ")</b>\n\n";
          list.slice(-5).reverse().forEach((msg, i) => { t += "<b>" + (i + 1) + ".</b> " + (msg.type === "voice" ? "🎤 Voice Message" : msg.text.slice(0, 60)) + "\n"; });
          await send(chatId, t, { inline_keyboard: [[{ text: "💬 Reply To Latest", callback_data: "reply_" + list[list.length - 1].id }], [{ text: "Back", callback_data: "back" }]] });
        }
        return res.status(200).send("ok");
      }
      if (text === "/support") { DB.waitSupport[userId] = true; await send(chatId, "<b>🆘 Support - Inside Bot</b>\n\n<blockquote>Type your message now.</blockquote>", { inline_keyboard: [[{ text: "Back", callback_data: "back" }]] }); return res.status(200).send("ok"); }
      if (text === "/admin" && isAdmin(userId)) {
        await send(chatId, "<b>🔐 Admin - AnonymousNest</b>\n\n👥 Users: " + Object.keys(DB.users).length + "\n🔗 Links: " + Object.keys(DB.links).length + "\n📥 Total Secrets: " + Object.values(DB.inbox).reduce((a, b) => a + b.length, 0), { inline_keyboard: [[{ text: "📢 Broadcast", callback_data: "admin_broadcast" }], [{ text: "Back", callback_data: "back" }]] });
        return res.status(200).send("ok");
      }
      if (text === "/help") { await send(chatId, "<b>How It Works</b>\n\n1. Tap 🔗 My Secret Link\n2. Share link anywhere\n3. Anyone opens link, types secret\n4. You get it instantly in inbox\n5. Tap Reply - they get reply instantly, still anonymous\n6. Random Chat - chat anybody, no match needed", kbMain()); return res.status(200).send("ok"); }
    }

    if (u.callback_query) {
      const q = u.callback_query;
      const chatId = q.message.chat.id;
      const userId = q.from.id;
      const data = q.data;
      const mid = q.message.message_id;
      const name = q.from.first_name || "Guest";
      const uname = q.from.username ? "@" + q.from.username : name;
      if (!DB.users[userId]) DB.users[userId] = { name: name, username: uname, id: userId };

      if (data === "back") { await edit(chatId, mid, txtMain(name), kbMain()); await ans(q.id); return res.status(200).send("ok"); }
      if (data === "mylink") {
        const link = getLink(userId);
        await edit(chatId, mid, "<b>🔗 Your Secret Link</b>\n\n<code>" + link + "</code>\n\n<blockquote>Share this link anywhere - WhatsApp, TikTok, Instagram, Telegram.\nAnyone who opens it can send you a secret message anonymously.</blockquote>", { inline_keyboard: [[{ text: "📥 My Inbox", callback_data: "inbox" }], [{ text: "Back", callback_data: "back" }]] });
        await ans(q.id); return res.status(200).send("ok");
      }
      if (data === "inbox") {
        const list = DB.inbox[userId] || [];
        if (list.length === 0) { await edit(chatId, mid, "<b>📥 Inbox Empty</b>\n\nShare your link to get secrets.", { inline_keyboard: [[{ text: "🔗 My Secret Link", callback_data: "mylink" }], [{ text: "Back", callback_data: "back" }]] }); }
        else {
          let t = "<b>📥 My Inbox (" + list.length + ")</b>\n\n";
          list.slice(-5).reverse().forEach((msg, i) => { t += "<b>" + (i + 1) + ".</b> " + (msg.type === "voice" ? "🎤 Voice Message" : msg.text.slice(0, 80)) + "\n"; });
          await edit(chatId, mid, t, { inline_keyboard: [[{ text: "💬 Reply To Latest", callback_data: "reply_" + list[list.length - 1].id }], [{ text: "🔗 My Secret Link", callback_data: "mylink" }], [{ text: "Back", callback_data: "back" }]] });
        }
        await ans(q.id); return res.status(200).send("ok");
      }
      if (data === "howto") { await edit(chatId, mid, "<b>How It Works</b>\n\n1. Tap 🔗 My Secret Link\n2. Share link anywhere\n3. Anyone opens link, types secret\n4. You get it instantly in inbox\n5. Tap Reply - they get reply instantly, still anonymous\n6. Random Chat - chat anybody, no match needed\n\nVoice message only - No call.", { inline_keyboard: [[{ text: "🔗 My Secret Link", callback_data: "mylink" }], [{ text: "Back", callback_data: "back" }]] }); await ans(q.id); return res.status(200).send("ok"); }
      if (data === "support") { DB.waitSupport[userId] = true; await edit(chatId, mid, "<b>🆘 Support - Inside Bot</b>\n\n<blockquote>Type your message now. Admin will reply you here inside this bot.</blockquote>", { inline_keyboard: [[{ text: "Back", callback_data: "back" }]] }); await ans(q.id); return res.status(200).send("ok"); }

      if (data === "random") {
        if (DB.chattingWith[userId]) { await edit(chatId, mid, "<b>💬 You Are Already In Chat</b>\n\nType message to send, or end chat.", { inline_keyboard: [[{ text: "❌ End Chat", callback_data: "end_chat" }], [{ text: "Back", callback_data: "back" }]] }); await ans(q.id); return res.status(200).send("ok"); }
        if (DB.waitingRandom && String(DB.waitingRandom) !== String(userId)) {
          const partner = DB.waitingRandom;
          DB.waitingRandom = null;
          DB.chattingWith[userId] = partner;
          DB.chattingWith[partner] = userId;
          await edit(chatId, mid, "<b>💬 Connected To Anonymous Stranger!</b>\n\n<blockquote>Type anything - they will get it instantly.\nVoice message only - No call.\nTap End Chat to stop.</blockquote>", { inline_keyboard: [[{ text: "❌ End Chat", callback_data: "end_chat" }]] });
          await send(partner, "<b>💬 Connected To Anonymous Stranger!</b>\n\n<blockquote>Type anything - they will get it instantly.\nVoice message only - No call.</blockquote>", { inline_keyboard: [[{ text: "❌ End Chat", callback_data: "end_chat" }]] });
        } else {
          DB.waitingRandom = userId;
          await edit(chatId, mid, "<b>⏳ Searching For Stranger...</b>\n\n<blockquote>Waiting for another person to tap Random Chat.\nYou will be connected instantly.</blockquote>", { inline_keyboard: [[{ text: "❌ Cancel", callback_data: "end_chat" }]] });
        }
        await ans(q.id); return res.status(200).send("ok");
      }

      if (data === "end_chat") {
        const partner = DB.chattingWith[userId];
        if (DB.waitingRandom === userId) DB.waitingRandom = null;
        if (partner) {
          delete DB.chattingWith[partner];
          delete DB.chattingWith[userId];
          await send(partner, "<b>❌ Stranger Ended Chat</b>\n\nTap 💬 Random Chat to find new stranger.", kbMain());
        } else {
          delete DB.chattingWith[userId];
        }
        await edit(chatId, mid, "<b>❌ Chat Ended</b>", kbMain());
        await ans(q.id); return res.status(200).send("ok");
      }

      if (data === "reply_chat") {
        await edit(chatId, mid, "<b>💬 Reply To Stranger</b>\n\n<blockquote>Type your message now, or send voice message. It will go instantly.</blockquote>", { inline_keyboard: [[{ text: "❌ End Chat", callback_data: "end_chat" }]] });
        await ans(q.id); return res.status(200).send("ok");
      }

      if (data.startsWith("reply_back_")) {
        const msgId = data.replace("reply_back_", "");
        DB.waitReply[userId] = msgId;
        await edit(chatId, mid, "<b>💬 Reply Back Anonymously</b>\n\n<blockquote>Type your reply now. It goes instantly.</blockquote>", { inline_keyboard: [[{ text: "Back", callback_data: "back" }]] });
        await ans(q.id); return res.status(200).send("ok");
      }

      if (data.startsWith("reply_")) {
        const msgId = data.replace("reply_", "");
        DB.waitReply[userId] = msgId;
        await edit(chatId, mid, "<b>💬 Reply Anonymously</b>\n\n<blockquote>Type your reply now, or send voice message.\nSender will get it instantly, still anonymous.</blockquote>", { inline_keyboard: [[{ text: "Back", callback_data: "back" }]] });
        await ans(q.id); return res.status(200).send("ok");
      }

      if (data === "admin_broadcast" && isAdmin(userId)) {
        DB.waitReceipt = DB.waitReceipt || {};
        DB.waitMsg[userId] = "broadcast_anon";
        await edit(chatId, mid, "<b>📢 Broadcast</b>\n\n<blockquote>Type message to send to all users now.</blockquote>", { inline_keyboard: [[{ text: "Back", callback_data: "back" }]] });
        await ans(q.id); return res.status(200).send("ok");
      }

      await ans(q.id);
    }

    return res.status(200).send("ok");
  } catch (e) {
    return res.status(200).send("ok");
  }
};
