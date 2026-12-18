# FB-to-HumHub Reposter

Chrome extension that republishes supported Facebook feed posts containing text and photos to a selected Space on the user's own HumHub installation.

## Current release source

The runtime extension files are in the repository root:
- `manifest.json`
- `background.js`
- `content.js`
- `styles.css`
- `popup.html`
- `popup.js`

The `.github/workflows/release.yml` workflow validates JavaScript and the manifest on pushes to `main`, builds a clean install ZIP, and publishes that ZIP as a GitHub Release asset when a version tag such as `v1.2.0` is pushed.

The ZIP contains only the six runtime files above. It excludes marketing assets and repository documentation.

## Licensing

- Freemius Product ID: **49637**
- Freemius Plan ID: **87701**
- Checkout: https://checkout.freemius.com/product/49637/plan/87701/
- Price: **USD $39 one-time / lifetime**
- One license is bound to one production HumHub installation.
- The extension uses Freemius' public license activation, validation, and deactivation endpoints. No Freemius developer secret is embedded in the extension.
- PRO is granted only for the configured lifetime plan (Plan ID 87701).

The 24-hour trial starts after the user saves the HumHub connection settings and the connection test succeeds. The trial timestamp is stored locally in Chrome storage. This client-side trial is suitable for a controlled initial release but is not tamper-proof against a user who deliberately clears extension storage or manipulates the local browser profile. A server-authoritative trial service would be needed to prevent that.

## Security and permissions

- Facebook access is limited to Facebook domains and its CDN.
- Freemius API access is limited to `api.freemius.com`.
- The HumHub host permission is requested at runtime for the exact HTTPS origin configured by the user.
- HumHub Bearer tokens are sent only in the Authorization header, never in URL query parameters.
- The extension rejects non-HTTPS HumHub endpoints.

## Supported scope

The current intended workflow covers supported Facebook feed posts containing text and photos. Do not advertise video, Reels, Stories, comments, or every Facebook post layout as supported.

The extension is independent and is not affiliated with or endorsed by Meta or HumHub GmbH.

## Local repository commands

```bash
node ai-multi-repo.js FB-to-HumHub-Reposter status
node ai-multi-repo.js FB-to-HumHub-Reposter release 1.2.0
```
