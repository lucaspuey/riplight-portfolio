# RipLight Portfolio — Starter (Next.js + Supabase + Prisma)

Minimal tracker con cotizaciones unificadas (Yahoo + CoinGecko + Rava) y UI estilo Google.

## Correr local
1) `cp .env.example .env` y completar variables (Supabase y DATABASE_URL).
2) `npm i`
3) `npx prisma generate`
4) `npm run dev` → http://localhost:3000

## Deploy en Vercel (3-5 minutos)
1) Subí este folder a un repo en GitHub.
2) Entrá a https://vercel.com → **New Project** → Importá el repo.
3) **Environment Variables** (copiá desde `.env`):
   - `NEXT_PUBLIC_APP_URL` → `https://<tu-proyecto>.vercel.app`
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` *(Server-side; no exponer en el browser)*
   - `DATABASE_URL` *(cadena Postgres de Supabase)*
4) Deploy. Listo: te da un **link público** tipo `https://<tu-proyecto>.vercel.app`.

## Endpoints clave
- `/api/quotes?symbols=NVDA,AAPL,PLTR,TSLA,META,BTC,ETH,AL30D,GD30D,AL35D`
- `/api/positions` (POST) — guardar posiciones (cuando actives DB)
- `/api/news` — stub de noticias

## Notas proveedores
- **Stocks US:** Yahoo (gratuito; productivo conviene un feed pago).
- **Cripto:** CoinGecko (gratuito).
- **Bonos AR:** Rava (HTML parse server-side, provisorio). Para robustez: IOL/MAE/BYMA vendor.

## Auth
Página de login: `/login` (Supabase Auth).

## Próximos pasos sugeridos
- Persistir `positions` y `portfolios` con Prisma migrations (`npx prisma migrate dev`). 
- Activar RLS si definís tablas nativas en Supabase.
- Agregar alertas server-side y widget de noticias real (Reuters/FT/CoinDesk).
