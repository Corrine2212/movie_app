// js/db.js
// ─────────────────────────────────────────────────────────────
// Data layer for CineMate.
// No login required — each device gets a stable anonymous ID
// stored in localStorage. All watchlist + ratings live in
// Firestore under /users/{deviceId}.
//
// Every page imports from HERE, not directly from Firebase.
// If you ever want to add real auth later, you only change this file.
// ─────────────────────────────────────────────────────────────

import { db } from './firebase-config.js';
import {
  doc, getDoc, setDoc, onSnapshot, updateDoc
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// ── 1. Stable anonymous device ID ───────────────────────────
function getDeviceId() {
  let id = localStorage.getItem('cm_device_id');
  if (!id) {
    // Generate a random 20-char ID (crypto is available in all modern browsers)
    const arr = new Uint8Array(15);
    crypto.getRandomValues(arr);
    id = Array.from(arr, b => b.toString(36)).join('').slice(0, 20);
    localStorage.setItem('cm_device_id', id);
  }
  return id;
}

export const DEVICE_ID = getDeviceId();

// Reference to this device's Firestore document
function userRef() {
  return doc(db, 'users', DEVICE_ID);
}

// ── 2. Bootstrap: create doc if first visit ─────────────────
async function ensureDoc() {
  try {
    const snap = await getDoc(userRef());
    if (!snap.exists()) {
      await setDoc(userRef(), { watchlist: [], ratings: {} });
    }
  } catch (e) {
    console.warn('CineMate: Firestore unavailable, falling back to localStorage.', e);
  }
}
ensureDoc();

// ── 3. Watchlist ─────────────────────────────────────────────

/**
 * Subscribe to watchlist changes in real-time.
 * callback(list) fires immediately and on every change.
 * Returns an unsubscribe function.
 */
export function subscribeWatchlist(callback) {
  return onSnapshot(userRef(), (snap) => {
    const data = snap.exists() ? snap.data() : {};
    callback(data.watchlist || []);
  }, () => {
    // Firestore unavailable — fall back to localStorage
    callback(getLocalWatchlist());
  });
}

/**
 * Add an item to watchlist.
 * item: { id, type, title, poster_path }
 */
export async function addToWatchlist(item) {
  const list = await getWatchlist();
  if (list.some(w => w.id === item.id && w.type === item.type)) return; // already in
  const updated = [...list, item];
  await saveWatchlist(updated);
}

/**
 * Remove an item from watchlist.
 */
export async function removeFromWatchlist(id, type) {
  const list    = await getWatchlist();
  const updated = list.filter(w => !(w.id === id && w.type === type));
  await saveWatchlist(updated);
}

/**
 * Toggle watchlist membership. Returns true if now in list.
 */
export async function toggleWatchlist(item) {
  const list   = await getWatchlist();
  const inList = list.some(w => w.id === item.id && w.type === item.type);
  if (inList) {
    await removeFromWatchlist(item.id, item.type);
    return false;
  } else {
    await addToWatchlist(item);
    return true;
  }
}

async function getWatchlist() {
  try {
    const snap = await getDoc(userRef());
    return snap.exists() ? (snap.data().watchlist || []) : [];
  } catch {
    return getLocalWatchlist();
  }
}

async function saveWatchlist(list) {
  // Always write to localStorage as a fast cache + offline fallback
  localStorage.setItem('cm_watchlist_cache', JSON.stringify(list));
  try {
    await setDoc(userRef(), { watchlist: list }, { merge: true });
  } catch (e) {
    console.warn('Firestore write failed, data saved locally only.', e);
  }
}

function getLocalWatchlist() {
  try { return JSON.parse(localStorage.getItem('cm_watchlist_cache') || '[]'); } catch { return []; }
}

// ── 4. Ratings ───────────────────────────────────────────────

/**
 * Subscribe to ratings changes in real-time.
 * callback(ratings) — ratings is { "movie_123": 4, "tv_456": 5, ... }
 */
export function subscribeRatings(callback) {
  return onSnapshot(userRef(), (snap) => {
    const data = snap.exists() ? snap.data() : {};
    callback(data.ratings || {});
  }, () => {
    callback(getLocalRatings());
  });
}

/**
 * Save a star rating for an item.
 * itemId: "movie_123" or "tv_456"
 * stars: 1-5
 */
export async function saveRating(itemId, stars) {
  const ratings = await getRatings();
  ratings[itemId] = stars;
  localStorage.setItem('cm_ratings_cache', JSON.stringify(ratings));
  try {
    await setDoc(userRef(), { ratings }, { merge: true });
  } catch (e) {
    console.warn('Firestore rating write failed, saved locally.', e);
  }
}

async function getRatings() {
  try {
    const snap = await getDoc(userRef());
    return snap.exists() ? (snap.data().ratings || {}) : {};
  } catch {
    return getLocalRatings();
  }
}

function getLocalRatings() {
  try { return JSON.parse(localStorage.getItem('cm_ratings_cache') || '{}'); } catch { return {}; }
}

// ── 5. Convenience sync getters (from cache, no await needed) ──
export function getCachedWatchlist() { return getLocalWatchlist(); }
export function getCachedRatings()   { return getLocalRatings();   }
