// 📁 commands/cleapi.js

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { EmbedBuilder } = require("discord.js");

module.exports = async (client) => {

const PREFIX = "&";
const DB_PATH = path.join(__dirname, "..", "db", "apikeys.json");


// 📁 create file auto
if (!fs.existsSync(DB_PATH)) {
fs.writeFileSync(DB_PATH, "[]");
}


// 🔥 save / load
function loadKeys() {
return JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
}

function saveKeys(data) {
fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}


// 🔑 generate key
function generateKey() {
return "ZYRA-" + crypto.randomBytes(8).toString("hex").toUpperCase();
}


// 📆 expire
function getExpire(duration) {

if (duration === "lifetime") return "lifetime";

const now = Date.now();

if (duration.endsWith("d")) {
const days = parseInt(duration);
return now + days * 86400000;
}

return "lifetime";
}


// 🔥 MESSAGE CREATE
client.on("messageCreate", async (message) => {

if (message.author.bot) return;
if (!message.content.startsWith(PREFIX)) return;

const args = message.content.slice(PREFIX.length).trim().split(/ +/);
const cmd = args.shift().toLowerCase();


// ====================================
// CREATE KEY
// ====================================

if (cmd === "cleapi") {

if (!message.member.permissions.has("Administrator"))
return;

const user = message.mentions.users.first();
if (!user) return message.reply("Mentionne un user.");

const duration = args[1] || "lifetime";

let data = loadKeys();

data = data.filter(x => x.userId !== user.id);

const key = generateKey();

data.push({
userId: user.id,
username: user.tag,
provider: message.author.tag,
key,
duration,
expire: getExpire(duration),
createdAt: Date.now()
});

saveKeys(data);

const embed = new EmbedBuilder()
.setColor("#7b2cff")
.setTitle("🔑・API Create")
.setDescription(`
👤 **Utilisateur**
${user}

🛠️ **Donnée par**
${message.author}

⏳ **Durée**
\`${duration}\`

🔐 **API Key**
\`${key}\`
`)
.setImage("attachment://zyra.jpg")
.setFooter({ text: ".gg/ZyraBack" });

return message.channel.send({
embeds: [embed],
files: [{
attachment: "./zyra.jpg",
name: "zyra.jpg"
}]
});
}


// ====================================
// MY KEY
// ====================================

if (cmd === "mykey") {

const data = loadKeys();

const found = data.find(x => x.userId === message.author.id);

if (!found)
return message.reply("❌ Aucune clé trouvée.");

const embed = new EmbedBuilder()
.setColor("#00ff88")
.setTitle("🔐・API Access")
.setDescription(`
👤 **Utilisateur**
${message.author}

🛠️ **Provider**
\`${found.provider}\`

⏳ **Durée**
\`${found.duration}\`

🔑 **API Key**
\`${found.key}\`
`)
.setImage("attachment://zyra.jpg")
.setFooter({ text: "Zyra Back #2K26" });

return message.author.send({
embeds: [embed],
files: [{
attachment: "./zyra.jpg",
name: "zyra.jpg"
}]
}).catch(() => {
message.reply("❌ Ouvre tes DM.");
});
}


// ====================================
// DELETE KEY
// ====================================

if (cmd === "delkey") {

if (!message.member.permissions.has("Administrator"))
return;

const user = message.mentions.users.first();
if (!user) return message.reply("Mentionne un user.");

let data = loadKeys();

const exists = data.find(x => x.userId === user.id);

if (!exists)
return message.reply("❌ Pas de clé trouvée.");

data = data.filter(x => x.userId !== user.id);

saveKeys(data);

const embed = new EmbedBuilder()
.setColor("#ff0000")
.setTitle("❌・API Revoke")
.setDescription(`
👤 **Utilisateur**
${user}

🛠️ **Révoquée par**
${message.author}
`)
.setImage("attachment://zyra.jpg")
.setFooter({ text: ".gg/ZyraBack" });

return message.channel.send({
embeds: [embed],
files: [{
attachment: "./zyra.jpg",
name: "zyra.jpg"
}]
});
}


// ====================================
// RESET KEY
// ====================================

if (cmd === "resetkey") {

if (!message.member.permissions.has("Administrator"))
return;

const user = message.mentions.users.first();
if (!user) return;

let data = loadKeys();

const found = data.find(x => x.userId === user.id);

if (!found)
return message.reply("❌ Pas de clé.");

found.key = generateKey();

saveKeys(data);

return message.reply(`✅ Nouvelle clé : \`${found.key}\``);
}

});

};