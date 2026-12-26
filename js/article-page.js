/* Turns the articles in data/articles.json into finished web pages: one page for each article, the list page and the sitemap.
   Search engines can read them without running any code. Used by the admin page when it publishes and by tools/articles.mjs. */
const ArticlePage = (() => {
  const SITE = 'https://aathithyabalan.github.io/Sirpi-3d-Printers-Official-Website/';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const full = u => /^(https?:|data:)/.test(u) ? u : SITE + u;
  const url = a => `articles/${a.id}.html`;
  const day = d => { const [y, m, n] = d.split('-').map(Number); return `${n} ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m - 1]} ${y}`; };
  const anchor = t => t.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'part';
  const minutes = a => Math.max(1, Math.round(a.body.split(/\s+/).length / 200));
  // **bold** and [words](link). Only web links and pages of this site become links
  const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (all, t, u) => /^https:\/\//.test(u) ? `<a href="${u}" target="_blank" rel="noopener">${t}</a>` : /^[\w-]+(\/[\w-]+)*\.html([?#&][^:]*)?$/.test(u) ? `<a href="${u}">${t}</a>` : t);

  // The text rules: an empty line starts a new paragraph, # is a heading, - is a list, 1. is a numbered list, | is a table,
  // > is a tip, and ![words](photo) is a photo of this site with those words below it
  function body(text) {
    const heads = [], used = {}; let html = '', kind = '', rows = [];
    const flush = () => {
      if (kind === 'p') html += `<p>${rows.map(inline).join('<br>')}</p>`;
      if (kind === '-') html += `<ul>${rows.map(r => `<li>${inline(r)}</li>`).join('')}</ul>`;
      if (kind === '1') html += `<ol>${rows.map(r => `<li>${inline(r)}</li>`).join('')}</ol>`;
      if (kind === '>') html += `<aside class="ar-tip"><b>Tip</b><p>${rows.map(inline).join(' ')}</p></aside>`;
      if (kind === '|') { const [h, ...t] = rows.map(r => r.replace(/^\||\|\s*$/g, '').split('|').map(c => inline(c.trim()))); html += `<div class="gu-tab" tabindex="0" role="region" aria-label="Table"><table><thead><tr>${h.map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${t.map(r => `<tr>${r.map((c, i) => i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`; }
      kind = ''; rows = [];
    };
    for (const raw of text.replace(/\r/g, '').split('\n')) {
      const l = raw.trim(), h = l.match(/^#+\s*(.+)/), k = !l ? '' : /^[-•]\s+/.test(l) ? '-' : /^\d+[.)]\s+/.test(l) ? '1' : l[0] === '>' ? '>' : l[0] === '|' ? '|' : 'p';
      const pic = l.match(/^!\[([^\]]*)\]\((assets\/[\w\/.-]+)\)$/);
      if (pic) { flush(); html += `<figure><img src="${pic[2]}" alt="" loading="lazy" width="1200" height="800"><figcaption>${esc(pic[1])}</figcaption></figure>`; continue; }
      if (h) { flush(); let id = anchor(h[1]); used[id] = (used[id] || 0) + 1; if (used[id] > 1) id += '-' + used[id]; const notes = /^sources$/i.test(h[1]); if (!notes) heads.push([id, h[1]]); html += `<h2 id="${esc(id)}"${notes ? ' class="notes"' : ''}>${inline(h[1])}</h2>`; continue; }
      if (k !== kind) flush(); if (k) { kind = k; rows.push(k === '-' ? l.replace(/^[-•]\s+/, '') : k === '1' ? l.replace(/^\d+[.)]\s+/, '') : k === '>' ? l.replace(/^>\s*/, '') : l); }
    }
    flush(); return { html, heads };
  }

  const art = a => a.art ? `<img class="cut" src="${esc(a.art)}" alt="">` : a.image ? `<img class="pic" src="${esc(a.image)}" alt="" loading="lazy">` : '';
  const band = (a, link) => {
    const here = link(a), parts = body(a.body).heads.slice(0, 3);
    return `<li><i class="gu-disc" aria-hidden="true"><span>${art(a)}</span></i><div><h2><a href="${esc(here)}">${esc(a.title)}</a></h2><p>${esc(a.summary)}</p>${parts.length ? `<ul class="gu-in" aria-label="Inside this article">${parts.map(([id, t]) => `<li><a href="${esc(here)}#${esc(id)}">${esc(t)}</a></li>`).join('')}</ul>` : ''}<small>${minutes(a)} min read, <time datetime="${esc(a.updated || a.date)}">${day(a.updated || a.date)}</time></small></div></li>`;
  };
  // A heading that ends with "?" and the paragraph below it also become a quick answer on the articles page, two from each article
  const answers = (all, link) => all.flatMap(a => [...body(a.body).html.matchAll(/<h2 id="([^"]+)">((?:(?!<\/h2>).)+\?)<\/h2><p>(.*?)<\/p>/g)].slice(0, 2).map(([, id, q, text]) => `<details><summary>${q}</summary><p>${text}</p><a href="${esc(link(a))}#${id}">Read the article</a></details>`)).join('');
  const spool = '<svg class="gu-spool" viewBox="0 0 200 230" aria-hidden="true"><path d="M44 26h112v178H44z" fill="#2142d6"/><path d="M44 40h112M44 56h112M44 72h112M44 88h112M44 104h112M44 120h112M44 136h112M44 152h112M44 168h112M44 184h112" stroke="#5f7bf0" stroke-width="5"/><path d="M44 26h22v178H44z" fill="#fff" opacity=".16"/><rect x="18" y="8" width="164" height="22" rx="8" fill="#0a1020"/><rect x="18" y="200" width="164" height="22" rx="8" fill="#0a1020"/><path d="M30 14h60M30 206h60" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".35"/></svg>';
  function listMain(all, link = url) {
    const quick = answers(all, link);
    return `<div class="gu-main"><section class="gu-top"><div><h1>3D printing articles</h1><p>Prices, materials, sizes and ideas, so you know what to ask for before you order.</p></div>${spool}</section>
  <ul class="gu-list">${all.map(a => band(a, link)).join('')}</ul></div>
  ${quick ? `<section class="gu-quick"><h2>Quick answers</h2><div>${quick}</div></section>` : ''}
  <section class="ab-end"><h2>Question not answered here?</h2><a class="btn white" data-wa="Hi Sirpi, I have a question about 3D printing." href="#">Ask on WhatsApp</a></section>`;
  }

  // Every photo of the shop also has a small copy, which is enough for phones and little pictures
  const small = u => u.replace(/^assets\/products\/(?!small\/)/, 'assets/products/small/');
  function articleMain(a, all, products, link = url, here = url(a)) {
    const b = body(a.body), p = products.find(p => p.id === a.product), i = all.findIndex(x => x.id === a.id), next = [1, 2, 3].map(n => all[(i + n) % all.length]).filter((x, n, l) => x && x.id !== a.id && l.indexOf(x) === n);
    const date = a.updated || a.date, points = (a.points || '').split('\n').map(l => l.replace(/^\s*[-•]\s*/, '').trim()).filter(Boolean), share = `https://wa.me/?text=${encodeURIComponent(`${a.title}\n${SITE}${url(a)}`)}`;
    const ask = `data-wa="${esc(`Hi Sirpi, I read your article "${a.title}" and I have a question.`)}" href="#"`;
    const toc = b.heads.length > 2 ? `<details class="ar-toc"><summary>In this article</summary><nav aria-label="In this article">${b.heads.map(([id, t]) => `<a href="${esc(here)}#${esc(id)}">${esc(t)}</a>`).join('')}</nav></details>` : '<div></div>';
    return `<article class="ar"><header class="ar-head"><div><nav class="ar-path" aria-label="You are here"><a href="index.html">Home</a><span aria-hidden="true">/</span><a href="articles.html">Articles</a></nav><h1>${esc(a.title)}</h1><p class="ar-sum">${esc(a.summary)}</p>
    <div class="ar-by"><img src="assets/icon.svg" alt="" width="44" height="44"><p><b>Sirpi 3D Printers</b><span><time datetime="${esc(date)}">${a.updated && a.updated !== a.date ? 'Updated ' : ''}${day(date)}</time>, ${minutes(a)} min read</span></p></div></div>
    ${a.image ? `<picture>${small(a.image) !== a.image ? `<source media="(max-width:760px)" srcset="${esc(small(a.image))}">` : ''}<img src="${esc(a.image)}" alt="${esc(a.alt || a.title)}" width="1200" height="900" fetchpriority="high"></picture>` : ''}</header>
    <div class="ar-body">${toc}
    <div class="ar-main">${points.length ? `<section class="ar-key"><h2>Key points</h2><ul>${points.map(x => `<li>${inline(x)}</li>`).join('')}</ul></section>` : ''}<div class="ar-text">${b.html}</div>
    <div class="ar-share"><b>Share this article</b><a href="${esc(share)}" target="_blank" rel="noopener">WhatsApp</a><button type="button" data-share="${esc(SITE + url(a))}">Copy link</button></div></div>
    <aside class="ar-side" aria-label="Order from us">${p ? `<img src="${esc(small(p.image))}" alt="${esc(p.name)}" loading="lazy" width="300" height="300"><div><h2>${esc(p.name)}</h2><p>${esc(p.note)}</p></div><a class="btn" href="product.html?id=${encodeURIComponent(p.id)}">View product</a>` : '<div><h2>Have something in mind?</h2><p>Tell us what you need and we reply with a price.</p></div>'}<a class="btn wa" ${ask}>Ask on WhatsApp</a></aside></div></article>
  ${next.length ? `<section class="ar-next"><div><h2>Related articles</h2><a href="articles.html">See all articles</a></div><ul>${next.map(x => `<li>${x.image ? `<img src="${esc(small(x.image))}" alt="" loading="lazy" width="600" height="400">` : ''}<h3><a href="${esc(link(x))}">${esc(x.title)}</a></h3><p>${minutes(x)} min read</p></li>`).join('')}</ul></section>` : ''}`;
  }

  // "shell" is articles.html: its header, footer and scripts are shared by every article
  const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
  const head = (title, text, path, image, type, extra = '') => `<!--seo-->
<title>${esc(title)}</title>
<meta name="description" content="${esc(text)}">
<link rel="canonical" href="${esc(SITE + path)}">
<meta property="og:type" content="${type}"><meta property="og:site_name" content="Sirpi 3D Printers"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(text)}"><meta property="og:url" content="${esc(SITE + path)}">${image ? `<meta property="og:image" content="${esc(full(image))}"><meta name="twitter:card" content="summary_large_image">` : ''}
${extra}<!--/seo-->`;
  const put = (shell, h, main) => { if (!/<!--seo-->[\s\S]*<!--\/seo-->/.test(shell) || !/<main[\s\S]*<\/main>/.test(shell)) throw Error('articles.html is not in the expected shape'); return shell.replace(/<!--seo-->[\s\S]*<!--\/seo-->/, () => h).replace(/<main[\s\S]*<\/main>/, () => `<main id="main">\n  ${main}\n</main>`); };
  const org = { '@type': 'Organization', name: 'Sirpi 3D Printers', url: SITE };
  function pages(all, data, shell) {
    const out = {}; shell = shell.replace(/\r/g, '');
    out['articles.html'] = put(shell, head('3D printing articles | Sirpi 3D Printers', 'Simple articles about 3D printing prices, materials, statues, keychains and display racks, from a 3D printing shop in Pondicherry.', 'articles.html', all[0]?.image, 'website'), listMain(all));
    for (const a of all) {
      const post = { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: a.title, description: a.summary, datePublished: a.date, dateModified: a.updated || a.date, mainEntityOfPage: SITE + url(a), author: org, publisher: org, ...(a.image ? { image: full(a.image) } : {}) };
      const trail = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Home', ''], ['Articles', 'articles.html'], [a.title, url(a)]].map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + p })) };
      out[url(a)] = put(shell, head(`${a.title} | Sirpi`, a.summary, url(a), a.image, 'article', ld(post) + ld(trail)), articleMain(a, all, data.products))
        .replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="../">').replace('href="#main"', `href="${url(a)}#main"`)
        // An article opens at once: no moving footer, and only the fonts it uses
        .replace(/<script src="js\/footer\.js[^>]*><\/script>\n?/, '').replace('<body>', '<body class="reading">');
    }
    const list = [['', ''], ['products.html', ''], ...data.products.map(p => [`product.html?id=${encodeURIComponent(p.id)}`, '']), ['articles.html', ''], ...all.map(a => [url(a), a.updated || a.date]), ['about.html', ''], ['making.html', ''], ['contact.html', '']];
    out['sitemap.xml'] = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${list.map(([p, d]) => `<url><loc>${esc(SITE + p)}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`;
    return out;
  }
  return { pages, listMain, articleMain, minutes, url };
})();
