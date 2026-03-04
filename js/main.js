// js/main.js — Home page

import { getTrending, getPopularMovies, getTopRatedTV,
         backdropUrl, getTitle, getYear, getType, getRating } from './tmdb.js';
import { showToast, renderSkeletons, renderRow, openModal, closeModal } from './ui.js';
import {
  subscribeWatchlist, subscribeWatched, subscribeRatings,
  toggleWatchlist, toggleWatched, saveRating,
  getCachedWatchlist, getCachedWatched, getCachedRatings
} from './db.js';

// ── Live state ────────────────────────────────────────────────
let watchlist = getCachedWatchlist();
let watched   = getCachedWatched();
let ratings   = getCachedRatings();

subscribeWatchlist(list => { watchlist = list; });
subscribeWatched(list   => { watched   = list; });
subscribeRatings(r      => { ratings   = r;    });

// ── Card / modal helpers ──────────────────────────────────────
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

// ── HERO CAROUSEL ────────────────────────────────────────────
let heroItems = [];
let heroIndex = 0;
let heroTimer = null;

const genreMap = {
  28:'Action',12:'Adventure',16:'Animation',35:'Comedy',80:'Crime',
  99:'Documentary',18:'Drama',10751:'Family',14:'Fantasy',27:'Horror',
  9648:'Mystery',10749:'Romance',878:'Sci-Fi',53:'Thriller',10752:'War',
  37:'Western',10759:'Action & Adventure',10765:'Sci-Fi & Fantasy'
};

function buildDots(count) {
  const el = document.getElementById('hero-dots');
  if (!el) return;
  el.innerHTML = '';
  for (let i = 0; i < count; i++) {
    const d = document.createElement('div');
    d.className = `hero-dot${i === 0 ? ' active' : ''}`;
    d.addEventListener('click', () => { goToHero(i); startHeroTimer(); });
    el.appendChild(d);
  }
}

function goToHero(i) {
  heroIndex = i;
  updateHero(heroItems[i]);
  document.querySelectorAll('.hero-dot').forEach((d, j) =>
    d.classList.toggle('active', j === i));
}

function updateHero(item) {
  if (!item) return;
  const bg     = document.getElementById('hero-bg');
  const title  = document.getElementById('hero-title');
  const ov     = document.getElementById('hero-overview');
  const meta   = document.getElementById('hero-meta');
  const badge  = document.getElementById('hero-badge');
  const detBtn = document.getElementById('hero-details-btn');
  const wlBtn  = document.getElementById('hero-watchlist-btn');

  if (bg)    bg.style.backgroundImage = `url('${backdropUrl(item.backdrop_path)}')`;
  if (title) title.textContent = getTitle(item);
  if (ov)    ov.textContent    = item.overview || '';
  if (badge) badge.textContent = item.media_type === 'tv' ? 'TRENDING TV' : 'TRENDING';
  if (meta) {
    meta.innerHTML = `
      <span class="rating">★ ${getRating(item)}</span>
      <span class="year">${getYear(item)}</span>
      ${(item.genre_ids || []).slice(0, 2)
        .map(id => genreMap[id] ? `<span class="genre">${genreMap[id]}</span>` : '').join('')}`;
  }
  if (detBtn) detBtn.onclick = () => onCardClick(item);
  if (wlBtn)  wlBtn.onclick  = () =>
    window.dispatchEvent(new CustomEvent('toggleWatchlist', { detail: { item, type: getType(item) } }));
}

function startHeroTimer() {
  clearInterval(heroTimer);
  heroTimer = setInterval(() => goToHero((heroIndex + 1) % heroItems.length), 7000);
}

// Touch swipe on hero
let touchStartX = 0;
document.getElementById('hero')?.addEventListener('touchstart', e => {
  touchStartX = e.touches[0].clientX;
}, { passive: true });
document.getElementById('hero')?.addEventListener('touchend', e => {
  const dx = e.changedTouches[0].clientX - touchStartX;
  if (Math.abs(dx) > 50) {
    goToHero(dx < 0
      ? (heroIndex + 1) % heroItems.length
      : (heroIndex - 1 + heroItems.length) % heroItems.length);
    startHeroTimer();
  }
});

// ── RANDOM PICK ───────────────────────────────────────────────
document.getElementById('random-pick-btn')?.addEventListener('click', () => {
  if (heroItems.length === 0) return;
  const pick = heroItems[Math.floor(Math.random() * heroItems.length)];
  onCardClick(pick);
});

// ── INIT ─────────────────────────────────────────────────────
async function init() {
  renderSkeletons('trending-row');
  renderSkeletons('movies-row');
  renderSkeletons('tv-row');

  try {
    const [trending, movies, tv] = await Promise.all([
      getTrending(), getPopularMovies(), getTopRatedTV()
    ]);

    heroItems = trending.results.filter(r => r.backdrop_path).slice(0, 8);
    buildDots(heroItems.length);
    updateHero(heroItems[0]);
    startHeroTimer();

    renderRow('trending-row', trending.results.slice(0, 20), onCardClick);
    renderRow('movies-row',   movies.results.slice(0, 20),   onCardClick);
    renderRow('tv-row',       tv.results.slice(0, 20),       onCardClick);

  } catch (err) {
    console.error(err);
    showToast('Failed to load — check your TMDB key', 'error');
  }
}

init();
