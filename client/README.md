# EstateHub Next.js client

The website is hosted by Next.js. The existing Express service remains the API
and is reached through a same-origin Next.js route handler, so browser API
requests do not need cross-origin CORS access.

## Run locally

1. Start the Express backend from `backend/` with `npm run dev`.
2. From `client/`, install dependencies with `npm install`.
3. Copy `.env.example` to `.env.local`. For a local backend, use:
   - `BACKEND_URL=http://localhost:5000`
   - `NEXT_PUBLIC_SOCKET_URL=http://localhost:5000`
4. Run `npm run dev` from `client/` and open `http://localhost:3000`.

## Deploy on Vercel

1. Import the repository into Vercel and set the project Root Directory to
   `client`. Vercel should detect Next.js automatically.
2. Set `BACKEND_URL` to the backend origin only, for example
   `https://estate-hub-sxnm.vercel.app` (do not add `/api`).
3. Set `NEXT_PUBLIC_SOCKET_URL` to the same backend origin for live
   notifications.
4. Deploy the client. API requests use `/api` on the website origin and are
   forwarded server-side to `BACKEND_URL`.

Live Socket.IO notifications still connect directly to the backend. Set
`CORS_ORIGINS` in the backend deployment to include the website's stable
production domain. Prefer the Vercel Production Domain or a custom domain over
deployment-specific preview URLs.

The current pages and navigation are kept intact inside the Next.js app so
existing account, property, and dashboard flows continue to work.
