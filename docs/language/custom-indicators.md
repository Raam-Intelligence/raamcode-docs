# Custom Indicators

Built-in indicators (`SMA`, `EMA`, `RSI`, etc.) cover most needs. When they don't, write your own as a subclass of `Indicator`.

```raamcode
class MySMA(Indicator):
    """Simple moving average."""
    period = Param(20, min=2, max=200)
    buffer = Series(period)

    def compute(self, close):
        self.buffer.add(close)
        if not self.is_ready:
            return 0
        return sum(self.buffer) / len(self.buffer)
```

A custom indicator is a class that:

- Inherits from `Indicator` (not `Strategy`).
- Declares `Param()`s and `Series()` buffers at class level.
- Implements `compute(self, <input1>, <input2>, ...)` — the parameter names declare what the indicator consumes.

## `compute()` signature

The parameter names in `compute()` determine the input. Allowed names:

| Name | Maps to |
|---|---|
| `close` | Source's close price. |
| `open` | Source's open. |
| `high` | Source's high. |
| `low` | Source's low. |
| `volume` | Source's volume. |

```python
def compute(self, close):                 # consumes close
def compute(self, high, low):             # consumes high and low
def compute(self, open, high, low, close, volume):  # full OHLCV
```

Any other parameter name → `RC2_IND_COMPUTE_SIG`.

## `Series(capacity)` — rolling buffers

A `Series` is a fixed-size, FIFO buffer. Sized by a `Param` (so the capacity is optimizable).

```python
buffer = Series(period)         # capacity = self.period
```

The buffer is bounded by the param's `max`, not its `default` — the platform pre-allocates worst-case to avoid resizing.

### Series API

| Method | Returns | Notes |
|---|---|---|
| `series.add(value)` | None | Append a new value. Drops oldest if at capacity. |
| `series[i]` | value | Index from oldest (0) to newest. |
| `len(series)` | int | Current size. |
| `sum(series)` | decimal | Sum of all values. |
| `min(series)` / `max(series)` | decimal | Smallest / largest value. |
| `stddev(series)` | decimal | Population standard deviation. `0` below 2 values. |
| `series.bars_since_max()` | int | Bars since the highest value. |
| `series.bars_since_min()` | int | Bars since the lowest value. |

`stddev` is a **function**, like `sum` / `len` / `min` / `max` — `stddev(self.buffer)` compiles, `self.buffer.stddev()` is `RC2_IND_COMPUTE`. Only `bars_since_max()` / `bars_since_min()` are method calls on the series.

## `self.is_ready`

True once **all** Series in the indicator have reached capacity. Most indicators return `0` (or a sentinel) until ready; the platform suppresses signals during the indicator's own warmup phase regardless.

```python
def compute(self, close):
    self.buffer.add(close)
    if not self.is_ready:
        return 0
    return sum(self.buffer) / len(self.buffer)
```

## Single-value vs multi-value

Return a number to make the indicator single-valued (`SMA`, `RSI`, etc.) — usable with `>`, `<`, `crossed_above`, `crossed_below`:

```python
return sum(self.buffer) / len(self.buffer)
```

Return a dict to make it multi-valued (`Aroon`-style). Field names become attributes you access from a strategy:

```python
return {"up": up_value, "down": down_value, "oscillator": up_value - down_value}
```

**Mixing** scalar and dict returns in the same `compute()` is `RC2_IND_MIXED_RETURN`. Pick one shape per indicator.

## Where custom indicators live

You can use a custom indicator inline in a strategy file (same file) or publish it to your organization's catalog so other strategies can `SMA`-style import it by name. Org catalog publishing is covered in the platform docs.

## Example: TR (True Range)

```raamcode
class TR(Indicator):
    """True Range — max of (high-low), |high-prev_close|, |low-prev_close|."""
    period = Param(2, min=2, max=100)
    prev_close_buffer = Series(period)

    def compute(self, high, low, close):
        self.prev_close_buffer.add(close)
        if not self.is_ready:
            return 0
        prev_close = self.prev_close_buffer[0]
        return max(high - low, abs(high - prev_close), abs(low - prev_close))
```

A `Series` capacity must reference a declared `Param` (optionally offset by an integer, `Series(period + 1)`). A bare `Series(2)` is [`RC2_IND_SERIES`](../errors/rc2-ind-series).

Use it from a strategy in the same file:

```raamcode
class TR(Indicator):
    """True Range — max of (high-low), |high-prev_close|, |low-prev_close|."""
    period = Param(2, min=2, max=100)
    prev_close_buffer = Series(period)

    def compute(self, high, low, close):
        self.prev_close_buffer.add(close)
        if not self.is_ready:
            return 0
        prev_close = self.prev_close_buffer[0]
        return max(high - low, abs(high - prev_close), abs(low - prev_close))

class VolatilityEntry(Strategy):
    trade = Symbol()
    sizing = FixedCapital()

    def execute(self):
        tr = TR(2, on=self.trade)
        if tr.value > self.trade.close * 0.03 and self.trade.is_flat:
            self.buy(self.trade, reason="High-volatility entry")
```

## Common diagnostics

| Code | What it means |
|---|---|
| `RC2_IND_NO_COMPUTE` | Indicator class missing `compute()` method. |
| `RC2_IND_COMPUTE_SIG` | `compute()` has an invalid parameter name. |
| `RC2_IND_COMPUTE` | `compute()` body contains a disallowed construct. |
| `RC2_IND_BODY` | Class body contains something other than `Param`, `Series`, or allowed declarations. |
| `RC2_IND_PARAM` | Param used incorrectly inside an indicator. |
| `RC2_IND_SERIES` | `Series()` declared incorrectly. |
| `RC2_IND_SERIES_CAPACITY` | `Series` capacity isn't a `Param`. |
| `RC2_IND_MIXED_RETURN` | `compute()` returns both scalar and dict in different paths. |
| `RC2_IND_INCONSISTENT_OUTPUTS` | Dict returns have inconsistent key sets across paths. |
| `RC2_IND_METHOD` | Disallowed method defined on an `Indicator`. |
