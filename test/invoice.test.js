'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function inMemoryOrder(id, items, coupon) {
  return {
    id,
    date: '28/12/2021',
    customer: 'Characterization Customer',
    paymentMode: 'cash',
    status: 'completed',
    coupon: coupon || '',
    items
  };
}

const rice = { id: 1, name: 'Rice', sku: 'GRN-001', hsn: '1006', price: 640, qty: 1, gstRate: undefined };
const ghee = { id: 6, name: 'Ghee', sku: 'DRY-001', hsn: '0405', price: 450, qty: 1, gstRate: undefined };
const tea4 = { id: 8, name: 'Tea', sku: 'BEV-001', hsn: '0902', price: 140, qty: 4, gstRate: undefined };
const rice2 = { id: 1, name: 'Rice', sku: 'GRN-001', hsn: '1006', price: 1120, qty: 2, gstRate: undefined };
const coffee = { id: 9, name: 'Coffee', sku: 'BEV-002', hsn: '0901', price: 310, qty: 1, gstRate: undefined };
const syrup = { id: 12, name: 'Syrup', sku: 'BEV-003', hsn: '2106', price: 180, qty: 1, gstRate: undefined };

test('FIXED BEHAVIOUR: #1001 invoice uses 5% and 12% HSN slabs', () => {
  const items = [rice, ghee];
  const order = inMemoryOrder(1001, items, '');
  const billed = pricing.computeTotals(items, '');
  const shown = invoice.computeInvoiceFigures(order);

  assert.deepEqual(
    { subtotal: billed.subtotal, tax: billed.tax, total: billed.total },
    { subtotal: 1090, tax: 86, total: 1176 }
  );
  assert.deepEqual(
    { subtotal: shown.subtotal, discount: shown.discount, tax: shown.tax, cgst: shown.cgst, sgst: shown.sgst, total: shown.total },
    { subtotal: 1090, discount: 0, tax: 86, cgst: 43, sgst: 43, total: 1176 }
  );
  assert.deepEqual(shown.rows.map(row => row.gstPercent), [5, 12]);
});

test('FIXED BEHAVIOUR: #1002 invoice applies SAVE10 to subtotal before GST', () => {
  const items = [tea4];
  const order = inMemoryOrder(1002, items, 'SAVE10');
  const billed = pricing.computeTotals(items, 'SAVE10');
  const shown = invoice.computeInvoiceFigures(order);

  assert.deepEqual(
    { subtotal: billed.subtotal, discount: billed.discount, tax: billed.tax, total: billed.total },
    { subtotal: 560, discount: 56, tax: 90.72, total: 594.72 }
  );
  assert.deepEqual(
    { subtotal: shown.subtotal, discount: shown.discount, tax: shown.tax, cgst: shown.cgst, sgst: shown.sgst, total: shown.total },
    { subtotal: 560, discount: 56, tax: 90.72, cgst: 45.36, sgst: 45.36, total: 594.72 }
  );
});

test('FIXED BEHAVIOUR: #1004 invoice applies SAVE10 cap on ₹2,240 subtotal', () => {
  const items = [rice2];
  const order = inMemoryOrder(1004, items, 'SAVE10');
  const billed = pricing.computeTotals(items, 'SAVE10');
  const shown = invoice.computeInvoiceFigures(order);

  assert.deepEqual(
    { subtotal: billed.subtotal, discount: billed.discount, tax: billed.tax, total: billed.total },
    { subtotal: 2240, discount: 150, tax: 104.5, total: 2194.5 }
  );
  assert.deepEqual(
    { subtotal: shown.subtotal, discount: shown.discount, tax: shown.tax, cgst: shown.cgst, sgst: shown.sgst, total: shown.total },
    { subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5 }
  );
});

test('FIXED BEHAVIOUR: #1008 all-18% invoice matches checkout without coupon', () => {
  const items = [tea4, coffee, syrup];
  const order = inMemoryOrder(1008, items, '');
  const billed = pricing.computeTotals(items, '');
  const shown = invoice.computeInvoiceFigures(order);

  assert.deepEqual(
    { subtotal: billed.subtotal, tax: billed.tax, total: billed.total },
    { subtotal: 1050, tax: 189, total: 1239 }
  );
  assert.deepEqual(
    { subtotal: shown.subtotal, discount: shown.discount, tax: shown.tax, cgst: shown.cgst, sgst: shown.sgst, total: shown.total },
    { subtotal: 1050, discount: 0, tax: 189, cgst: 94.5, sgst: 94.5, total: 1239 }
  );
  assert.deepEqual(shown.rows.map(row => row.gstPercent), [18, 18, 18]);
});

test('INVOICE FIX: invoice figures match checkout GST, discount, split and total for all ticket orders', () => {
  const cases = [
    inMemoryOrder(1001, [rice, ghee], ''),
    inMemoryOrder(1002, [tea4], 'SAVE10'),
    inMemoryOrder(1004, [rice2], 'SAVE10'),
    inMemoryOrder(1008, [tea4, coffee, syrup], '')
  ];

  for (const order of cases) {
    const billed = pricing.computeTotals(order.items, order.coupon);
    const shown = invoice.computeInvoiceFigures(order);
    assert.deepEqual(
      { subtotal: shown.subtotal, discount: shown.discount, tax: shown.tax, cgst: shown.cgst, sgst: shown.sgst, total: shown.total },
      { subtotal: billed.subtotal, discount: billed.discount, tax: billed.tax, cgst: billed.cgst, sgst: billed.sgst, total: billed.total },
      `order #${order.id}`
    );
    assert.deepEqual(shown.rows.map(row => ({ hsn: row.hsn, gstPercent: row.gstPercent, lineTax: row.lineTax })),
      billed.lines.map(line => ({ hsn: line.hsn, gstPercent: line.gstPercent, lineTax: line.tax })),
      `line tax for order #${order.id}`
    );
  }
});
