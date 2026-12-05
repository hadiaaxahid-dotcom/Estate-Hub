# EstateHub Next.js client

The website is hosted by Next.js. The Express backend is a separate Vercel
service. Browser API requests use a same-origin Next.js route handler, which
calls the backend through Vercel's `BACKEND_URL` service binding.

## Run locally

For end-to-end testing of both services and their bindings, install the Vercel
CLI and run `vercel dev` from the repository root. This uses the same service
routing as deployment.

To run the apps separately, start the backend from `backend/` with `npm run
dev`, then run `npm run dev` from `client/`. Copy `.env.example` to
`client/.env.local`; its localhost URLs are only for this separate local setup.
Open `http://localhost:3000`.

## Deploy on Vercel

Import the repository as one Vercel project and keep the project root at the
repository root. The root `vercel.json` builds the `backend` Express service
and `client` Next.js service, binds the client to the backend as `BACKEND_URL`,
and routes `/socket.io/*` to the backend. Do not manually define `BACKEND_URL`
in Vercel; the service binding injects it at runtime.

Set `CORS_ORIGINS` in the Vercel project environment to the stable production
website origin (for example, the project's `https://<project>.vercel.app`
domain or its custom domain). Add preview origins only if live notifications
are needed on preview deployments. API proxy requests are server-to-server and
do not require browser CORS.

The current pages and navigation are kept intact inside the Next.js app so
existing account, property, and dashboard flows continue to work.

## Marketplace roles

- Tenants search approved homes, save favourites, and request a preferred
  property visit date and time. Existing `user` accounts continue to work as
  tenants.
- Owners submit properties for review and track approval and agent assignment
  from their dashboard.
- Administrators assign an active agent to an owner listing before approving
  it. Agents manage assigned listings and confirm or decline tenant visit
  requests from their inquiries workspace.
