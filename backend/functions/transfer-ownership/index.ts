// Not enabled in the pilot. Keep the endpoint fail-closed until its
// production contract and integration tests are approved.
const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};

Deno.serve((request) => {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers });
  }
  const allowedMethod = request.method === 'POST';
  return new Response(
    JSON.stringify({ success: false, code: allowedMethod ? 'TRANSFER_UNAVAILABLE' : 'METHOD_NOT_ALLOWED' }),
    {
      status: allowedMethod ? 503 : 405,
      headers: { ...headers, 'Content-Type': 'application/json', Allow: 'POST, OPTIONS' },
    },
  );
});
