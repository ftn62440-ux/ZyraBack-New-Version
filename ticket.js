const {
EmbedBuilder,
ActionRowBuilder,
StringSelectMenuBuilder,
ButtonBuilder,
ButtonStyle,
ChannelType,
PermissionsBitField
} = require("discord.js");

const fs = require("fs");
const path = require("path");
const axios = require("axios");

/* ===========================
CONFIG IA
=========================== */

const STAFF_ROLE_ID = "1495604745371517070"; // ton rôle staff
const LOG_CHANNEL_ID = "1495605219310964949"; // logs IA
const STAFF_TIMEOUT = 10 * 60 * 1000; // 10 min

const staffActivity = {}; // salon => timestamp

/* ===========================
LANCEMENT MODULE
=========================== */

module.exports = async (client) => {
try {
console.log("🚀 ticket.js V2 chargé");

const log = await client.channels.fetch(LOG_CHANNEL_ID).catch(() => null);

if (log) {
log.send("✅ IA Ticket opérationnelle.");
}

const channel = await client.channels.fetch(process.env.TICKET_CHANNEL_ID);
if (!channel) return;

let message;

if (process.env.TICKET_MESSAGE_ID) {
message = await channel.messages.fetch(process.env.TICKET_MESSAGE_ID).catch(() => null);
}

if (!message) {

const embed = new EmbedBuilder()
.setColor("#7b2cff")
.setTitle("🔎・Zyra Back #2K26")
.setDescription("Choisis le type de ticket.")
.setImage("attachment://zyra.jpg");

const menu = new StringSelectMenuBuilder()
.setCustomId("ticket_menu")
.setPlaceholder("Choisir...")
.addOptions([
{ label: "Achat", value: "achat" },
{ label: "Aide", value: "aide" },
{ label: "Bug", value: "bug" }
]);

const row = new ActionRowBuilder().addComponents(menu);

await channel.send({
embeds: [embed],
components: [row],
files: [{ attachment: "./zyra.jpg", name: "zyra.jpg" }]
});
}

client.on("messageCreate", async (message) => {
try {

if (!message.guild) return;
if (message.author.bot) return;

const channel = message.channel;

/* ticket only */
if (!channel.parentId) return;
if (channel.parentId !== process.env.TICKET_CATEGORY_ID) return;

/* ===== STAFF PARLE ===== */
const member = await message.guild.members.fetch(message.author.id).catch(() => null);

if (member && member.roles.cache.has(STAFF_ROLE_ID)) {
staffActivity[channel.id] = Date.now();
return;
}

/* ===== SI STAFF RECENT = IA SILENCE ===== */
if (staffActivity[channel.id]) {
const diff = Date.now() - staffActivity[channel.id];

if (diff < STAFF_TIMEOUT) return;
}

/* ===== USER MESSAGE => IA REPOND ===== */

await channel.sendTyping();

const reply = await askAI(message.content);

if (reply) {
await channel.send(reply.slice(0, 1900));
}

} catch (err) {
console.log("Erreur IA Ticket :", err.message);
}
});

} catch (err) {
console.log(err);
}
};

/* ===========================
HANDLER INTERACTION
=========================== */

module.exports.handleTicket = async (interaction, client) => {
try {

if (interaction.isStringSelectMenu() && interaction.customId === "ticket_menu") {

await interaction.deferReply({ ephemeral: true });

const type = interaction.values[0];
const guild = interaction.guild;
const user = interaction.user;

const old = guild.channels.cache.find(c => c.topic === user.id);

if (old) {
await interaction.editReply({ content: "❌ Tu as déjà un ticket." });
return true;
}

const staffRole = guild.roles.cache.get(process.env.STAFF_ROLE_ID);

const channel = await guild.channels.create({
name: `${type}-${user.username}`,
topic: user.id,
type: ChannelType.GuildText,
parent: process.env.TICKET_CATEGORY_ID,
permissionOverwrites: [
{
id: guild.roles.everyone.id,
deny: [PermissionsBitField.Flags.ViewChannel]
},
{
id: user.id,
allow: [
PermissionsBitField.Flags.ViewChannel,
PermissionsBitField.Flags.SendMessages
]
},
{
id: staffRole.id,
allow: [
PermissionsBitField.Flags.ViewChannel,
PermissionsBitField.Flags.SendMessages
]
}
]
});

const embed = new EmbedBuilder()
.setColor("#7b2cff")
.setTitle("🎫 Ticket Ouvert")
.setDescription(`Bienvenue ${user}, explique ton besoin.`);

const row = new ActionRowBuilder().addComponents(
new ButtonBuilder()
.setCustomId("close")
.setLabel("Fermer")
.setStyle(ButtonStyle.Danger)
);

await channel.send({
content: `<@${user.id}>`,
embeds: [embed],
components: [row]
});

await interaction.editReply({ content: "✅ Ticket créé." });

return true;
}

/* CLOSE */

if (interaction.isButton() && interaction.customId === "close") {

await interaction.deferReply({ ephemeral: true });

const channel = interaction.channel;
const messages = await channel.messages.fetch({ limit: 100 });

let content = "";

const sorted = Array.from(messages.values()).sort(
(a, b) => a.createdTimestamp - b.createdTimestamp
);

for (const msg of sorted) {
content += `[${new Date(msg.createdTimestamp).toLocaleString()}] ${msg.author.tag}: ${msg.content}\n`;
}

const filePath = path.join(__dirname, `transcript-${channel.id}.txt`);

fs.writeFileSync(filePath, content);

const logs = await client.channels.fetch(process.env.TICKET_LOGS_ID).catch(() => null);

if (logs) {
await logs.send({
content: `📁 Ticket fermé : ${channel.name}`,
files: [filePath]
});
}

fs.unlinkSync(filePath);

await channel.delete();

return true;
}

} catch (err) {
console.log("❌ ERREUR TICKET:", err);
}
};

/* ===========================
IA RAPIDAPI
=========================== */

async function askAI(userMessage) {
try {

const res = await axios.post(
process.env.RAPIDAPI_URL,
{
model: "GPT-5-mini",
messages: [
{
role: "system",
content: `
Tu es l'assistante officielle de Zyra Back.

Tu connais :
- offres shop
- boosts
- clés API
- blacklist
- support
- tickets

Tu adaptes ton ton à la personne.
Tu restes naturelle.
Réponses courtes.
`
},
{
role: "user",
content: userMessage
}
]
},
{
headers: {
"x-rapidapi-key": process.env.RAPIDAPI_KEY,
"x-rapidapi-host": process.env.RAPIDAPI_HOST,
"Content-Type": "application/json"
}
}
);

return res.data.choices[0].message.content;

} catch (err) {
console.log("Erreur IA Ticket :", err.response?.data || err.message);
return "Un membre du staff va bientôt te répondre.";
}
}