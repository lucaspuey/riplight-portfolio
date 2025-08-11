import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

export async function POST(req: Request) {
  const body = await req.json();
  const { portfolioId, rows } = body as { portfolioId: string, rows: Array<{symbol:string,type:string,currency:string,quantity:number,entryPrice:number}> };
  if (!portfolioId || !Array.isArray(rows)) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const created = await prisma.$transaction(rows.map(r => prisma.position.create({ data: {
    portfolioId, symbol: r.symbol, type: r.type, currency: r.currency, quantity: r.quantity, entryPrice: r.entryPrice
  } })));
  return NextResponse.json({ ok: true, count: created.length });
}
