const test = require('node:test');
const assert = require('node:assert/strict');
const { parseOrigin } = require('../src/config/origin');

test('origins are read from full URLs and from bare hosts', () => {
  assert.equal(parseOrigin('https://shop.example/'), 'https://shop.example');
  assert.equal(parseOrigin('shop.example'), 'https://shop.example');
  assert.equal(parseOrigin(' shop.example/path '), 'https://shop.example');
  assert.equal(parseOrigin('localhost:5173'), 'http://localhost:5173');
});

test('unusable origins are rejected', () => {
  for (const value of [undefined, '', 'null ://', 'ftp://shop.example', 'https://']) assert.equal(parseOrigin(value), null);
});
