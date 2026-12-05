'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const orders = require('../lib/orders');
const dates = require('../lib/dates');
const ledger = require('../lib/ledger');

const sampleOrders = [
  { id: 1, date: '15/03/2022' },
  { id: 2, date: '30/01/2022' },
  { id: 3, date: '28/12/2021' }
];

function meeraDb() {
  return {
    nextSettlementId: 505,
    settlements: [],
    customers: [{
      id: 1,
      name: 'Meera Joshi',
      openingBalance: 450,
      totalBilled: 1982.01,
      totalSettled: 1200,
      balance: 1232.01
    }]
  };
}

test('FIXED BEHAVIOUR: orders.list sorts DD/MM/YYYY dates newest first chronologically', () => {
  const result = orders.list({ orders: sampleOrders });
  assert.deepEqual(result.map(order => order.date), ['15/03/2022', '30/01/2022', '28/12/2021']);
});

test('FIXED BEHAVIOUR: orders.list ISO date range excludes dates outside the range', () => {
  const result = orders.list({ orders: sampleOrders }, {
    from: '2022-02-01',
    to: '2022-02-28'
  });
  assert.deepEqual(result.map(order => order.date), []);
});

test('FIXED BEHAVIOUR: normalizeDateKey returns a sortable ISO key', () => {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '2022-03-15');
  assert.equal(dates.normalizeDateKey(' 2022-01-30 '), '2022-01-30');
  assert.equal(dates.normalizeDateKey('28/12/2021'), '2021-12-28');
  assert.equal(dates.normalizeDateKey(''), '');
});

test('FIXED BEHAVIOUR: numeric settlement 500 updates Meera balance to ₹732.01', () => {
  const db = meeraDb();
  const result = ledger.recordSettlement(db, 1, 500, 'cash', 'payment');
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('FIXED BEHAVIOUR: string settlement "500" is converted to a number', () => {
  const db = meeraDb();
  const result = ledger.recordSettlement(db, 1, '500', 'cash', 'payment');
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('CURRENT BEHAVIOUR: zero settlement is rejected', () => {
  const result = ledger.recordSettlement(meeraDb(), 1, 0, 'cash');
  assert.equal(result.ok, false);
  assert.equal(result.error, 'Settlement amount must be greater than zero');
});

test('CURRENT BEHAVIOUR: negative settlement is rejected', () => {
  const result = ledger.recordSettlement(meeraDb(), 1, -25, 'cash');
  assert.equal(result.ok, false);
  assert.equal(result.error, 'Settlement amount must be greater than zero');
});

test('FIXED BEHAVIOUR: non-numeric settlement string is rejected without changing balances', () => {
  const db = meeraDb();
  const result = ledger.recordSettlement(db, 1, 'not-a-number', 'cash');
  assert.equal(result.ok, false);
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.customers[0].balance, 1232.01);
});

test('FIXED BEHAVIOUR: orders.list sorts newest first by real date and applies inclusive ISO date ranges', () => {
  const all = orders.list({ orders: sampleOrders });
  const from = orders.list({ orders: sampleOrders }, { from: '2022-02-01' });
  const to = orders.list({ orders: sampleOrders }, { to: '2022-02-28' });
  const range = orders.list({ orders: sampleOrders }, { from: '2022-01-01', to: '2022-02-28' });

  assert.deepEqual(all.map(order => order.date), ['15/03/2022', '30/01/2022', '28/12/2021']);
  assert.deepEqual(from.map(order => order.date), ['15/03/2022']);
  assert.deepEqual(to.map(order => order.date), ['30/01/2022', '28/12/2021']);
  assert.deepEqual(range.map(order => order.date), ['30/01/2022']);
});

test('FIXED BEHAVIOUR: normalizeDateKey returns a sortable ISO key for stored and date-picker dates', () => {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '2022-03-15');
  assert.equal(dates.normalizeDateKey(' 30/01/2022 '), '2022-01-30');
  assert.equal(dates.normalizeDateKey('28/12/2021'), '2021-12-28');
});

test('FIXED BEHAVIOUR: getFiscalYear keeps correct Indian financial-year boundaries', () => {
  assert.equal(dates.getFiscalYear('15/03/2022'), 'FY21-22');
  assert.equal(dates.getFiscalYear('30/04/2022'), 'FY22-23');
});

test('FIXED BEHAVIOUR: numeric-string settlement updates Meera balance to ₹732.01', () => {
  const db = meeraDb();
  const result = ledger.recordSettlement(db, 1, '500', 'cash', 'payment');
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('FIXED BEHAVIOUR: zero, negative, and invalid settlements are rejected', () => {
  for (const amount of [0, -25, 'not-a-number', '', true, null]) {
    const result = ledger.recordSettlement(meeraDb(), 1, amount, 'cash');
    assert.equal(result.ok, false, `amount ${String(amount)} should be rejected`);
    assert.equal(result.error, 'Settlement amount must be greater than zero');
  }
});
