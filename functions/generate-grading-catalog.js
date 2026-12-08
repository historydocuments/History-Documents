const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const KRILLION_TIERS = ["plankton", "tooclever", "schooler", "rare", "deepcut", "krillion"];
const NOILLIRK_TIERS = ["cloud_nine", "kite", "treetop", "grounded"];

function referenceSamples(groups) {
    return Object.fromEntries(groups.map(([tier, answers]) => [
        tier,
        answers.slice(0, 4).map((answer) => Array.isArray(answer) ? answer[0] : answer.split("|", 1)[0])
    ]));
}

function buildGradingCatalog() {
    const krillion = {};
    const contentDirectory = path.join(ROOT, "games", "krillion", "krillion", "content");
    for (const fileName of fs.readdirSync(contentDirectory).filter((name) => name.endsWith(".json"))) {
        const prompts = JSON.parse(fs.readFileSync(path.join(contentDirectory, fileName), "utf8"));
        for (const prompt of prompts) {
            if (krillion[prompt.id]) throw new Error(`Duplicate Krillion prompt ID: ${prompt.id}`);
            if (!Array.isArray(prompt.tiers) || prompt.tiers.length !== KRILLION_TIERS.length) {
                throw new Error(`Invalid Krillion tier data for ${prompt.id}`);
            }
            krillion[prompt.id] = {
                question: prompt.text,
                referenceAnswers: referenceSamples(prompt.tiers.map((answers, index) => [KRILLION_TIERS[index], answers]))
            };
        }
    }

    const noillirkPath = path.join(ROOT, "games", "krillion", "noillirk", "prompts.js");
    const noillirkSource = fs.readFileSync(noillirkPath, "utf8");
    const promptsMatch = noillirkSource.match(/^\s*export\s+default\s+([\s\S]*?)\s*;?\s*$/);
    if (!promptsMatch) throw new Error("Could not read the Noillirk prompt catalog");

    const noillirk = {};
    for (const prompt of JSON.parse(promptsMatch[1])) {
        if (noillirk[prompt.id]) throw new Error(`Duplicate Noillirk prompt ID: ${prompt.id}`);
        const groups = [
            ...prompt.answers.map((answers, index) => [`rank_${index + 1}`, answers]),
            ...Object.entries(prompt.offBoard || {})
        ];
        if (typeof prompt.text !== "string"
            || groups.some(([tier, answers]) => (
                !/^rank_[1-9]$/.test(tier)
                && !NOILLIRK_TIERS.includes(tier)
            ) || !Array.isArray(answers))) {
            throw new Error(`Invalid Noillirk answer data for ${prompt.id}`);
        }
        noillirk[prompt.id] = {
            question: prompt.text,
            referenceAnswers: referenceSamples(groups)
        };
    }

    return { version: 1, games: { krillion, noillirk } };
}

if (require.main === module) {
    const outputPath = path.join(__dirname, "grading-catalog.json");
    fs.writeFileSync(outputPath, `${JSON.stringify(buildGradingCatalog())}\n`);
}

module.exports = { buildGradingCatalog };
