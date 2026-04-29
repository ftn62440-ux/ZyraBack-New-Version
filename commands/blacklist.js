// 📁 commands/blacklist.js (V2)

const fs = require("fs");
const path = require("path");
const { EmbedBuilder } = require("discord.js");

module.exports = async (client) => {

const PREFIX = "&";
const DB = path.join(__dirname, "..", "db", "blacklist.json");

if (!fs.existsSync(DB)) fs.writeFileSync(DB, "[]");

client.on("messageCreate", async (message) => {

try {

if (message.author.bot) return;
if (!message.content.startsWith(PREFIX)) return;

const args = message.content.slice(PREFIX.length).trim().split(/ +/);
const cmd = args.shift().toLowerCase();


// 🔴 BLACKLIST
if (cmd === "blacklist") {

if (!message.member.permissions.has("Administrator"))
return message.reply("❌ Permission refusée.");

const user = message.mentions.users.first();
if (!user) return message.reply("❌ Mentionne un utilisateur.");

const raison = args.slice(1).join(" ") || "Aucune raison";

let data = JSON.parse(fs.readFileSync(DB));

if (data.find(x => x.userId === user.id))
return message.reply("⚠️ Déjà blacklisté.");

data.push({
userId: user.id,
tag: user.tag,
raison,
staff: message.author.tag,
date: new Date().toLocaleString()
});

fs.writeFileSync(DB, JSON.stringify(data, null, 2));

const embed = new EmbedBuilder()
.setColor("#ff0000")
.setAuthor({
name: user.tag,
iconURL: user.displayAvatarURL()
})
.setTitle("🚨・Zyra Blacklist")
.setDescription(`${user} a été blacklisté avec succès.`)
.addFields(
{ name: "📌 Raison", value: raison, inline: true },
{ name: "🛡️ Staff", value: message.author.tag, inline: true },
{ name: "📅 Date", value: new Date().toLocaleDateString(), inline: true }
)
.setImage("attachment://zyra.jpg")
.setFooter({ text: ".gg/ZyraBack" });

await message.channel.send({
embeds: [embed],
files: [{
attachment: "./zyra.jpg",
name: "zyra.jpg"
}]
});

}


// 🔎 CHECK
if (cmd === "check") {

const user = message.mentions.users.first();
if (!user) return message.reply("❌ Mentionne un utilisateur.");

let data = JSON.parse(fs.readFileSync(DB));

const found = data.find(x => x.userId === user.id);

if (!found) {
return message.reply("✅ Aucun blacklist trouvé.");
}

const embed = new EmbedBuilder()
.setColor("#ff0000")
.setAuthor({
name: user.tag,
iconURL: user.displayAvatarURL()
})
.setTitle("🚨・Utilisateur blacklisté")
.addFields(
{ name: "📌 Raison", value: found.raison, inline: true },
{ name: "🛡️ Staff", value: found.staff, inline: true },
{ name: "📅 Date", value: found.date, inline: true }
)
.setFooter({ text: "Zyra Back #2K26" });

message.reply({ embeds: [embed] });

}


// 🟢 UNBLACKLIST
if (cmd === "unblacklist") {

if (!message.member.permissions.has("Administrator"))
return message.reply("❌ Permission refusée.");

const user = message.mentions.users.first();
if (!user) return message.reply("❌ Mentionne un utilisateur.");

let data = JSON.parse(fs.readFileSync(DB));

data = data.filter(x => x.userId !== user.id);

fs.writeFileSync(DB, JSON.stringify(data, null, 2));

message.reply("✅ Utilisateur retiré de la blacklist.");

}

} catch (err) {
console.log(err);
}

});

};