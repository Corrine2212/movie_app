// js/db.js — Data layer: Firestore + localStorage fallback
// Stores: watchlist, watched list, ratings

import { db } from './firebase-config.js';
import {
  doc, getDoc, setDoc, onSnapshot
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// ── Anonymous device ID ──────────────────────────────────────
function getDeviceId() {
  let id = localStorage.getItem('cm_device_id');
  if (!id) {
    const arr = new Uint8Array(15);
    crypto.getRandomValues(arr);
    id = Array.from(arr, b => b.toString(36)).join('').slice(0, 20);
    localStorage.setItem('cm_device_id', id);
  }
  return id;
}

export const DEVICE_ID = getDeviceId();
function userRef() { return doc(db, 'users', DEVICE_ID); }

// Bootstrap doc on first visit
async function ensureDoc() {
  try {
    const snap = await getDoc(userRef());
    if (!snap.exists()) {
      await setDoc(userRef(), { watchlist: [], watched: [], ratings: {} });
    }
  } catch (e) {
    console.warn('Firestore unavailable, using localStorage.', e);
  }
}
ensureDoc();

// ── Generic Firestore helpers ────────────────────────────────
async function readField(field, fallback) {
  try {
    const snap = await getDoc(userRef());
    return snap.exists() ? (snap.data()[field] ?? fallback) : fallback;
  } catch {
    return fallback;
  }
}

async function writeField(field, value, localKey) {
  localStorage.setItem(localKey, JSON.stringify(value));
  try {
    await setDoc(userRef(), { [field]: value }, { merge: true });
  } catch (e) {
    console.warn(`Firestore write failed for ${field}, saved locally.`, e);
  }
}

function subscribe(field, localKey, fallback, callback) {
  return onSnapshot(userRef(), snap => {
    callback(snap.exists() ? (snap.data()[field] ?? fallback) : fallback);
  }, () => {
    try { callback(JSON.parse(localStorage.getItem(localKey) || JSON.stringify(fallback))); }
    catch { callback(fallback); }
  });
}

// ── WATCHLIST ────────────────────────────────────────────────
export function subscribeWatchlist(cb) {
  return subscribe('watchlist', 'cm_watchlist_cache', [], cb);
}

export async function toggleWatchlist(item) {
  const list   = await readField('watchlist', getLocalWatchlist());
  const inList = list.some(w => w.id === item.id && w.type === item.type);
  const updated = inList
    ? list.filter(w => !(w.id === item.id && w.type === item.type))
    : [...list, item];
  await writeField('watchlist', updated, 'cm_watchlist_cache');
  return !inList;
}

export function getCachedWatchlist() { return getLocalWatchlist(); }
function getLocalWatchlist() {
  try { return JSON.parse(localStorage.getItem('cm_watchlist_cache') || '[]'); } catch { return []; }
}

// ── WATCHED LIST ─────────────────────────────────────────────
export function subscribeWatched(cb) {
  return subscribe('watched', 'cm_watched_cache', [], cb);
}

export async function toggleWatched(item) {
  const list   = await readField('watched', getLocalWatched());
  const inList = list.some(w => w.id === item.id && w.type === item.type);
  const updated = inList
    ? list.filter(w => !(w.id === item.id && w.type === item.type))
    : [...list, { id: item.id, type: item.type, title: item.title, poster_path: item.poster_path, watchedAt: Date.now() }];
  await writeField('watched', updated, 'cm_watched_cache');
  return !inList;
}

export function getCachedWatched() { return getLocalWatched(); }
function getLocalWatched() {
  try { return JSON.parse(localStorage.getItem('cm_watched_cache') || '[]'); } catch { return []; }
}

// ── RATINGS ──────────────────────────────────────────────────
export function subscribeRatings(cb) {
  return subscribe('ratings', 'cm_ratings_cache', {}, cb);
}

export async function saveRating(itemId, stars) {
  const ratings = await readField('ratings', getLocalRatings());
  ratings[itemId] = stars;
  await writeField('ratings', ratings, 'cm_ratings_cache');
}

export function getCachedRatings() { return getLocalRatings(); }
function getLocalRatings() {
  try { return JSON.parse(localStorage.getItem('cm_ratings_cache') || '{}'); } catch { return {}; }
}
