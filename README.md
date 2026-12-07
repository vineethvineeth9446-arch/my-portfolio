# Vineeth Kumar R — Portfolio

Static portfolio website featuring the interactive 58-page *Framora* photobook viewer, production skills showcase, selected film work, and resume.

## Project Structure

```text
.
├── index.html
├── style.css
├── script.js
├── vercel.json
├── .gitignore
└── assets/
    ├── Vineeth_Kumar_R_Resume.pdf
    ├── images/
    │   ├── framora/            # page-01.jpg .. page-58.jpg
    │   ├── icon-*.png / .svg   # Tool and software logos
    │   ├── prod-*.jpg          # Photography & production cards
    │   ├── vineeth-portrait.webp
    │   └── Vineeth_Kumar_R_Resume.jpg
    └── videos/
```

## Deploying to GitHub & Vercel

1. Push the folder contents to a GitHub repository:
   ```bash
   git init
   git add .
   git commit -m "Initial portfolio deploy"
   git branch -M main
   git remote add origin <your-github-repo-url>
   git push -u origin main
   ```
2. Import the repository in [Vercel](https://vercel.com/new) (Framework Preset: **Other** / static site, Root Directory: `./`) and click **Deploy**.
