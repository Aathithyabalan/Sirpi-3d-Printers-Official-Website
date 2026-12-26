# Sirpi 3D Printers

Website for Sirpi 3D Printers, Pondicherry. Plain HTML, CSS and JavaScript with no build step.

- Products, offers and reviews: `data/products.json`
- Articles: `data/articles.json`. The pages in `articles/`, `articles.html` and `sitemap.xml` are written from it, by the admin page when it publishes or by `node tools/articles.mjs`
- Preview on your computer: `python serve.py`, then open http://localhost:5173
- Admin panel: open `admin.html`. Edits stay in the browser as a draft until you press Publish, which needs a GitHub access key for this repository
- After changing a file in `css` or `js`, raise the `?v=` number in the HTML pages so visitors get the new one
