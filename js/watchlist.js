// js/watchlist.js — Watchlist page

import { showToast, openModal, renderGrid } from './ui.js';
import { getTitle } from './tmdb.js';
import {
  subscribeWatchlist, subscribeWatched, subscribeRatings,
  toggleWatchlist, toggleWatched, saveRating,
  getCachedWatchlist, getCachedWatched, getCachedRatings
} from './db.js';

let watchlist = getCachedWatchlist();
let watched   = getCachedWatched();
let ratings   = getCachedRatings();

function onCardClick(item) {
  openModal(item, { watchlist, watched, ratings, onSimilarClick: onCardClick });
}

window.addEventListener('openModal',       ({ detail }) => onCardClick(detail));
window.addEventListener('toggleWatchlist', async ({ detail }) => {
  const { item, type } = detail;
  const entry = { id: item.id, type, title: getTitle(item), poster_path: item.poster_path };
  const nowIn = await toggleWatchlist(entry);
  showToast(nowIn ? 'Added to watchlist ✓' : 'Removed from watchlist', nowIn ? 'success' : 'default');
});
window.addEventListener('toggleWatched', async ({ detail }) => {
  const { item, type } = detail;
  const entry = { id: item.id, type, title: getTitle(item), poster_path: item.poster_path };
  const nowIn = await toggleWatched(entry);
  showToast(nowIn ? 'Marked as watched ✓' : 'Removed from watched', nowIn ? 'success' : 'default');
});
window.addEventListener('rateItem', ({ detail }) => {
  saveRating(detail.itemId, detail.rating);
});

// Re-render whenever Firestore changes
subscribeWatchlist(list => { watchlist = list; renderList(); });
subscribeWatched(list   => { watched   = list; });
subscribeRatings(r      => { ratings   = r;    });

// ── Tab state ─────────────────────────────────────────────────
let activeTab = 'watchlist'; // or 'watched'

document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    activeTab = btn.dataset.tab;
    renderList();
  });
});

function renderList() {
  const subtitle  = document.getElementById('watchlist-subtitle');
  const container = document.getElementById('watchlist-container');
  if (!container) return;

  const list = activeTab === 'watchlist' ? watchlist : watched;
  const emptyMsg = activeTab === 'watchlist'
    ? 'Browse movies & TV shows and tap + Watchlist to save them here.'
    : 'Open any movie or TV show and tap 👁 Mark Watched.';
  const emptyTitle = activeTab === 'watchlist' ? 'Your Watchlist is Empty' : 'Nothing Watched Yet';

  if (subtitle) subtitle.textContent = list.length
    ? `${list.length} title${list.length !== 1 ? 's' : ''}`
    : '';

  if (list.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">${activeTab === 'watchlist' ? '🎬' : '👁'}</div>
        <h3>${emptyTitle}</h3>
        <p>${emptyMsg}</p>
      </div>`;
    return;
  }

  container.innerHTML = `<div class="watchlist-grid" id="watchlist-grid"></div>`;
  const items = list.map(w => ({
    id: w.id, title: w.title, poster_path: w.poster_path,
    media_type: w.type, vote_average: 0
  }));
  renderGrid('watchlist-grid', items, onCardClick);
}

renderList();
