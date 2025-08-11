import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const symbols = (searchParams.get("symbols") || "").split(",").map(s => s.trim()).filter(Boolean).slice(0, 10);
  const today = new Date().toISOString().slice(0,10);
  const data = symbols.map((s) => ({ symbol: s, items: [
    { title: `${s}: titular 1 (${today})`, url: "#", source: "demo", published_at: today },
    { title: `${s}: titular 2 (${today})`, url: "#", source: "demo", published_at: today },
    { title: `${s}: titular 3 (${today})`, url: "#", source: "demo", published_at: today },
  ] }));
  return NextResponse.json({ data, ts: Date.now() });
}
