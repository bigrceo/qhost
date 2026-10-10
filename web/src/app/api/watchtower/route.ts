import { NextResponse } from "next/server";
import { QDAY_BASELINE, scoreHeadline } from "@/lib/qday";
import { kvJson, kvSet } from "@/lib/kv";

export const revalidate = 0;

type Item = { t: number; kind: "NEWS" | "ALRT" | "VAULT" | "LAUNCH" | "SWEEP"; text: string; source?: string; url?: string; delta?: number };
type Cache = { at: number; items: Item[]; shift: number; lastMove: number; lastMoveAt: number };

const FEEDS = [
  "https://news.google.com/rss/search?q=%22quantum+computing%22+OR+%22quantum+computer%22+OR+%22post-quantum%22&hl=en-US&gl=US&ceid=US:en",
  "https://www.bing.com/news/search?q=quantum+computing&format=rss",
  "https://thequantuminsider.com/feed/",
  "https://quantumzeitgeist.com/feed/",
  "https://phys.org/rss-feed/physics-news/quantum-physics/",
];
const DEBUG: Record<string, string> = {};

function pick(xml: string, tag: string) {
  const m = xml.match(new RegExp(`<${tag}(?:\\s[^>]*)?>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${tag}>`));
  return m ? m[1].trim() : "";
}
function decode(s: string) {
  return s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&apos;/g, "'");
}

async function readWire(): Promise<Item[]> {
  const out: Item[] = [];
  for (const url of FEEDS) {
    try {
      const r = await fetch(url, { headers: { "user-agent": "Mozilla/5.0 (compatible; qhost-watchtower/1.0)", accept: "application/rss+xml, application/xml, text/xml, */*" }, signal: AbortSignal.timeout(8000) });
      const xml = await r.text();
      const items = xml.split("<item>").slice(1, 25);
      DEBUG[url] = `${r.status} ${items.length}`;
      for (const it of items) {
        const title = decode(pick(it, "title"));
        const link = decode(pick(it, "link"));
        const date = Date.parse(pick(it, "pubDate")) || Date.now();
        if (!title || !link) continue;
        const source = decode(pick(it, "source")) || new URL(link).hostname.replace(/^www\./, "");
        const clean = title.replace(/\s+-\s+[^-]+$/, "").toLowerCase();
        out.push({ t: date, kind: "NEWS", text: clean, source, url: link, delta: scoreHeadline(title) || undefined });
      }
    } catch (e) { DEBUG[url] = `err ${e instanceof Error ? e.message : String(e)}`; }
  }
  const seen = new Set<string>();
  return out.filter((i) => { const k = i.text.slice(0, 60); if (seen.has(k)) return false; seen.add(k); return true; }).sort((a, b) => b.t - a.t);
}

export async function GET(req: Request) {
  const debug = new URL(req.url).searchParams.has("debug");
  const cache = await kvJson<Cache | null>("watchtower:cache", null);
  const fresh = cache && Date.now() - cache.at < 15 * 60_000;
  let news = cache?.items.filter((i) => i.kind === "NEWS") ?? [];
  let shift = cache?.shift ?? 0;
  let lastMove = cache?.lastMove ?? 0;
  let lastMoveAt = cache?.lastMoveAt ?? 0;

  if (!fresh) {
    const wire = await readWire();
    if (wire.length) {
      const seen = new Set(news.map((n) => n.url));
      const added = wire.filter((w) => !seen.has(w.url));
      // only strong headlines move the clock, one day each, and never more than two days per read
      const strong = added.filter((w) => Math.abs(w.delta ?? 0) >= 2);
      const moved = Math.max(-2, Math.min(2, strong.reduce((s, w) => s + Math.sign(w.delta ?? 0), 0)));
      if (moved !== 0) { shift += moved; lastMove = moved; lastMoveAt = Date.now(); }
      news = [...added, ...news].slice(0, 60);
    }
  }
  const events = await kvJson<Item[]>("watchtower:events", []);
  const items = [...news, ...events].sort((a, b) => b.t - a.t).slice(0, 60);
  if (!fresh && news.length) await kvSet("watchtower:cache", { at: Date.now(), items: news, shift, lastMove, lastMoveAt } satisfies Cache);

  const target = QDAY_BASELINE + shift * 86400_000;
  return NextResponse.json({ target, shift, lastMove, lastMoveAt, items, ...(debug ? { debug: DEBUG } : {}) }, { headers: { "cache-control": "public, max-age=60" } });
}
