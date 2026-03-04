// js/ui.js — Cards, modal (with cast + trailer + similar), toast, skeletons

import { posterUrl, backdropUrl, getTitle, getYear, getType, getRating } from './tmdb.js';

// ── TOAST ────────────────────────────────────────────────────
let toastTimer = null;
export function showToast(msg, type = 'default') {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.className = `toast ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add('hidden'), 2800);
}

// ── SKELETONS ────────────────────────────────────────────────
export function renderSkeletons(containerId, count = 8) {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = Array(count).fill(0).map(() =>
    `<div class="card-skeleton"><div class="skeleton-poster"></div></div>`
  ).join('');
}

// ── CARD ─────────────────────────────────────────────────────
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

export function renderRow(containerId, items, onCardClick) {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = '';
  (items || []).forEach(item => {
    if (!item.poster_path) return;
    el.appendChild(createCard(item, onCardClick));
  });
}

export function renderGrid(containerId, items, onCardClick) {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = '';
  if (!items || items.length === 0) return;
  items.forEach(item => el.appendChild(createCard(item, onCardClick)));
}

// ── MODAL ────────────────────────────────────────────────────
let modalItem     = null;
let modalCallback = null; // called when user clicks a similar title

export function openModal(item, { watchlist = [], watched = [], ratings = {}, onSimilarClick } = {}) {
  modalItem     = item;
  modalCallback = onSimilarClick;

  const overlay  = document.getElementById('modal-overlay');
  if (!overlay) return;

  const type   = getType(item);
  const itemId = `${type}_${item.id}`;

  // Basic fields
  const backdrop = document.getElementById('modal-backdrop');
  const poster   = document.getElementById('modal-poster');
  const badge    = document.getElementById('modal-type-badge');
  const titleEl  = document.getElementById('modal-title');
  const meta     = document.getElementById('modal-meta');
  const overview = document.getElementById('modal-overview');
  const ratingEl = document.getElementById('modal-rating');
  const starEl   = document.getElementById('star-rating');
  const wlBtn    = document.getElementById('modal-watchlist-btn');
  const wdBtn    = document.getElementById('modal-watched-btn');
  const castEl   = document.getElementById('modal-cast');
  const similarEl= document.getElementById('modal-similar');
  const trailerEl= document.getElementById('modal-trailer-btn');

  if (backdrop) backdrop.style.backgroundImage = `url('${backdropUrl(item.backdrop_path)}')`;
  if (poster)   { poster.src = posterUrl(item.poster_path); poster.alt = getTitle(item); }
  if (badge)    badge.textContent   = type === 'movie' ? 'MOVIE' : 'TV SHOW';
  if (titleEl)  titleEl.textContent = getTitle(item);
  if (overview) overview.textContent = item.overview || 'No overview available.';

  // Meta
  if (meta) {
    const genres  = (item.genres || []).map(g => g.name).join(', ') || '';
    const runtime = item.runtime ? `${item.runtime} min`
                  : item.episode_run_time?.[0] ? `${item.episode_run_time[0]} min/ep` : '';
    meta.innerHTML = [
      getYear(item) ? `<span>📅 ${getYear(item)}</span>` : '',
      runtime       ? `<span>⏱ ${runtime}</span>` : '',
      genres        ? `<span>🎬 ${genres}</span>` : '',
    ].filter(Boolean).join('');
  }

  // TMDB score
  if (ratingEl) {
    ratingEl.innerHTML = `
      <span class="tmdb-score">★ ${getRating(item)}</span>
      <span class="tmdb-label">TMDB · ${(item.vote_count || 0).toLocaleString()} votes</span>`;
  }

  // Star rating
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
    wlBtn.textContent = inList ? '✓ Watchlist' : '+ Watchlist';
    wlBtn.className   = `btn-watchlist${inList ? ' in-list' : ''}`;
    wlBtn.onclick = () => {
      window.dispatchEvent(new CustomEvent('toggleWatchlist', { detail: { item, type } }));
      const nowIn = !wlBtn.classList.contains('in-list');
      wlBtn.textContent = nowIn ? '✓ Watchlist' : '+ Watchlist';
      wlBtn.className   = `btn-watchlist${nowIn ? ' in-list' : ''}`;
    };
  }

  // Watched button
  if (wdBtn) {
    const inWatched = watched.some(w => w.id === item.id && w.type === type);
    wdBtn.textContent = inWatched ? '✓ Watched' : '👁 Mark Watched';
    wdBtn.className   = `btn-watched${inWatched ? ' in-list' : ''}`;
    wdBtn.onclick = () => {
      window.dispatchEvent(new CustomEvent('toggleWatched', { detail: { item, type } }));
      const nowIn = !wdBtn.classList.contains('in-list');
      wdBtn.textContent = nowIn ? '✓ Watched' : '👁 Mark Watched';
      wdBtn.className   = `btn-watched${nowIn ? ' in-list' : ''}`;
    };
  }

  // Clear cast / similar / trailer while loading
  if (castEl)    castEl.innerHTML    = '<p class="loading-text">Loading cast…</p>';
  if (similarEl) similarEl.innerHTML = '<p class="loading-text">Loading similar…</p>';
  if (trailerEl) { trailerEl.style.display = 'none'; trailerEl.href = '#'; }

  overlay.classList.remove('hidden');
  document.body.style.overflow = 'hidden';

  // Fetch full details (cast + trailer + similar) async
  loadModalDetails(item, type, castEl, similarEl, trailerEl);
}

async function loadModalDetails(item, type, castEl, similarEl, trailerEl) {
  try {
    const PROXY   = '/.netlify/functions/tmdb';
    const detailsRes = await fetch(`${PROXY}?endpoint=/${type}/${item.id}&append_to_response=credits,videos,similar`);
    const details    = await detailsRes.json();

    // ── CAST ──────────────────────────────────────────────────
    if (castEl) {
      const cast = (details.credits?.cast || []).slice(0, 12);
      if (cast.length === 0) {
        castEl.innerHTML = '<p class="loading-text">No cast info available.</p>';
      } else {
        castEl.innerHTML = `
          <h3 class="modal-section-title">Cast</h3>
          <div class="cast-row">
            ${cast.map(actor => `
              <div class="cast-card">
                <img class="cast-photo" 
                     src="${actor.profile_path ? `https://image.tmdb.org/t/p/w185${actor.profile_path}` : 'https://via.placeholder.com/185x278/222/888?text=?'}"
                     alt="${actor.name}" loading="lazy"
                     onerror="this.src='https://via.placeholder.com/185x278/222/888?text=?'"/>
                <div class="cast-name">${actor.name}</div>
                <div class="cast-character">${actor.character || ''}</div>
              </div>`).join('')}
          </div>`;
      }
    }

    // ── TRAILER ───────────────────────────────────────────────
    if (trailerEl) {
      const videos  = details.videos?.results || [];
      const trailer = videos.find(v => v.site === 'YouTube' && v.type === 'Trailer')
                   || videos.find(v => v.site === 'YouTube');
      if (trailer) {
        trailerEl.href         = `https://www.youtube.com/watch?v=${trailer.key}`;
        trailerEl.style.display = 'inline-flex';
      }
    }

    // ── SIMILAR ───────────────────────────────────────────────
    if (similarEl) {
      const similar = (details.similar?.results || []).filter(r => r.poster_path).slice(0, 10);
      if (similar.length === 0) {
        similarEl.innerHTML = '';
      } else {
        similarEl.innerHTML = `<h3 class="modal-section-title">More Like This</h3>
          <div class="similar-row" id="similar-cards"></div>`;
        const row = similarEl.querySelector('#similar-cards');
        similar.forEach(s => {
          const sItem = { ...s, media_type: type };
          const card  = createCard(sItem, (clicked) => {
            closeModal();
            setTimeout(() => {
              if (modalCallback) modalCallback(clicked);
              else window.dispatchEvent(new CustomEvent('openModal', { detail: clicked }));
            }, 200);
          });
          row.appendChild(card);
        });
      }
    }
  } catch (err) {
    console.warn('Failed to load modal details:', err);
    if (castEl)    castEl.innerHTML    = '';
    if (similarEl) similarEl.innerHTML = '';
  }
}

export function closeModal() {
  document.getElementById('modal-overlay')?.classList.add('hidden');
  document.body.style.overflow = '';
  modalItem = null;
}

// Close on background click / X button / swipe down
document.getElementById('modal-close')?.addEventListener('click', closeModal);
document.getElementById('modal-overlay')?.addEventListener('click', e => {
  if (e.target === document.getElementById('modal-overlay')) closeModal();
});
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
