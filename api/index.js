require('dotenv').config();
const app = require('../src/app');
const connectDB = require('../src/config/db');
const { ensureDefaultCategories } = require('../src/services/catalog.service');
const { expirePendingEsewaOrders } = require('../src/services/inventory.service');

// Vercel always puts exactly one proxy in front and sets the client address itself. Without this,
// every visitor would share one rate limit when TRUST_PROXY is missing or 0.
if (!app.get('trust proxy')) app.set('trust proxy', 1);

let categoriesInitialized = false;
let lastCleanupAt = 0;

// Serverless instances have no background timers, so expired eSewa
// reservations are released opportunistically on incoming requests.
function scheduleExpiredPaymentCleanup() {
  const now = Date.now();
  if (now - lastCleanupAt < 60 * 1000) return;
  lastCleanupAt = now;
  expirePendingEsewaOrders()
    .then((count) => {
      if (count) console.log(`Released expired eSewa reservations for ${count} order(s)`);
    })
    .catch((error) => console.error('Expired eSewa order cleanup failed:', error.message));
}

module.exports = async (req, res) => {
  if (req.method === 'GET' && req.url?.split('?')[0] === '/health/live') {
    return app(req, res);
  }

  try {
    await connectDB();
    if (!categoriesInitialized) {
      await ensureDefaultCategories();
      categoriesInitialized = true;
    }
    scheduleExpiredPaymentCleanup();
  } catch (err) {
    console.error('Vercel API initialization failed:', err.message);
    return res.status(500).json({
      message: 'The API could not connect to MongoDB or initialize marketplace data. Check MONGO_URI and database availability.'
    });
  }

  return app(req, res);
};
