# RC2_SYMBOL_TICKER

> `Symbol()`'s ticker must be a string literal, and may be given either positionally or as `ticker=` — not both.

## What it means

A ticker on a `Symbol()` is a **compile-time constraint**, not a runtime value: it is baked into the compiled strategy as a `RequiredTicker` attribute that the binder enforces when a subscriber deploys. So it has to be readable at compile time — a plain string literal. A bare name, a variable, or an expression can't be one, and the transpiler refuses rather than leaving the slot unconstrained.

The same diagnostic covers the second shape: naming the ticker twice, once positionally and once through `ticker=`. There is no rule for which one wins, so neither does.

## Why it happens

Most often, the quotes are simply missing — the ticker looks like an identifier:

```raamcode-invalid RC2_SYMBOL_TICKER
class Unquoted(Strategy):
    trade = Symbol(SPY)
    sizing = FixedCapital()

    def execute(self):
        if self.trade.is_flat:
            self.buy(self.trade)
```

The other shape is an edit that never finished — the positional form was left in place while `ticker=` was added:

```raamcode-invalid RC2_SYMBOL_TICKER
class TickerTwice(Strategy):
    trade = Symbol("SPY", ticker="SPY")
    sizing = FixedCapital()

    def execute(self):
        if self.trade.is_flat:
            self.buy(self.trade)
```

## How to fix it

Quote the ticker, and give it exactly once — positionally or as `ticker=`, your choice.

```raamcode
class Locked(Strategy):
    trade = Symbol("SPY")
    sizing = FixedCapital()

    def execute(self):
        if self.trade.is_flat:
            self.buy(self.trade)
```

The keyword form is identical in meaning, and is the one to use when you are also pinning a session or a broker:

```raamcode
class LockedKwarg(Strategy):
    trade = Symbol(ticker="SPY", session=USEquityDaily)
    sizing = FixedCapital()

    def execute(self):
        if self.trade.is_flat:
            self.buy(self.trade)
```

If the point was to let the subscriber choose the instrument, drop the ticker entirely — `Symbol()` is the fully open slot, and the more you leave unset the more reusable the strategy is.

## Related

- [`Symbol()`](../language/symbols)
- [`RC2_SYMBOL_EXTRA_POSITIONAL`](./rc2-symbol-extra-positional) — a *second* positional arg, rather than a non-literal first one.
- [`RC2_SYMBOL_UNKNOWN_KWARG`](./rc2-symbol-unknown-kwarg) — a misspelled `ticker=` lands there instead.
