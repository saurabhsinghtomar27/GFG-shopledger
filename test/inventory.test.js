'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

function product(stock, reserved) {
  return { id: 7, sku: 'RICE-7', name: 'Rice', stock, reserved };
}

function storedOrderLine(qty) {
  return { id: 7, sku: 'RICE-7', name: 'Rice', hsn: '1006', price: 10, qty };
}

test('FIXED BEHAVIOUR: inventory.check allows buying exactly the one sellable unit', () => {
  const result = inventory.check([product(1, 0)], [{ id: 7, qty: 1 }]);
  assert.deepEqual(result, { ok: true });
});

test('CURRENT BEHAVIOUR: inventory.check rejects quantity above one sellable unit', () => {
  const result = inventory.check([product(1, 0)], [{ id: 7, qty: 2 }]);
  assert.deepEqual(result, { ok: false, msg: 'Rice is out of stock (1 sellable available)' });
});

test('CURRENT BEHAVIOUR: inventory.check accepts zero quantity when sellable stock is one', () => {
  assert.deepEqual(inventory.check([product(1, 0)], [{ id: 7, qty: 0 }]), { ok: true });
});

test('FIXED BEHAVIOUR: stock 4 with 3 reserved allows buying its one sellable unit', () => {
  const result = inventory.check([product(4, 3)], [{ id: 7, qty: 1 }]);
  assert.deepEqual(result, { ok: true });
});

test('FIXED BEHAVIOUR: cancelling a pending order restores its stock after reserve', () => {
  const line = storedOrderLine(2);
  const db = {
    products: [product(10, 3)],
    orders: [{ id: 44, status: 'pending', paymentMode: 'cash', items: [line] }]
  };
  const before = { stock: db.products[0].stock, reserved: db.products[0].reserved };

  inventory.reserve(db.products, db.orders[0].items);
  const afterReserve = { stock: db.products[0].stock, reserved: db.products[0].reserved };
  const cancelled = orders.cancel(db, 44, 'test cancellation');
  const afterCancel = { stock: db.products[0].stock, reserved: db.products[0].reserved };

  assert.equal(cancelled.ok, true);
  assert.deepEqual(before, { stock: 10, reserved: 3 });
  assert.deepEqual(afterReserve, { stock: 8, reserved: 3 });
  assert.deepEqual(afterCancel, { stock: 10, reserved: 3 });
});

test('FIXED BEHAVIOUR: inventory.check allows exactly remaining sellable quantity but rejects more', () => {
  assert.deepEqual(inventory.check([product(1, 0)], [{ id: 7, qty: 1 }]), { ok: true });
  assert.deepEqual(inventory.check([product(1, 0)], [{ id: 7, qty: 2 }]), {
    ok: false,
    msg: 'Rice is out of stock (1 sellable available)'
  });
  assert.deepEqual(inventory.check([product(4, 3)], [{ id: 7, qty: 1 }]), { ok: true });
});

test('FIXED BEHAVIOUR: cancelling an order restores stock exactly once', () => {
  const line = storedOrderLine(2);
  const db = {
    products: [product(10, 3)],
    orders: [{ id: 44, status: 'pending', paymentMode: 'cash', items: [line] }]
  };

  inventory.reserve(db.products, db.orders[0].items);
  assert.deepEqual({ stock: db.products[0].stock, reserved: db.products[0].reserved }, { stock: 8, reserved: 3 });
  assert.equal(orders.cancel(db, 44, 'test cancellation').ok, true);
  assert.deepEqual({ stock: db.products[0].stock, reserved: db.products[0].reserved }, { stock: 10, reserved: 3 });
  assert.equal(orders.cancel(db, 44, 'duplicate cancellation').ok, false);
  assert.deepEqual({ stock: db.products[0].stock, reserved: db.products[0].reserved }, { stock: 10, reserved: 3 });
});
