// js/mobile-search.js — Mobile search overlay + desktop search bar (all pages)

import { searchMulti, posterUrl, getTitle, getYear, getRating } from './tmdb.js';
import { openModal } from './ui.js';
import { getCachedWatchlist, getCachedWatched, getCachedRatings, subscribeWatchlist, subscribeWatched, subscribeRatings } from './db.js';

let watchlist = getCachedWatchlist();
let watched   = getCachedWatched();
let ratings   = getCachedRatings();
subscribeWatchlist(list => { watchlist = list; });
subscribeWatched(list   => { watched   = list; });
subscribeRatings(r      => { ratings   = r;    });

function onItemClick(item) {
  openModal(item, { watchlist, watched, ratings });
}

const isPagesDirPage = window.location.pathname.includes('/pages/');
const searchBase     = isPagesDirPage ? 'search.html' : 'pages/search.html';

// ── Desktop search ───────────────────────────────────────────
const navSearch      = document.getElementById('nav-search');
const searchDropdown = document.getElementById('search-dropdown');
let desktopTimer     = null;

navSearch?.addEventListener('input', () => {
  clearTimeout(desktopTimer);
  const q = navSearch.value.trim();
  if (!searchDropdown) return;
  if (q.length < 2) { searchDropdown.classList.add('hidden'); return; }
  desktopTimer = setTimeout(() => doLiveSearch(q, searchDropdown, (item) => {
    searchDropdown.classList.add('hidden');
    navSearch.value = '';
    onItemClick(item);
  }), 350);
});
navSearch?.addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    const q = navSearch.value.trim();
    if (q) window.location.href = `${searchBase}?q=${encodeURIComponent(q)}`;
  }
});
document.addEventListener('click', e => {
  if (!e.target.closest('.search-bar')) searchDropdown?.classList.add('hidden');
});

// ── Mobile search overlay ────────────────────────────────────
const mobileOpen    = document.getElementById('mobile-search-open');
const mobileClose   = document.getElementById('mobile-search-close');
const mobileOverlay = document.getElementById('mobile-search-overlay');
const mobileInput   = document.getElementById('mobile-search-input');
const mobileResults = document.getElementById('mobile-search-results');
let mobileTimer     = null;

mobileOpen?.addEventListener('click', () => {
  mobileOverlay?.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  setTimeout(() => mobileInput?.focus(), 80);
});

function closeMobileSearch() {
  mobileOverlay?.classList.add('hidden');
  document.body.style.overflow = '';
  if (mobileInput)   mobileInput.value = '';
  if (mobileResults) mobileResults.innerHTML = '';
}

mobileClose?.addEventListener('click', closeMobileSearch);

mobileInput?.addEventListener('input', () => {
  clearTimeout(mobileTimer);
  const q = mobileInput.value.trim();
  if (!mobileResults) return;
  if (q.length < 2) { mobileResults.innerHTML = ''; return; }
  mobileTimer = setTimeout(() => doLiveSearch(q, mobileResults, (item) => {
    closeMobileSearch();
    onItemClick(item);
  }), 350);
});
mobileInput?.addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    const q = mobileInput.value.trim();
    if (q) window.location.href = `${searchBase}?q=${encodeURIComponent(q)}`;
  }
});

// ── Shared live search renderer ──────────────────────────────
async function doLiveSearch(query, container, onClickItem) {
  try {
    const data  = await searchMulti(query);
    const items = data.results
      .filter(r => r.poster_path && (r.media_type === 'movie' || r.media_type === 'tv'))
      .slice(0, 6);

    if (!container) return;
    if (items.length === 0) {
      container.innerHTML = '<p style="padding:1rem;color:var(--muted);font-size:0.85rem">No results found.</p>';
      if (container.classList.contains('search-dropdown')) container.classList.remove('hidden');
      return;
    }

    container.innerHTML = items.map((item, i) => `
      <div class="search-item" data-i="${i}">
        <img src="${posterUrl(item.poster_path)}" alt="${getTitle(item)}"
             onerror="this.src='https://via.placeholder.com/36x54/111/888?text=?'"/>
        <div class="search-item-info">
          <div class="search-item-title">${getTitle(item)}</div>
          <div class="search-item-meta">${getYear(item)} · ${item.media_type === 'movie' ? 'Movie' : 'TV'} · ★ ${getRating(item)}</div>
        </div>
      </div>`).join('');

    container.querySelectorAll('.search-item').forEach(el =>
      el.addEventListener('click', () => onClickItem(items[parseInt(el.dataset.i)]))
    );

    if (container.classList.contains('search-dropdown')) container.classList.remove('hidden');
  } catch {
    // silently fail
  }
}
