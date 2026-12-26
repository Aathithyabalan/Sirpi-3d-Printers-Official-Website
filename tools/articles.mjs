// Writes articles.html, articles/*.html and sitemap.xml again. Run "node tools/articles.mjs" after changing data/articles.json,
// or the header, footer or ?v= number in articles.html. The admin page does the same by itself when it publishes.
import { readFileSync as read, writeFileSync as write, mkdirSync } from 'node:fs';
const root = new URL('../', import.meta.url), text = f => read(new URL(f, root), 'utf8');
const { pages } = new Function(text('js/article-page.js') + ';return ArticlePage')();
mkdirSync(new URL('articles/', root), { recursive: true });
const out = pages(JSON.parse(text('data/articles.json')), JSON.parse(text('data/products.json')), text('articles.html'));
for (const [f, t] of Object.entries(out)) write(new URL(f, root), t);
console.log(Object.keys(out).join('\n'));
