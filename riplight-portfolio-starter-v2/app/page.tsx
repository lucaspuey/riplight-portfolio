'use client';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { LineChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { RefreshCcw, Plus, Minus, TrendingUp, TrendingDown } from 'lucide-react';

type Asset = { symbol: string; name: string; type: 'stock'|'bond'|'crypto'; currency: 'USD'|'ARS'|'USD_MEP'|'USD_CCL'|string };
const SEED: Asset[] = [
  { symbol: 'NVDA', name: 'NVIDIA', type: 'stock', currency: 'USD' },
  { symbol: 'AAPL', name: 'Apple', type: 'stock', currency: 'USD' },
  { symbol: 'PLTR', name: 'Palantir', type: 'stock', currency: 'USD' },
  { symbol: 'TSLA', name: 'Tesla', type: 'stock', currency: 'USD' },
  { symbol: 'META', name: 'Meta', type: 'stock', currency: 'USD' },
  { symbol: 'AL30D', name: 'Bonar 2030 (AL30D)', type: 'bond', currency: 'USD' },
  { symbol: 'GD30D', name: 'Global 2030 (GD30D)', type: 'bond', currency: 'USD' },
  { symbol: 'AL35D', name: 'Bonar 2035 (AL35D)', type: 'bond', currency: 'USD' },
  { symbol: 'BTC', name: 'Bitcoin', type: 'crypto', currency: 'USD' },
  { symbol: 'ETH', name: 'Ethereum', type: 'crypto', currency: 'USD' },
];

const fmt = {
  price(v: number, currency = "USD") {
    const opts: Intl.NumberFormatOptions = { style: "currency", currency, maximumFractionDigits: v >= 1000 ? 0 : 2 };
    try { return new Intl.NumberFormat("en-US", opts).format(Number(v)); } catch { return `${currency} ${(Number(v)||0).toFixed(2)}`; }
  },
  pct(v: number) { return `${(v * 100).toFixed(2)}%`; },
};

function useHistoryBuffer(max = 120) {
  const [data, setData] = useState<{i:number,price:number}[]>([]);
  const iRef = useRef(0);
  const push = (price: number) => setData((d) => {
    const i = ++iRef.current;
    const next = [...d, { i, price: Number(price) }];
    return next.length > max ? next.slice(-max) : next;
  });
  return { data, push };
}

function AssetCard({ asset, price }: { asset: Asset, price: number | null }) {
  const [qty, setQty] = useState<number>(0);
  const [entry, setEntry] = useState<number>(0);
  const { data, push } = useHistoryBuffer(90);

  useEffect(() => { if (price != null) push(price); }, [price]);

  const value = (price || 0) * qty;
  const pnl = value - (entry * qty);
  const pnlPct = entry > 0 ? ((price || 0) - entry) / entry : 0;
  const up = pnl >= 0;

  return (
    <div className="rounded-2xl shadow-sm border border-gray-200 bg-white p-4 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between mb-2">
        <div>
          <div className="text-sm uppercase tracking-wide text-gray-400">{asset.type}</div>
          <div className="text-xl font-semibold text-gray-900">{asset.name} <span className="text-gray-400 text-sm">({asset.symbol})</span></div>
        </div>
        <div className="flex items-center gap-2 text-right">
          <div className="text-2xl font-bold">{price == null ? '—' : fmt.price(price, asset.currency)}</div>
          {up ? <TrendingUp className="w-5 h-5"/> : <TrendingDown className="w-5 h-5"/>}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-3">
        <div className="text-sm text-gray-600">Cantidad</div>
        <div className="flex items-center justify-end gap-2">
          <button className="px-2 py-1 rounded-lg border" onClick={() => setQty(Math.max(0, qty - 1))}><Minus className="w-4 h-4"/></button>
          <div className="w-12 text-center">{qty}</div>
          <button className="px-2 py-1 rounded-lg border" onClick={() => setQty(qty + 1)}><Plus className="w-4 h-4"/></button>
        </div>

        <div className="text-sm text-gray-600">Precio de entrada</div>
        <div className="flex justify-end">
          <input type="number" step="0.01" value={entry} onChange={(e) => setEntry(parseFloat(e.target.value||'0'))} className="w-28 text-right border rounded-lg px-2 py-1" />
        </div>

        <div className="text-sm text-gray-600">Valor posición</div>
        <div className="text-right font-medium">{fmt.price(value, asset.currency)}</div>

        <div className="text-sm text-gray-600">P&L</div>
        <div className={`text-right font-semibold ${pnl >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
          {fmt.price(pnl, asset.currency)} <span className="text-xs">({fmt.pct(pnlPct)})</span>
        </div>
      </div>

      <div className="h-24">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ left: 0, right: 0, top: 5, bottom: 0 }}>
            <XAxis dataKey="i" hide />
            <YAxis hide domain={["dataMin", "dataMax"]} />
            <Tooltip formatter={(v:any) => fmt.price(Number(v), asset.currency)} labelFormatter={() => ''} />
            <Line type="monotone" dataKey="price" dot={false} strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default function Page() {
  const [filter, setFilter] = useState('');
  const [prices, setPrices] = useState<Record<string, number|null>>({});

  const assets = useMemo(() => SEED.filter(a => (a.symbol + a.name + a.type).toLowerCase().includes(filter.toLowerCase())), [filter]);
  const groups = useMemo(() => ({
    Stocks: assets.filter(a => a.type === 'stock'),
    Bonds: assets.filter(a => a.type === 'bond'),
    Crypto: assets.filter(a => a.type === 'crypto'),
  }), [assets]);

  const symbols = assets.map(a => a.symbol).join(',');

  const tick = async () => {
    if (!symbols) return;
    try {
      const res = await fetch(`/api/quotes?symbols=${encodeURIComponent(symbols)}`, { cache: 'no-store' });
      const json = await res.json();
      const map: Record<string, number|null> = {};
      for (const [sym, obj] of Object.entries(json.data || {})) {
        // @ts-ignore
        map[sym] = obj.price ?? null;
      }
      setPrices(map);
    } catch(e) { /* noop */ }
  };

  useEffect(() => { tick(); }, [symbols]);
  useEffect(() => {
    const id = setInterval(tick, 10000);
    return () => clearInterval(id);
  }, [symbols]);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur border-b">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-3">
          <div className="text-xl font-semibold tracking-tight">RipLight Portfolio</div>
          <div className="flex-1"/>
          <div className="relative w-full max-w-md">
            <input placeholder="Buscar: ticker, nombre, tipo…" value={filter} onChange={(e) => setFilter(e.target.value)} className="w-full rounded-full border px-4 py-2 pl-4 pr-10 focus:outline-none" />
            <span className="absolute right-3 top-2.5 text-gray-400">⌘K</span>
          </div>
          <button onClick={tick} className="ml-3 inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm"><RefreshCcw className="w-4 h-4"/> Refresh</button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        {Object.entries(groups).map(([label, list]) => (
          <section key={label} className="mb-8">
            <h2 className="text-lg font-semibold text-gray-800 mb-3">{label}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {list.map((asset) => (<AssetCard key={asset.symbol} asset={asset} price={prices[asset.symbol] ?? null} />))}
            </div>
          </section>
        ))}

        <section className="mt-10">
          <h3 className="text-base font-semibold text-gray-700 mb-2">Próximos pasos</h3>
          <ul className="list-disc ml-6 text-sm text-gray-600 space-y-1">
            <li>Conectar Auth y persistencia con Supabase/Prisma.</li>
            <li>Alertas por precio/variación intradía.</li>
            <li>Widget de noticias por ticker (últimos 7 días, con fuente y fecha).</li>
            <li>Multi-divisa (USD, ARS MEP/CCL) y view consolidado.</li>
          </ul>
        </section>
      </main>

      <footer className="text-center text-xs text-gray-400 py-6">Demo live-ready • Yahoo + Rava + CoinGecko • Tailwind UI minimal</footer>
    </div>
  );
}
