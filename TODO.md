# TODO

- [x] Update `vercel.json` installCommand to install npm workspaces so `npm run build --workspace=CLIENT` works.
- [x] Update `vercel.json` buildCommand to ensure workspace deps exist during Vercel build (`npm install --workspaces && npm run build --workspace=CLIENT`).
- [x] Verify Vercel deployment prerequisites: CLIENT production build succeeds locally and outputs `CLIENT/dist/index.html`.
- [ ] Verify SPA deep links work on Vercel (rewrite to `/index.html`).
- [ ] Verify Render is using `render.yaml` (no dashboard override running `npm run dev`).

- [ ] Confirm backend CORS: set Render `CLIENT_URL` to deployed Vercel URL.
- [ ] Confirm frontend API: set Vercel `VITE_API_URL` to deployed Render backend URL.

