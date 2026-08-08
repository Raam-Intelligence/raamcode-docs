# RC2_SYMBOL_BROKER

> `Symbol()`'s `broker=` must be a string literal.

## What it means

`broker=` locks a slot to one broker. Like the ticker, it is a **compile-time constraint** — it is emitted as a `RequiredBroker` attribute on the compiled strategy and enforced when a subscriber binds the slot. A bare identifier or a variable cannot be read at compile time, so the transpiler refuses it instead of compiling a slot that silently accepts any broker.

Note what this diagnostic does **not** check: the transpiler does not know the platform's broker list. Any string literal compiles — a broker name that doesn't exist fails later, when the slot is bound, not here.

## Why it happens

The quotes are missing, so the broker name parses as an identifier:

```raamcode-invalid RC2_SYMBOL_BROKER
class UnquotedBroker(Strategy):
    trade = Symbol("SPY", broker=tradestation)
    sizing = FixedCapital()

    def execute(self):
        if self.trade.is_flat:
            self.buy(self.trade)
```

This bites hardest right after a session declaration, because sessions *are* written unquoted (`session=USEquityDaily` is an identifier the catalog resolves) while brokers are plain strings.

## How to fix it

Quote the broker name.

```raamcode
class BrokerLocked(Strategy):
    trade = Symbol("SPY", broker="tradestation", session=USEquityDaily)
    sizing = FixedCapital()

    def execute(self):
        if self.trade.is_flat:
            self.buy(self.trade)
```

If the strategy doesn't actually depend on a particular broker, leave `broker=` off — an unconstrained slot is bindable by more subscribers.

## Related

- [`Symbol()`](../language/symbols)
- [Sessions](../language/sessions) — the one `Symbol()` argument that is an identifier, not a string.
- [`RC2_SYMBOL_TICKER`](./rc2-symbol-ticker) — the same rule for the ticker.
