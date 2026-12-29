'use strict';

const assert = require('node:assert/strict');
const { Readable, Writable } = require('node:stream');
const test = require('node:test');
const { Account, formatBalance, parseAmountToCents, runApp } = require('./index');

async function runAccountingApp(input) {
  let outputText = '';
  const output = new Writable({
    write(chunk, encoding, callback) {
      outputText += chunk.toString();
      callback();
    },
  });

  await runApp({ input: Readable.from([input]), output });
  return outputText;
}

function assertDisplayedBalance(output, balance) {
  assert.match(output, new RegExp(`Current balance: ${balance.replace('.', '\\.')}`));
}

test('amount parsing uses cents and rejects values outside the unsigned COBOL field', () => {
  assert.equal(parseAmountToCents('250.50'), 25_050);
  assert.equal(parseAmountToCents('0.01'), 1);
  assert.equal(parseAmountToCents('1'), 100);
  assert.equal(parseAmountToCents('999999.99'), 99_999_999);
  assert.equal(parseAmountToCents('-1.00'), null);
  assert.equal(parseAmountToCents('1000000.00'), null);
  assert.equal(parseAmountToCents('1.001'), null);
});

test('credits add exact cents, allow zero, and stop at the maximum balance', () => {
  const account = new Account();
  account.credit(parseAmountToCents('250.50'));
  assert.equal(formatBalance(account.getBalanceCents()), '001250.50');

  const zeroCreditAccount = new Account();
  zeroCreditAccount.credit(parseAmountToCents('0.00'));
  assert.equal(formatBalance(zeroCreditAccount.getBalanceCents()), '001000.00');

  const maxBalanceAccount = new Account(99_999_998);
  maxBalanceAccount.credit(1);
  assert.equal(formatBalance(maxBalanceAccount.getBalanceCents()), '999999.99');
  assert.throws(() => maxBalanceAccount.credit(1), RangeError);
  assert.equal(formatBalance(maxBalanceAccount.getBalanceCents()), '999999.99');
});

test('debits allow available and zero amounts, and leave the balance unchanged when insufficient', () => {
  const account = new Account();
  assert.equal(account.debit(parseAmountToCents('250.50')), true);
  assert.equal(formatBalance(account.getBalanceCents()), '000749.50');

  const exactBalanceAccount = new Account();
  assert.equal(exactBalanceAccount.debit(parseAmountToCents('1000.00')), true);
  assert.equal(formatBalance(exactBalanceAccount.getBalanceCents()), '000000.00');

  const zeroDebitAccount = new Account();
  assert.equal(zeroDebitAccount.debit(parseAmountToCents('0.00')), true);
  assert.equal(formatBalance(zeroDebitAccount.getBalanceCents()), '001000.00');

  const insufficientAccount = new Account();
  assert.equal(insufficientAccount.debit(parseAmountToCents('1000.01')), false);
  assert.equal(formatBalance(insufficientAccount.getBalanceCents()), '001000.00');
});

test('INIT-01 starts each app run with a 1000.00 balance', async () => {
  const output = await runAccountingApp('1\n4\n');
  assertDisplayedBalance(output, '001000.00');
});

test('MENU-01 rejects invalid choices and continues processing the menu', async () => {
  const output = await runAccountingApp('5\n1\n4\n');
  assert.match(output, /Invalid choice, please select 1-4\./);
  assertDisplayedBalance(output, '001000.00');
  assert.equal((output.match(/Account Management System/g) ?? []).length, 3);
  assert.match(output, /Exiting the program\. Goodbye!/);
});

test('BAL-01 displays the current balance without changing it', async () => {
  const output = await runAccountingApp('1\n1\n4\n');
  assert.equal((output.match(/Current balance: 001000\.00/g) ?? []).length, 2);
});

test('CR-01 credits 250.50 and displays the updated balance', async () => {
  const output = await runAccountingApp('2\n250.50\n1\n4\n');
  assert.match(output, /Amount credited\. New balance: 001250\.50/);
  assertDisplayedBalance(output, '001250.50');
});

test('CR-02 credits 0.01 with two-decimal precision', async () => {
  const output = await runAccountingApp('2\n0.01\n1\n4\n');
  assert.match(output, /Amount credited\. New balance: 001000\.01/);
  assertDisplayedBalance(output, '001000.01');
});

test('CR-03 accepts a zero credit without changing the balance', async () => {
  const output = await runAccountingApp('2\n0.00\n1\n4\n');
  assert.match(output, /Amount credited\. New balance: 001000\.00/);
  assertDisplayedBalance(output, '001000.00');
});

test('CR-04 reaches and displays the maximum representable balance', async () => {
  const output = await runAccountingApp('2\n998999.99\n1\n4\n');
  assert.match(output, /Amount credited\. New balance: 999999\.99/);
  assertDisplayedBalance(output, '999999.99');
});

test('DB-01 debits an amount less than the balance', async () => {
  const output = await runAccountingApp('3\n250.50\n1\n4\n');
  assert.match(output, /Amount debited\. New balance: 000749\.50/);
  assertDisplayedBalance(output, '000749.50');
});

test('DB-02 allows a debit equal to the available balance', async () => {
  const output = await runAccountingApp('3\n1000.00\n1\n4\n');
  assert.match(output, /Amount debited\. New balance: 000000\.00/);
  assertDisplayedBalance(output, '000000.00');
});

test('DB-03 rejects an overdraw and preserves the balance', async () => {
  const output = await runAccountingApp('3\n1000.01\n1\n4\n');
  assert.match(output, /Insufficient funds for this debit\./);
  assertDisplayedBalance(output, '001000.00');
});

test('DB-04 accepts a zero debit without changing the balance', async () => {
  const output = await runAccountingApp('3\n0.00\n1\n4\n');
  assert.match(output, /Amount debited\. New balance: 001000\.00/);
  assertDisplayedBalance(output, '001000.00');
});

test('FLOW-01 carries credited balance forward to debit and balance inquiry', async () => {
  const output = await runAccountingApp('2\n250.25\n3\n100.25\n1\n4\n');
  assert.match(output, /Amount credited\. New balance: 001250\.25/);
  assert.match(output, /Amount debited\. New balance: 001150\.00/);
  assertDisplayedBalance(output, '001150.00');
});

test('EXIT-01 exits the menu and displays the goodbye message', async () => {
  const output = await runAccountingApp('4\n');
  assert.match(output, /Exiting the program\. Goodbye!/);
  assert.equal((output.match(/Account Management System/g) ?? []).length, 1);
});

test('STATE-01 initializes a new app run independently of the previous balance', async () => {
  const firstRun = await runAccountingApp('2\n10.00\n4\n');
  const secondRun = await runAccountingApp('1\n4\n');

  assert.match(firstRun, /Amount credited\. New balance: 001010\.00/);
  assertDisplayedBalance(secondRun, '001000.00');
});

test('credits above the balance field limit are rejected without changing the balance', async () => {
  const output = await runAccountingApp('2\n999000.00\n1\n4\n');
  assert.match(output, /Credit would exceed the maximum account balance\./);
  assertDisplayedBalance(output, '001000.00');
});
