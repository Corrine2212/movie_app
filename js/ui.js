// js/ui.js — Reusable UI: cards, modal, toast, skeletons

import { posterUrl, backdropUrl, getTitle, getYear, getType, getRating } from './tmdb.js';

// ============================
// TOAST
// ============================
let toastTimer = null;
export function showToast(msg, type = 'default') {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.className = `toast ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add('hidden'), 2800);
}

// ============================
// SKELETON LOADERS
// ============================
export function renderSkeletons(containerId, count = 8) {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = Array(count).fill(0).map(() =>
    `<div class="card-skeleton"><div class="skeleton-poster"></div></div>`
  ).join('');
}

// ============================
// CARD
// ============================
export function createCard(item, onClick) {
  const card   = document.createElement('div');
  card.className = 'card';
  const title  = getTitle(item);
  const year   = getYear(item);
  const rating = getRating(item);
  const poster = posterUrl(item.poster_path);
  const type   = getType(item);

  card.innerHTML = `
    <img class="card-poster" src="${poster}" alt="${title}" loading="lazy"
         onerror="this.src='https://via.placeholder.com/342x513/111/888?text=No+Image'"/>
    <div class="card-overlay">
      <div class="card-overlay-rating">★ ${rating}</div>
      <div class="card-overlay-btn">Details</div>
    </div>
    <div class="card-info">
      <div class="card-title" title="${title}">${title}</div>
      <div class="card-year">${year} · ${type === 'movie' ? 'Movie' : 'TV'}</div>
    </div>`;

  card.addEventListener('click', () => onClick(item));
  return card;
}

// ============================
// RENDER ROW
// ============================
export function renderRow(containerId, items, onCardClick) {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = '';
  (items || []).forEach(item => {
    if (!item.poster_path) return;
    el.appendChild(createCard(item, onCardClick));
  });
}

// ============================
// RENDER GRID
// ============================
export function renderGrid(containerId, items, onCardClick) {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = '';
  if (!items || items.length === 0) return;
  items.forEach(item => {
    const card = createCard(item, onCardClick);
    el.appendChild(card);
  });
}

// ============================
// MODAL
// ============================
let modalItem = null;

export function openModal(item, { watchlist = [], ratings = {} } = {}) {
  modalItem = item;
  const overlay  = document.getElementById('modal-overlay');
  const backdrop = document.getElementById('modal-backdrop');
  const poster   = document.getElementById('modal-poster');
  const badge    = document.getElementById('modal-type-badge');
  const title    = document.getElementById('modal-title');
  const meta     = document.getElementById('modal-meta');
  const overview = document.getElementById('modal-overview');
  const rating   = document.getElementById('modal-rating');
  const starEl   = document.getElementById('star-rating');
  const wlBtn    = document.getElementById('modal-watchlist-btn');

  if (!overlay) return;

  const type   = getType(item);
  const itemId = `${type}_${item.id}`;

  if (backdrop) backdrop.style.backgroundImage = `url('${backdropUrl(item.backdrop_path)}')`;
  if (poster)   { poster.src = posterUrl(item.poster_path); poster.alt = getTitle(item); }
  if (badge)    badge.textContent  = type === 'movie' ? 'MOVIE' : 'TV SHOW';
  if (title)    title.textContent  = getTitle(item);
  if (overview) overview.textContent = item.overview || 'No overview available.';

  if (meta) {
    const genres  = (item.genres || []).map(g => g.name).join(', ') || '';
    const runtime = item.runtime ? `${item.runtime} min`
                  : item.episode_run_time?.[0] ? `${item.episode_run_time[0]} min/ep` : '';
    meta.innerHTML = [
      getYear(item) ? `<span>📅 ${getYear(item)}</span>` : '',
      runtime       ? `<span>⏱ ${runtime}</span>` : '',
      genres        ? `<span>🎬 ${genres}</span>` : '',
    ].join('');
  }

  if (rating) {
    rating.innerHTML = `
      <span class="tmdb-score">★ ${getRating(item)}</span>
      <span class="tmdb-label">TMDB · ${(item.vote_count || 0).toLocaleString()} votes</span>`;
  }

  // Stars
  if (starEl) {
    const userRating = ratings[itemId] || 0;
    starEl.innerHTML = '';
    for (let i = 1; i <= 5; i++) {
      const s = document.createElement('span');
      s.className = `star${i <= userRating ? ' active' : ''}`;
      s.textContent = '★';
      s.dataset.value = i;
      s.addEventListener('mouseenter', () => highlightStars(starEl, i));
      s.addEventListener('mouseleave', () => highlightStars(starEl, userRating));
      s.addEventListener('click', () => {
        window.dispatchEvent(new CustomEvent('rateItem', { detail: { itemId, rating: i } }));
        highlightStars(starEl, i);
        showToast(`Rated ${i}/5 ★`, 'success');
      });
      starEl.appendChild(s);
    }
  }

  // Watchlist button
  if (wlBtn) {
    const inList = watchlist.some(w => w.id === item.id && w.type === type);
    wlBtn.textContent = inList ? '✓ In Watchlist' : '+ Watchlist';
    wlBtn.className   = `btn-watchlist${inList ? ' in-list' : ''}`;
    wlBtn.onclick = () => {
      window.dispatchEvent(new CustomEvent('toggleWatchlist', { detail: { item, type } }));
      // Toggle button state immediately (actual save happens in main.js)
      const nowIn = !wlBtn.classList.contains('in-list');
      wlBtn.textContent = nowIn ? '✓ In Watchlist' : '+ Watchlist';
      wlBtn.className   = `btn-watchlist${nowIn ? ' in-list' : ''}`;
    };
  }

  overlay.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

export function closeModal() {
  document.getElementById('modal-overlay')?.classList.add('hidden');
  document.body.style.overflow = '';
  modalItem = null;
}

// Wire close button and overlay click
document.getElementById('modal-close')?.addEventListener('click', closeModal);
document.getElementById('modal-overlay')?.addEventListener('click', e => {
  if (e.target === document.getElementById('modal-overlay')) closeModal();
});
// Swipe down to close modal on mobile
let modalTouchY = 0;
document.getElementById('modal')?.addEventListener('touchstart', e => {
  modalTouchY = e.touches[0].clientY;
}, { passive: true });
document.getElementById('modal')?.addEventListener('touchend', e => {
  if (e.changedTouches[0].clientY - modalTouchY > 80) closeModal();
});

function highlightStars(container, value) {
  container.querySelectorAll('.star').forEach(s =>
    s.classList.toggle('active', parseInt(s.dataset.value) <= value));
}

export { modalItem as currentModalItem };
