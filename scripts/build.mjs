#!/usr/bin/env node
// Writes every client's manifest from plugin.config.json, so name, version and texts never differ.
//   node scripts/build.mjs           write the manifests
//   node scripts/build.mjs --check   fail when one differs from what this script writes (CI)
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(root, path), "utf8");
const c = JSON.parse(read("plugin.config.json"));
const { name, version, description, homepage, repository, license, keywords } = c;
const base = { name, version, description };
const links = { homepage, repository, license, keywords };
const nameAndUrl = { name: c.author.name, url: c.author.url };
const server = (entry) => ({ [name]: entry });

const manifests = {
  // The open Agent Plugins standard 1.0.0. Both files are closed objects: no field of one client belongs here.
  "plugin.json": { $schema: "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json", ...base, author: c.author, ...links },
  "mcp.json": { $schema: "https://agent-plugins.org/schemas/1.0.0/mcp.schema.json", mcpServers: server({ type: "streamable-http", url: c.server }) },
  // Claude Code and the clients that read its layout.
  ".claude-plugin/plugin.json": {
    name, displayName: c.displayName, version, description, author: c.author, ...links,
    icon: `./${c.logoPng}`, documentationUrl: homepage, supportUrl: c.support, privacyPolicyUrl: c.privacy, termsOfServiceUrl: c.terms,
  },
  ".claude-plugin/marketplace.json": {
    name, description: `${c.displayName}: a cloud browser for your AI agent.`,
    owner: { name: c.author.name, email: c.author.email }, plugins: [{ name, source: "./", description }],
  },
  ".mcp.json": { mcpServers: server({ type: "http", url: c.server }) },
  // Codex: the marketplace alone. It reads plugin.json; a .codex-plugin folder would shadow it.
  ".agents/plugins/marketplace.json": {
    name, interface: { displayName: c.displayName },
    plugins: [{ name, source: { source: "local", path: "./" }, policy: { installation: "AVAILABLE", authentication: "ON_INSTALL" }, category: c.category }],
  },
  // Grok Build, formerly Cursor.
  ".cursor-plugin/plugin.json": {
    ...base, author: { name: c.author.name, email: c.author.email }, ...links, logo: c.logo, skills: "./skills/", mcpServers: server({ url: c.server }),
  },
  ".antigravity-plugin/plugin.json": {
    $schema: "https://antigravity.google/schemas/v1/plugin.json", name, displayName: c.displayName, version, description,
    logo: c.logo, suggestedPrompts: c.prompts, author: nameAndUrl, ...links,
  },
  "mcp_config.json": { mcpServers: server({ url: c.server }) },
  // Without the type Gemini CLI reads url as SSE; httpUrl is deprecated.
  "gemini-extension.json": { ...base, mcpServers: server({ type: "http", url: c.server }), contextFileName: "GEMINI.md" },
  "kimi.plugin.json": {
    ...base, skills: "./skills/", mcpServers: server({ url: c.server }),
    interface: { displayName: c.displayName, shortDescription: c.tagline, developerName: c.author.name, websiteURL: c.website },
  },
  // Pi packages carry skills, not servers: the README names the command that adds the server.
  "package.json": {
    name: c.npmName, version, description, author: `${c.author.name} <${c.author.email}> (${c.author.url})`, homepage,
    repository: { type: "git", url: `git+${repository}.git` }, license, keywords: ["pi-package", ...keywords],
    files: ["skills", "assets/browserlol-plate-512.png"], pi: { skills: ["./skills"], image: `https://raw.githubusercontent.com/BrowserProject/browserlol-mcp/main/${c.logoPng}` },
  },
};

const problems = [];
for (const path of [c.logo, c.logoPng, "GEMINI.md", "LICENSE"]) if (!existsSync(join(root, path))) problems.push(`${path} is missing`);
for (const skill of readdirSync(join(root, "skills"))) {
  const front = /^---\nname: (\S+)\ndescription: (.+)\n---\n/.exec(read(`skills/${skill}/SKILL.md`));
  if (front?.[1] !== skill) problems.push(`skills/${skill}/SKILL.md: name must be ${skill}`);
  if ((front?.[2].length ?? 0) > 1024) problems.push(`skills/${skill}/SKILL.md: description is over 1024 characters`);
}
if (!/^\d+\.\d+\.\d+$/.test(version)) problems.push(`version ${version} is no x.y.z`);

const check = process.argv.includes("--check");
for (const [path, manifest] of Object.entries(manifests)) {
  const text = `${JSON.stringify(manifest, null, 2)}\n`;
  if (check) {
    if (!existsSync(join(root, path)) || read(path) !== text) problems.push(`${path} differs: run node scripts/build.mjs`);
    continue;
  }
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
}
for (const problem of problems) console.error(problem);
if (problems.length > 0) process.exit(1);
console.log(`${Object.keys(manifests).length} manifests ${check ? "match" : "written"}: ${name} ${version}`);
