# Exit Rules

Exit rules are **function calls**, not assignments. They register a price-based exit that the platform checks tick-by-tick — not just on bar close.

```python
self.stop_loss(2.0)          # exit if drawdown ≥ 2% from entry
self.take_profit(5.0)        # exit if gain ≥ 5% from entry
self.trailing_stop(1.5)      # trail 1.5% from peak (long) or trough (short)
```

A bare positional value means **percent from entry**. The unit is the keyword, so the same rules also take an absolute distance or an absolute level:

```python
self.stop_loss(2.0)             # 2% below entry (long)
self.stop_loss(percent=2.0)     # the same thing, spelled out
self.stop_loss(points=5)        # 5 points below entry
self.stop_loss(price=412.50)    # an absolute price level
```

`trailing_stop` is percent-only — it is a percent-of-peak trail distance, so `points=` and `price=` are not defined for it and raise [`RC2_EXIT_UNIT`](../errors/rc2-exit-unit).

::: danger Assigning instead of calling fails SILENTLY
```python
self.stop_loss = 2.0   # ❌ — no error, and NO STOP IS SET
self.stop_loss(2.0)    # ✅
```
`stop_loss` is not a reserved name, so the assignment is accepted as an ordinary persistent-state slot called `stop_loss` holding `2.0`. Nothing warns you; the position simply runs without a stop. This is the most expensive typo on this page — exit rules are **registered by calling them**, never set by assignment.
:::

## When they fire

Exit rules are checked tick-by-tick by the platform — not just on bar close. That means your stop fires the **moment** price touches it, not at the next bar's open.

| Rule | Triggers when | Fills at |
|---|---|---|
| `stop_loss(p)` | Long: low ≤ entry × (1 − p/100). Short: high ≥ entry × (1 + p/100). | The trigger price. |
| `take_profit(p)` | Long: high ≥ entry × (1 + p/100). Short: low ≤ entry × (1 − p/100). | The trigger price. |
| `trailing_stop(p)` | Long: low ≤ peak × (1 − p/100). Short: high ≥ trough × (1 + p/100). | The trigger price. |

When an exit rule fires, the position closes at the trigger price and `execute()` **does not run** for that bar (the exit happened mid-bar — there's no closed bar to react to yet).

## Dynamic exits

Exit rules can be re-registered every bar with different values. The most recent call wins.

```raamcode
class Tightening(Strategy):
    trade = Symbol()
    sizing = FixedCapital()
    bars_in_pos = 0

    def execute(self):
        # Count bars in position with persistent state
        if self.trade.is_long:
            self.bars_in_pos = self.bars_in_pos + 1
        else:
            self.bars_in_pos = 0

        # Tighten the trailing stop after 20 bars in position
        if self.trade.is_long and self.bars_in_pos > 20:
            self.trailing_stop(1.0)
        elif self.trade.is_long:
            self.trailing_stop(2.0)

        self.stop_loss(3.0)   # always active

        if self.trade.is_flat:
            self.buy(self.trade)
```

Exit rules registered on bar T take effect from bar T+1 onward.

## Multiple rules

You can register all three at once. The first to trigger wins.

```python
self.stop_loss(2.0)
self.take_profit(5.0)
self.trailing_stop(1.5)
```

If two trigger on the same tick (extremely rare; usually requires a gap), the order is: `stop_loss` → `trailing_stop` → `take_profit`.

## Manual exits vs. rule exits

Rule exits (`stop_loss`, etc.) fire intra-bar at the trigger price. Manual exits (`self.sell()`, `self.buy_to_cover()`) fire at the next bar's open. Use rules for risk management, manual exits for indicator-driven decisions.

```raamcode
class RuleAndManual(Strategy):
    trade = Symbol()
    sizing = FixedCapital()

    def execute(self):
        rsi = RSI(14, on=self.trade)

        # Risk management — always on
        self.stop_loss(3.0)

        if rsi.crossed_above(30) and self.trade.is_flat:
            self.buy(self.trade)

        # Indicator-driven exit
        if self.trade.is_long and rsi.crossed_below(70):
            self.sell(self.trade, self.trade.position, reason="RSI exit")
```

## Common diagnostics

| Code | What it means |
|---|---|
| [`RC2_EXIT_ARG`](../errors/rc2-exit-arg) | Exit rule called with the wrong number of positional args, or with no threshold. |
| [`RC2_EXIT_UNIT`](../errors/rc2-exit-unit) | A stale keyword (`pct`, `pts`, `unit`, `dollars`), two unit sources at once, or `points=`/`price=` on `trailing_stop`. |

There is deliberately **no** diagnostic for `self.stop_loss = 2.0` — see the danger note above. Nothing catches it but reading your own code.
