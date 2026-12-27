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
- `icons/icon16.png.base64`, `icons/icon48.png.base64`, `icons/icon128.png.base64` (source artwork; the release workflow decodes all three PNG sizes)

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

The extension does not ask customers to copy license keys or manually enter a purchase email. After a successful HumHub connection, it silently checks service 67 against UA Project Manager using the connected HumHub account email (when exposed by the API) and the normalized HumHub domain. The UA Project Manager domain/email whitelist is also honored by the service status endpoint. Freemius webhook events update the payment records; sandbox purchases are not accepted as production PRO. A paid Freemius license is automatically bound to the HumHub domain when the API receives the matching purchaser email for its first activation.

No Freemius Product Secret Key or API secret is embedded in the extension.

## Trial

The 24-hour trial starts after the user saves the HumHub connection settings and the connection test succeeds. The trial timestamp is stored locally in Chrome storage. This client-side trial is not tamper-proof against deliberate clearing of extension storage or manipulation of the local browser profile. The popup puts connection settings first, then displays the 24-hour trial and Freemius checkout button. The Facebook post menu fetches the HumHub user's accessible Spaces from `GET /api/v1/space` each time it is opened; manual `ID = Name` entry is no longer required. The popup also requests the active project advertisement from UA Project Manager's public `/wp-json/uapm/v1/ad/{project-slug}` endpoint and falls back to the UAServer promotional link when no active campaign is returned. The Freemius checkout link is prefilled with the HumHub account email when the API exposes it.

## Security and permissions

- Facebook access is limited to Facebook domains and its CDN.
- The extension checks payment status only against the fixed UAServer endpoint and service ID 67.
- The HumHub host permission is requested at runtime for the exact HTTPS origin configured by the user.
- HumHub Bearer tokens are sent only in the Authorization header, never in URL query parameters.
- The extension rejects non-HTTPS HumHub endpoints.

## Facebook Reels

Create a HumHub Space named **Reels** (or **Рілз** / **Рілзи**) and make it accessible to the connected HumHub account. When the extension recognizes a Facebook Reel permalink, its **Save Reel** action publishes the caption and original Reel link directly to that Space. If no matching Space exists, the normal Space picker remains available and the Reel link is included in the regular post. The extension shares the Reel link; it does not download or upload Facebook's protected video stream as a native HumHub video attachment.

## Support

Facebook support page: https://www.facebook.com/bestuaserver

## Supported scope

The extension detects Facebook Reel permalink cards and routes them automatically to an accessible HumHub Space named “Reels” (or “Рілз” / “Рілзи”). If no dedicated Reels Space exists or Facebook does not expose a Reel permalink, the user can publish the item as a regular HumHub post in another selected Space. Reels are shared as a post containing the caption and original Facebook Reel link; native video-file transfer is not claimed. Standard feed posts continue to support text and photos. Stories, comments, and every Facebook post layout are not supported.

The extension is independent and is not affiliated with or endorsed by Meta or HumHub GmbH.
