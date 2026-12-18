# Freemius product setup

- Product ID: **49637**
- Plan ID: **87701**
- Checkout URL: https://checkout.freemius.com/product/49637/plan/87701/
- Price: **USD $39 one-time / lifetime**
- License scope: one production HumHub installation, enforced in the extension by deriving a stable installation UID from the configured HumHub URL.
- PRO activation accepts only Plan ID **87701**.
- License activation, validation, and deactivation use Freemius' public app license endpoints.
- No Freemius developer API Bearer token or secret is included in client-side code.

## Required Freemius dashboard check

Confirm that the product is configured as an App/SaaS product that issues customer-visible license keys. In the Freemius Developer Dashboard, enable **Show license keys to customers** if it is not already enabled. This ensures customers can retrieve their keys from invoices, post-purchase emails, and the customer portal.

## Trial behavior

The extension starts its 24-hour trial only after:
1. the user saves a valid HTTPS HumHub URL and API token; and
2. the HumHub connection test succeeds.

The local countdown and publishing gate are implemented in the extension. Because this trial timestamp is stored in Chrome local storage, it is not tamper-proof against deliberate storage reset or browser-profile manipulation. Do not market the trial as fraud-proof until a server-authoritative trial service is added.

## Testing still required before public sales

- Complete a real Freemius purchase/test-mode purchase and verify key delivery.
- Activate the purchased key in the extension and verify that only Plan ID 87701 unlocks PRO.
- Verify deactivation in Freemius and that publishing is blocked afterward.
- Verify one key cannot be used for a second HumHub installation while the first remains activated.
- Test publishing text and photos against a real HumHub instance.
- Test a clean Chrome install from the generated ZIP.
