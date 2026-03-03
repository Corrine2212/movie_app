// js/browse.js — Movies & TV browse pages

import { showToast, openModal, renderGrid } from './ui.js';
import { getTitle, getMoviesByCategory, getTVByCategory } from './tmdb.js';
import {
  subscribeWatchlist, subscribeRatings,
  toggleWatchlist, saveRating,
  getCachedWatchlist, getCachedRatings
} from './db.js';

// Check if we're on the TV page by looking at the page title
// This is more reliable than pathname which can vary by hosting environment
const isTV = document.title.toLowerCase().includes('tv');

// Valid category slugs — these map directly to TMDB endpoints
const movieCategories = ['popular', 'top_rated', 'upcoming', 'now_playing'];
const tvCategories    = ['popular', 'top_rated', 'on_the_air', 'airing_today'];
const validCategories = isTV ? tvCategories : movieCategories;

// ── Live state ────────────────────────────────────────────────
let watchlist = getCachedWatchlist();
let ratings   = getCachedRatings();
subscribeWatchlist(list => { watchlist = list; });
subscribeRatings(r      => { ratings   = r;    });

function onCardClick(item) {
  openModal(item, { watchlist, ratings });
}

window.addEventListener('toggleWatchlist', async ({ detail }) => {
  const { item, type } = detail;
  const entry = { id: item.id, type, title: getTitle(item), poster_path: item.poster_path };
  const nowIn = await toggleWatchlist(entry);
  showToast(nowIn ? 'Added to watchlist ✓' : 'Removed from watchlist', nowIn ? 'success' : 'default');
});

window.addEventListener('rateItem', ({ detail }) => {
  saveRating(detail.itemId, detail.rating);
});

// ── Fetch & render ────────────────────────────────────────────
async function loadCategory(cat) {
  // Validate category to prevent arbitrary proxy calls
  if (!validCategories.includes(cat)) return;

  const grid = document.getElementById('browse-grid');
  if (grid) {
    grid.innerHTML = Array(12).fill(0).map(() =>
      `<div class="card-skeleton"><div class="skeleton-poster"></div></div>`
    ).join('');
  }

  try {
    const fetchFn = isTV ? getTVByCategory : getMoviesByCategory;
    const data    = await fetchFn(cat);
    const items   = (data.results || []).map(i => ({ ...i, media_type: isTV ? 'tv' : 'movie' }));
    renderGrid('browse-grid', items, onCardClick);
  } catch {
    showToast('Failed to load. Check your setup.', 'error');
  }
}

document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    loadCategory(btn.dataset.category);
  });
});

loadCategory('popular');
