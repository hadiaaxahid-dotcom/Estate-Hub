# EstateHub Backend

Node.js and Express REST API for EstateHub.

## Setup

1. Run `npm install`.
2. Copy `.env.example` to `.env`.
3. Set `MONGO_URI`, `JWT_SECRET`, CORS origins and ImageKit credentials. Use
   an EstateHub-specific database name in the URI (for example `/estatehub`),
   even when reusing the clinic's MongoDB cluster; do not share the same
   database between the two applications.
4. Run `npm run dev`.

The API is available at `http://localhost:5000/api`. The server root returns
API status, and `/api/health` is the health-check endpoint.
For production, set `CORS_ORIGINS` to a comma-separated list of frontend
origins (without paths); the primary EstateHub Vercel frontend is allowed by
default.

## Accounts and sample listings

Visitors and agents can self-register. Public requests cannot select the
administrator role. Agent listings are reviewed before publication.
Administrators can also create agent accounts from
**Dashboard → People → Create agent account**.

To bootstrap the first administrator, set `ADMIN_NAME`, `ADMIN_EMAIL` and a
strong `ADMIN_PASSWORD` (at least 12 characters) in `backend/.env`, then run
`npm run seed:admin`. The command refuses to create another administrator if
one already exists. Remove `ADMIN_PASSWORD` from `.env` after confirming the
account works. Never use a default/demo password.

Optional, clearly labelled sample listings are available with
`npm run seed:properties`. The script assigns them to an active agent (or the
administrator if no agent exists) and adds four property types only when the
database has no listings. It makes no changes if listings already exist. Use
it only with a development or test database, not production.

The one-time patient cleanup uses the raw MongoDB collection to bypass
EstateHub's role enum. `npm run cleanup:legacy-patients` only reports the
matching count; add `-- --confirm` to delete patient login records. This does
not remove appointments or other collections. If the clinic site shares this
database, its patient logins will also be deleted.

## Main routes

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/auth/forgot-password`
- `POST /api/auth/reset-password`
- `GET /api/properties`
- `GET /api/properties/:id`
- `POST /api/properties`
- `PUT /api/properties/:id`
- `DELETE /api/properties/:id`
- `POST /api/inquiries`
- `GET /api/inquiries/my`
- `GET /api/inquiries/agent`
- `PUT /api/inquiries/:id/respond`
- `GET /api/favorites`
- `POST /api/favorites/:propertyId`
- `DELETE /api/favorites/:propertyId`
- `GET /api/admin/dashboard`
- `GET /api/admin/users`
- `GET /api/admin/agents`
- `POST /api/admin/agents` (administrator only)
- `GET /api/admin/properties`
- `PUT /api/admin/properties/:id/approve`
- `PUT /api/admin/properties/:id/reject`

Protected routes require `Authorization: Bearer <JWT>`.

Property image uploads use ImageKit. Set `IMAGEKIT_PRIVATE_KEY` on the backend;
the public key and URL endpoint are included for frontend image delivery
configuration. Never expose the private key in frontend code.

## Live notifications

Connect to the Socket.IO server at the backend origin with
`auth: { token: "<JWT>" }`. Connections are authenticated and joined to a
private user room. The `notification:new` event is emitted for new property
inquiries, agent replies and listing approval/rejection. Notifications are
persisted and can be retrieved from `GET /api/notifications`; mark them read
with `PUT /api/notifications/:id/read` or `PUT /api/notifications/read-all`.

## Next.js client

The Next.js website is in `../client`. Start it with `npm run dev` from that
directory and use `http://localhost:3000`. Browser API requests are proxied
through Next.js; the default development CORS origins are used by Socket.IO.
