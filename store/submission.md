# Headerly — Chrome Web Store submission

- Publisher: starfishingxiao
- Submitted version: 1.7.0, Manifest V3, minimum Chrome 120
- New item ID: `lpfhgnobepfmokbmeojgfgaonfohgobl`
- Dashboard: https://chrome.google.com/webstore/devconsole/4e576e46-9e9d-4822-9121-702a98e6eaea/lpfhgnobepfmokbmeojgfgaonfohgobl/edit
- Privacy policy: https://gist.github.com/xnmeet/d7267dbdbd42aa3549839b5e02a1f211
- Existing H-Header is preserved as requested.
- Initial defaults: English, dark theme. Existing preferences are retained.

## Materials

| Field | File |
| --- | --- |
| Upload ZIP (manifest at archive root) | `outputs/store/Headerly-1.7.0-store.zip` |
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

The new Headerly draft has been created after the user enabled two-step verification. The following information has been saved in the dashboard:

- English description and Developer Tools category.
- Store icon, three global screenshots, small promo and optional marquee.
- Single-purpose statement and storage, declarativeNetRequestWithHostAccess and host permission justifications.
- Privacy policy URL; authentication information and web history disclosures for locally handled credentials and scope URLs; all three limited-use certifications.
- Reviewer instructions (486 characters), with no login required and request/response/Cookie verification steps.

Distribution is free, public and available in all regions. The existing publisher non-trader selection was left unchanged.

The publisher contact email was verified through the official email link. **Headerly 1.6.0 was submitted for review on December 1, 2026.** The dashboard displayed the confirmation “待审核” and stated that the item had been submitted for compliance review. Automatic publication after approval is enabled.

Chrome warned that access to all websites may require an in-depth review. The existing permissions are needed for user-configured header changes across HTTP/HTTPS sites, and their purpose is documented in the submission. The warning was acknowledged and submission completed. The extension is awaiting review, not yet publicly released.

## Version 1.7.0 — submitted December 1, 2026

Adds URL and header sharing with a recipient preview and explicit Enable & open action. Recognized sensitive headers and Cookie rows are excluded, and accepted shares are bound to the recipient tab. No additional permissions are requested.

Build and TypeScript checks, 31 unit tests, sharing browser tests, 18 HTTP regression checks and component checks passed. The store ZIP has the manifest at its root and includes both sharing runtime modules. The public privacy policy was updated with sharing behavior; listing and reviewer instructions are prepared in `listing.json`.

The pending 1.6.0 review was cancelled to allow replacement with 1.7.0. The new package was uploaded and the dashboard package page confirmed version 1.7.0 with unchanged permissions. The English listing, storage and host permission justifications, and 438-character reviewer instructions were saved with sharing details.

**Headerly 1.7.0 was submitted for review on December 1, 2026.** The confirmation stated “您的内容已提交，目前正在接受合规性审核”, and the dashboard showed “状态：待审核”. Automatic publication after approval remains enabled. The broad host permission review notice was acknowledged. This is a review submission, not an approved or publicly released version. The old H-Header item was not changed.

## Official requirements checked

- https://developer.chrome.com/docs/webstore/images
- https://developer.chrome.com/docs/webstore/cws-dashboard-privacy
- https://developer.chrome.com/docs/webstore/program-policies/user-data-faq
- https://developer.chrome.com/docs/webstore/publish
