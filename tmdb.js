// netlify/functions/tmdb.js
// Server-side proxy for TMDB API.
// The TMDB key lives in a Netlify environment variable — never in your code.
//
// Browser calls: /.netlify/functions/tmdb?endpoint=/trending/all/week
// This function adds the secret key and forwards to TMDB.

exports.handler = async function (event) {
  // Only allow GET requests
  if (event.httpMethod !== 'GET') {
    return { statusCode: 405, body: 'Method not allowed' };
  }

  // Read secret key from Netlify environment variables
  const TMDB_KEY = process.env.TMDB_API_KEY;

  if (!TMDB_KEY) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'TMDB_API_KEY environment variable is not set.' })
    };
  }

  // Get the TMDB endpoint from query params e.g. /trending/all/week
  const endpoint = event.queryStringParameters?.endpoint;

  if (!endpoint || !endpoint.startsWith('/')) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: 'Missing or invalid ?endpoint= parameter.' })
    };
  }

  // Forward all other query params to TMDB (e.g. query=batman, page=2)
  const tmdbParams = new URLSearchParams();
  tmdbParams.set('api_key', TMDB_KEY);
  for (const [key, value] of Object.entries(event.queryStringParameters || {})) {
    if (key !== 'endpoint') tmdbParams.set(key, value);
  }

  const tmdbUrl = `https://api.themoviedb.org/3${endpoint}?${tmdbParams}`;

  try {
    const tmdbResponse = await fetch(tmdbUrl);
    const data         = await tmdbResponse.json();

    return {
      statusCode: tmdbResponse.status,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
      body: JSON.stringify(data)
    };
  } catch (err) {
    return {
      statusCode: 502,
      body: JSON.stringify({ error: 'Failed to reach TMDB.', detail: err.message })
    };
  }
};
