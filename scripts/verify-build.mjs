#!/usr/bin/env bun
// Docs guardrail — two halves, both fatal.
//
// PART 1 — THE TRUTH LINT (source docs vs the manifest). Fails the build if a page names a
// diagnostic RaamCode cannot emit, if an error page exists for a code nobody raises, or if a
// `<!-- truth:… -->` block has drifted from what the manifest renders. The manifest is
// `docs/public/truth.json`, generated from the Compilation sources and pinned there by
// `tests/AlphaCloud.Trading.Compilation.Tests/RaamTruthManifestTests.cs`. This half needs no build
// and can be run on its own with `--truth-only` (see `bun run lint:truth`).
//
// PART 2 — THE BUILD GUARDRAIL (dist). Fails the build (local AND the frontend-image docs stage) if
// the built site regresses on the exact bugs we shipped once:
//   1. public assets (logo.svg, llms*.txt) missing from dist — happens when the public dir is not at
//      <srcDir>/public (docs/public), because VitePress silently ignores a project-root public/ when
//      srcDir is set.
//   2. assets not resolving under the self-hosted base (/raamcode/docs/).
//   3. canonical-URL tags missing (search must consolidate on raamtrade.com).
//
// Run automatically as the last step of `bun run build`.

import { readFile, access, readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, resolve, join, relative, basename, sep } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '..')
const DOCS = join(ROOT, 'docs')
const DIST = join(ROOT, '.vitepress', 'dist')
const TRUTH_PATH = join(DOCS, 'public', 'truth.json')
const ERRORS_DIR = join(DOCS, 'errors')
const INDICATORS_DIR = join(DOCS, 'indicators')
const BASE = process.env.DOCS_BASE || '/raamcode/docs/'
const CANONICAL_PREFIX = 'https://raamtrade.com/raamcode/docs/'

const TRUTH_ONLY = process.argv.includes('--truth-only')

const failures = []
const warnings = []

const rel = (p) => relative(ROOT, p)

// ════════════════════════════════════════════════════════════════════════════════════════════════
// PART 1 — THE TRUTH LINT
// ════════════════════════════════════════════════════════════════════════════════════════════════

/** Every RC2_ / SDK diagnostic token, anywhere. Same shape the C# manifest test scrapes with. */
const CODE_TOKEN = /\b(RC2_[A-Z0-9_]+|SDK[0-9]+)\b/g

/** `errors/rc2-exit-no-qty.md` ⇒ RC2_EXIT_NO_QTY; `errors/sdk012.md` ⇒ SDK012. */
const codeForSlug = (slug) => slug.toUpperCase().replaceAll('-', '_')

/**
 * Indicator page slugs are kebab-cased labels (`bollinger-bands`) while indicator names are class
 * identifiers (`BollingerBands`), and neither casing rule survives the whole catalog on its own
 * (`StdDev` ⇒ `stddev`, not `std-dev`). Folding both sides to lowercase-alphanumeric is the one
 * comparison that holds for every entry.
 */
const foldSlug = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '')

/** Recursively list every file under a directory, as absolute paths. */
async function walk(dir) {
  const out = []
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...(await walk(p)))
    else if (entry.isFile()) out.push(p)
  }
  return out
}

// ── Canonical block renderers ───────────────────────────────────────────────────────────────────
// One renderer per block type, each deriving its text from the manifest alone. These are the SAME
// strings the RaamAI system prompt embeds, which is the whole point: a prompt block, a docs block
// and the manifest cannot say three different things about the language.

const renderIndicators = (truth) =>
  truth.indicators.map((i) => `- ${i.name} — outputs: ${i.outputs.join(', ')}`).join('\n')

// The verb rules do not survive templating — "Identical rules to buy" is a deliberate compression a
// generator would only make worse — so each verb carries its canonical line in the manifest and the
// renderer is a join. The C# test still proves each line's diagnostic claims behaviourally.
const renderVerbs = (truth) => truth.verbs.map((v) => v.docLine).join('\n')

const renderBuiltins = (truth) => {
  const b = truth.builtins
  return [
    `- allowed: ${b.allowed.join(', ')}`,
    `- allowed (for-loop iterable only): ${b.loopOnly.join(', ')}`,
    `- allowed (ambient namespace, no import): ${b.namespaces.map((n) => `${n}.*`).join(', ')}`,
    `- blocked (SDK012): ${b.blocked.join(', ')}`,
  ].join('\n')
}

