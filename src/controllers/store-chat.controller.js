const Product = require('../models/product.model');
const { generateStoreChatReply } = require('../services/store-chat.service');
const { FOOD_CATEGORY_PATTERN } = require('../services/meal-recommendation.service');
const { serverError } = require('../services/http.service');

function validateChatMessages(body) {
  if (!body || !Array.isArray(body.messages) || body.messages.length < 1 || body.messages.length > 12) {
    return { error: 'Send a short conversation to continue.' };
  }
  const messages = [];
  for (const message of body.messages) {
    if (!message || !['user', 'assistant'].includes(message.role)
      || typeof message.content !== 'string' || !message.content.trim() || message.content.length > 500) {
      return { error: 'Each message must be between 1 and 500 characters.' };
    }
    messages.push({ role: message.role, content: message.content.trim() });
  }
  if (messages[messages.length - 1].role !== 'user') {
    return { error: 'Send a question to continue.' };
  }
  return { value: messages };
}

async function chatWithStoreAssistant(req, res) {
  const validation = validateChatMessages(req.body);
  if (validation.error) return res.status(400).json({ message: validation.error });
  if (!process.env.GEMINI_API_KEY) {
    return res.status(503).json({ message: 'The Sajilo assistant is not configured yet.' });
  }

  let products;
  try {
    products = await Product.find({
      isActive: true,
      sellerModeActive: true,
      stock: { $gt: 0 },
      'location.country': 'Nepal',
      category: FOOD_CATEGORY_PATTERN
    })
      .select('name category price stock')
      .sort({ createdAt: -1 })
      .limit(40)
      .lean();
  } catch (error) {
    return serverError(res, 'Unable to load the food catalog for Sajilo Assistant', error);
  }

  try {
    const reply = await generateStoreChatReply({
      messages: validation.value,
      products,
      apiKey: process.env.GEMINI_API_KEY
    });
    return res.json({ reply });
  } catch (error) {
    console.error('Sajilo Assistant reply failed:', {
      name: error?.name || 'Error',
      statusCode: error?.statusCode
    });
    if (error?.statusCode === 429) {
      return res.status(503).json({ message: 'Sajilo Assistant is very busy right now. Please try again in a minute.' });
    }
    return res.status(502).json({ message: 'Sajilo Assistant is temporarily unavailable. Please try again shortly.' });
  }
}

module.exports = { chatWithStoreAssistant, validateChatMessages };
