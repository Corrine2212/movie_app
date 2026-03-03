// netlify/functions/tmdb.js
// Server-side proxy for TMDB API.
// The TMDB key lives in a Netlify environment variable — never in your code.
//
// How it works:
//   Browser calls: /.netlify/functions/tmdb?endpoint=/trending/all/week&param1=value
//   This function adds the secret API key and forwards to TMDB.
//   TMDB's response is passed straight back to the browser.

export default async (request) => {
  // Only allow GET requests
  if (request.method !== 'GET') {
    return new Response('Method not allowed', { status: 405 });
  }

  // Read the secret key from Netlify environment variables
  // You set this in: Netlify dashboard → Site → Environment variables
  const TMDB_KEY = process.env.TMDB_API_KEY;

  if (!TMDB_KEY) {
    return new Response(
      JSON.stringify({ error: 'TMDB_API_KEY environment variable is not set.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }

  // Parse the incoming request URL
  const url      = new URL(request.url);
  const endpoint = url.searchParams.get('endpoint'); // e.g. /trending/all/week

  if (!endpoint) {
    return new Response(
      JSON.stringify({ error: 'Missing required ?endpoint= parameter.' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  // Safety check — only allow requests to the TMDB API
  if (!endpoint.startsWith('/')) {
    return new Response(
      JSON.stringify({ error: 'Invalid endpoint.' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  // Forward all other query params (e.g. query=batman, page=2) to TMDB
  const tmdbParams = new URLSearchParams();
  tmdbParams.set('api_key', TMDB_KEY);
  for (const [key, value] of url.searchParams) {
    if (key !== 'endpoint') tmdbParams.set(key, value);
  }

  const tmdbUrl = `https://api.themoviedb.org/3${endpoint}?${tmdbParams}`;

  try {
    const tmdbResponse = await fetch(tmdbUrl);
    const data         = await tmdbResponse.json();

    return new Response(JSON.stringify(data), {
      status: tmdbResponse.status,
      headers: {
        'Content-Type': 'application/json',
        // Allow your own site to call this function
        'Access-Control-Allow-Origin': '*',
      }
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: 'Failed to reach TMDB.', detail: err.message }),
      { status: 502, headers: { 'Content-Type': 'application/json' } }
    );
  }
};

// Tell Netlify this is an ES module edge function
export const config = { path: '/.netlify/functions/tmdb' };