const BLOCK_RENDERERS = {
  indicators: renderIndicators,
  verbs: renderVerbs,
  builtins: renderBuiltins,
}

async function truthLint() {
  let truth
  try {
    truth = JSON.parse(await readFile(TRUTH_PATH, 'utf8'))
  } catch (err) {
    failures.push(`cannot read the truth manifest at ${rel(TRUTH_PATH)} — ${err.message}`)
    return
  }

  const codes = new Set(truth.errorCodes.map((e) => e.code))
  if (codes.size === 0) {
    failures.push(`${rel(TRUTH_PATH)} lists no error codes — every check below would pass vacuously`)
    return
  }

  const docFiles = await walk(DOCS)

  // ── 1. Every error page is a page for a code that exists ──────────────────────────────────────
  const errorPages = docFiles.filter(
    (p) => dirname(p) === ERRORS_DIR && p.endsWith('.md') && basename(p) !== 'index.md',
  )
  for (const page of errorPages) {
    const slug = basename(page, '.md')
    const code = codeForSlug(slug)
    if (!codes.has(code)) {
      failures.push(
        `${rel(page)} documents '${code}', which is not in the manifest — either the diagnostic was ` +
          `deleted (delete the page) or the slug is wrong (it must be the code lowercased with ` +
          `underscores as hyphens)`,
      )
    }
  }

  // ── 2. Every code MENTIONED anywhere in the docs is a code RaamCode can emit ──────────────────
  // This is the check that catches the expensive failure: a page telling an author to look for an
  // error they will never see. truth.json is excluded — it is the authority, not a claim about it.
  for (const file of docFiles) {
    if (file === TRUTH_PATH) continue
    let text
    try {
      text = await readFile(file, 'utf8')
    } catch {
      continue // binary asset
    }
    const seen = new Set()
    for (const m of text.matchAll(CODE_TOKEN)) {
      const code = m[1]
      if (codes.has(code) || seen.has(code)) continue
      seen.add(code)
      failures.push(
        `${rel(file)} mentions '${code}', which nothing in the Compilation sources emits — ` +
          `a diagnostic the docs invented is worse than one they omit`,
      )
    }
  }

  // ── 3. A docPage that is filled in must actually exist ────────────────────────────────────────
  // PHASE4 populates these. Until then they are null and this loop is a no-op — but the moment a
  // code claims a page, the claim is checked.
  for (const entry of truth.errorCodes) {
    if (!entry.docPage) continue
    const page = join(DOCS, `${entry.docPage}.md`)
    try {
      await access(page)
    } catch {
      failures.push(
        `truth.json points ${entry.code} at '${entry.docPage}', which does not exist at ${rel(page)}`,
      )
    }
  }

  // ── 4. Every indicator has exactly one page ───────────────────────────────────────────────────
  const indicatorPages = docFiles.filter(
    (p) => dirname(p) === INDICATORS_DIR && p.endsWith('.md') && basename(p) !== 'index.md',
  )
  const pagesByFold = new Map()
  for (const page of indicatorPages) {
    const fold = foldSlug(basename(page, '.md'))
    if (!pagesByFold.has(fold)) pagesByFold.set(fold, [])
    pagesByFold.get(fold).push(page)
  }

  const missingPages = []
  for (const indicator of truth.indicators) {
    const pages = pagesByFold.get(foldSlug(indicator.name)) ?? []
    if (pages.length === 0) missingPages.push(indicator.name)
    else if (pages.length > 1) {
      failures.push(
        `${indicator.name} has ${pages.length} pages (${pages.map(rel).join(', ')}) — one indicator, ` +
          `one page, or the sidebar and the search index disagree about which is canonical`,
      )
    }
  }

  const claimed = new Set(truth.indicators.map((i) => foldSlug(i.name)))
  for (const page of indicatorPages) {
    if (!claimed.has(foldSlug(basename(page, '.md')))) {
      failures.push(
        `${rel(page)} documents an indicator that is not in the platform catalog — a page for ` +
          `something an author cannot call`,
      )
    }
  }

  if (missingPages.length) {
    failures.push(
      `${missingPages.length} of ${truth.indicators.length} platform indicators have no docs page: ` +
        `${missingPages.join(', ')}. Every indicator the platform seeds is one an author can call, ` +
        `and one they will look up — a catalog entry with nothing to read is the gap this check ` +
        `exists to close.`,
    )
  }

  // ── 5. The error catalog is COMPLETE ──────────────────────────────────────────────────────────
  // errors/index.md is the one page that promises to list every diagnostic RaamCode can raise. A
  // promise like that decays the moment a new code lands, so it is checked rather than trusted: the
  // set of codes named on that page must be exactly the manifest's set. Codes with a full page must
  // additionally LINK to it — otherwise the two-tier catalog (line-only vs. page) is decoration,
  // and the reader who has the code in front of them never finds the page written for it.
  const indexPath = join(ERRORS_DIR, 'index.md')
  const indexText = await readFile(indexPath, 'utf8').catch(() => null)
  if (indexText === null) {
    failures.push(`${rel(indexPath)} is missing — it is the complete error catalog`)
  } else {
    const named = new Set([...indexText.matchAll(CODE_TOKEN)].map((m) => m[1]))

    const uncatalogued = [...codes].filter((c) => !named.has(c)).sort()
    if (uncatalogued.length) {
      failures.push(
        `${rel(indexPath)} is missing ${uncatalogued.length} of ${codes.size} diagnostics: ` +
          `${uncatalogued.join(', ')}. The catalog is complete or it is a lie — add one line per ` +
          `code, with a one-sentence meaning taken from the diagnostic's own message.`,
      )
    }
    // The other direction is already fatal via check 2 (any code mentioned under docs/ must be
    // emittable), so a row for a retired code cannot survive here either.

    for (const entry of truth.errorCodes) {
      if (!entry.docPage) continue
      const slug = basename(entry.docPage)
      if (!indexText.includes(`(./${slug})`)) {
        failures.push(
          `${rel(indexPath)} names ${entry.code} but does not link its page (./${slug}) — ` +
            `truth.json says one exists, so the catalog row must be the way in`,
        )
      }
    }
  }

  // ── 6. Every page is in the llms-full ORDER ───────────────────────────────────────────────────
  // build-llms-full.mjs concatenates the site for LLM consumption in an explicit ORDER list. A page
  // absent from it still ships (it is appended), but at the end, out of context, after the error
  // reference — which for a language guide is the same as not shipping. Checked here so
  // `lint:truth` catches it without regenerating anything.
  const llmsScript = await readFile(join(ROOT, 'scripts', 'build-llms-full.mjs'), 'utf8').catch(() => '')
  const orderBlock = llmsScript.match(/const ORDER = \[([\s\S]*?)\n\]/)
  if (!orderBlock) {
    failures.push('cannot find the ORDER array in scripts/build-llms-full.mjs')
  } else {
    const order = new Set([...orderBlock[1].matchAll(/'([^']+)'/g)].map((m) => m[1]))
    const pages = docFiles
      .filter((p) => p.endsWith('.md') && !p.startsWith(join(DOCS, 'public')))
      .map((p) => relative(DOCS, p).split(sep).join('/'))
      .sort()

    const notOrdered = pages.filter((p) => !order.has(p))
    if (notOrdered.length) {
      failures.push(
        `${notOrdered.length} page(s) are not in the ORDER list in scripts/build-llms-full.mjs: ` +
          `${notOrdered.join(', ')} — they would be appended after everything else in llms-full.txt`,
      )
    }

    const orphanOrder = [...order].filter((p) => !pages.includes(p)).sort()
    if (orphanOrder.length) {
      failures.push(
        `ORDER lists page(s) that no longer exist: ${orphanOrder.join(', ')}`,
      )
    }
  }

  // ── 7. Truth blocks are byte-equal to what the manifest renders ───────────────────────────────
  // A `<!-- truth:verbs -->…<!-- /truth:verbs -->` block is a promise that the enclosed text was
  // derived from the manifest. Checking it byte-for-byte is what turns the promise into a fact.
  const blockCounts = Object.fromEntries(Object.keys(BLOCK_RENDERERS).map((k) => [k, 0]))

  for (const file of docFiles) {
    if (file === TRUTH_PATH) continue
    let text
    try {
      text = await readFile(file, 'utf8')
    } catch {
      continue
    }
    const blocks = text.matchAll(/<!-- truth:([a-z]+) -->\n([\s\S]*?)\n<!-- \/truth:\1 -->/g)
    for (const [, kind, body] of blocks) {
      const render = BLOCK_RENDERERS[kind]
      if (!render) {
        failures.push(
          `${rel(file)} has a <!-- truth:${kind} --> block, but no renderer derives that block type ` +
            `from the manifest — an unchecked block is decoration pretending to be a guarantee`,
        )
        continue
      }
      blockCounts[kind] += 1
      const expected = render(truth)
      if (body !== expected) {
        failures.push(
          `${rel(file)} — the truth:${kind} block has drifted from the manifest.\n` +
            `    expected:\n${expected.split('\n').map((l) => `      ${l}`).join('\n')}\n` +
            `    found:\n${body.split('\n').map((l) => `      ${l}`).join('\n')}`,
        )
      }
    }
  }

  for (const [kind, count] of Object.entries(blockCounts)) {
    if (count === 0) {
      failures.push(
        `no <!-- truth:${kind} --> block exists anywhere under docs/ — the renderer for it is then ` +
          `dead code and the check is vacuous. Embed the block, or delete the renderer.`,
      )
    }
  }

  console.log(
    `truth lint — ${codes.size} error codes, ${truth.indicators.length} indicators, ` +
      `${truth.verbs.length} verbs, ${errorPages.length} error pages, ` +
      `${indicatorPages.length} indicator pages, ` +
      `${Object.entries(blockCounts).map(([k, v]) => `${v}×${k}`).join(' ')} truth blocks`,
  )
}

// ════════════════════════════════════════════════════════════════════════════════════════════════
// PART 2 — THE BUILD GUARDRAIL
// ════════════════════════════════════════════════════════════════════════════════════════════════

const mustExist = async (relPath, why) => {
  try {
    await access(join(DIST, relPath))
  } catch {
    failures.push(`missing dist/${relPath} — ${why}`)
  }
}

async function distLint() {
  // 1. Public assets ship to the site root.
  await mustExist('logo.svg', 'the nav/favicon logo 404s without it')
  await mustExist('llms.txt', 'LLM index must ship to the site root')
  await mustExist('llms-full.txt', 'LLM full bundle must ship to the site root')
  await mustExist('truth.json', 'the machine-readable truth manifest must be fetchable at /truth.json')
  await mustExist('404.html', 'nginx try_files falls back to the docs 404 page')
  await mustExist('getting-started.html', 'clean-URL pages must emit .html files')

  // 2 + 3. Built HTML references resolve under the base + canonical tag present.
  const indexHtml = await readFile(join(DIST, 'index.html'), 'utf8').catch(() => '')
  if (!indexHtml) {
    failures.push('missing dist/index.html — build produced no site root')
  } else {
    if (!indexHtml.includes(`${BASE}assets/`)) {
      failures.push(`index.html does not reference assets under the base ${BASE}`)
    }
    if (!indexHtml.includes(`src="${BASE}logo.svg"`)) {
      failures.push(`index.html does not reference the logo at ${BASE}logo.svg`)
    }
    if (!indexHtml.includes(`href="${BASE}logo.svg"`)) {
      failures.push(`index.html does not link the favicon at ${BASE}logo.svg`)
    }
    if (!indexHtml.includes(`rel="canonical" href="${CANONICAL_PREFIX}"`)) {
      failures.push(`index.html lacks the canonical link ${CANONICAL_PREFIX}`)
    }
  }

  const subHtml = await readFile(join(DIST, 'getting-started.html'), 'utf8').catch(() => '')
  if (subHtml && !subHtml.includes(`rel="canonical" href="${CANONICAL_PREFIX}getting-started"`)) {
    failures.push('getting-started.html lacks its per-page canonical link')
  }
}

// ════════════════════════════════════════════════════════════════════════════════════════════════

await truthLint()
if (!TRUTH_ONLY) await distLint()

for (const w of warnings) console.warn('  ! ' + w)

if (failures.length) {
  console.error('verify-build FAILED:')
  for (const f of failures) console.error('  ✗ ' + f)
  process.exit(1)
}

console.log(
  TRUTH_ONLY
    ? 'verify-build OK — truth lint only (dist checks skipped)'
    : `verify-build OK — base ${BASE}, canonical ${CANONICAL_PREFIX}`,
)
