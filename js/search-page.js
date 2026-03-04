// js/search-page.js

import { searchMulti, getTitle } from './tmdb.js';
import { showToast, openModal, renderGrid } from './ui.js';
import {
  subscribeWatchlist, subscribeWatched, subscribeRatings,
  toggleWatchlist, toggleWatched, saveRating,
  getCachedWatchlist, getCachedWatched, getCachedRatings
} from './db.js';

let watchlist = getCachedWatchlist();
let watched   = getCachedWatched();
let ratings   = getCachedRatings();
subscribeWatchlist(list => { watchlist = list; });
subscribeWatched(list   => { watched   = list; });
subscribeRatings(r      => { ratings   = r;    });

function onCardClick(item) {
  openModal(item, { watchlist, watched, ratings, onSimilarClick: onCardClick });
}

window.addEventListener('toggleWatched', async ({ detail }) => {
  const { item, type } = detail;
  const entry = { id: item.id, type, title: getTitle(item), poster_path: item.poster_path };
  await toggleWatched(entry);
});

window.addEventListener('toggleWatchlist', async ({ detail }) => {
  const { item, type } = detail;
  const entry = { id: item.id, type, title: getTitle(item), poster_path: item.poster_path };
  const nowIn = await toggleWatchlist(entry);
  showToast(nowIn ? 'Added to watchlist ✓' : 'Removed from watchlist', nowIn ? 'success' : 'default');
});

window.addEventListener('rateItem', ({ detail }) => {
  saveRating(detail.itemId, detail.rating);
});

// ── Search ───────────────────────────────────────────────────
const params = new URLSearchParams(window.location.search);
const query  = params.get('q') || '';

const qDisplay = document.getElementById('query-display');
if (qDisplay) qDisplay.textContent = `"${query}"`;

const navSearch = document.getElementById('nav-search');
if (navSearch) navSearch.value = query;
navSearch?.addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    const q = navSearch.value.trim();
    if (q) window.location.href = `search.html?q=${encodeURIComponent(q)}`;
  }
});

async function runSearch() {
  const grid = document.getElementById('results-grid');
  if (!query) {
    if (grid) grid.innerHTML = '<p style="color:var(--muted);padding:1rem">No search query.</p>';
    return;
  }
  if (grid) grid.innerHTML = Array(12).fill(0).map(() =>
    `<div class="card-skeleton"><div class="skeleton-poster"></div></div>`
  ).join('');

  try {
    const data  = await searchMulti(query);
    const items = data.results.filter(r =>
      (r.media_type === 'movie' || r.media_type === 'tv') && r.poster_path
    );
    const count = document.getElementById('results-count');
    if (count) count.textContent = `${items.length} result${items.length !== 1 ? 's' : ''} found`;
    if (items.length === 0) {
      if (grid) grid.innerHTML = `<p style="color:var(--muted);padding:1rem 0">No results for "${query}".</p>`;
      return;
    }
    renderGrid('results-grid', items, onCardClick);
  } catch {
    showToast('Search failed. Check your TMDB key.', 'error');
  }
}

runSearch();
