const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'at', 'be', 'can', 'do', 'for', 'from', 'how',
  'i', 'in', 'is', 'it', 'me', 'of', 'on', 'or', 'please', 'the', 'to',
  'what', 'where', 'which', 'with', 'you'
]);

const WEBSITE_KNOWLEDGE = [
  {
    id: 'browse-search',
    text: 'Browse and search the shop from the Shop page. Search checks product names, descriptions, and categories. Filter by category, Nepal province, district, municipality, minimum price, maximum price, and in-stock items. Sort by newest, lowest price, highest price, or name.',
    keywords: ['browse', 'search', 'find', 'filter', 'category', 'province', 'district', 'municipality', 'price', 'stock', 'sort', 'shop']
  },
  {
    id: 'product-details',
    text: 'Open a product card or search result to view its product details, description, price in NPR, stock, location, and seller information. Product availability is based on live active listings.',
    keywords: ['product', 'details', 'description', 'price', 'stock', 'availability', 'seller', 'view']
  },
  {
    id: 'account',
    text: 'Register or log in from the header. Review and change account details under Profile. Buyers can use My orders and Wishlist. A signed-in account is required to save wishlist items.',
    keywords: ['account', 'register', 'signup', 'login', 'sign', 'profile', 'password', 'forgot']
  },
  {
    id: 'wishlist',
    text: 'A signed-in buyer can save an item from its product page and open saved items from the Wishlist or profile area.',
    keywords: ['wishlist', 'save', 'favourite', 'favorite', 'bookmarks']
  },
  {
    id: 'cart-checkout',
    text: 'Add products to the bag from a product page, open the bag, change quantities or remove items, then continue to checkout. Enter a Nepal delivery address and choose a payment option available for the sellers in the bag.',
    keywords: ['cart', 'bag', 'add', 'remove', 'quantity', 'checkout', 'delivery', 'address']
  },
  {
    id: 'payment',
    text: 'At checkout, available payment choices are eSewa or cash on delivery. eSewa is available only when every seller in the bag has a connected merchant account. Prices and stock are calculated by the server. Bank transfer is not offered.',
    keywords: ['payment', 'pay', 'esewa', 'cash', 'delivery', 'cod', 'bank', 'transfer', 'checkout']
  },
  {
    id: 'delivery',
    text: 'Delivery fees are calculated separately for each seller. The assistant cannot promise a delivery time or exact fee. Enter the checkout address and use the displayed seller checkout totals.',
    keywords: ['delivery', 'shipping', 'fee', 'charge', 'time', 'arrive', 'address']
  },
  {
    id: 'orders',
    text: 'Log in and open My orders to view your own orders and item fulfillment status. A multi-seller checkout creates separate seller orders; check each seller order separately. The assistant cannot look up another customer or a specific order by itself.',
    keywords: ['order', 'track', 'tracking', 'status', 'history', 'my orders', 'processing', 'shipped', 'delivered']
  },
  {
    id: 'seller-listing',
    text: 'Seller mode is switched from Profile. To list a product, open Seller studio and List a product. Enter name, description, active category, NPR price, stock, Nepal province, district, municipality, and up to 8 HTTPS image URLs or an uploaded image. Select Publish product. Edit listings from Seller studio.',
    keywords: ['seller', 'list', 'listing', 'publish', 'product', 'upload', 'image', 'stock', 'category', 'studio']
  },
  {
    id: 'seller-orders',
    text: 'Sellers open Seller studio and Orders containing your products. Each seller item can be updated to PROCESSING, SHIPPED, or DELIVERED. A seller cannot change another seller order.',
    keywords: ['seller', 'fulfillment', 'processing', 'shipped', 'delivered', 'order', 'studio']
  },
  {
    id: 'seller-esewa',
    text: 'Sellers connect eSewa in Seller studio under Seller payment account. Required details are the eSewa mobile number, merchant code, and ePay V2 merchant API secret. Never enter or share an eSewa login password or PIN.',
    keywords: ['seller', 'esewa', 'merchant', 'secret', 'payment', 'mobile', 'code', 'account', 'connect']
  },
  {
    id: 'unsupported',
    text: 'The site does not offer coupons, reviews, live delivery tracking, or bank-transfer reconciliation. For account or order-specific details, use the relevant signed-in page.',
    keywords: ['coupon', 'discount', 'review', 'rating', 'live tracking', 'bank', 'account', 'order']
  }
];

function normalize(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFKC')
    .replace(/[^\p{L}\p{N}\s-]+/gu, ' ')
    .replace(/-/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length >= 2 && !STOP_WORDS.has(token));
}

function makeProductChunk(product) {
  const location = product.location || {};
  const locationText = [location.municipality, location.district, location.province]
    .filter(Boolean)
    .join(', ');
  const stock = Number(product.stock);
  return {
    id: `product:${product._id}`,
    text: `Product: ${product.name}. Category: ${product.category}. Price: NPR ${product.price}. Stock: ${Number.isFinite(stock) ? stock : 0}. ${locationText ? `Location: ${locationText}, Nepal.` : ''} Description: ${product.description || 'No description provided.'}`,
    keywords: [
      product.name,
      product.category,
      locationText,
      location.province,
      location.district,
      location.municipality
    ].filter(Boolean).join(' ')
  };
}

function retrieveStoreKnowledge({ messages, products = [], limit = 8 }) {
  const latestQuestion = [...messages].reverse().find((message) => message.role === 'user')?.content || '';
  const queryTokens = normalize(`${latestQuestion} ${messages.slice(-4).map((message) => message.content).join(' ')}`);
  const querySet = new Set(queryTokens);
  const chunks = [
    ...WEBSITE_KNOWLEDGE,
    ...products.map(makeProductChunk)
  ];

  const scored = chunks.map((chunk) => {
    const contentTokens = normalize(`${chunk.text} ${chunk.keywords || ''}`);
    const contentSet = new Set(contentTokens);
    let score = 0;
    for (const token of querySet) {
      if (contentSet.has(token)) score += 3;
      else if (contentTokens.some((contentToken) => contentToken.startsWith(token) || token.startsWith(contentToken))) score += 1;
    }
    if (/\b(in stock|available|availability)\b/i.test(latestQuestion) && /Stock: [1-9]/i.test(chunk.text)) score += 4;
    if (/\bunder|below|cheaper|budget\b/i.test(latestQuestion) && /^Product:/i.test(chunk.text)) score += 1;
    return { chunk, score };
  })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.chunk.id.localeCompare(b.chunk.id))
    .slice(0, limit)
    .map(({ chunk }) => chunk);

  if (!scored.length) {
    return [
      ...WEBSITE_KNOWLEDGE.filter((chunk) => ['browse-search', 'product-details', 'unsupported'].includes(chunk.id)),
      ...products.slice(0, 5).map(makeProductChunk)
    ].slice(0, limit);
  }
  return scored;
}

module.exports = {
  WEBSITE_KNOWLEDGE,
  makeProductChunk,
  retrieveStoreKnowledge
};
