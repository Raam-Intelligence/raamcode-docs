# RC2_PARAM_UNKNOWN_KWARG

> `Param '<name>'` does not accept that keyword argument. Valid: `min`, `max`, `opt_min`, `opt_max`, `opt_step`.

## What it means

`Param()` takes a default plus exactly five keywords: `min` and `max` (hard bounds), `opt_min`, `opt_max`, `opt_step` (the optimizer grid). Anything else is refused.

**This one used to be silent.** Before the kwarg set was closed, an unrecognised keyword was dropped on the floor: `Param(5, mni=2)` compiled clean, the Param had *no* lower bound, and the optimizer happily swept below the value the author thought they had fenced off. A bound that is silently ignored is indistinguishable from a bound that was never written — except in the results, months later. So a misspelled keyword now fails the compile.

## Why it happens

A transposed letter. This is the exact case the old behaviour hid:

```raamcode-invalid RC2_PARAM_UNKNOWN_KWARG
class TypoKwarg(Strategy):
    period = Param(20, mni=2, max=200)
    trade = Symbol()
    sizing = FixedCapital()

    def execute(self):
        sma = SMA(self.period, on=self.trade)
        if sma.value > 0 and self.trade.is_flat:
            self.buy(self.trade)
```

Or a plausible name the language doesn't use — the optimizer keywords all carry the `opt_` prefix:

```raamcode-invalid RC2_PARAM_UNKNOWN_KWARG
class InventedKwarg(Strategy):
    period = Param(20, min=2, max=200, step=5)
    trade = Symbol()
    sizing = FixedCapital()

    def execute(self):
        sma = SMA(self.period, on=self.trade)
        if sma.value > 0 and self.trade.is_flat:
            self.buy(self.trade)
```

## How to fix it

Spell the five exactly. All of them are optional, and any subset is fine.

```raamcode
class AllKwargs(Strategy):
    period = Param(20, min=2, max=200, opt_min=5, opt_max=50, opt_step=5)
    trade = Symbol()
    sizing = FixedCapital()

    def execute(self):
        sma = SMA(self.period, on=self.trade)
        if sma.value > 0 and self.trade.is_flat:
            self.buy(self.trade)
```

There is no `description=`, `label=`, or `unit=`. What the reader sees in the UI is the Param's name, so name it for a human.

## Related

- [`Param()`](../language/params)
- [`RC2_SYMBOL_UNKNOWN_KWARG`](./rc2-symbol-unknown-kwarg) — the identical story for `Symbol()`.
- [`RC2_PARAM_DEFAULT`](./rc2-param-default) — keywords are fine, but the default is missing.
