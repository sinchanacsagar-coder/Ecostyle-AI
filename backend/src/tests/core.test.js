import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDeliveryCharge,
  escapeCsvCell,
  generateOrderNumber,
  getEffectivePrice,
  slugify
} from '../utils/helpers.js';
import { detectImageMagicBytes } from '../middleware/upload.js';
import { getTryonStatus } from '../services/tryonService.js';
import { getAssistantStatus } from '../services/assistantService.js';

test('getEffectivePrice computes discounts accurately', () => {
  assert.equal(getEffectivePrice(1000, 0), 1000);
  assert.equal(getEffectivePrice(1000, 10), 900);
  assert.equal(getEffectivePrice(899, 5), 854.05);
});

test('calculateDeliveryCharge waives shipping at ₹1499 threshold', () => {
  assert.equal(calculateDeliveryCharge(0), 0);
  assert.equal(calculateDeliveryCharge(799), 99);
  assert.equal(calculateDeliveryCharge(1499), 0);
  assert.equal(calculateDeliveryCharge(2500), 0);
});

test('generateOrderNumber returns unique ECO-YYYYMMDD-XXXXXX format', () => {
  const a = generateOrderNumber();
  const b = generateOrderNumber();
  assert.match(a, /^ECO-\d{8}-[A-F0-9]{6}$/);
  assert.notEqual(a, b);
});

test('slugify sanitizes product names cleanly', () => {
  assert.equal(slugify("Men's Organic Cotton Tee!"), 'mens-organic-cotton-tee');
});

test('escapeCsvCell handles quotes and commas safely', () => {
  assert.equal(escapeCsvCell('Hello, "World"'), '"Hello, ""World"""');
  assert.equal(escapeCsvCell('Plain'), 'Plain');
});

test('detectImageMagicBytes accepts genuine JPEG/PNG headers and rejects spoofed buffers', () => {
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const fakeText = Buffer.from('not really an image');
  assert.equal(detectImageMagicBytes(jpeg), 'jpeg');
  assert.equal(detectImageMagicBytes(png), 'png');
  assert.equal(detectImageMagicBytes(fakeText), null);
});

test('AI status endpoints disclose unconfigured state honestly', () => {
  const tryon = getTryonStatus();
  assert.equal(typeof tryon.configured, 'boolean');
  assert.ok(Array.isArray(tryon.setupGuide) && tryon.setupGuide.length >= 2);
  const assistant = getAssistantStatus();
  assert.ok(['gemini_llm', 'demo_rule_based'].includes(assistant.mode));
});
