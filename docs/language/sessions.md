# Sessions

A `Session` declares **when the market is open and how bars are sliced**. Strategies reference sessions by class name via `Symbol(session=...)`; the platform uses the session to fetch broker data and align bar timestamps across venues.

```raamcode
class USEquityHourly(Session):
    """US Equities — hourly bars during the regular session."""
    timezone = "America/New_York"
    days = ["mon", "tue", "wed", "thu", "fri"]
    bars = [
        ("09:30", "10:30"),
        ("10:30", "11:30"),
        ("11:30", "12:30"),
        ("12:30", "13:30"),
        ("13:30", "14:30"),
        ("14:30", "15:30"),
        ("15:30", "16:00"),
    ]
    broker = {
        "tradestation": {"sessionTemplate": "Default", "unit": "Minute", "interval": "60"},
    }
```

## Required fields

| Field | Type | Notes |
|---|---|---|
| `timezone` | string | IANA timezone name (e.g. `"America/New_York"`, `"Asia/Jerusalem"`). Governs the session's bar windows **and** the wall clock strategies read from this session's symbols via [`timestamp`](./ohlcv#bar-time). |
| `days` | list of strings | Lowercase 3-letter abbreviations: `"mon"`, `"tue"`, `"wed"`, `"thu"`, `"fri"`, `"sat"`, `"sun"`. |
| `bars` | list of `(start, end)` tuples | Each bar's open and close times in `"HH:MM"` format, in the session's timezone. |

## Optional fields

| Field | Type | Notes |
|---|---|---|
| `broker` | dict | Broker-specific parameters used when fetching data. Keys are broker names (`"tradestation"`, etc.). |

The `broker` dict is a pass-through to the broker's data API. Different brokers want different fields — consult the broker's documentation.

## Bar tuples are explicit

There is no interval shorthand — every bar window is written out as an explicit `(start, end)` tuple. A 30-minute session lists all 13 bars:

```raamcode
class USEquity30Min(Session):
    """30-minute bars, US equity. 13 bars/day."""
    timezone = "America/New_York"
    days = ["mon", "tue", "wed", "thu", "fri"]
    bars = [
        ("09:30", "10:00"), ("10:00", "10:30"), ("10:30", "11:00"), ("11:00", "11:30"),
        ("11:30", "12:00"), ("12:00", "12:30"), ("12:30", "13:00"), ("13:00", "13:30"),
        ("13:30", "14:00"), ("14:00", "14:30"), ("14:30", "15:00"), ("15:00", "15:30"),
        ("15:30", "16:00"),
    ]
    broker = {"tradestation": {"sessionTemplate": "Default", "unit": "Minute", "interval": "30"}}
```

Explicit tuples keep a session a pure, reviewable declaration — the list you read is exactly the bar schedule the platform trades on, with nothing generated behind your back.

## Daily and longer

For daily bars, use a single tuple:

```raamcode
class USEquityDaily(Session):
    """US Equities — one daily bar."""
    timezone = "America/New_York"
    days = ["mon", "tue", "wed", "thu", "fri"]
    bars = [("09:30", "16:00")]
    broker = {"tradestation": {"sessionTemplate": "Default", "unit": "Daily", "interval": "1"}}
```

Weekly and monthly bars are broker pass-through — the session declares the trading calendar and the `broker` dict tells the broker to return aggregated bars.

The platform catalog also ships `Daily1615` — daily bars over a Mon–Fri **09:30–16:15 ET** window, covering the cash-index/VIX settlement window (e.g. `$SPX.X`, `$VIX.X`, which keep printing until 16:15):

```python
trade = Symbol(session=Daily1615)
```

Use `USEquityDaily` for ordinary stocks and ETFs; use `Daily1615` when the instrument settles at 16:15.

## Why declare sessions at all?

Two reasons.

1. **Determinism.** A backtest needs to know "what counts as a bar" without depending on broker-specific defaults that can change.
2. **Cross-venue alignment.** When two symbols on different brokers share a session, their bars are aligned to the same wall-clock timestamps — multi-symbol strategies work consistently.

The session is the universal bar-timing contract. Strategies stay broker-agnostic; sessions resolve to broker-specific fetch parameters at deploy time.

## Where sessions live

Sessions are declared once in your organization's catalog and referenced by class name. You don't redeclare them in every strategy — `trade = Symbol(session=USEquityDaily)` is a lookup, not a declaration.

## Common diagnostics

| Code | What it means |
|---|---|
| `RC2_UNKNOWN_SESSION` | Session class in `Symbol(session=...)` doesn't resolve to a declared session. |
