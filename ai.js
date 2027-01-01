/*
  Claude, through the official SDK in vendor/. From Abroad's ai.js. What is
  different in Pets: the answer is streamed (long documents take time), it can
  be cancelled, and an answer that does not fit the schema is asked for once more.

  The key is never in this file or the repository: the app passes the one the
  user has saved.
*/
import Anthropic from './vendor/anthropic-sdk-1.17.0.mjs';

const MODEL = 'claude-opus-5-6';

// dangerouslyAllowBrowser: the key belongs to the person using the app.
const makeClient = (apiKey) => new Anthropic({ apiKey, dangerouslyAllowBrowser: true, maxRetries: 2, timeout: 300000 });

export class AIError extends Error { constructor(kind, message) { super(message); this.kind = kind; } }

// Checks a key without spending anything.
export async function testKey(apiKey) { await makeClient(apiKey).models.retrieve(MODEL); }

// One request that must come back as JSON in the shape of `schema`.
export async function callStructured({ apiKey, system, user, schema, signal }) {
  const client = makeClient(apiKey);
  const base = {
    model: MODEL, max_tokens: 32000, system, messages: [{ role: 'user', content: user }],
    output_config: { effort: 'medium', format: { type: 'json_schema', schema } }
  };
  // If the model declines, another Claude model answers instead, in the same request.
  const ask = () => client.beta.messages.stream(Object.assign({}, base, { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }), { signal }).finalMessage()
    .catch((e) => {
      if (e instanceof Anthropic.BadRequestError && /fallback/i.test(String(e.message))) return client.messages.stream(base, { signal }).finalMessage();
      throw e;
    });
  let res = await ask();
  if (res.stop_reason === 'schema_enforcement_failed') res = await ask();
  if (res.stop_reason === 'refusal') throw new AIError('refusal', 'Claude avböjde att läsa det här.');
  if (res.stop_reason === 'max_tokens') throw new AIError('too_long', 'Det var för mycket på en gång. Försök med färre bilder eller kortare text.');
  const text = res.content.filter((b) => b.type === 'text').pop();
  try {
    if (res.stop_reason !== 'end_turn') throw new Error(res.stop_reason);
    return JSON.parse(text.text);
  } catch (e) { throw new AIError('bad_json', 'Svaret från Claude gick inte att läsa. Försök igen.'); }
}

export const isBadKey = (e) => e instanceof Anthropic.AuthenticationError;
export function friendlyError(e) {
  if (e instanceof AIError) return e.message;
  if (isBadKey(e)) return 'Nyckeln godkändes inte. Kontrollera att den är rätt inklistrad och inte spärrad.';
  if (e instanceof Anthropic.PermissionDeniedError) return 'Nyckeln saknar behörighet för Claude-modellen som Pets använder.';
  if (e instanceof Anthropic.RateLimitError) return 'För många förfrågningar just nu. Vänta en stund och försök igen.';
  if (e instanceof Anthropic.APIConnectionError) return 'Kontakten med Claude bröts. Kontrollera uppkopplingen och låt appen vara öppen medan den läser.';
  const msg = String((e && e.message) || '');
  if (/credit balance/i.test(msg)) return 'Det finns inga krediter kvar på Claude-kontot. Fyll på på platform.claude.com.';
  if (e && e.status === 413) return 'Filerna är för stora tillsammans. Försök med färre åt gången.';
  if (e && e.status === 529) return 'Claude är överbelastad just nu. Försök igen om en stund.';
  return 'Claude kunde inte läsa det här' + (e && e.status ? ' (fel ' + e.status + ')' : '') + '. Försök igen.';
}
