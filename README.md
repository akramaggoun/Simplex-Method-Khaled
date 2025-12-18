# Deployment Guide for Simplex Solver

## Option 1: GitHub Pages (Recommended)
This is the simplest way to host static websites (HTML/CSS/JS) for free.

1.  **Create a GitHub Repository**:
    *   Go to [github.com/new](https://github.com/new).
    *   Name it `simplex-solver` (or similar).
    *   Keep it Public.
    *   Click "Create repository".

2.  **Upload Files**:
    *   In the new repository, click "uploading an existing file".
    *   Select your `index.html`, `style.css`, and `simplex.js`.
    *   Commit changes.

3.  **Enable Pages**:
    *   Go to **Settings** > **Pages** (sidebar).
    *   Under "Source", select `main` (or `master`) branch.
    *   Click "Save".
    *   Wait ~1 minute. Your site will be live at `https://<username>.github.io/simplex-solver/`.

## Option 2: Netlify (Drag & Drop)
1.  Go to [app.netlify.com/drop](https://app.netlify.com/drop).
2.  Drag your project folder (`simplex_project`) into the box.
3.  It will be deployed instantly with a random URL (e.g., `fluffy-pancake-1234.netlify.app`).
4.  You can change the site name in "Site Settings".

## Option 3: Vercel
1.  Install Vercel CLI: `npm i -g vercel`
2.  Run `vercel` in your project folder.
3.  Follow the prompts (defaults are fine).
