# Error Reference

**Every diagnostic RaamCode can emit is on this page.** That is a checked claim, not an aspiration: `scripts/verify-build.mjs` fails the docs build if a code the transpiler can raise is missing here, or if a row names a code nothing raises. The list is generated against [`/truth.json`](/truth.json), which is itself generated from the compiler sources.

Codes in **bold with a link** have a full page — what it means, the mistake that causes it, and a before/after fix. The rest are one-liners; the editor's own message plus the line below is normally enough.

## By prefix

| Prefix | Source | Scope |
|---|---|---|
| `RC2_*` | RaamCode transpiler | Structural errors — file shape, class body, indicator placement, order-verb misuse, state types. |
| `SDK*` | Compilation pipeline + sandbox analyzer | Pipeline-level refusals (`SDK001`–`SDK003`, `SDK014`) and sandbox rejections (`SDK010`–`SDK012`). |
| `CS*` | Roslyn (the C# compiler) | Surfaced as-is. Rare in normal authoring — it means generated code failed to compile. |

## Start here

These five account for most first-time authoring errors.

| Code | Symptom | Fix |
|---|---|---|
| [`RC2_NO_SIZING`](./rc2-no-sizing) | "Strategy must declare a sizing model." | Add `sizing = FixedCapital()` (or `FixedQuantity` / `Compounding`) to the class body. |
| [`RC2_NO_SYMBOL`](./rc2-no-symbol) | "Strategy needs at least one Symbol." | Add `trade = Symbol()`. |
| [`RC2_EXIT_NO_QTY`](./rc2-exit-no-qty) | "…is an exit verb — it requires a positional quantity." | `self.sell(self.trade, self.trade.position)`. |
| [`RC2_IND_IN_BODY`](./rc2-ind-in-body) | "Indicator must be declared at the top of execute()." | Move every indicator declaration above the first `if`. |
| [`RC2_CLASS_BODY`](./rc2-class-body) | "Class body may only contain Param() and Symbol() declarations." | The class body takes `Param()`, `Symbol()`, `sizing`, and plain literals — nothing else. |

## File shape

A RaamCode file declares exactly one deliverable: a Strategy (optionally preceded by inline Indicator definitions), a Session, or a single standalone Indicator.

| Code | Meaning |
|---|---|
| `RC2_PARSE` | The file is not valid RaamCode syntax — the parser could not read it at all. |
| `RC2_NO_DELIVERABLE` | No class inheriting from `Strategy`, `Session`, or `Indicator` was found. |
| `RC2_MULTIPLE_STRATEGIES` | A file may define at most one `Strategy`. |
| `RC2_MIXED_DELIVERABLE` | A `Session` must be the only class in its file. |
| `RC2_ORPHAN_INDICATORS` | Two or more `Indicator` classes with no `Strategy` — inline indicators are only allowed alongside one. |
| `RC2_INLINE_SHADOWS_PLATFORM` | An inline indicator shadows a platform indicator of the same name; the inline definition is the one used. |
| [`RC2_IMPORT_BLOCKED`](./rc2-import-blocked) | `import` is not allowed. (`import math` gets its own message — `math.*` is already ambient.) |
| `RC2_UNSUPPORTED` | A construct the current transpiler phase does not cover yet. |

## Strategy shape

| Code | Meaning |
|---|---|
| [`RC2_CLASS_BODY`](./rc2-class-body) | The class body contains something other than `Param()`, `Symbol()`, a sizing assignment, or a plain literal. |
| [`RC2_NO_SYMBOL`](./rc2-no-symbol) | No `Symbol()` was declared. |
| [`RC2_NO_TRADE`](./rc2-no-trade) | No trading symbol — the only Symbol is `trade=False`, or several were declared and none was marked `trade=True`. |
| [`RC2_MULTI_TRADE`](./rc2-multi-trade) | More than one Symbol is marked `trade=True`. |
| [`RC2_NO_SIZING`](./rc2-no-sizing) | No `sizing = …` declaration. |
| [`RC2_SIZING_UNKNOWN`](./rc2-sizing-unknown) | The sizing model is not `FixedQuantity`, `FixedCapital`, or `Compounding`. |
| [`RC2_NO_EXECUTE`](./rc2-no-execute) | No `def execute(self)` method. |
| `RC2_RETURN_VALUE` | `execute()` may only use a bare `return`; emit signals with the order verbs instead of returning a value. |
| `RC2_RESERVED_MATH` | `math` is a reserved namespace (the `math.*` standard library) and cannot be used as a name. |
| [`RC2_HELPER_SIGNATURE`](./rc2-helper-signature) | A helper method's first parameter is not `self`. |
| [`RC2_HELPER_ARITY`](./rc2-helper-arity) | A helper was called with the wrong number of arguments. |
| [`RC2_HELPER_STATE_WRITE`](./rc2-helper-state-write) | A helper rebound a **scalar** state slot; the write would not propagate back to the caller. |

## `Param()`

| Code | Meaning |
|---|---|
| [`RC2_PARAM_DEFAULT`](./rc2-param-default) | `Param()` requires a default value. |
| [`RC2_PARAM_RESERVED`](./rc2-param-reserved) | The Param name shadows a strategy-level property (`capital`, `bar_count`, …). |
| [`RC2_PARAM_UNKNOWN_KWARG`](./rc2-param-unknown-kwarg) | A keyword outside `min`, `max`, `opt_min`, `opt_max`, `opt_step`. |

## `Symbol()` and sessions

| Code | Meaning |
|---|---|
| [`RC2_SYMBOL_TICKER`](./rc2-symbol-ticker) | The positional ticker is not a string literal, or the ticker was given both positionally and via `ticker=`. |
| [`RC2_SYMBOL_BROKER`](./rc2-symbol-broker) | `broker=` is not a string literal. |
| `RC2_SYMBOL_TRADE` | `trade=` is not a boolean literal (`True` or `False`). |
| [`RC2_SYMBOL_EXTRA_POSITIONAL`](./rc2-symbol-extra-positional) | `Symbol()` takes at most one positional argument — the ticker. |
| [`RC2_SYMBOL_UNKNOWN_KWARG`](./rc2-symbol-unknown-kwarg) | A keyword outside `ticker`, `broker`, `session`, `trade`. |
| `RC2_SYMBOL_UNKNOWN` | `self.<name>` is not a declared Symbol. |
| [`RC2_UNKNOWN_SESSION`](./rc2-unknown-session) | `session=` names a session the catalog does not have. |
| [`RC2_DATAFEED_HELPER`](./rc2-datafeed-helper) | A position helper was read off a data-feed Symbol; those exist only on the trading symbol. |

## Order verbs

| Code | Meaning |
|---|---|
| [`RC2_SIG_UNKNOWN`](./rc2-sig-unknown) | `self.<name>(…)` is not one of `buy`, `sell_short`, `sell`, `buy_to_cover`, `order`. |
| [`RC2_SIG_SYMBOL`](./rc2-sig-symbol) | The order verb's target is not a declared Symbol. |
| [`RC2_SIG_DATAFEED`](./rc2-sig-datafeed) | The order verb targets a data feed (`trade=False`); signals cannot be sent to one. |
| [`RC2_ENTRY_EXTRA_ARG`](./rc2-entry-extra-arg) | An entry verb was given a positional quantity — entries are auto-sized. |
| [`RC2_EXIT_NO_QTY`](./rc2-exit-no-qty) | An exit verb is missing its positional quantity. |
| [`RC2_EXIT_NO_KWARGS`](./rc2-exit-no-kwargs) | `qty=` or `percent=` on an exit verb — quantity is positional there. |
| [`RC2_ORDER_MISSING`](./rc2-order-missing) | `self.order(…)` requires both `qty=` and `direction=`. |
| [`RC2_OVERRIDE_INVALID`](./rc2-override-invalid) | The override kwarg doesn't match the sizing model (`percent=` on FixedQuantity, `qty=` on FixedCapital/Compounding). |

## Exit rules

| Code | Meaning |
|---|---|
| [`RC2_EXIT_ARG`](./rc2-exit-arg) | An exit rule got too many positional values, or no threshold at all. |
| [`RC2_EXIT_UNIT`](./rc2-exit-unit) | A stale or duplicated unit keyword — use exactly one of a positional percent, `percent=`, `points=`, or `price=` (and `trailing_stop` takes percent only). |

## Using indicators

| Code | Meaning |
|---|---|
| [`RC2_UNKNOWN_INDICATOR`](./rc2-unknown-indicator) | The indicator name is not in the catalog (the message lists the ones that are). |
| [`RC2_IND_IN_BODY`](./rc2-ind-in-body) | An indicator was declared inside a conditional or loop instead of at the top of `execute()`. |
| [`RC2_IND_PERIOD`](./rc2-ind-period) | The indicator needs a period as its first argument. |
| `RC2_IND_ARG_COUNT` | The indicator was given the wrong number of arguments for its declared parameters. |
| [`RC2_IND_ON`](./rc2-ind-on) | The indicator needs an `on=` source because no trading symbol is declared. |
| [`RC2_IND_ON_UNKNOWN`](./rc2-ind-on-unknown) | `on=` references a Symbol slot or indicator that was never declared. |
| [`RC2_IND_ON_FIELD`](./rc2-ind-on-field) | `on=self.<slot>.<field>` names something that is not an OHLCV field. |
| `RC2_IND_ON_SOURCE` | `on=` must be a Symbol slot, an OHLCV field, or a single-value indicator. |
| [`RC2_IND_ON_MULTIVALUE`](./rc2-ind-on-multivalue) | The `on=` source has several outputs — say which (`on=aroon.up`). |
| [`RC2_IND_ON_MULTIVALUE_CHAIN`](./rc2-ind-on-multivalue-chain) | Chaining onto a named output of a multi-value indicator needs runtime support that has not landed. |
| [`RC2_IND_CYCLE`](./rc2-ind-cycle) | An indicator references itself through `on=`. |
| `RC2_IND_OUTPUT` | `.value` was read from a multi-value indicator, or a named output that does not exist was read. |
| `RC2_CROSS_ARG` | `crossed_above` / `crossed_below` takes exactly one argument. |
| [`RC2_CROSS_MULTIVALUE`](./rc2-cross-multivalue) | A crossover helper was used on a multi-value indicator; both sides must be single decimals. |
| `RC2_VALUE_AT_MULTIVALUE` | `.value_at(…)` on a multi-value indicator — address a specific output instead. |

## Writing custom indicators

| Code | Meaning |
|---|---|
| [`RC2_IND_NO_COMPUTE`](./rc2-ind-no-compute) | An `Indicator` class must define `compute(self, …)`. |
| [`RC2_IND_COMPUTE_SIG`](./rc2-ind-compute-sig) | `compute()` parameters must be `self` followed by bar fields (`close`, `open`, `high`, `low`, `volume`). |
| [`RC2_IND_COMPUTE`](./rc2-ind-compute) | An unsupported statement or expression inside `compute()`. |
| [`RC2_IND_METHOD`](./rc2-ind-method) | An `Indicator` class may only define `compute()`. |
| [`RC2_IND_BODY`](./rc2-ind-body) | An indicator class-body assignment that is not `Param()`, `Series()`, a child indicator, or a literal. |
| [`RC2_IND_PARAM`](./rc2-ind-param) | An indicator `Param()` needs a literal default. |
| [`RC2_IND_SERIES`](./rc2-ind-series) | A `Series(…)` capacity must be a Param reference, optionally offset by an integer literal. |
| [`RC2_IND_SERIES_CAPACITY`](./rc2-ind-series-capacity) | A `Series` capacity references a Param that was never declared. |
| `RC2_IND_POSITION` | `position` must be `ON_CHART`, `OFF_CHART`, or `AGNOSTIC`. |
| `RC2_IND_RENDER` | `render` must be `LINE`, `OHLC`, or `HISTOGRAM`. |
| [`RC2_IND_MIXED_RETURN`](./rc2-ind-mixed-return) | `compute()` mixes single-value returns with dict returns. |
| [`RC2_IND_INCONSISTENT_OUTPUTS`](./rc2-ind-inconsistent-outputs) | Two dict returns use different key sets; every return path must agree. |
| `RC2_IND_RESERVED_OUTPUT_KEY` | A multi-output indicator used the reserved keys `value` or `color`. |
| `RC2_IND_PLOT_ARGS` | A draw verb takes one positional value; colour, width, line style and pane are keywords. |
| `RC2_IND_PLOT_PANE` | `pane=` must be `OVERLAY` or a string label for a named sub-pane. |
| `RC2_IND_PLOT_STYLE` | `line_style=` must be a recognised `LineStyle.<member>`. |
| `RC2_IND_PLOT_UNNAMED` | A multi-output indicator must name every output; a bare `self.line(…)` statement names none. |
| `RC2_IND_PLOT_RENDER_CONFLICT` | One output is drawn with two different render types. |
| `RC2_IND_PLOT_RETURN_MISMATCH` | A `return` references a name that is not a drawn output. |
| `RC2_IND_LEVEL_ARGS` | `self.level(…)` takes one positional value (a literal or Param reference); colour and line style are keywords. |
| `RC2_IND_FILL_ARGS` | `self.fill(a, b, color=)` takes exactly two positional referents. |
| `RC2_IND_FILL_UNKNOWN_REF` | `self.fill(…)` references something that is neither a drawn output nor a level handle. |
| `RC2_IND_SHAPE_ARGS` | `self.shape(…)` is a per-bar statement taking one `Shape.<member>` plus `at=`; it returns nothing to assign. |
| `RC2_IND_SHAPE_POSITION` | `position=` on a marker is not one of the recognised placements. |
| `RC2_IND_SHAPE_UNKNOWN` | `Shape.<member>` is not a recognised marker. |
| `RC2_IND_UNKNOWN_COLOR` | `Color.<member>` is not a recognised colour, semantic token, or `Color.hex(...)`. |
| `RC2_IND_COLOR_NOT_LITERAL` | `Color.hex(…)` takes a string **literal** — a variable defeats compile-time validation. |
| `RC2_IND_COLOR_HEX_INVALID` | `Color.hex(…)` is not `#RRGGBB` or `#RRGGBBAA`. |
| `RC2_IND_COLOR_RENDER` | Per-bar `color` was used on a render type that does not support it. |

## Persistent state

| Code | Meaning |
|---|---|
| `RC2_STATE_DUPLICATE` | The same state name is declared more than once in the class body. |
| [`RC2_STATE_PARAM_CLASH`](./rc2-state-param-clash) | A state name collides with a `Param()`, which is read-only. |
| [`RC2_STATE_SYMBOL_CLASH`](./rc2-state-symbol-clash) | A state name collides with a `Symbol()` slot. |
| [`RC2_STATE_RESERVED`](./rc2-state-reserved) | A state name shadows a platform property (`capital`, `initial_capital`, `bar_count`, `ready`). |
| `RC2_STATE_TYPE` | The declared literal has no inferable type, or a scalar slot was handed a list, dict, or tuple. |
| [`RC2_STATE_TYPE_REASSIGN`](./rc2-state-type-reassign) | A slot was reassigned to a different type; types are fixed at first assignment. |
| [`RC2_STATE_EMPTY_LIST`](./rc2-state-empty-list) | `name = []` has no element type to infer — use `[0.0]*0`. |
| [`RC2_STATE_EMPTY_DICT`](./rc2-state-empty-dict) | `name = {}` has no value type to infer — use a single-entry literal. |
| [`RC2_STATE_MIXED`](./rc2-state-mixed) | List elements, or dict values, do not all share one type. |
| [`RC2_STATE_NESTED`](./rc2-state-nested) | A collection inside a collection; persistent state is one level deep. |
| [`RC2_STATE_DICT_KEY`](./rc2-state-dict-key) | Dict keys must be string literals. |
| [`RC2_STATE_REBIND_COLLECTION`](./rc2-state-rebind-collection) | A declared list or dict was re-assigned in `execute()`; mutate it by index or key instead. |
| [`RC2_STATE_AUGASSIGN_UNINIT`](./rc2-state-augassign-uninit) | `+=` (or similar) on a slot that has no declaration to read from. |

## Statements and expressions

| Code | Meaning |
|---|---|
| [`RC2_EXEC_STMT`](./rc2-exec-stmt) | An unsupported statement type in `execute()` — most often a bare `...` placeholder. |
| [`RC2_ASSIGN_LHS`](./rc2-assign-lhs) | The assignment target is not a single local name or a single `self.x`; also a subscript write into a scalar or undeclared slot. |
| [`RC2_ASSIGN_RHS`](./rc2-assign-rhs) | The assignment has no right-hand side. |
| `RC2_AUGASSIGN` | An augmented assignment is missing a target or a value, or targets an unsupported shape. |
| `RC2_AUGASSIGN_OP` | The augmented operator is not one of `+=`, `-=`, `*=`, `/=`, `%=`, `//=`. |
| [`RC2_FOR_TARGET`](./rc2-for-target) | The loop target is not a simple variable name. |
| [`RC2_FOR_ITER`](./rc2-for-iter) | The loop iterable is not `range(…)` or a persistent-state list or dict. |
| [`RC2_FOR_RANGE`](./rc2-for-range) | `range()` takes one argument (stop) or two (start, stop) — never three. |
| `RC2_LITERAL` | A position that requires a literal was given an expression. |
| [`RC2_FSTRING_SPEC`](./rc2-fstring-spec) | **Warning only** — an unrecognised f-string format spec; the value is interpolated unformatted. |
| [`RC2_BUILTIN_ARG`](./rc2-builtin-arg) | A builtin was called with the wrong arguments — most often `len()` on something other than a state collection. |
| `RC2_MATH_UNKNOWN` | `math.<name>` is not a function or constant in the math standard library. |
| `RC2_MATH_ARITY` | A `math.*` function was called with the wrong number of arguments. |
| [`RC2_TIMEZONE_UNKNOWN`](./rc2-timezone-unknown) | `astimezone(…)` needs exactly one known IANA zone literal, chained to `.hour` / `.minute` / `.weekday()`. |

## Writing sessions

| Code | Meaning |
|---|---|
| `RC2_SESSION_BODY` | A Session body may only assign `timezone`, `days`, `bars`, `broker`, `settlement`, `label`, `period`. |
| `RC2_SESSION_FIELD` | An unknown session field. |
| `RC2_SESSION_TIMEZONE` | `timezone` is missing, or is not a string literal. |
| `RC2_SESSION_DAYS` | `days` is missing, is not a list of day short names, or names a day that does not exist. |
| `RC2_SESSION_BARS` | `bars` is missing, or is not a list of `("HH:MM", "HH:MM")` tuples. |
| `RC2_SESSION_BAR` | One bar is not a `("HH:MM", "HH:MM")` tuple of string literals, or its times are out of range. |
| `RC2_SESSION_BROKER` | `broker` must be a dict mapping a broker name to a property dict. |
| `RC2_SESSION_SETTLEMENT` | `settlement` must be a boolean literal. |
| `RC2_SESSION_LABEL` | `label` must be a string literal. |
| `RC2_SESSION_PERIOD` | `period` must be the string `"bar"`, `"weekly"`, or `"monthly"`. |

## Pipeline and sandbox

| Code | Meaning |
|---|---|
| `SDK001` | A namespace not allowed in user strategies, or a source language other than RaamCode was submitted for an indicator. |
| `SDK002` | No public class implementing `IStrategy` was found in the generated code. |
| `SDK003` | More than one strategy class in the generated code. |
| [`SDK010`](./sdk010) | A reference to a blocked .NET type. |
| [`SDK011`](./sdk011) | A reference to a blocked .NET namespace. |
| [`SDK012`](./sdk012) | A blocked builtin (`open`, `eval`, `map`, `sorted`, …). |
| `SDK014` | A source language other than RaamCode was submitted for a strategy. |

## A code with no page

Every code above carries a human-readable message in the editor, pointing at the line. If the message plus the one-liner here isn't enough, the code deserves a page — [open an issue](https://github.com/Raam-Intelligence/raamcode-docs/issues) with the code and the snippet that produced it.
