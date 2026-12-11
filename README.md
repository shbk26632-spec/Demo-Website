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

This is a local, single-server prototype: no real pharmacy or rider is contacted, and no payment or notification is sent. Do not deploy it publicly as-is. A production service needs real rider authentication, a hosted database, production session storage, and deployment-specific API configuration.
