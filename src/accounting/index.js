'use strict';

const readline = require('node:readline');

const INITIAL_BALANCE_CENTS = 100_000;
const MAX_BALANCE_CENTS = 99_999_999;

function assertValidCents(value) {
  if (!Number.isSafeInteger(value) || value < 0 || value > MAX_BALANCE_CENTS) {
    throw new RangeError('Amount must be between 0.00 and 999999.99.');
  }
}

function parseAmountToCents(input) {
  const match = /^(\d{1,6})(?:\.(\d{1,2}))?$/.exec(input.trim());
  if (!match) {
    return null;
  }

  const whole = Number(match[1]);
  const fraction = Number((match[2] ?? '').padEnd(2, '0'));
  const cents = whole * 100 + fraction;
  return cents <= MAX_BALANCE_CENTS ? cents : null;
}

function formatBalance(cents) {
  const whole = Math.floor(cents / 100).toString().padStart(6, '0');
  const fraction = (cents % 100).toString().padStart(2, '0');
  return `${whole}.${fraction}`;
}

class Account {
  #balanceCents;

  constructor(initialBalanceCents = INITIAL_BALANCE_CENTS) {
    assertValidCents(initialBalanceCents);
    this.#balanceCents = initialBalanceCents;
  }

  getBalanceCents() {
    return this.#balanceCents;
  }

  credit(amountCents) {
    assertValidCents(amountCents);
    if (amountCents > MAX_BALANCE_CENTS - this.#balanceCents) {
      throw new RangeError('Credit would exceed the maximum account balance.');
    }
    this.#balanceCents += amountCents;
  }

  debit(amountCents) {
    assertValidCents(amountCents);
    if (this.#balanceCents < amountCents) {
      return false;
    }
    this.#balanceCents -= amountCents;
    return true;
  }
}

async function runApp({ input = process.stdin, output = process.stdout } = {}) {
  const rl = readline.createInterface({ input, crlfDelay: Infinity });
  const lines = rl[Symbol.asyncIterator]();
  const ask = async (prompt) => {
    output.write(prompt);
    const result = await lines.next();
    return result.done ? null : result.value;
  };
  const account = new Account();

  const promptForAmount = async (prompt) => {
    while (true) {
      const inputValue = await ask(`${prompt}\n`);
      if (inputValue === null) {
        return null;
      }
      const amountCents = parseAmountToCents(inputValue);
      if (amountCents !== null) {
        return amountCents;
      }
      output.write('Invalid amount. Enter a non-negative amount with up to 6 integer digits and 2 decimal places.\n');
    }
  };

  try {
    let running = true;
    while (running) {
      output.write([
        '--------------------------------',
        'Account Management System',
        '1. View Balance',
        '2. Credit Account',
        '3. Debit Account',
        '4. Exit',
        '--------------------------------',
      ].join('\n') + '\n');

      const choice = await ask('Enter your choice (1-4):\n');
      if (choice === null) {
        break;
      }

      switch (choice.trim()) {
        case '1':
          output.write(`Current balance: ${formatBalance(account.getBalanceCents())}\n`);
          break;
        case '2': {
          const amountCents = await promptForAmount('Enter credit amount:');
          if (amountCents === null) {
            running = false;
            break;
          }
          try {
            account.credit(amountCents);
            output.write(`Amount credited. New balance: ${formatBalance(account.getBalanceCents())}\n`);
          } catch (error) {
            if (!(error instanceof RangeError)) {
              throw error;
            }
            output.write('Credit would exceed the maximum account balance.\n');
          }
          break;
        }
        case '3': {
          const amountCents = await promptForAmount('Enter debit amount:');
          if (amountCents === null) {
            running = false;
            break;
          }
          if (account.debit(amountCents)) {
            output.write(`Amount debited. New balance: ${formatBalance(account.getBalanceCents())}\n`);
          } else {
            output.write('Insufficient funds for this debit.\n');
          }
          break;
        }
        case '4':
          running = false;
          break;
        default:
          output.write('Invalid choice, please select 1-4.\n');
      }
    }

    output.write('Exiting the program. Goodbye!\n');
  } finally {
    rl.close();
  }
}

if (require.main === module) {
  runApp().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}

module.exports = { Account, formatBalance, parseAmountToCents, runApp };
