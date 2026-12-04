# 2026 Checklist PWA App (v2.0)

An interactive **200-Point Vibe Coder's PWA Checklist**: 200 actionable checks across 10 categories for building, designing, auditing and shipping production-grade Progressive Web Apps in 2026.

Live URL (after deployment): <https://githubbest729.github.io/vibecoderschecklist/>

## What's new in v2.0

- oklch design tokens, `color-mix()` hairline borders, frosted-glass header and bottom nav, fluid `clamp()` type, `100dvh` layout
- Bento dashboard: overall score, Must-Have blockers, lowest-scoring category (clickable) and quick actions
- Container queries on checklist cards and a pure-CSS scroll-driven progress bar
- `Cmd+K` / `Ctrl+K` command palette (items, categories, themes, export, projects)
- View Transitions on filter and category changes, with a graceful fallback
- Multi-project switcher stored in `localStorage` (v1 progress migrates automatically)
- "Copy GitHub PR Audit Report" button (Markdown table with per-category scores)

## Features

- Live progress ring and bar (`X / 200`) plus per-category meters
- Instant search; filter by category, priority (Must Have / Recommended / Pro) and status (All / Remaining / Completed)
- Auto-saves checked items, per-item notes and theme in `localStorage`
- Export / import progress as `.json`, copy a Markdown summary, print or save as PDF
- Installable (custom install button, iOS Add to Home Screen guide), offline-ready, update toast with one-tap reload
- Light, Dark and System themes with a synced `theme-color`

## Deploy to GitHub Pages (exact steps)

1. Create a new **empty** repository named `vibecoderschecklist` under the `githubbest729` account.
2. Unzip `vibecoderschecklist-pwa.zip`. Open the extracted `vibecoderschecklist-pwa/` folder.
3. Upload the **contents** of that folder (not the folder itself) to the repository root, so that `index.html` sits at the top level.
   - Web upload: **Add file → Upload files**, drag everything in, then **Commit changes**.
   - Make sure the hidden `.well-known/` folder is included. If your file manager hides it, use Git:
     ```bash
     cd vibecoderschecklist-pwa
     git init -b main
     git add -A
     git commit -m "Initial release: 2026 Checklist PWA"
     git remote add origin https://github.com/githubbest729/vibecoderschecklist.git
     git push -u origin main
     ```
4. In the repository go to **Settings → Pages**. Under **Build and deployment**, set **Source** to **Deploy from a branch**, choose branch `main` and folder `/ (root)`, then **Save**.
5. Wait about a minute, then open <https://githubbest729.github.io/vibecoderschecklist/>.
6. Hard-refresh once, then run Chrome DevTools → Lighthouse (PWA / installability) on the live URL.

All paths in `index.html`, `manifest.webmanifest`, `sw.js`, CSS and JS are relative (`./`), so the app works from the `/vibecoderschecklist/` sub-path with no changes.

## Updating after release

Edit files, then bump `VERSION` in `sw.js` (for example `v1.0.1`). Returning users see an "A new version is ready" toast and can reload with one tap.

## Optional: Google Play (Trusted Web Activity)

`.well-known/assetlinks.json` is a template. Digital Asset Links must be served from the **domain root** (`https://githubbest729.github.io/.well-known/assetlinks.json`), which a project site cannot provide. To use it, host the PWA on a custom domain or a `githubbest729.github.io` user-site repository, then replace the package name and `sha256_cert_fingerprints` value with your real Android app values.

## File structure

```text
vibecoderschecklist-pwa/
├── index.html, manifest.webmanifest, sw.js, offline.html
├── favicon.ico, favicon.svg, apple-touch-icon.png, og-image.png, robots.txt
├── icons/        (PWA icons, maskable icons, favicons)
├── css/styles.css
├── js/checklist-data.js, js/app.js
├── screenshots/  (install preview images)
└── .well-known/assetlinks.json
```

## Privacy

No analytics, trackers or network calls. Progress and notes stay in your browser on your device.
