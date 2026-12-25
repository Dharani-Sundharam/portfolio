# DharaniOS — a portfolio you boot

Dharani Sundharam's portfolio, built as a working Windows 7 desktop in the browser. It starts with a BIOS POST screen, plays the boot animation, and lands on a desktop where every app is a part of the portfolio.

## What's inside

| App | What it shows |
| --- | --- |
| **Projects** | A folder per project. Each opens a window with photos, a writeup and the live README fetched from GitHub. |
| **Control Panel (Skills)** | Skills by domain, background and achievements. |
| **Dharani_CV.pdf** | The résumé in a PDF viewer; right-click the icon to download it. |
| **Command Prompt** | A shell with real commands: `help`, `projects`, `open speleo`, `neofetch`. Tab completes. |
| **Internet** | A small browser with About, Projects and Feed pages. |
| **Computer / Recycle Bin / Notepad / Games** | File explorer, a few jokes, a text editor, and Minesweeper, Solitaire, Snake and more. |

The desktop itself works too: drag and marquee-select icons, right-click for context menus, create folders and text documents (they are saved in the browser), search apps and projects from the Start menu, and shut down.

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, [7.css](https://khang-nd.github.io/7.css/) for the window chrome, Framer Motion, and react-markdown for the GitHub READMEs.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000 — full boot sequence
                 # http://localhost:3000/os — straight to the desktop
npm run build
```

Node version is pinned in `.node-version`. The site is deployed on Vercel, which builds on every push.

## Where things live

- `src/data/portfolio.json`, `src/data/projects.json` — all the content. Edit these to update the site.
- `src/app/page.tsx` — the BIOS → boot → login → desktop sequence, plus a hidden plain-HTML copy of the content for search engines and screen readers.
- `src/components/desktop/Desktop.tsx` — window manager, desktop icons, context menus.
- `src/components/desktop/TaskbarSystem.tsx` — taskbar, Start menu, system tray.
- `src/components/desktop/apps/` — one file per app.
- `public/win7/` — icons, wallpaper, sounds and boot video (sources listed in `public/win7/ASSETS.md`).

## Projects update themselves

`scripts/sync-github.mjs` reads the public repos from GitHub into `src/data/github.json`. It runs before every build and once a day from `.github/workflows/sync.yml`, which commits the file when something changed and so triggers a deploy.

- A new public repo appears on the site on its own, using its GitHub description and topics. Its README shows in the README tab.
- Add the topic `hide` to a repo to keep it off the site.
- For photos and a longer writeup, add an entry to `src/data/projects.json` whose `url` is the repo. Dates still come from GitHub.
- With a `GROQ_API_KEY` repository secret, new repos get a short writeup generated from their README. Read these before relying on them.

## Phone

A touch device held upright gets a Windows Phone 7 style start screen (`src/components/phone/PhoneOS.tsx`) with the same content. Sideways, it boots the desktop. Add `?view=phone` to the address to preview it on a computer.

## Assistant

The Messenger app is a chat assistant that answers questions about the portfolio, using Groq through `src/app/api/chat/route.ts`. It is hidden until the `GROQ_API_KEY` environment variable is set on Vercel (redeploy after adding it). Locally, put the key in `.env.local`. `GROQ_MODEL` optionally picks the model.

## Adding a project by hand

Add an entry to `src/data/projects.json` and drop its images in `public/images/projects/`. It then appears in the Projects folder, the Start menu search, the terminal and the browser page. If `url` points at a public GitHub repo, the README tab loads it automatically.
