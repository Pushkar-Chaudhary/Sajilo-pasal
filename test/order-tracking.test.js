const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const Order = require('../src/models/order.model');

test('saving an order records each status change once, with its time', async () => {
  const id = () => new mongoose.Types.ObjectId();
  const order = new Order({
    buyer: id(),
    items: [{ product: id(), seller: id(), productName: 'Honey', price: 500, quantity: 1, subtotal: 500 }],
    shippingAddress: { fullName: 'Sita', phone: '9800000000', addressLine1: 'Lakeside', city: 'Pokhara', state: 'Gandaki', country: 'Nepal' },
    paymentMethod: 'cash_on_delivery',
    orderStatus: 'CONFIRMED',
    subtotal: 500,
    total: 500
  });
  // Run the real save hooks without a database by standing in for the driver.
  const { insertOne, updateOne } = Order.collection;
  Order.collection.insertOne = async (doc) => ({ acknowledged: true, insertedId: doc._id });
  Order.collection.updateOne = async () => ({ acknowledged: true, matchedCount: 1, modifiedCount: 1 });
  try {
    await order.save();
    order.orderStatus = 'SHIPPED';
    await order.save();
    order.discount = 0;
    order.transactionReference = 'unrelated';
    await order.save();
  } finally {
    Order.collection.insertOne = insertOne;
    Order.collection.updateOne = updateOne;
  }
  assert.deepEqual(order.statusHistory.map((entry) => entry.status), ['CONFIRMED', 'SHIPPED']);
  assert.ok(order.statusHistory.every((entry) => entry.at instanceof Date));
});
