# RC2_EXIT_ARG

> An exit rule takes at most one positional value, and needs a threshold: a positional percent, or `points=`, `price=`, or `percent=`.

## What it means

The exit **rules** — `self.stop_loss(...)`, `self.take_profit(...)`, `self.trailing_stop(...)` — register a price level the platform watches tick by tick. Each call describes exactly one level, so it carries exactly one number. Two positional values would be two levels in one rule, and no value at all would be a rule with nothing to trigger on; both are refused rather than guessed.

(These are the exit *rules*. The exit *verbs* — `sell`, `buy_to_cover` — are a different shape with their own diagnostics.)

## Why it happens

A rule registered with no threshold — often a half-finished edit, or an expectation that the platform has a house default:

```raamcode-invalid RC2_EXIT_ARG
class NoThreshold(Strategy):
    trade = Symbol()
    sizing = FixedCapital()

    def execute(self):
        self.stop_loss()
        if self.trade.is_flat:
            self.buy(self.trade)
```

Or two numbers, reading as "stop at 2%, target 5%" — one call cannot say both:

```raamcode-invalid RC2_EXIT_ARG
class TwoValues(Strategy):
    trade = Symbol()
    sizing = FixedCapital()

    def execute(self):
        self.take_profit(5.0, 2.0)
        if self.trade.is_flat:
            self.buy(self.trade)
```

## How to fix it

One rule, one number. Register as many rules as you need — whichever triggers first wins.

```raamcode
class ThreeRules(Strategy):
    stop_pct = Param(2.0, min=0.5, max=10.0)
    trade = Symbol()
    sizing = FixedCapital()

    def execute(self):
        self.stop_loss(self.stop_pct)
        self.take_profit(5.0)
        self.trailing_stop(1.5)
        if self.trade.is_flat:
            self.buy(self.trade)
```

The threshold can be a literal or a `Param` — using a Param is what makes the stop optimizable alongside the rest of the strategy.

## Related

- [Exit Rules](../language/exit-rules)
- [`Param()`](../language/params)
- [`RC2_EXIT_UNIT`](./rc2-exit-unit) — a threshold is present, but its unit keyword is wrong or doubled.
- [`RC2_EXIT_NO_QTY`](./rc2-exit-no-qty) — the exit *verbs*, which is a different rule entirely.
