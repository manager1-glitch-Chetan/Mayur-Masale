# Mayur-Masale

## Mayur Masale Order Desk

React + TypeScript + Tailwind CSS frontend with the original order desk workflows retained through a compatibility layer.

## Run locally

Requirements: Node.js 20.19+ or 22.12+.

```powershell
npm install
npm run dev
```

Open the URL printed by Vite. For a production build run `npm run build`, then `npm run preview`.

## Structure

- `src/main.tsx` contains the React application shell and workflow startup.
- `src/LegacyPage.tsx` renders workflow views as React elements and includes the dashboard banner.
- `src/styles.css` contains Tailwind utilities and the updated color theme.
- `src/legacy.css` preserves layout rules for the existing forms, tables and dialogs.
- `public/legacy/` contains the original workflow logic, including dialogs, local data handling and event delegation.
- `public/brand/` contains the original logo and browser icon.

The workflow logic remains JavaScript for compatibility. It has not been fully rewritten as typed React components. The existing app's storage and integration behavior remains in place. Demo data is available locally. Online integrations depend on the original app's supported environment.

## Responsive checks

On Windows with Microsoft Edge installed:

```powershell
node check-layout.mjs
```

Set `EDGE_PATH` if Edge is installed elsewhere. The check covers 320, 390, 768 and 1440 pixel widths and saves dashboard screenshots in `test-results/`.

The HTML theme-color and favicon provide browser branding where supported. Browser address-bar text and chrome are controlled by the browser and operating system.
