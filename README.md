# The Fun Build

A fresh start. The previous application is kept untouched in `../thefunbuild-poc` and is the reference for this one
(stack, styling, components). This app is rebuilt from the Projects page onward.

Built so far:

- **Landing page** (`/`): its content is in `src/server/content/landing/source.ts`.
- **Register, sign in, sign out** (`/register`, `/login`): Better Auth, email and password, with sign-in and sign-up
  rate limits kept in the database.
- **Projects** (`/projects`): the person's projects, a search over them, creating one (a name is enough) and deleting
  one. Inside the application shell: the bar, the collapsible rail and the account menu.
- **A project's page** (`/projects/<id>`): empty for now, and only for the project's own people (anyone else gets a 404).

```
npm install
npm run dev        # http://localhost:3000
npm run typecheck && npm run lint && npm test
```

Needs `.env` with `DATABASE_URL`, `AIVEN_CA_CERT_BASE64`, `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL` (see
`.env.example`). The database is the existing Aiven `thefunbuilddb`; this app declares only the tables it uses
(`src/server/db/schema.ts`), and a project is a row of its `projects` table, as before.
Documentation lives in `../thefunbuild-docs/` (see `AGENTS.md`).
