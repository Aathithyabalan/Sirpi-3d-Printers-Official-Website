/* Article pages are finished HTML. This only adds movement, and shows the owner's unpublished articles in a preview */
{
  const move = () => {
    const io = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }), { threshold: .2 });
    document.querySelectorAll('.gu-list li').forEach(l => io.observe(l));
    // The line beside the contents is filled up to the part being read
    const links = [...document.querySelectorAll('.gu-toc a')], heads = [...document.querySelectorAll('.gu-text h2')]; if (!links.length) return;
    let wait = false; const mark = () => { wait = false; let n = -1; heads.forEach((h, i) => { if (h.getBoundingClientRect().top < innerHeight * .4) n = i; }); links.forEach((a, i) => { a.classList.toggle('past', i <= n); i === n ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); }); };
    addEventListener('scroll', () => { if (!wait) { wait = true; requestAnimationFrame(mark); } }, { passive: true }); mark();
  };
  if (!previewing) move();
  else store.then(d => new Promise((ok, no) => {
    if (!d.articles) return ok();
    const s = Object.assign(document.createElement('script'), { src: 'js/article-page.js' }); s.onerror = no; document.body.append(s);
    s.onload = () => {
      const all = d.articles, link = a => 'articles.html?read=' + encodeURIComponent(a.id), id = new URLSearchParams(location.search).get('read') || location.pathname.match(/articles\/(.+)\.html$/)?.[1], a = all.find(a => a.id === id);
      $('main').innerHTML = a ? ArticlePage.articleMain(a, all, d.products, link, link(a)) : ArticlePage.listMain(all, link); if (numbered) wire(); ok();
    };
  })).catch(console.error).then(move);
}
