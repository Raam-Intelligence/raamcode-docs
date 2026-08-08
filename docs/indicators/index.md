# Indicator Catalog

Built-in indicators ship with the platform. Custom indicators (see [Custom Indicators](../language/custom-indicators)) can be defined inline or published to your organization's catalog.

The platform seeds **26** indicators. Every one of them is callable from RaamCode, and every one has a page below.

| Indicator | Chart label | Output | Common use |
|---|---|---|---|
| [`SMA`](./sma) | Simple Moving Average | single decimal | Trend baseline, crossover signals. |
| [`EMA`](./ema) | Exponential Moving Average | single decimal | Faster-reacting trend baseline. |
| [`WMA`](./wma) | Weighted Moving Average | single decimal | Linearly-weighted trend baseline. |
| [`RSI`](./rsi) | Relative Strength Index | single decimal | Overbought / oversold (mean reversion). |
| [`MACD`](./macd) | MACD | `.line`, `.signal`, `.histogram` | Trend momentum (EMA difference). |
| [`Momentum`](./momentum) | Momentum | single decimal | Absolute momentum, trend confirmation. |
| [`ROC`](./roc) | Rate of Change | single decimal | Percentage momentum. |
| [`PriceOscillator`](./priceoscillator) | Price Oscillator | single decimal | Fast SMA minus slow SMA. |
| [`PercentPriceOscillator`](./percentpriceoscillator) | Percent Price Oscillator | single decimal | The same gap as a percentage — portable thresholds. |
| [`StochasticClose`](./stochasticclose) | Stochastic Close | single decimal | Close-only stochastic oscillator, 0–100. |
| [`WilliamsClose`](./williamsclose) | Williams Close | single decimal | Williams %R variant on closes, −100–0. |
| [`CCI`](./cci) | Commodity Channel Index | single decimal | Overbought / oversold on typical price. |
| [`BollingerBands`](./bollinger-bands) | Bollinger Bands | `.upper`, `.mid`, `.lower` | Mean reversion, volatility squeeze. |
| [`DonchianHigh`](./donchianhigh) | Donchian High | single decimal | Breakout level — rolling maximum close. |
| [`DonchianLow`](./donchianlow) | Donchian Low | single decimal | Trailing exit level — rolling minimum close. |
| [`DonchianMid`](./donchianmid) | Donchian Mid | single decimal | Mean-reversion target — channel midpoint. |
| [`PriceChannelWidth`](./pricechannelwidth) | Price Channel Width | single decimal | Channel width in price units (max − min of closes). |
| [`ATR`](./atr) | Average True Range | single decimal | Volatility (true range). |
| [`StdDev`](./stddev) | Standard Deviation | single decimal | Volatility, custom bands. |
| [`VolatilityStdDev`](./volatilitystddev) | Annualized Volatility | single decimal | Volatility regime filter — stddev of log returns × √252. |
| [`NormalizedRange`](./normalizedrange) | Normalized Range | single decimal | Channel width as a percentage — comparable across instruments. |
| [`Aroon`](./aroon) | Aroon | `.up`, `.down`, `.oscillator` | Trend-strength + direction. |
| [`TrendIntensity`](./trendintensity) | Trend Intensity | single decimal | Percentage stretch of price from its SMA. |
| [`MADeviation`](./madeviation) | MA Deviation | single decimal | Absolute distance between price and its SMA. |
| [`Signals`](./signals) | Crossover Signals | single decimal | Fast MA that draws triangles on price/MA crossovers. |
| [`Volume`](./volume) | Volume | single decimal | Per-bar volume, tinted by candle direction. |

::: tip Identifier vs. label
The **Indicator** column is the identifier a strategy writes — `PriceOscillator(12, 26, on=self.trade)`. The **Chart label** column is the human name the chart's indicator picker shows for the same thing. They are two names for one indicator, and only the identifier is valid in RaamCode source; a label with spaces was never a callable name.
:::

## How to read each page

Every indicator page has the same shape:

1. **Signature** — exact constructor with required and optional args.
2. **Formula** — what it computes, in math.
3. **Warmup** — how many bars before output is valid, and what it reports until then.
4. **Reading the value** — single-value vs multi-value access.
5. **Example** — minimal strategy using it.
6. **Notes** — edge cases, common bugs.

## Declaration convention

All indicators are constructed at the **top of `execute()`**. The transpiler hoists them so every bar feeds the indicator — not just bars where a conditional fires.

```raamcode
class DeclarationOrder(Strategy):
    """Indicators first, logic afterwards."""
    fast = Param(7, min=2, max=50)
    slow = Param(21, min=10, max=200)
    trade = Symbol()
    sizing = FixedCapital()

    def execute(self):
        # indicators at the top
        fast = SMA(self.fast, on=self.trade)
        slow = SMA(self.slow, on=self.trade)
        rsi = RSI(14, on=self.trade)

        # logic afterwards
        self.stop_loss(2.0)

        if fast.crossed_above(slow) and rsi.value < 70 and self.trade.is_flat:
            self.buy(self.trade)

        if fast.crossed_below(slow) and self.trade.is_long:
            self.sell(self.trade, self.trade.position)
```

[More on indicator declaration →](../language/indicators)
