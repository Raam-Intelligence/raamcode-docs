# RC2_EXIT_UNIT

> An exit rule takes exactly one unit: a bare positional value (percent), or `percent=`, `points=`, `price=`. `trailing_stop` is percent-only.

## What it means

On an exit rule, **the keyword is the unit** — the way `timedelta(days=…)` works. `percent=` (or a bare positional) is a percentage from entry, `points=` is a distance in price units from entry, `price=` is an absolute level that ignores the entry price entirely. One threshold, one unit; the transpiler refuses a stale spelling, a second unit, or a unit that doesn't exist for the rule you called.

`self.trailing_stop()` is the special case: it trails a **percent of the peak** (or trough, when short). `points=` and `price=` have no meaning against a moving peak, so they are rejected rather than approximated.

## Why it happens

An abbreviation or an older spelling — `pct=`, `pts=`, `unit=`, `dollars=` are all called out by name so the message can teach the right one:

```raamcode-invalid RC2_EXIT_UNIT
class StaleKeyword(Strategy):
    trade = Symbol()
    sizing = FixedCapital()

    def execute(self):
        self.stop_loss(pct=2.0)
        if self.trade.is_flat:
            self.buy(self.trade)
```

Two units in one call — usually a bare positional left behind when a keyword was added:

```raamcode-invalid RC2_EXIT_UNIT
class TwoUnits(Strategy):
    trade = Symbol()
    sizing = FixedCapital()

    def execute(self):
        self.stop_loss(2.0, points=5)
        if self.trade.is_flat:
            self.buy(self.trade)
```

And a points-based trail, which reads perfectly well and simply isn't defined:

```raamcode-invalid RC2_EXIT_UNIT
class PointsTrail(Strategy):
    trade = Symbol()
    sizing = FixedCapital()

    def execute(self):
        self.trailing_stop(points=5)
        if self.trade.is_flat:
            self.buy(self.trade)
```

## How to fix it

Pick the unit that matches what you actually mean, and give it once.

```raamcode
class Units(Strategy):
    trade = Symbol()
    sizing = FixedCapital()

    def execute(self):
        self.stop_loss(points=5)         # 5 price points below entry (long)
        self.take_profit(price=450.0)    # absolute level, entry-independent
        self.trailing_stop(1.5)          # 1.5% from the peak — percent only
        if self.trade.is_flat:
            self.buy(self.trade)
```

A bare positional is always percent, so `self.stop_loss(2.0)` and `self.stop_loss(percent=2.0)` are the same rule. Dollar-denominated thresholds are not a unit yet — express them as points or as a price level.

## Related

- [Exit Rules](../language/exit-rules)
- [`RC2_EXIT_ARG`](./rc2-exit-arg) — no threshold at all, or more than one positional value.
- [`RC2_EXIT_NO_KWARGS`](./rc2-exit-no-kwargs) — the exit *verbs*, where kwargs are the thing that isn't allowed.
