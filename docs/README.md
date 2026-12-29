# COBOL Account Management System

## Purpose

This program provides a simple, interactive account manager. Its account logic can be used to model a student account balance, but the current implementation stores only one balance and does not associate it with a student ID or other student details.

## COBOL files

### `src/cobol/main.cob` — `MainProgram`

Provides the command-line menu and dispatches user choices to `Operations`.

- Displays options to view the balance, credit the account, debit the account, or exit.
- Calls `Operations` with `TOTAL`, `CREDIT`, or `DEBIT` according to the selection.
- Repeats until the user selects exit; displays a message for an invalid menu choice.

### `src/cobol/operations.cob` — `Operations`

Implements the account actions and their prompts and messages.

- `TOTAL`: reads and displays the current balance.
- `CREDIT`: accepts an amount, reads the balance, adds the amount, writes the updated balance, and displays it.
- `DEBIT`: accepts an amount and checks the available balance. If sufficient, it subtracts and saves the amount; otherwise, it displays an insufficient-funds message without saving a debit.

### `src/cobol/data.cob` — `DataProgram`

Stores the account balance and provides the read/write interface used by `Operations`.

- `READ`: copies the stored balance to the caller's balance field.
- `WRITE`: copies the caller's balance into storage.
- Initializes the stored balance to `1000.00`.

## Student-account business rules and limitations

- The account starts with a balance of **1000.00**.
- A debit is allowed only when the requested amount is no greater than the current balance; an insufficient-funds debit leaves the stored balance unchanged.
- Credits are added to the balance. The program does not validate that a credit amount is positive.
- The program does not validate that a debit amount is positive. In particular, a negative debit amount is not rejected by the insufficient-funds check.
- Amounts and balances use COBOL numeric fields with six integer digits and two implied decimal places (`PIC 9(6)V99`).
- The balance is held in working storage and is not persisted between program runs.
- There is one shared account balance; student identity, separate student accounts, transaction history, and account-specific authorization are not implemented.

## Sequence diagram

```mermaid
sequenceDiagram
    actor User
    participant Main as MainProgram
    participant Ops as Operations
    participant Data as DataProgram

    Note over Data: Initialize balance to 1000.00
    loop Until user selects Exit
        Main->>User: Display menu
        User->>Main: Enter menu choice
        alt View balance
            Main->>Ops: TOTAL
            Ops->>Data: READ balance
            Data-->>Ops: Current balance
            Ops-->>User: Display balance
        else Credit account
            Main->>Ops: CREDIT
            Ops->>User: Prompt for credit amount
            User-->>Ops: Enter amount
            Ops->>Data: READ balance
            Data-->>Ops: Current balance
            Ops->>Ops: Add amount to balance
            Ops->>Data: WRITE updated balance
            Data-->>Ops: Save balance
            Ops-->>User: Display updated balance
        else Debit account
            Main->>Ops: DEBIT
            Ops->>User: Prompt for debit amount
            User-->>Ops: Enter amount
            Ops->>Data: READ balance
            Data-->>Ops: Current balance
            alt Sufficient funds
                Ops->>Ops: Subtract amount from balance
                Ops->>Data: WRITE updated balance
                Data-->>Ops: Save balance
                Ops-->>User: Display updated balance
            else Insufficient funds
                Ops-->>User: Display insufficient-funds message
            end
        else Exit
            Main->>Main: Stop menu loop
            Main-->>User: Display goodbye message
        else Invalid choice
            Main-->>User: Display invalid-choice message
        end
    end
```
