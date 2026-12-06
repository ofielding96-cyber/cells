# Deployment (GitHub Pages)

The app is a static site. The built bundle `dist/app.js` is committed, so GitHub Pages can serve the repository directly with **no build step**. All paths are relative, so it works at `https://<user>.github.io/<repo>/` and in any sub-folder.

## Files served

```
index.html
css/style.css
dist/app.js
dist/app.js.map   (optional; used for debugging only. Delete it to save about 3.8 MB if you prefer.)
```

The other folders (`src/`, `tests/`, `docs/`, `scripts/`) are harmless to publish but not needed at run time. `node_modules/` is git-ignored.

## Steps

1. Create a **new** repository (for example `Cellular-expedition`). Do not reuse the Bloodstream or Digestive repositories: this is a separate app.
2. Build and commit:

   ```bash
   npm install
   ```

   ```bash
   npm run build
   ```

   ```bash
   git add -A
   ```

   ```bash
   git commit -m "Cellular Expedition v1.1.0"
   ```

   ```bash
   git push -u origin main
   ```

3. On GitHub, go to **Settings → Pages → Build and deployment**, choose **Deploy from a branch**, then pick branch `main` and folder `/ (root)`.
4. After a minute the site is live at `https://<user>.github.io/<repo>/`.

Always run `npm run build` before committing changes to `src/`. Pages serves the committed `dist/app.js`, not the source.

## Linking from the other expeditions

The three apps use separate `localStorage` namespaces, so they do not interfere when hosted under the same `github.io` origin:

| App | Namespace |
|---|---|
| Bloodstream | its own |
| Digestive | its own |
| Cellular | `cellularExpedition.*` |

A link can be added to the other apps' menus later if wanted. This version does not modify them.

## Teacher links

| Purpose | URL suffix |
|---|---|
| Foundation group (counts only Foundation content; HT items optional) | `?pathway=foundation` |
| Higher group | `?pathway=higher` |
| Enrichment / gifted and talented | `?pathway=advanced` |
| Foundation microbiology lesson | `?mission=microbiology&pathway=foundation` |
| Microscopy lesson | `?mission=microscopy` |
| Osmosis lesson, slow laptops | `?mission=transport&quality=low` |
| Jump straight to the osmosis simulator | `?stop=t_osmo&intro=0` |
| Microbiology practical bench | `?stop=lab_microbio&intro=0` |

## Offline use

- After the page has loaded, nothing else is fetched, so a lesson continues if the network drops.
- For a fully offline copy, download the repository and open `index.html` directly from disk, or serve it with `npm run serve`.
- There is no service worker. The page cannot be first opened without a connection, unless a local copy is used.

## Updating

Bump the version in `package.json`, add an entry to `CHANGELOG.md`, run `npm run build && npm test`, then commit and push. Students keep their saved progress: saved data (key `cellularExpedition.progress.v1`) are merged with the defaults, so fields added in a new version are filled in safely.
