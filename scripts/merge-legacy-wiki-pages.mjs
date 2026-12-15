import fs from "node:fs";
import vm from "node:vm";

const oldWikiPath = new URL("../../hosted-wiki/public/wiki.html", import.meta.url);
const mainWikiPath = new URL("../public/pelmeniicc-personal-wiki.html", import.meta.url);

function readWiki(path) {
  const html = fs.readFileSync(path, "utf8");
  const start = html.indexOf("const categories =");
  const end = html.indexOf("const state =", start);
  const context = {};
  vm.createContext(context);
  vm.runInContext(
    `${html.slice(start, end)}\nthis.__pages = pages; this.__categories = categories;`,
    context,
  );
  return { html, pages: context.__pages, categories: context.__categories };
}

function sameSections(left, right) {
  return JSON.stringify(left.sections) === JSON.stringify(right.sections);
}

const oldWiki = readWiki(oldWikiPath);
const mainWiki = readWiki(mainWikiPath);
const legacyPages = [];

for (const oldPage of oldWiki.pages) {
  const counterpart = mainWiki.pages.find(
    (page) => page.id === oldPage.id || page.title === oldPage.title,
  );

  if (counterpart && sameSections(oldPage, counterpart)) continue;

  const legacyPage = structuredClone(oldPage);
  if (counterpart) {
    legacyPage.id = `legacy-${oldPage.id}`;
    legacyPage.title = `${oldPage.title} · legacy snapshot`;
    legacyPage.summary = `Legacy snapshot from the retired site. ${oldPage.summary}`;
  }

  if (oldPage.category !== "work") {
    legacyPage.category = "archive";
  }

  legacyPages.push(legacyPage);
}

let output = mainWiki.html;

if (!mainWiki.categories.archive) {
  const pagesMarker = "    const pages = [";
  const pagesIndex = output.indexOf(pagesMarker);
  const categoryClose = output.lastIndexOf("    };", pagesIndex);
  const categoryInsert = output.lastIndexOf("\n", categoryClose);
  if (pagesIndex < 0 || categoryClose < 0) {
    throw new Error("Could not locate the category block.");
  }

  const archiveCategory = `,\n      "archive": {\n        "name": "Archive",\n        "icon": "⌛",\n        "accent": "#8b98aa",\n        "rgb": "139,152,170",\n        "wall": [1, 3],\n        "description": "Historical pages and previous-site snapshots retained during consolidation."\n      }`;
  output =
    output.slice(0, categoryInsert) +
    archiveCategory +
    output.slice(categoryInsert);
}

const legacyStart = "    // BEGIN CONSOLIDATED LEGACY PAGES";
const legacyEnd = "    // END CONSOLIDATED LEGACY PAGES";
const existingStart = output.indexOf(legacyStart);
if (existingStart >= 0) {
  const existingEnd = output.indexOf(legacyEnd, existingStart);
  if (existingEnd < 0) throw new Error("Legacy page block is incomplete.");
  output =
    output.slice(0, existingStart) +
    output.slice(existingEnd + legacyEnd.length + 1);
}

const stateMarker = "    const state =";
const stateIndex = output.indexOf(stateMarker);
if (stateIndex < 0) throw new Error("Could not locate the state block.");

const legacyBlock = `${legacyStart}\n    pages.push(...${JSON.stringify(legacyPages, null, 2)});\n    ${legacyEnd}\n\n`;
output = output.slice(0, stateIndex) + legacyBlock + output.slice(stateIndex);

fs.writeFileSync(mainWikiPath, output);
console.log(`Merged ${legacyPages.length} differing or missing legacy pages.`);
