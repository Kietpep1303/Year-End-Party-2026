# Lucky Draw Frontend

Next.js (App Router) SPA for the Lucky Draw backend (`../backend`, NestJS). Two screens:

- `/control`: the control panel (Draw, Results, Participants, Settings) on the operator's laptop.
- `/display`: the big screen (three.js), fullscreen on the projector. Open it from the control panel's Open Display button.

```bash
cp .env.example .env.local   # API_BASE_URL = backend origin (default http://localhost:3000)
npm install
npm run start:dev            # http://localhost:3001 (PORT in .env)
npm run lint
npm run build
```

Folder structure, import rules and the data-fetching pattern: see [`docs/convention.md`](./docs/convention.md).
