// js/tmdb.js
const PROXY = '/.netlify/functions/tmdb';

const IMG_BASE = 'https://image.tmdb.org/t/p/';
const POSTER_SM = IMG_BASE + 'w342';
const BACKDROP_W = IMG_BASE + 'w1280';

async function tmdbFetch(endpoint, params = {}) {
    const url = new URL(PROXY, window.location.origin);
    url.searchParams.set('endpoint', endpoint);
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
    const res = await fetch(url.toString());
    if (!res.ok) throw new Error(`Proxy error: ${res.status}`);
    return res.json();
}

export const getTrending = () => tmdbFetch('/trending/all/week');
export const getPopularMovies = () => tmdbFetch('/movie/popular');
export const getTopRatedTV = () => tmdbFetch('/tv/top_rated');
export const getPopularTV = () => tmdbFetch('/tv/popular');
export const getTopRatedMovies = () => tmdbFetch('/movie/top_rated');
export const searchMulti = (q) => tmdbFetch('/search/multi', { query: q, include_adult: false });
export const getMoviesByCategory = (cat) => tmdbFetch(`/movie/${cat}`);
export const getTVByCategory = (cat) => tmdbFetch(`/tv/${cat}`);

export function posterUrl(path) { return path ? `${POSTER_SM}${path}` : 'https://via.placeholder.com/342x513/111111/888888?text=No+Image'; }
export function backdropUrl(path) { return path ? `${BACKDROP_W}${path}` : ''; }
export function getTitle(item) { return item.title || item.name || 'Unknown'; }
export function getYear(item) { return (item.release_date || item.first_air_date || '').slice(0, 4) || '—'; }
export function getType(item) { return item.media_type || (item.title ? 'movie' : 'tv'); }
export function getRating(item) { return item.vote_average ? item.vote_average.toFixed(1) : 'N/A'; }