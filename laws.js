'use strict';
// Keep the original #L4-1805 links and carry the law across the two views.
const laws = (() => {
  const loom = new URLSearchParams(location.search).get('law') === 'loom';
  const key = loom ? 'loom' : 'spindle';
  const name = loom ? 'Loom' : 'Spindle';
  const field = document.body.dataset.view;
  document.querySelector('[data-law="' + key + '"]').setAttribute('aria-current', 'page');
  const base = field === 'depth' ? '3d.html' : './';
  function select(sphere) {
    const hash = /^L\d+-\d+$/.test(sphere) ? '#' + sphere : '';
    for (const link of document.querySelectorAll('a[data-page], a.brand, a[data-law]')) {
      const page = link.dataset.law ? base : link.dataset.page === 'depth' ? '3d.html' : './';
      const query = (link.dataset.law || key) === 'loom' ? '?law=loom' : '';
      link.setAttribute('href', page + query + hash);
    }
    document.title = (field === 'surface' && hash ? sphere + ' · ' : '') + 'Unison ' + name +
      (field === 'depth' ? ' · 3+1D continuum with gravity' : ' · 2+1D continuum') + ' · Universes';
  }
  select(location.hash.slice(1));
  if (field === 'depth') window.addEventListener('hashchange', () => select(location.hash.slice(1)));
  return {select, key, name, loom};
})();
