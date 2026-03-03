// js/browse.js — Movies & TV browse pages

import { showToast, openModal, renderGrid } from './ui.js';
import { getTitle, getType, TMDB_KEY } from './tmdb.js';
import {
  subscribeWatchlist, subscribeRatings,
  toggleWatchlist, saveRating,
  getCachedWatchlist, getCachedRatings
} from './db.js';

const BASE_URL = 'https://api.themoviedb.org/3';
const isTV     = window.location.pathname.includes('tv.html');

const categoryMap = isTV ? {
  popular:      '/tv/popular',
  top_rated:    '/tv/top_rated',
  on_the_air:   '/tv/on_the_air',
  airing_today: '/tv/airing_today',
} : {
  popular:      '/movie/popular',
  top_rated:    '/movie/top_rated',
  upcoming:     '/movie/upcoming',
  now_playing:  '/movie/now_playing',
};

// ── Live state ───────────────────────────────────────────────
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

// ── Fetch & render ───────────────────────────────────────────
async function loadCategory(cat) {
  const grid = document.getElementById('browse-grid');
  if (grid) {
    grid.innerHTML = Array(12).fill(0).map(() =>
      `<div class="card-skeleton"><div class="skeleton-poster"></div></div>`
    ).join('');
  }
  try {
    const endpoint = categoryMap[cat];
    const res  = await fetch(`${BASE_URL}${endpoint}?api_key=${TMDB_KEY}`);
    const data = await res.json();
    const items = (data.results || []).map(i => ({ ...i, media_type: isTV ? 'tv' : 'movie' }));
    renderGrid('browse-grid', items, onCardClick);
  } catch {
    showToast('Failed to load. Check your TMDB key.', 'error');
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
