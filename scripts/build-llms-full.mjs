#!/usr/bin/env bun
// Generates docs/public/llms-full.txt — the full concatenated docs for LLM context.
// Run via `bun run llms` or automatically before `bun run build`.
// NOTE: the public dir lives at docs/public — VitePress resolves it under
// srcDir ('docs'), so files here ship to the site root.

import { readFile, writeFile, readdir, stat } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, resolve, relative, join } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '..')
const DOCS = join(ROOT, 'docs')
const OUT = join(DOCS, 'public', 'llms-full.txt')

// Authoring order — matches the sidebar so the file reads end-to-end like the site.
const ORDER = [
  'index.md',
  'getting-started.md',
  'language/overview.md',
  'language/anatomy.md',
  'language/params.md',
  'language/symbols.md',
  'language/sizing.md',
  'language/indicators.md',
  'language/order-verbs.md',
  'language/position-helpers.md',
  'language/ohlcv.md',
  'language/exit-rules.md',
  'language/strategy-properties.md',
  'language/persistent-state.md',
  'language/for-loops.md',
  'language/helper-methods.md',
  'language/custom-indicators.md',
  'language/sessions.md',
  'language/python-subset.md',
  // Indicator catalog — the seeded order of RaamPlatformIndicators, grouped by family so the bundle
  // reads like the site: moving averages, momentum, oscillators, channels, volatility, trend, misc.
  'indicators/index.md',
  'indicators/sma.md',
  'indicators/ema.md',
  'indicators/wma.md',
  'indicators/rsi.md',
  'indicators/macd.md',
  'indicators/bollinger-bands.md',
  'indicators/atr.md',
  'indicators/cci.md',
  'indicators/roc.md',
  'indicators/momentum.md',
  'indicators/stddev.md',
  'indicators/aroon.md',
  'indicators/priceoscillator.md',
  'indicators/percentpriceoscillator.md',
  'indicators/stochasticclose.md',
  'indicators/williamsclose.md',
  'indicators/donchianhigh.md',
  'indicators/donchianlow.md',
  'indicators/donchianmid.md',
  'indicators/pricechannelwidth.md',
  'indicators/normalizedrange.md',
  'indicators/trendintensity.md',
  'indicators/madeviation.md',
  'indicators/volatilitystddev.md',
  'indicators/signals.md',
  'indicators/volume.md',
  'examples/index.md',
  'examples/buy-and-hold.md',
  'examples/ma-cross.md',
  'examples/rsi-mean-reversion.md',
  'examples/bollinger-bounce.md',
  'examples/multi-symbol-spy-filter.md',
  'examples/rolling-channel-breakout.md',
  'concepts/execution-model.md',
  'concepts/warmup.md',
  'concepts/sandbox.md',
  // Error reference — index first, then the pages in the same family order the index lists them,
  // so a model reading top-to-bottom meets each code beside its neighbours rather than alphabetically.
  'errors/index.md',
  // File shape
  'errors/rc2-import-blocked.md',
  // Strategy shape
  'errors/rc2-class-body.md',
  'errors/rc2-no-symbol.md',
  'errors/rc2-no-trade.md',
  'errors/rc2-multi-trade.md',
  'errors/rc2-no-sizing.md',
  'errors/rc2-sizing-unknown.md',
  'errors/rc2-no-execute.md',
  'errors/rc2-helper-signature.md',
  'errors/rc2-helper-arity.md',
  'errors/rc2-helper-state-write.md',
  // Param()
  'errors/rc2-param-default.md',
  'errors/rc2-param-reserved.md',
  'errors/rc2-param-unknown-kwarg.md',
  // Symbol() and sessions
  'errors/rc2-symbol-ticker.md',
  'errors/rc2-symbol-broker.md',
  'errors/rc2-symbol-extra-positional.md',
  'errors/rc2-symbol-unknown-kwarg.md',
  'errors/rc2-unknown-session.md',
  'errors/rc2-datafeed-helper.md',
  // Order verbs
  'errors/rc2-sig-unknown.md',
  'errors/rc2-sig-symbol.md',
  'errors/rc2-sig-datafeed.md',
  'errors/rc2-entry-extra-arg.md',
  'errors/rc2-exit-no-qty.md',
  'errors/rc2-exit-no-kwargs.md',
  'errors/rc2-order-missing.md',
  'errors/rc2-override-invalid.md',
  // Exit rules
  'errors/rc2-exit-arg.md',
  'errors/rc2-exit-unit.md',
  // Using indicators
  'errors/rc2-unknown-indicator.md',
  'errors/rc2-ind-in-body.md',
  'errors/rc2-ind-period.md',
  'errors/rc2-ind-on.md',
  'errors/rc2-ind-on-unknown.md',
  'errors/rc2-ind-on-field.md',
  'errors/rc2-ind-on-multivalue.md',
  'errors/rc2-ind-on-multivalue-chain.md',
  'errors/rc2-ind-cycle.md',
  'errors/rc2-cross-multivalue.md',
  // Writing custom indicators
  'errors/rc2-ind-no-compute.md',
  'errors/rc2-ind-compute-sig.md',
  'errors/rc2-ind-compute.md',
  'errors/rc2-ind-method.md',
  'errors/rc2-ind-body.md',
  'errors/rc2-ind-param.md',
  'errors/rc2-ind-series.md',
  'errors/rc2-ind-series-capacity.md',
  'errors/rc2-ind-mixed-return.md',
  'errors/rc2-ind-inconsistent-outputs.md',
  // Persistent state
  'errors/rc2-state-param-clash.md',
  'errors/rc2-state-symbol-clash.md',
  'errors/rc2-state-reserved.md',
  'errors/rc2-state-type-reassign.md',
  'errors/rc2-state-empty-list.md',
  'errors/rc2-state-empty-dict.md',
  'errors/rc2-state-mixed.md',
  'errors/rc2-state-nested.md',
  'errors/rc2-state-dict-key.md',
  'errors/rc2-state-rebind-collection.md',
  'errors/rc2-state-augassign-uninit.md',
  // Statements and expressions
  'errors/rc2-exec-stmt.md',
  'errors/rc2-assign-lhs.md',
  'errors/rc2-assign-rhs.md',
  'errors/rc2-for-target.md',
  'errors/rc2-for-iter.md',
  'errors/rc2-for-range.md',
  'errors/rc2-fstring-spec.md',
  'errors/rc2-builtin-arg.md',
  'errors/rc2-timezone-unknown.md',
  // Sandbox
  'errors/sdk010.md',
  'errors/sdk011.md',
  'errors/sdk012.md',
]

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true })
  const files = []
  for (const e of entries) {
    const p = join(dir, e.name)
    if (e.isDirectory()) {
      if (dir === DOCS && e.name === 'public') continue // static assets, not pages
      files.push(...(await walk(p)))
    } else if (e.isFile() && p.endsWith('.md')) files.push(relative(DOCS, p))
  }
  return files
}

