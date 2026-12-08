# DawaCare web demo

Responsive medicine storefront and operations dashboard built with React, Vite, and the project's existing Express API.

## Start locally

```bash
npm install
```

Open two terminals in this folder and run:

```bash
npm run server
```

```bash
npm run dev
```

The customer storefront is at `http://127.0.0.1:5173/`; open the operations dashboard at `http://127.0.0.1:5173/admin.html`. The optional `npm run admin` command serves that dashboard on port 5174.

## Application files

- `src/data/medicine.js`: storefront catalogue and seeded operational records.
- `src/pages/HomePage.jsx`: customer storefront and demo order tracking.
- `src/pages/AdminPage.jsx`: authenticated operations dashboard and rider workflow.
- `server.mjs`: Express API, admin session endpoints, and JSON-backed order persistence.
- `src/styles.css`: responsive storefront and operations styling.

## Demo order workflow

1. Add catalogue items to a request and place a demo order from the storefront.
2. Sign in to the operations dashboard using the existing `ADMIN_EMAIL` and `ADMIN_PASSWORD` values in `.env`.
3. Manage the order: choose a verified pharmacy and quote, accept the quote on the storefront, mark the sealed order ready, assign an available rider, confirm pickup, start delivery, then enter the customer's delivery code.

Orders, rider availability, pharmacy reviews, support cases, and workflow audit events are stored in `data/dawacare-demo-workflow.json`. The tracking credential for each customer-created order is kept in that browser so customers can view and respond to their own demo request. Admin API changes require the existing HTTP-only session login.

This is a local, single-server prototype: no pharmacy or rider is contacted, and no payment or notification is sent. The JSON file is not appropriate for a multi-instance production deployment; that would need a hosted database, production session store, and deployment-specific API configuration.
