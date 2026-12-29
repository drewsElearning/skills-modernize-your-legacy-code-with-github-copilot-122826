# Node.js Test Results

## Test run

- Application directory: `src/accounting`
- Test command: `npm test`
- Test framework: Node.js built-in test runner (`node --test`)
- Result: **18 passed, 0 failed**

## Test cases and results

| Test | Scenario | Result |
|---|---|---|
| Unit: amount parsing | Parses decimal values as integer cents; accepts the maximum unsigned COBOL amount; rejects negative, out-of-range, and over-precision inputs. | **Pass** |
| Unit: credits | Adds exact cents, allows zero credit, reaches the maximum balance, and rejects overflow without changing the balance. | **Pass** |
| Unit: debits | Allows amounts up to the available balance, including zero and the exact balance; insufficient funds do not change the balance. | **Pass** |
| INIT-01 | A new application run starts with a `1000.00` balance. | **Pass** |
| MENU-01 | Invalid menu choice displays an error, then the menu continues to accept valid choices. | **Pass** |
| BAL-01 | Balance inquiry displays the current balance without changing it. | **Pass** |
| CR-01 | Crediting `250.50` updates the balance to `1250.50`. | **Pass** |
| CR-02 | Crediting `0.01` updates the balance to `1000.01`. | **Pass** |
| CR-03 | Crediting zero leaves the balance at `1000.00`. | **Pass** |
| CR-04 | Crediting `998999.99` reaches the maximum balance of `999999.99`. | **Pass** |
| DB-01 | Debiting `250.50` updates the balance to `749.50`. | **Pass** |
| DB-02 | Debiting the exact balance succeeds and leaves `0.00`. | **Pass** |
| DB-03 | Debiting `1000.01` is rejected and leaves `1000.00` unchanged. | **Pass** |
| DB-04 | Debiting zero leaves the balance at `1000.00`. | **Pass** |
| FLOW-01 | Credit `250.25`, debit `100.25`, then view balance; final balance is `1150.00`. | **Pass** |
| EXIT-01 | Selecting Exit ends the menu loop and displays the goodbye message. | **Pass** |
| STATE-01 | A new application run starts at `1000.00`, independent of a previous run's credited balance. | **Pass** |
| Additional: credit overflow | A credit that would exceed `999999.99` is rejected and leaves the balance unchanged. | **Pass** |

## Application smoke run

- Command: `printf '1\n4\n' | npm start`
- Result: **Pass**
- Observed output: displayed the menu, showed the starting balance as `001000.00`, and exited with the goodbye message.
