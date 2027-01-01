// Replaces the block between the LATEST-POSTS markers in README.md with the
// five newest posts from the bardak.ai RSS feed. No dependencies (Node 20+).
import { readFileSync, writeFileSync } from "node:fs";

const FEED = "https://bardak.ai/rss.xml";
const COUNT = 5;
const START = "<!-- LATEST-POSTS:START -->";
const END = "<!-- LATEST-POSTS:END -->";

const decode = (s) =>
	s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
		.replace(/&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&")
		.trim();
const pick = (item, tag) => decode(item.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`))?.[1] ?? "");

const res = await fetch(FEED, { headers: { "user-agent": "profile-readme-updater" } });
if (!res.ok) throw new Error(`Feed answered ${res.status}`);
const xml = await res.text();
const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, COUNT).map((m) => m[1]);
if (!items.length) throw new Error("No items in the feed");

const lines = items.map((item) => {
	const date = new Date(pick(item, "pubDate"));
	const day = date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
	const title = pick(item, "title").replace(/([\[\]])/g, "\\$1");
	return `- [${title}](${pick(item, "link")}) <sub>${day}</sub>`;
});

const readme = readFileSync("README.md", "utf8");
const a = readme.indexOf(START);
const b = readme.indexOf(END);
if (a < 0 || b < a) throw new Error("Markers not found");
const next = `${readme.slice(0, a + START.length)}\n${lines.join("\n")}\n${readme.slice(b)}`;
if (next !== readme) {
	writeFileSync("README.md", next);
	console.log("README updated");
} else {
	console.log("No change");
}