function stripFrontmatter(md) {
  if (!md.startsWith('---')) return md
  const end = md.indexOf('\n---', 3)
  if (end === -1) return md
  return md.slice(end + 4).replace(/^\n+/, '')
}

async function main() {
  const onDisk = (await walk(DOCS)).sort()
  const missingFromOrder = onDisk.filter((f) => !ORDER.includes(f))
  const missingOnDisk = ORDER.filter((f) => !onDisk.includes(f))

  if (missingOnDisk.length) {
    console.error('Listed in ORDER but missing on disk:', missingOnDisk)
    process.exit(1)
  }
  // A page absent from ORDER used to be appended with a warning — i.e. it shipped, but last, after
  // the error reference, where nothing reads it in context. Silent demotion is worse than a stop.
  if (missingFromOrder.length) {
    console.error(
      'On disk but not in ORDER (add them in reading order, do not let them fall to the end):',
      missingFromOrder,
    )
    process.exit(1)
  }

  const final = [...ORDER]

  const header = `# RaamCode — full documentation

This file is the concatenated content of every page on the RaamCode docs site, in the same order as the site navigation. Generated by scripts/build-llms-full.mjs from docs/. The structured index is at /llms.txt.

`

  const sections = []
  for (const rel of final) {
    const full = join(DOCS, rel)
    const raw = await readFile(full, 'utf8')
    const body = stripFrontmatter(raw)
    const urlPath = '/docs/' + rel.replace(/\.md$/, '').replace(/\/index$/, '/')
    sections.push(`<!-- ── ${urlPath} ── -->\n\n${body.trim()}\n`)
  }

  const out = header + sections.join('\n\n---\n\n') + '\n'
  await writeFile(OUT, out, 'utf8')

  const bytes = Buffer.byteLength(out, 'utf8')
  console.log(`Wrote ${OUT} — ${final.length} pages, ${(bytes / 1024).toFixed(1)} KB`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
