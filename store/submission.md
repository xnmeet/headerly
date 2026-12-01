# Headerly — Chrome Web Store submission

- Publisher: starfishingxiao
- Version: 1.6.0, Manifest V3, minimum Chrome 120
- New item ID: `lpfhgnobepfmokbmeojgfgaonfohgobl`
- Dashboard: https://chrome.google.com/webstore/devconsole/4e576e46-9e9d-4822-9121-702a98e6eaea/lpfhgnobepfmokbmeojgfgaonfohgobl/edit
- Privacy policy: https://gist.github.com/xnmeet/d7267dbdbd42aa3549839b5e02a1f211
- Existing H-Header is preserved as requested.
- Initial defaults: English, dark theme. Existing preferences are retained.

## Materials

| Field | File |
| --- | --- |
| Upload ZIP (manifest at archive root) | `outputs/store/Headerly-1.6.0-store.zip` |
| Description, single purpose, permissions, reviewer steps | `store/listing.json` |
| Privacy policy source | `store/privacy.md` |
| Store icon, 128 × 128 with transparent padding | `outputs/store/icon-128.png` |
| Headers screenshot, 1280 × 800 | `outputs/store/01-headers.png` |
| Filters screenshot, 1280 × 800 | `outputs/store/02-filters.png` |
| Light theme screenshot, 1280 × 800 | `outputs/store/03-light-theme.png` |
| Small promo, 440 × 280 | `outputs/store/promo-440x280.png` |
| Optional marquee, 1400 × 560 | `outputs/store/marquee-1400x560.png` |

All screenshots show the real loaded extension with illustrative `example.com` configurations. No personal browser profiles, company URLs, live credentials or private user data are included. Rebuild images with `node scripts/store-assets.cjs`.

## Privacy fields

Declare the extension's handling of user-entered authentication headers/Cookies and URLs used for scope/tab binding. Local processing is still data handling under the current Chrome policy; do not claim that no data is handled simply because the developer receives none. Describe local configuration and session-only recognized secrets as in the published policy. Confirm the dashboard's current category definitions when filling the form.

Remote code: No. All runtime code is bundled. No analytics or developer-operated endpoint is used. Purpose and permission explanations are in `listing.json`.

## Verification

Before uploading: build and TypeScript checks, 23 unit tests, language/theme/contrast checks, 18 real-browser HTTP checks and Cookie end-to-end tests passed. Store icon padding follows Chrome's supplied image guidance.

## Live submission status — December 1, 2026

The first upload was rejected because the publisher account needed two-step verification. The user completed that step and the new Headerly draft was created. Listing fields and images are prepared locally but have not yet been saved to the dashboard. Submission is not yet under review. Browser filling paused because another Chrome window repeatedly took focus; awaiting an uninterrupted browser session.

## Official requirements checked

- https://developer.chrome.com/docs/webstore/images
- https://developer.chrome.com/docs/webstore/cws-dashboard-privacy
- https://developer.chrome.com/docs/webstore/program-policies/user-data-faq
- https://developer.chrome.com/docs/webstore/publish
