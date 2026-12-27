// Fastest first. Google overloads and rate limits each model separately, so when one is
// busy the next can usually answer straight away.
const GEMINI_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3-flash-preview'];

// A rejected key or malformed request fails the same way on every model.
const isPermanent = (error) => [400, 401, 403].includes(error?.statusCode);

async function withGeminiFallback(attempt, models = GEMINI_MODELS) {
  let lastError;
  for (const [index, model] of models.entries()) {
    try {
      return await attempt(model, { isLast: index === models.length - 1 });
    } catch (error) {
      lastError = error;
      console.warn('Gemini attempt failed:', {
        model,
        name: error?.name || 'Error',
        statusCode: error?.statusCode,
        reason: String(error?.message || '').split('\n')[0].slice(0, 160)
      });
      if (isPermanent(error)) break;
    }
  }
  throw lastError;
}

module.exports = { GEMINI_MODELS, withGeminiFallback };
