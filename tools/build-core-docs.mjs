#!/usr/bin/env node
// Writes core-api.md: the public entry points of CoreBots, CoreFarms and CoreAdvanced (how each
// is created, then each public method's signature and the first sentence of its JSDoc), for an AI
// agent writing or choosing calls to them (Turu's MCP server serves it as turu://docs/core, read
// at the commit of the scripts' index). Generated from the scripts so it can't drift: CI fails
// when the committed file is stale.
//
//     node tools/build-core-docs.mjs            # rewrite core-api.md
//     node tools/build-core-docs.mjs --check    # exit 1 when core-api.md is stale
//
// Needs the `typescript` package (5.9.3), as tools/check-library-options.mjs does. Run it from the
// repository root.

import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const ts = await loadTypeScript();
const OUT = "core-api.md";

/** The libraries, and how a script gets each. */
const LIBRARIES = [
    {
        file: "core/CoreBots.ts",
        className: "CoreBots",
        create: 'import { Core } from "../core/CoreBots";  // the one instance: never `new CoreBots()`',
        use: "Core",
    },
    {
        file: "core/CoreFarms.ts",
        className: "CoreFarms",
        create: 'import { CoreFarms } from "../core/CoreFarms";\nconst Farm = new CoreFarms();',
        use: "Farm",
    },
    {
        file: "core/CoreAdvanced.ts",
        className: "CoreAdvanced",
        create: 'import { CoreAdvanced } from "../core/CoreAdvanced";\nconst Adv = new CoreAdvanced();',
        use: "Adv",
    },
];

async function loadTypeScript() {
    try {
        return (await import("typescript")).default;
    } catch {
        try {
            return createRequire(new URL("./cs2ts/package.json", import.meta.url))("typescript");
        } catch {
            console.error("build-core-docs: needs typescript: npm install --no-save typescript@5.9.3");
            process.exit(2);
        }
    }
}

const oneLine = (text) => text.replace(/\s+/g, " ").trim();

/** The JSDoc's first sentence (up to the first ". " or the end of its first paragraph). */
function summary(node, source) {
    const docs = ts.getJSDocCommentsAndTags(node).filter((d) => d.kind === ts.SyntaxKind.JSDoc);
    const doc = docs[docs.length - 1];
    if (!doc || doc.comment === undefined) return "";
    const comment = typeof doc.comment === "string" ? doc.comment : ts.getTextOfJSDocComment(doc.comment);
    const paragraph = (comment ?? "").split(/\n\s*\n/)[0];
    const text = oneLine(paragraph).replace(/\{@link\s+([^}|]+?)\s*(?:\|[^}]*)?\}/g, "`$1`");
    const end = text.search(/\.(\s|$)/);
    return end >= 0 ? text.slice(0, end + 1) : text;
}

const isPublic = (node) =>
    !(ts.getCombinedModifierFlags(node) & (ts.ModifierFlags.Private | ts.ModifierFlags.Protected)) &&
    node.name &&
    ts.isIdentifier(node.name) &&
    !node.name.text.startsWith("_") &&
    !(ts.getCombinedModifierFlags(node) & ts.ModifierFlags.Static);

function signature(node, source) {
    const params = node.parameters.map((p) => oneLine(p.getText(source))).join(", ");
    const returns = node.type ? `: ${oneLine(node.type.getText(source))}` : "";
    const generics = node.typeParameters ? `<${node.typeParameters.map((t) => t.getText(source)).join(", ")}>` : "";
    return `${node.name.text}${generics}(${params})${returns}`;
}

function document(library) {
    const text = readFileSync(library.file, "utf8");
    const source = ts.createSourceFile(library.file, text, ts.ScriptTarget.Latest, true);
    const cls = source.statements.find((s) => ts.isClassDeclaration(s) && s.name && s.name.text === library.className);
    if (!cls) throw new Error(`${library.file}: no class ${library.className}`);
    const lines = [`## ${library.className} (${library.file})`, "", "```ts", library.create, "```", ""];
    const methods = cls.members.filter((m) => ts.isMethodDeclaration(m) && isPublic(m));
    const seen = new Set();
    for (const method of methods) {
        const name = method.name.text;
        // Overloads: their declarations, not the implementation's catch-all signature.
        const overloads = methods.filter((m) => m.name.text === name);
        const declared = overloads.some((m) => !m.body) ? overloads.filter((m) => !m.body) : overloads;
        if (seen.has(name)) continue;
        seen.add(name);
        for (const one of declared) {
            const about = summary(one, source) || summary(overloads[overloads.length - 1], source);
            lines.push(`- \`${library.use}.${signature(one, source)}\`${about ? `: ${about}` : ""}`);
        }
    }
    const getters = cls.members.filter((m) => ts.isGetAccessorDeclaration(m) && isPublic(m));
    if (getters.length > 0) {
        lines.push("", "Properties:", "");
        for (const getter of getters) {
            const type = getter.type ? `: ${oneLine(getter.type.getText(source))}` : "";
            const about = summary(getter, source);
            lines.push(`- \`${library.use}.${getter.name.text}${type}\`${about ? `: ${about}` : ""}`);
        }
    }
    lines.push("");
    return lines.join("\n");
}

const header = [
    "# The Core libraries' entry points",
    "",
    "Generated by tools/build-core-docs.mjs from core/CoreBots.ts, core/CoreFarms.ts and",
    "core/CoreAdvanced.ts: do not edit by hand. Each public method's signature and the first",
    "sentence of its documentation; read the file for the rest. Scripts are synchronous TypeScript",
    'over Turu\'s script API (`import { bot } from "turu"`, types/turu.ts).',
    "",
].join("\n");

const written = header + "\n" + LIBRARIES.map(document).join("\n");

if (process.argv.includes("--check")) {
    let committed = "";
    try {
        committed = readFileSync(OUT, "utf8");
    } catch {}
    if (committed !== written) {
        console.error(`${OUT} is stale: run node tools/build-core-docs.mjs and commit it.`);
        process.exit(1);
    }
} else {
    writeFileSync(OUT, written);
}
