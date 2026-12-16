# Profile assets

Every image on the profile is an SVG built by the scripts in this folder. No third-party widget services are used, except two shields.io badges (stars and npm version).

| Script | Makes | When it runs |
| --- | --- | --- |
| `build-static.mjs` | `assets/hero.svg`, `assets/projects/*.svg`, `assets/stack.svg`, `assets/links/*.svg`, `assets/divider.svg` | By hand, after editing text in the script: `node scripts/build-static.mjs` |
| `generate-dashboard.mjs` | `assets/generated/dashboard.svg` and `data.json` (last good data) | Daily, by `.github/workflows/profile-dashboard.yml`. Run it by hand from the Actions tab: **Profile dashboard → Run workflow** |

Both need only Node 18 or later; there is nothing to install.

## Common edits

- **Hero text or typed phrases:** `PHRASES` and the `hero()` function in `build-static.mjs`.
- **A project banner:** the matching function (`codeautopsy()`, `fleetsync()`, …) in `build-static.mjs`.
- **Colours and fonts:** `theme.mjs`. Fonts are subsets of Inter and JetBrains Mono (both SIL Open Font License) embedded in each SVG, so text looks the same on every device.
- **Icons:** `icons.json`, taken from Simple Icons (CC0).

## Dashboard data

- GitHub numbers come from the GitHub GraphQL API using the workflow's built-in token, which counts public activity. To include private contributions, add a repository secret named `METRICS_TOKEN` holding a fine-grained personal access token (no extra permissions are needed for your own contribution counts).
- LeetCode numbers come from LeetCode's public GraphQL endpoint for the user in `LEETCODE_USER` (set in the workflow). Set it to an empty string to hide the panel.
- If either source fails, the last good data in `data.json` is reused, so the image never breaks and never shows made-up numbers.
