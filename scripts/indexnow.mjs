// Submit this site's sitemap URLs to IndexNow (Bing, Yandex, Seznam, Naver...).
//
// Usage: node scripts/indexnow.mjs [--dry-run] [--vercel-prod]
//        --vercel-prod  do nothing unless this is a Vercel production build
// Env:   INDEXNOW_SITE  origin to read the sitemap from (default below)
//        INDEXNOW_WAIT  seconds to wait for the key file to go live (default 120)
//
// The key is the name of the <32 hex chars>.txt file in the public folder; the
// file contains only the key and is served at <site>/<key>.txt, where search
// engines fetch it to confirm we own the host. The script never fails a build
// or deploy: any error is logged and it exits 0.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const PUBLIC_DIR = new URL("../public/", import.meta.url).pathname;
const KEY = readdirSync(PUBLIC_DIR)
  .filter((f) => /^[0-9a-f]{32}\.txt$/.test(f))
  .map((f) => f.slice(0, -4))
  .find((k) => readFileSync(join(PUBLIC_DIR, `${k}.txt`), "utf8").trim() === k);
const SITE = (process.env.INDEXNOW_SITE || "https://tensorlight.dev").replace(/\/$/, "");
const ENDPOINT = "https://api.indexnow.org/indexnow";
const WAIT_S = Number(process.env.INDEXNOW_WAIT ?? 120);
const DRY_RUN = process.argv.includes("--dry-run");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchText(url) {
  const res = await fetch(url, { headers: { "user-agent": "indexnow-ping" }, redirect: "follow" });
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
  return res.text();
}

function locs(xml) {
  return [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) =>
    m[1].replace(/&amp;/g, "&"),
  );
}

async function sitemapUrls(url, depth = 0) {
  const xml = await fetchText(url);
  const found = locs(xml);
  if (/<sitemapindex[\s>]/.test(xml) && depth < 2) {
    const nested = await Promise.all(found.map((u) => sitemapUrls(u, depth + 1)));
    return nested.flat();
  }
  return found;
}

async function keyIsLive() {
  const url = `${SITE}/${KEY}.txt`;
  const deadline = Date.now() + WAIT_S * 1000;
  for (;;) {
    try {
      if ((await fetchText(url)).trim() === KEY) return true;
    } catch {
      // not live yet; retry below
    }
    if (Date.now() > deadline) return false;
    await sleep(10_000);
  }
}

async function main() {
  if (process.argv.includes("--vercel-prod") && process.env.VERCEL_ENV !== "production") return;
  if (!KEY) throw new Error(`no IndexNow key file in ${PUBLIC_DIR}`);
  const host = new URL(SITE).host;
  const urls = [...new Set(await sitemapUrls(`${SITE}/sitemap.xml`))].filter(
    (u) => new URL(u).host === host,
  );
  if (urls.length === 0) {
    console.log("indexnow: sitemap has no URLs for", host);
    return;
  }
  const body = { host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList: urls.slice(0, 10000) };
  if (DRY_RUN) {
    console.log(JSON.stringify(body, null, 2));
    return;
  }
  if (!(await keyIsLive())) {
    console.log(`indexnow: key file ${body.keyLocation} is not live yet; skipping`);
    return;
  }
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json; charset=utf-8" },
    body: JSON.stringify(body),
  });
  const text = (await res.text()).slice(0, 300);
  console.log(`indexnow: submitted ${urls.length} URLs for ${host} -> HTTP ${res.status} ${text}`);
}

main().catch((err) => console.log("indexnow: skipped:", err.message));
