# RC2_STATE_TYPE_REASSIGN

> `self.<name>` was first assigned as `<type>` on line N, but reassigned to `<other type>` here. Persistent state types are fixed at first assignment.

## What it means

A persistent-state slot gets its type from its **first** assignment, and keeps it for the life of the strategy. The slot is a real typed field in the generated code — there is no boxing step where an `int` slot could quietly start holding a decimal.

The diagnostic names the line of the first assignment, which is usually the faster way to see what happened than reading the line it fired on.

## Why it happens

```raamcode-invalid RC2_STATE_TYPE_REASSIGN
class Bad(Strategy):
    trade = Symbol()
    sizing = FixedCapital()

    def execute(self):
        self.level = 0          # first assignment → int
        self.level = 1.5        # ❌ decimal into an int slot
```

The most common real shape is subtler: a counter seeded with `0` that later takes a price.

## How to fix it

Decide the type once and write every assignment in it. If the slot ever holds a price, seed it as a decimal (`0.0`, not `0`):

```raamcode
class Good(Strategy):
    trade = Symbol()
    sizing = FixedCapital()
    level = 0.0                 # class-body declaration pins the type up front

    def execute(self):
        if self.trade.is_flat:
            self.level = self.trade.close     # ✅ decimal throughout
            self.buy(self.trade)
```

If the two uses are genuinely different things, they deserve two slots:

```raamcode
class TwoSlots(Strategy):
    trade = Symbol()
    sizing = FixedCapital()
    entry_count = 0             # int
    entry_price = 0.0           # decimal

    def execute(self):
        if self.trade.is_flat:
            self.entry_count += 1
            self.entry_price = self.trade.close
            self.buy(self.trade)
```

## Related

- [Persistent State](../language/persistent-state)
- [`RC2_STATE_AUGASSIGN_UNINIT`](./rc2-state-augassign-uninit) — augmented assignment on a slot that does not exist yet.
- [`RC2_ASSIGN_LHS`](./rc2-assign-lhs) — the assignment target itself is not a valid state slot.
