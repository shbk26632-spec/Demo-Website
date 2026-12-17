# DawaCare web demo

Responsive medicine storefront, operations dashboard, and rider dispatch console built with React, Vite, and the project's Express API.

## Start locally

```bash
npm install
npm run server
npm run dev
```

Open the customer storefront at `http://127.0.0.1:5173/`, the operations dashboard at `http://127.0.0.1:5173/admin.html`, and the rider demo console at `http://127.0.0.1:5173/rider.html`. Configure `ADMIN_EMAIL` and `ADMIN_PASSWORD` in the ignored local `.env` file to sign in to operations.

## Demo order workflow

1. Add medicine and place a demo request from the storefront. The estimated customer total includes a fixed PKR 150 delivery fee.
2. Operations selects a verified pharmacy and sends its final medicine quote. The customer accepts or declines it from the storefront.
3. After the accepted order is prepared and sealed, operations marks it ready. The platform offers it to available riders in the closest sample service area.
4. The first eligible rider to accept is assigned. Only that rider's console response includes the bag reference; customer and operations order views do not.
5. The rider confirms pickup, starts delivery, and enters the customer's handoff code. Successful completion credits PKR 150 to that rider's demo earnings.

The rider console uses a profile switcher to simulate different riders; it is not rider authentication. Customer tracking tokens are stored in that customer's browser. Orders and workflow data persist in `data/dawacare-demo-workflow.json`.

This is a prototype: no real pharmacy or rider is contacted, and no payment or notification is sent. Rider selection is a demo profile switcher, not rider authentication. Do not use real customer or pharmacy data.

## Deploy to Vercel

The Vercel setup runs the React/Vite pages as static assets and the Express API as a serverless function. Supabase stores project and workflow state, admin sessions, and uploaded media; the local JSON files are not used in production.

1. Create a Supabase project and run [`supabase/schema.sql`](./supabase/schema.sql) in its SQL Editor.
2. In Vercel, import the GitHub repository. The Vercel project root should be the directory containing this `package.json`.
3. Add these environment variables in the Vercel project settings for Production (and Preview if needed):
   - `SUPABASE_URL`: the Supabase project URL.
   - `SUPABASE_SERVICE_ROLE_KEY`: the Supabase service-role key. Keep this secret and only add it as a server-side Vercel variable.
   - `ADMIN_EMAIL` and `ADMIN_PASSWORD`: credentials for the operations console.
   - `SESSION_SECRET`: a long, random secret used to sign persistent admin sessions.
4. Deploy. Vercel runs `npm run build`; API routes are served by `api/[...path].mjs`.

The database starts with the demo sample data. The storefront, rider console, and order workflow are demonstrations only; rider actions are intentionally unauthenticated and must not be used for real deliveries. A real service needs rider identity and authorization, production-grade access controls, and a review of the order and customer-data model.

For local development, the existing file-backed setup still works with `npm install`, `npm run server`, and `npm run dev`. Optional Supabase variables in `.env` switch local API persistence to Supabase.
