## Relevant Specs
- `.trellis/workflow.md`: Trellis task flow and verification expectations.
- `.trellis/spec/frontend/index.md`: frontend guideline entrypoint.
- `.trellis/spec/frontend/component-guidelines.md`: component expectations placeholder.
- `.trellis/spec/frontend/hook-guidelines.md`: hook expectations placeholder.
- `.trellis/spec/frontend/state-management.md`: local state guidance placeholder.
- `.trellis/spec/frontend/type-safety.md`: TypeScript expectations placeholder.
- `.trellis/spec/frontend/quality-guidelines.md`: lint / review expectations placeholder.

## Code Patterns Found
- `PassDiff`: typed CSV parsing and normalized password diff/merge logic.
  - Example: `/tmp/toolbox-sources/PassDiff/src/core/parser.ts`
  - Example: `/tmp/toolbox-sources/PassDiff/src/core/diff.ts`
  - Example: `/tmp/toolbox-sources/PassDiff/src/core/merge.ts`
- `same-pwd-compare`: single-file reused-password grouping and exact-password search.
  - Example: `/tmp/toolbox-sources/same-pwd-compare/src/App.jsx`
- `PDF2IMG`: PDF page rendering, ZIP export, stitched-image export.
  - Example: `/tmp/toolbox-sources/PDF2IMG/src/App.jsx`
- `img2webp`: batch image conversion queue and per-file output metadata.
  - Example: `/tmp/toolbox-sources/img2webp/src/utils/converter.js`
  - Example: `/tmp/toolbox-sources/img2webp/src/App.jsx`

## Files to Modify
- `package.json`: define React/Vite static site dependencies and scripts.
- `src/App.tsx`: app composition and route rendering.
- `src/index.css`: unified visual system and motion.
- `src/lib/router.ts`: client-side routing suitable for Cloudflare Pages static hosting.
- `src/components/AppShell.tsx`: shared site frame and top navigation.
- `src/components/FileDropzone.tsx`: reusable local file upload interaction.
- `src/features/home/HomePage.tsx`: toolbox landing page and navigation hub.
- `src/features/image/*`: image conversion and prediction page.
- `src/features/pdf/*`: PDF conversion page.
- `src/features/password/*`: password comparison / merge / reuse page.
