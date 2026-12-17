module.exports = async (req, res) => {
  return res.status(200).json({ ok: true, live: true, bot: "AnonymousNest", token: process.env.BOT_TOKEN ? "FOUND" : "MISSING" });
};
