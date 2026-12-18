# FB-to-HumHub Reposter — project workspace

This repository contains the Chrome extension source and separate customer-facing marketing assets.

- `marketing/` — website copy, brand assets, banners, and email materials. Never include this folder in the installable extension ZIP.
- `extension/` — production extension files (to be organized and completed).
- `docs/` — customer setup and troubleshooting documentation (to be completed against the final verified UI/API flow).

## Commercial model draft
- 24-hour trial beginning on first completed setup/activation.
- $29 launch offer; $39 regular lifetime price.
- One production HumHub installation per license.
- After trial expiry, block new publishing only; preserve extension installation and saved settings.
- Freemius checkout URL is a placeholder until the product is created and its checkout URL is supplied.

## Important
The legacy HyperHost deployment workflow has been disabled. This repository must not deploy its source or marketing files to the unrelated `ukrbook.pp.ua` web root. The production extension build/release workflow will be added after the extension is organized under `extension/` and packaging has been tested.
