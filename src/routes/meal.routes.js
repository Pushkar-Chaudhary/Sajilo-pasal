const express = require('express');
const { getMealRecommendations } = require('../controllers/meal.controller');
const { chatWithStoreAssistant } = require('../controllers/store-chat.controller');

const router = express.Router();

router.post('/recommendations', getMealRecommendations);
router.post('/chat', chatWithStoreAssistant);

module.exports = router;
