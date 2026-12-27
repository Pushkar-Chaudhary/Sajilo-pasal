const test = require('node:test');
const assert = require('node:assert/strict');
const { GEMINI_MODELS } = require('../src/services/gemini.service');
const { generateMealRecommendations } = require('../src/services/meal-recommendation.service');
const { generateStoreChatReply } = require('../src/services/store-chat.service');

const product = { _id: 'a'.repeat(24), name: 'Local beans', category: 'grocery', price: 180, stock: 5 };
const idea = { mealType: 'lunch', title: 'Warm beans', description: 'Simple and filling.', productIds: [product._id] };
const reply = (text) => ({ status: 200, body: { candidates: [{ content: { parts: [{ text }] }, finishReason: 'STOP' }], usageMetadata: {} } });
const failure = (code) => ({ status: code, body: { error: { code, message: 'failed', status: 'FAILED' } } });

// Answers successive Gemini calls from the list and returns the models that were asked.
async function withGemini(answers, run) {
  const { fetch } = globalThis;
  const { warn } = console;
  const asked = [];
  console.warn = () => {};
  globalThis.fetch = async (url) => {
    const { status, body } = answers[asked.length];
    asked.push(String(url).match(/models\/([^:]+):/)[1]);
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  };
  try {
    await run(asked);
  } finally {
    globalThis.fetch = fetch;
    console.warn = warn;
  }
}
const meals = (excludeIdeas = []) => generateMealRecommendations({ meal: 'lunch', servings: 2, preferences: '', products: [product], excludeIdeas, apiKey: 'test' });
const plan = reply(JSON.stringify({ summary: 'A quick lunch.', ideas: [idea] }));

test('meal ideas move to the next model when one is overloaded or out of quota', async () => {
  await withGemini([failure(503), failure(429), plan], async (asked) => {
    assert.equal((await meals()).ideas[0].title, 'Warm beans');
    assert.deepEqual(asked, GEMINI_MODELS);
  });
});

test('a rejected key is not retried on other models', async () => {
  await withGemini([failure(403)], async (asked) => {
    await assert.rejects(meals(), { statusCode: 403 });
    assert.equal(asked.length, 1);
  });
});

test('meal ideas repeat rather than fail once a small catalog has nothing new', async () => {
  await withGemini([plan, plan, plan], async () => {
    assert.equal((await meals([{ title: 'Warm beans', productIds: [product._id] }])).ideas.length, 1);
  });
});

test('the assistant also moves to the next model', async () => {
  await withGemini([failure(503), reply('Namaste!')], async (asked) => {
    assert.equal(await generateStoreChatReply({ messages: [{ role: 'user', content: 'Hi' }], products: [product], apiKey: 'test' }), 'Namaste!');
    assert.equal(asked.length, 2);
  });
});
