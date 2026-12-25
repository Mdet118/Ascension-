// RevenueCat tells this function about every payment and refund (a Supabase Edge Function, deployed without the JWT check because it checks its own secret).
// The secret CROWN_HOOK is typed in twice by the owner: in Supabase as a function secret, and in RevenueCat as the Authorization header of the webhook. Without it the door stays shut.
const same = (a, b) => { const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b); let d = x.length ^ y.length; for (let i = 0; i < x.length; i++) d |= x[i] ^ (y[i % y.length] ?? 0); return d === 0 };
const say = (t, status = 200) => new Response(t, { status, headers: { 'content-type': 'text/plain' } });
Deno.serve(async (req) => {
  if (req.method !== 'POST') return say('no', 405);
  const secret = Deno.env.get('CROWN_HOOK') ?? '';
  if (secret.length < 24) return say('not set up', 503);
  if (!same((req.headers.get('authorization') ?? '').replace(/^Bearer /, ''), secret)) return say('no', 401);
  let event;
  try { const text = await req.text(); if (text.length > 100000) return say('too long', 413); event = JSON.parse(text).event } catch { return say('not json', 400) }
  if (!event || typeof event !== 'object') return say('no event', 400);
  if (event.type === 'TEST') return say('hello');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const r = await fetch(Deno.env.get('SUPABASE_URL') + '/rest/v1/rpc/crown_event', { method: 'POST', headers: { 'content-type': 'application/json', apikey: key, authorization: 'Bearer ' + key }, body: JSON.stringify({ p: event }) });
  // anything but 200 makes RevenueCat try again later, so no payment is lost when the database sleeps
  return r.ok ? say(await r.text()) : say('try again', 500);
});
