// 📁 commands/search.js

const fs = require("fs");
const path = require("path");

const {
EmbedBuilder,
ActionRowBuilder,
StringSelectMenuBuilder,
ModalBuilder,
TextInputBuilder,
TextInputStyle,
AttachmentBuilder
} = require("discord.js");

module.exports = async (client) => {

// ✅ NOUVEL ID SALON
const SEARCH_CHANNEL_ID = "1499080601200758884";

// rôles export
const ROLE_200 = "1495604802304868392";
const ROLE_500 = "1495604792397922464";

// dossier db
const DATA_PATH = path.join(__dirname, "..", "data");

/* ===============================
PANEL AUTO READY
================================ */

client.once("ready", async () => {
try {

const channel = await client.channels.fetch(SEARCH_CHANNEL_ID).catch(() => null);

if (!channel) {
return console.log("❌ Salon introuvable");
}

const embed = new EmbedBuilder()
.setColor("#7b2cff")
.setTitle("🔎・Zyra Search")
.setDescription(`
Choisis une option.

📁 Recherche privée
📤 Export premium
⚡ Rapide & sécurisé
`)
.setImage("attachment://zyra.jpg")
.setFooter({ text: ".gg/ZyraBack" });

const menu = new StringSelectMenuBuilder()
.setCustomId("zyra_menu")
.setPlaceholder("Choisis une option")
.addOptions([
{
label: "Recherche Database",
value: "search"
},
{
label: "Exporter Database",
value: "export"
}
]);

const row = new ActionRowBuilder().addComponents(menu);

await channel.send({
embeds: [embed],
components: [row],
files: [
{
attachment: "./zyra.jpg",
name: "zyra.jpg"
}
]
});

console.log("✅ Panel Search envoyé");

} catch (err) {
console.log("❌ Erreur panel :", err);
}
});

/* ===============================
INTERACTIONS
================================ */

client.on("interactionCreate", async (interaction) => {

try {

/* ==========================
MENU PRINCIPAL
========================== */

if (
interaction.isStringSelectMenu() &&
interaction.customId === "zyra_menu"
) {

const folders = getFolders();

if (!folders.length) {
return await interaction.reply({
content: "❌ Aucune database trouvée.",
flags: 64
});
}

const action = interaction.values[0];

/* SEARCH */

if (action === "search") {

const menu = new StringSelectMenuBuilder()
.setCustomId("search_db")
.setPlaceholder("Choisis une database")
.addOptions(
folders.slice(0, 25).map(db => ({
label: db,
value: db
}))
);

return await interaction.reply({
components: [
new ActionRowBuilder().addComponents(menu)
],
flags: 64
});
}

/* EXPORT */

if (action === "export") {

let max = 0;

if (interaction.member.roles.cache.has(ROLE_500)) max = 500;
else if (interaction.member.roles.cache.has(ROLE_200)) max = 200;

if (!max) {
return await interaction.reply({
content: "❌ Tu n'as pas accès à l'export.",
flags: 64
});
}

const menu = new StringSelectMenuBuilder()
.setCustomId(`export_${max}`)
.setPlaceholder("Choisis une database")
.addOptions(
folders.slice(0, 25).map(db => ({
label: db,
value: db
}))
);

return await interaction.reply({
components: [
new ActionRowBuilder().addComponents(menu)
],
flags: 64
});
}

}

/* ==========================
CHOIX DB SEARCH
========================== */

if (
interaction.isStringSelectMenu() &&
interaction.customId === "search_db"
) {

const db = interaction.values[0];

const modal = new ModalBuilder()
.setCustomId(`search_${db}`)
.setTitle(`Recherche ${db}`);

const input = new TextInputBuilder()
.setCustomId("query")
.setLabel("Nom / Email / Numéro / Pseudo")
.setStyle(TextInputStyle.Short)
.setRequired(true);

modal.addComponents(
new ActionRowBuilder().addComponents(input)
);

return await interaction.showModal(modal);
}

/* ==========================
EXPORT DB
========================== */

if (
interaction.isStringSelectMenu() &&
interaction.customId.startsWith("export_")
) {

await interaction.deferReply({ flags: 64 });

const max = Number(
interaction.customId.replace("export_", "")
);

const db = interaction.values[0];

const lines = getLines(db).slice(0, max);

if (!lines.length) {
return await interaction.editReply({
content: "❌ Database vide."
});
}

const filePath = path.join(
__dirname,
`${db}-${interaction.user.id}.txt`
);

fs.writeFileSync(filePath, lines.join("\n"));

await interaction.user.send({
content: `📤 Export ${db} (${lines.length} lignes)`,
files: [new AttachmentBuilder(filePath)]
}).catch(() => null);

fs.unlinkSync(filePath);

return await interaction.editReply({
content: "✅ Export envoyé en message privé."
});
}

/* ==========================
MODAL SEARCH
========================== */

if (
interaction.isModalSubmit() &&
interaction.customId.startsWith("search_")
) {

await interaction.deferReply({ flags: 64 });

const db = interaction.customId.replace("search_", "");

const query = interaction.fields
.getTextInputValue("query")
.toLowerCase()
.trim();

const lines = getLines(db);

/* recherche partielle */
const results = lines.filter(line =>
line.toLowerCase().includes(query)
).slice(0, 10);

const embed = new EmbedBuilder()
.setColor(results.length ? "#00ff88" : "#ff0000")
.setTitle("🔎・Résultat Recherche")
.addFields(
{ name: "📁 Database", value: db, inline: true },
{ name: "🔍 Recherche", value: query, inline: true },
{ name: "📊 Résultats", value: `${results.length}`, inline: true }
);

if (results.length) {
embed.setDescription(
"```" +
results.join("\n").slice(0, 3900) +
"```"
);
} else {
embed.setDescription("❌ Aucun résultat trouvé.");
}

return await interaction.editReply({
embeds: [embed]
});
}

} catch (err) {
console.log("❌ Search erreur :", err);
}

});

/* ===============================
FUNCTIONS
================================ */

function getFolders() {

if (!fs.existsSync(DATA_PATH)) return [];

return fs.readdirSync(DATA_PATH).filter(folder => {
const folderPath = path.join(DATA_PATH, folder);
return fs.existsSync(folderPath)
&& fs.statSync(folderPath).isDirectory();
});

}

function getLines(db) {

const folder = path.join(DATA_PATH, db);

if (!fs.existsSync(folder)) return [];

let lines = [];

const files = fs.readdirSync(folder);

for (const file of files) {

try {

const filePath = path.join(folder, file);

if (!fs.statSync(filePath).isFile()) continue;

const content = fs.readFileSync(filePath, "utf8");

lines.push(
...content.split(/\r?\n/).filter(Boolean)
);

} catch {}

}

return lines;

}

};