// 📁 Ajoute dans commands/boostshop.js
// Commande test : &testshop @user

const {
ChannelType,
PermissionsBitField,
EmbedBuilder
} = require("discord.js");

module.exports = async (client) => {

const GUILD_ID = "1495604446158131211";
const CATEGORY_ID = "1497281913226920158";
const PREFIX = "&";


// 🔥 FONCTION CREATE SHOP
async function createShop(member) {

const guild = member.guild;

let channelName = `${member.user.username}-shop`
.toLowerCase()
.replace(/[^a-z0-9-]/g, "")
.slice(0, 90);

const already = guild.channels.cache.find(c => c.name === channelName);
if (already) return null;

const channel = await guild.channels.create({
name: channelName,
type: ChannelType.GuildText,
parent: CATEGORY_ID,
permissionOverwrites: [

{
id: guild.roles.everyone,
deny: [
PermissionsBitField.Flags.ViewChannel
]
},

{
id: member.id,
allow: [
PermissionsBitField.Flags.ViewChannel,
PermissionsBitField.Flags.SendMessages,
PermissionsBitField.Flags.ReadMessageHistory,
PermissionsBitField.Flags.AttachFiles,
PermissionsBitField.Flags.EmbedLinks
]
},

{
id: client.user.id,
allow: [
PermissionsBitField.Flags.ViewChannel,
PermissionsBitField.Flags.SendMessages,
PermissionsBitField.Flags.ManageChannels
]
}

]
});

const embed = new EmbedBuilder()
.setColor("#7b2cff")
.setTitle("🔎・Shop Créé")
.setDescription(`
Bienvenue ${member}

Ton salon shop a été créé.

Tu peux vendre, gérer tes services et utiliser ton espace ici.
`)
.setFooter({ text: "Zyra Back #2K26" });

await channel.send({
content: `${member}`,
embeds: [embed]
});

return channel;
}


// 🔥 BOOST AUTO
client.on("guildMemberUpdate", async (oldMember, newMember) => {

try {

if (newMember.guild.id !== GUILD_ID) return;

if (oldMember.premiumSince || !newMember.premiumSince) return;

await createShop(newMember);

} catch (err) {
console.log(err);
}

});


// 🔥 TESTSHOP
client.on("messageCreate", async (message) => {

try {

if (message.author.bot) return;
if (message.guild.id !== GUILD_ID) return;
if (!message.content.startsWith(PREFIX)) return;

const args = message.content.slice(PREFIX.length).trim().split(/ +/);
const cmd = args.shift().toLowerCase();

if (cmd !== "testshop") return;

if (!message.member.permissions.has("Administrator"))
return message.reply("❌ Permission refusée.");

const user = message.mentions.members.first();

if (!user)
return message.reply("❌ Mentionne un utilisateur.");

const channel = await createShop(user);

if (!channel)
return message.reply("⚠️ Salon déjà existant.");

message.reply(`✅ Shop test créé : ${channel}`);

} catch (err) {
console.log(err);
}

});

};