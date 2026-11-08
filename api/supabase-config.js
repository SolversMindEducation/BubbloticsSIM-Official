/* Hands the game the Supabase project URL and PUBLIC key for the play counter (js/stats.js).
   The Supabase <-> Vercel integration stores them as environment variables on the Vercel project;
   a plain static page can't read those, so this tiny function passes them on.
   Only the public anon / publishable key is ever sent, never the service role or secret key. */
module.exports = function (req, res) {
  var env = process.env;
  var url = env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || '';
  var key = env.SUPABASE_ANON_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
            env.SUPABASE_PUBLISHABLE_KEY || env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '';
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.statusCode = url && key ? 200 : 404;
  res.end(JSON.stringify(url && key ? { url: url, key: key } : { error: 'Supabase is not connected to this Vercel project' }));
};
