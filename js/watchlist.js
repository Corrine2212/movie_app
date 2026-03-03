// js/watchlist.js — Watchlist page with real-time Firestore sync

import { showToast, openModal, renderGrid } from './ui.js';
import { getTitle } from './tmdb.js';
import {
  subscribeWatchlist, subscribeRatings,
  toggleWatchlist, saveRating,
  getCachedWatchlist, getCachedRatings
} from './db.js';

let watchlist = getCachedWatchlist();
let ratings   = getCachedRatings();

function onCardClick(item) {
  openModal(item, { watchlist, ratings });
}

window.addEventListener('toggleWatchlist', async ({ detail }) => {
  const { item, type } = detail;
  const entry = { id: item.id, type, title: getTitle(item), poster_path: item.poster_path };
  const nowIn = await toggleWatchlist(entry);
  showToast(nowIn ? 'Added to watchlist ✓' : 'Removed from watchlist', nowIn ? 'success' : 'default');
  // renderWatchlist will be called automatically by the subscription below
});

window.addEventListener('rateItem', ({ detail }) => {
  saveRating(detail.itemId, detail.rating);
});

// ── Subscribe — re-renders whenever Firestore changes ────────
subscribeWatchlist(list => {
  watchlist = list;
  renderWatchlist();
});
subscribeRatings(r => {
  ratings = r;
});

// ── Render ───────────────────────────────────────────────────
function renderWatchlist() {
  const subtitle  = document.getElementById('watchlist-subtitle');
  const container = document.getElementById('watchlist-container');
  if (!container) return;

  if (watchlist.length === 0) {
    if (subtitle) subtitle.textContent = '';
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🎬</div>
        <h3>Your Watchlist is Empty</h3>
        <p>Browse movies &amp; TV shows and tap + Watchlist to save them here.</p>
      </div>`;
    return;
  }

  if (subtitle) subtitle.textContent = `${watchlist.length} title${watchlist.length !== 1 ? 's' : ''} saved`;

  container.innerHTML = `<div class="watchlist-grid" id="watchlist-grid"></div>`;

  const items = watchlist.map(w => ({
    id: w.id, title: w.title, poster_path: w.poster_path,
    media_type: w.type, vote_average: 0
  }));
  renderGrid('watchlist-grid', items, onCardClick);
}
