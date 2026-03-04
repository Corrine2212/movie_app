// js/browse.js — Movies & TV browse pages with genre filtering

import { showToast, openModal, renderGrid } from './ui.js';
import { getTitle, getType } from './tmdb.js';
import {
  subscribeWatchlist, subscribeWatched, subscribeRatings,
  toggleWatchlist, toggleWatched, saveRating,
  getCachedWatchlist, getCachedWatched, getCachedRatings
} from './db.js';

const PROXY = '/.netlify/functions/tmdb';
const isTV  = document.title.toLowerCase().includes('tv');

// Category → TMDB endpoint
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

// TMDB genre IDs
const movieGenres = [
  { id: 28,    name: 'Action'      },
  { id: 35,    name: 'Comedy'      },
  { id: 18,    name: 'Drama'       },
  { id: 27,    name: 'Horror'      },
  { id: 878,   name: 'Sci-Fi'      },
  { id: 10749, name: 'Romance'     },
  { id: 53,    name: 'Thriller'    },
  { id: 16,    name: 'Animation'   },
  { id: 12,    name: 'Adventure'   },
  { id: 99,    name: 'Documentary' },
];
const tvGenres = [
  { id: 10759, name: 'Action'      },
  { id: 35,    name: 'Comedy'      },
  { id: 18,    name: 'Drama'       },
  { id: 10765, name: 'Sci-Fi'      },
  { id: 9648,  name: 'Mystery'     },
  { id: 16,    name: 'Animation'   },
  { id: 99,    name: 'Documentary' },
  { id: 10751, name: 'Family'      },
];
const genres = isTV ? tvGenres : movieGenres;

// ── State ─────────────────────────────────────────────────────
let watchlist       = getCachedWatchlist();
let watched         = getCachedWatched();
let ratings         = getCachedRatings();
let activeCategory  = 'popular';
let activeGenreId   = null;

subscribeWatchlist(list => { watchlist = list; });
subscribeWatched(list   => { watched   = list; });
subscribeRatings(r      => { ratings   = r;    });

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

// ── Genre filter bar ─────────────────────────────────────────
function buildGenreBar() {
  const bar = document.getElementById('genre-bar');
  if (!bar) return;
  bar.innerHTML = `<button class="filter-btn active" data-genre="">All</button>` +
    genres.map(g => `<button class="filter-btn" data-genre="${g.id}">${g.name}</button>`).join('');

  bar.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      bar.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeGenreId = btn.dataset.genre ? parseInt(btn.dataset.genre) : null;
      loadContent();
    });
  });
}

// ── Fetch & render ────────────────────────────────────────────
async function loadContent() {
  const grid = document.getElementById('browse-grid');
  if (grid) {
    grid.innerHTML = Array(12).fill(0).map(() =>
      `<div class="card-skeleton"><div class="skeleton-poster"></div></div>`
    ).join('');
  }

  try {
    let items = [];

    if (activeGenreId) {
      // Use discover endpoint to filter by genre
      const discoverEndpoint = isTV ? '/discover/tv' : '/discover/movie';
      const res  = await fetch(`${PROXY}?endpoint=${discoverEndpoint}&with_genres=${activeGenreId}&sort_by=popularity.desc`);
      const data = await res.json();
      items = data.results || [];
    } else {
      const endpoint = categoryMap[activeCategory];
      const res  = await fetch(`${PROXY}?endpoint=${endpoint}`);
      const data = await res.json();
      items = data.results || [];
    }

    items = items.map(i => ({ ...i, media_type: isTV ? 'tv' : 'movie' }));
    renderGrid('browse-grid', items, onCardClick);

  } catch {
    showToast('Failed to load. Check your setup.', 'error');
  }
}

// ── Category filter buttons ───────────────────────────────────
document.querySelectorAll('.category-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    activeCategory = btn.dataset.category;
    // Clear genre filter when switching category
    activeGenreId = null;
    document.querySelectorAll('#genre-bar .filter-btn').forEach(b => b.classList.remove('active'));
    document.querySelector('#genre-bar .filter-btn')?.classList.add('active');
    loadContent();
  });
});

buildGenreBar();
loadContent();
