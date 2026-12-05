# EstateHub React client

The client is a React SPA built with Vite. It connects to the Express API for
authentication, listings, favourites, inquiries and role-specific dashboards.

## Run locally

1. Start the backend from `backend/` with `npm run dev` if you need a local API.
2. From `client/`, run `npm install`.
3. Copy `.env.example` to `.env`; its defaults point to the deployed EstateHub
   backend. To use a local backend, set `VITE_API_URL` to
   `http://localhost:5000/api` and `VITE_SOCKET_URL` to `http://localhost:5000`.
4. Run `npm run dev` and open `http://localhost:5173`.

For a Vercel client deployment, set `VITE_API_URL` to
`https://estate-hub-7z51.vercel.app/api` and `VITE_SOCKET_URL` to
`https://estate-hub-7z51.vercel.app`, then redeploy. The Socket.IO connection
uses the signed-in user's JWT.

## Roles

- Customers can browse properties, save favourites, submit inquiries and view
  their inquiry history.
- Visitors and agents can create their own accounts. Agents can create and
  manage listings, update availability and respond to customer inquiries;
  listings are reviewed before they are published.
- Administrators can review listings, manage accounts and view platform
  inquiries.

Live notifications arrive through Socket.IO and are also saved in MongoDB.
