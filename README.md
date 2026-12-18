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

The release workflow validates JavaScript and the manifest on pushes to `main`, builds a ZIP for direct distribution, and publishes that ZIP as a GitHub Release asset when a version tag such as `v1.2.1` is pushed. This is direct distribution outside the Chrome Web Store: Chrome does not automatically update manually installed extension ZIPs. Customers must receive and install a newer build manually if a future update is provided. Do not advertise automatic updates.

## Payments and PRO activation

- Freemius Product ID: **49637**
- Freemius Plan ID: **87701**
- UA Project Manager Pay Box service ID: **67**
- Checkout: https://checkout.freemius.com/product/49637/plan/87701/
- Price: **USD $39 one-time / lifetime**
- Freemius webhook configured in UA Project Manager:
  https://uaserver.pp.ua/wp-json/upb/v1/freemius/webhook/67
- Public payment status endpoint:
  https://uaserver.pp.ua/wp-json/upb/v1/license/status

The extension does not ask customers to copy or enter Freemius license keys. After checkout, the customer enters the same email address used for the purchase and clicks **Check payment & Activate PRO**. The extension checks service 67 against the UA Project Manager payment records. Freemius webhook events update those records; sandbox purchases are not accepted as production PRO.

No Freemius Product Secret Key or API secret is embedded in the extension.

## Trial

The 24-hour trial starts after the user saves the HumHub connection settings and the connection test succeeds. The trial timestamp is stored locally in Chrome storage. This client-side trial is not tamper-proof against deliberate clearing of extension storage or manipulation of the local browser profile.

## Security and permissions

- Facebook access is limited to Facebook domains and its CDN.
- The extension checks payment status only against the fixed UAServer endpoint and service ID 67.
- The HumHub host permission is requested at runtime for the exact HTTPS origin configured by the user.
- HumHub Bearer tokens are sent only in the Authorization header, never in URL query parameters.
- The extension rejects non-HTTPS HumHub endpoints.

## Support

Facebook support page: https://www.facebook.com/bestuaserver

## Supported scope

The intended workflow covers supported Facebook feed posts containing text and photos. Do not advertise video, Reels, Stories, comments, or every Facebook post layout as supported.

The extension is independent and is not affiliated with or endorsed by Meta or HumHub GmbH.
