# Unified Toolbox Website

## Goal
Build a pure frontend toolbox website that consolidates the existing Cloudflare Pages tools from `PassDiff`, `PDF2IMG`, `same-pwd-compare`, and `img2webp` into a single deployable site for Cloudflare Pages.

## Requirements
- Create a unified toolbox landing page that acts as the main navigation hub.
- Provide separate tool subpages for:
  - Image processing
  - PDF conversion
  - Password comparison
- Keep the entire site frontend-only with no backend dependency.
- Ensure the site can be built and deployed to Cloudflare Pages as a static frontend app.
- Use a consistent visual system across all pages with a fresh, clean, efficient tone.
- Add moderate motion and interaction polish without making the UI noisy.
- Preserve the core PDF-to-image workflow from `PDF2IMG`.
- Integrate password comparison capabilities from both `PassDiff` and `same-pwd-compare`.
- Expand image processing into a broader image toolbox:
  - format conversion
  - size / dimension conversion
  - output size prediction before export where feasible
- Make the UX fast for local file processing in the browser.

## Acceptance Criteria
- [ ] Users can open a homepage that clearly introduces the toolbox and navigates to each tool area.
- [ ] Users can access dedicated pages for image processing, PDF conversion, and password comparison.
- [ ] Image processing supports multiple output formats and resizing controls with pre-export size estimation.
- [ ] PDF conversion supports the existing `PDF2IMG` workflow in-browser.
- [ ] Password comparison exposes the useful flows from both existing password repos in one coherent page.
- [ ] The site builds successfully as a static frontend app suitable for Cloudflare Pages.
- [ ] All pages share a coherent UI style, responsive layout, and subtle motion.

## Technical Notes
- Start from a new frontend app because the current repository does not contain an existing product UI to extend.
- Reuse browser-side logic and interaction patterns from the referenced repos where possible.
- Keep implementation compatible with static hosting constraints on Cloudflare Pages.
