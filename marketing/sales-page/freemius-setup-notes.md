# Freemius product setup notes

Recommended initial configuration (confirm the exact controls in your Freemius dashboard):

- Product name: FB-to-HumHub Reposter PRO
- Billing: one-time payment / lifetime plan
- Launch price: USD 29
- Regular price: USD 39
- License activation limit: 1 site / 1 HumHub installation
- Trial: 24 hours, measured from first completed setup/activation in the extension (the extension must enforce this exact behavior; do not assume Freemius automatically provides it)
- Product access: lifetime use; updates while the product is maintained
- Support: 12 months by email

After creating the product, replace `{{FREMIUS_CHECKOUT_URL}}` in the sales page and email template with the actual Freemius checkout URL. Do not publish the placeholder.

**Important:** Freemius licensing and checkout are not yet integrated into the extension. The extension must be connected to the real Freemius license verification flow before the product is sold. Do not represent a client-side-only license flag as secure license validation.
