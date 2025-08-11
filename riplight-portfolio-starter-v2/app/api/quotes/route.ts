import { NextResponse } from "next/server";

const YAHOO_URL = (syms: string[]) => `https://query2.finance.yahoo.com/v6/finance/quote?symbols=${encodeURIComponent(syms.join(","))}`;
const COINGECKO_URL = (ids: string[]) => `https://api.coingecko.com/api/v3/simple/price?ids=${ids.join(",")}&vs_currencies=usd`;

const CG_MAP: Record<string, string> = { BTC: "bitcoin", ETH: "ethereum" };
const RAVA_PAGES: Record<string, string> = {
  AL30D: "https://www.rava.com/perfil/AL30D",
  GD30D: "https://www.rava.com/perfil/GD30D",
  AL35D: "https://www.rava.com/perfil/AL35D",
};

async function fetchYahoo(symbols: string[]) {
  if (symbols.length === 0) return {};
  const res = await fetch(YAHOO_URL(symbols), { cache: "no-store" });
  if (!res.ok) throw new Error(`Yahoo ${res.status}`);
  const json: any = await res.json();
  const out: Record<string, number> = {};
  for (const r of json?.quoteResponse?.result || []) {
    if (r?.symbol && typeof r?.regularMarketPrice === "number") out[r.symbol] = r.regularMarketPrice;
  }
  return out;
}

async function fetchCoinGecko(symbols: string[]) {
  const ids = symbols.map((s) => CG_MAP[s]).filter(Boolean);
  if (ids.length === 0) return {};
  const res = await fetch(COINGECKO_URL(ids), { cache: "no-store" });
  if (!res.ok) throw new Error(`CoinGecko ${res.status}`);
  const json: any = await res.json();
  const out: Record<string, number> = {};
  for (const [sym, id] of Object.entries(CG_MAP)) {
    if (symbols.includes(sym) && json[id]?.usd != null) out[sym] = Number(json[id].usd);
  }
  return out;
}

async function fetchRavaBond(symbol: string) {
  const url = RAVA_PAGES[symbol];
  if (!url) return null;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`Rava ${symbol} ${res.status}`);
  const html = await res.text();
  const m = html.match(/([0-9]+[.,][0-9]{2})\s*(?:<\/td>|<\/span>|\s)/);
  if (!m) return null;
  const n = Number(m[1].replace(".", "").replace(",", "."));
  return n;
}

async function fetchRava(symbols: string[]) {
  const out: Record<string, number> = {};
  await Promise.all(symbols.map(async (s) => {
    const n = await fetchRavaBond(s);
    if (typeof n === "number" && !Number.isNaN(n)) out[s] = n;
  }));
  return out;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const symbols = (searchParams.get("symbols") || "").split(",").map(s => s.trim()).filter(Boolean);
  const stocks = symbols.filter((s) => !["BTC","ETH"].includes(s) && !s.endsWith("D"));
  const crypto = symbols.filter((s) => ["BTC","ETH"].includes(s));
  const bonds = symbols.filter((s) => ["AL30D","GD30D","AL35D"].includes(s));

  const [ya, cg, rv] = await Promise.all([
    fetchYahoo(stocks).catch(() => ({})),
    fetchCoinGecko(crypto).catch(() => ({})),
    fetchRava(bonds).catch(() => ({})),
  ]);

  const data: Record<string, { price: number | null; source: string } > = {};
  for (const s of symbols) {
    if (s in ya) data[s] = { price: (ya as any)[s], source: "yahoo" };
    else if (s in cg) data[s] = { price: (cg as any)[s], source: "coingecko" };
    else if (s in rv) data[s] = { price: (rv as any)[s], source: "rava" };
    else data[s] = { price: null, source: "none" };
  }

  return NextResponse.json({ data, ts: Date.now() });
}
