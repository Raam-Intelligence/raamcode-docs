import { defineConfig } from 'vitepress'

// The canonical host is raamtrade.com — the docs are built into the frontend
// image and served by its nginx at /raamcode/docs/. The public GitHub repo
// (Raam-Intelligence/raamcode-docs) stays as the open documentation source /
// mirror; canonical-URL tags below consolidate search onto the domain.
const CANONICAL_PREFIX = 'https://raamtrade.com/raamcode/docs/'
// Env-driven base so the SAME source can still build a root-based standalone
// site (DOCS_BASE=/), but the default is the self-hosted app path.
const base = process.env.DOCS_BASE || '/raamcode/docs/'

export default defineConfig({
  title: 'RaamCode',
  description: 'The Python-syntax DSL for automated trading',
  lang: 'en-US',
  base,
  // Content lives under docs/ — treat it as the site root so URLs are clean
  // (/getting-started, not /docs/getting-started → /raamcode/docs/getting-started).
  srcDir: 'docs',
  cleanUrls: true,
  // Per-page "Updated" stamps come from git history. The frontend-image docs
  // stage has neither git nor .git (dockerignored), so it builds with
  // DOCS_NO_GIT=1; local/standalone builds keep the timestamps.
  lastUpdated: !process.env.DOCS_NO_GIT,
  appearance: 'dark',

  head: [
    // head entries are NOT base-prefixed by VitePress — resolve explicitly.
    ['link', { rel: 'icon', type: 'image/svg+xml', href: `${base}logo.svg` }],
    ['meta', { name: 'theme-color', content: '#f59e0b' }],
    ['meta', { property: 'og:title', content: 'RaamCode' }],
    ['meta', { property: 'og:description', content: 'The Python-syntax DSL for automated trading' }],
    ['meta', { property: 'og:type', content: 'website' }],
  ],

  // Per-page canonical URL pointing at the self-hosted site, independent of the
  // build base — so mirrors (e.g. the public GitHub Pages copy) consolidate
  // search ranking onto raamtrade.com.
  transformPageData(pageData) {
    const cleanPath = pageData.relativePath
      .replace(/(^|\/)index\.md$/, '$1')
      .replace(/\.md$/, '')
    pageData.frontmatter.head ??= []
    pageData.frontmatter.head.push([
      'link',
      { rel: 'canonical', href: `${CANONICAL_PREFIX}${cleanPath}` },
    ])
  },

  markdown: {
    theme: { light: 'github-light', dark: 'github-dark' },
    lineNumbers: false,
    // RaamCode is Python-syntax, so Python highlighting is exactly right. Both aliases must be
    // registered or Shiki logs "language not loaded" for every fence and falls back to plain text.
    // `raamcode-invalid` marks a deliberately-broken sample: same highlighting, and the
    // DocsSnippetCompileTests suite asserts those fences DO fail to transpile (with the diagnostic
    // named on the fence, when one is given).
    languageAlias: {
      raamcode: 'python',
      'raamcode-invalid': 'python',
    },
  },

  themeConfig: {
    siteTitle: 'RaamCode',
    logo: { src: '/logo.svg', width: 24, height: 24 },

    nav: [
      { text: 'Get Started', link: '/getting-started' },
      { text: 'Language', link: '/language/overview' },
      { text: 'Indicators', link: '/indicators/' },
      { text: 'Examples', link: '/examples/' },
      { text: 'Errors', link: '/errors/' },
      {
        text: 'Concepts',
        items: [
          { text: 'Execution Model', link: '/concepts/execution-model' },
          { text: 'Warmup', link: '/concepts/warmup' },
          { text: 'Sandbox', link: '/concepts/sandbox' },
        ],
      },
    ],

    sidebar: {
      '/': [
        {
          text: 'Get Started',
          items: [
            { text: 'Why RaamCode', link: '/' },
            { text: 'Quickstart', link: '/getting-started' },
          ],
        },
        {
          text: 'Language Reference',
          collapsed: false,
          items: [
            { text: 'Overview', link: '/language/overview' },
            { text: 'Strategy Anatomy', link: '/language/anatomy' },
            { text: 'Param()', link: '/language/params' },
            { text: 'Symbol()', link: '/language/symbols' },
            { text: 'Sizing', link: '/language/sizing' },
            { text: 'Indicators', link: '/language/indicators' },
            { text: 'Order Verbs', link: '/language/order-verbs' },
            { text: 'Position Helpers', link: '/language/position-helpers' },
            { text: 'OHLCV Access', link: '/language/ohlcv' },
            { text: 'Exit Rules', link: '/language/exit-rules' },
            { text: 'Strategy Properties', link: '/language/strategy-properties' },
            { text: 'Persistent State', link: '/language/persistent-state' },
            { text: 'For Loops', link: '/language/for-loops' },
            { text: 'Helper Methods', link: '/language/helper-methods' },
            { text: 'Custom Indicators', link: '/language/custom-indicators' },
            { text: 'Sessions', link: '/language/sessions' },
            { text: 'Python Subset', link: '/language/python-subset' },
          ],
        },
        {
          text: 'Indicator Catalog',
          collapsed: false,
          items: [
            { text: 'Overview', link: '/indicators/' },
            { text: 'SMA', link: '/indicators/sma' },
            { text: 'EMA', link: '/indicators/ema' },
            { text: 'WMA', link: '/indicators/wma' },
            { text: 'RSI', link: '/indicators/rsi' },
            { text: 'MACD', link: '/indicators/macd' },
            { text: 'BollingerBands', link: '/indicators/bollinger-bands' },
            { text: 'ATR', link: '/indicators/atr' },
            { text: 'CCI', link: '/indicators/cci' },
            { text: 'ROC', link: '/indicators/roc' },
            { text: 'Momentum', link: '/indicators/momentum' },
            { text: 'StdDev', link: '/indicators/stddev' },
            { text: 'Aroon', link: '/indicators/aroon' },
            { text: 'PriceOscillator', link: '/indicators/priceoscillator' },
            { text: 'PercentPriceOscillator', link: '/indicators/percentpriceoscillator' },
            { text: 'StochasticClose', link: '/indicators/stochasticclose' },
            { text: 'WilliamsClose', link: '/indicators/williamsclose' },
            { text: 'DonchianHigh', link: '/indicators/donchianhigh' },
            { text: 'DonchianLow', link: '/indicators/donchianlow' },
            { text: 'DonchianMid', link: '/indicators/donchianmid' },
            { text: 'PriceChannelWidth', link: '/indicators/pricechannelwidth' },
            { text: 'NormalizedRange', link: '/indicators/normalizedrange' },
            { text: 'TrendIntensity', link: '/indicators/trendintensity' },
            { text: 'MADeviation', link: '/indicators/madeviation' },
            { text: 'VolatilityStdDev', link: '/indicators/volatilitystddev' },
            { text: 'Signals', link: '/indicators/signals' },
            { text: 'Volume', link: '/indicators/volume' },
          ],
        },
        {
          text: 'Examples',
          collapsed: false,
          items: [
            { text: 'Gallery', link: '/examples/' },
            { text: 'Buy and Hold', link: '/examples/buy-and-hold' },
            { text: 'MA Cross', link: '/examples/ma-cross' },
            { text: 'RSI Mean Reversion', link: '/examples/rsi-mean-reversion' },
            { text: 'Bollinger Bounce', link: '/examples/bollinger-bounce' },
            { text: 'SPY-Filtered Entries', link: '/examples/multi-symbol-spy-filter' },
            { text: 'Rolling Channel Breakout', link: '/examples/rolling-channel-breakout' },
          ],
        },
        {
          text: 'Concepts',
          collapsed: false,
          items: [
            { text: 'Execution Model', link: '/concepts/execution-model' },
            { text: 'Warmup', link: '/concepts/warmup' },
            { text: 'Sandbox', link: '/concepts/sandbox' },
          ],
        },
        // 73 error pages is too many for one flat list, so the sidebar mirrors the family grouping
        // of /errors/ itself — a reader who arrived with a code in hand uses the catalog page or
        // search; a reader browsing wants the neighbourhood. Only the first group is open.
        {
          text: 'Error Reference',
          collapsed: false,
          items: [{ text: 'Complete catalog', link: '/errors/' }],
        },
        {
          text: 'Errors · Strategy shape',
          collapsed: true,
          items: [
            { text: 'RC2_CLASS_BODY', link: '/errors/rc2-class-body' },
            { text: 'RC2_NO_SYMBOL', link: '/errors/rc2-no-symbol' },
            { text: 'RC2_NO_TRADE', link: '/errors/rc2-no-trade' },
            { text: 'RC2_MULTI_TRADE', link: '/errors/rc2-multi-trade' },
            { text: 'RC2_NO_SIZING', link: '/errors/rc2-no-sizing' },
            { text: 'RC2_SIZING_UNKNOWN', link: '/errors/rc2-sizing-unknown' },
            { text: 'RC2_NO_EXECUTE', link: '/errors/rc2-no-execute' },
            { text: 'RC2_HELPER_SIGNATURE', link: '/errors/rc2-helper-signature' },
            { text: 'RC2_HELPER_ARITY', link: '/errors/rc2-helper-arity' },
            { text: 'RC2_HELPER_STATE_WRITE', link: '/errors/rc2-helper-state-write' },
          ],
        },
        {
          text: 'Errors · Param, Symbol, sessions',
          collapsed: true,
          items: [
            { text: 'RC2_PARAM_DEFAULT', link: '/errors/rc2-param-default' },
            { text: 'RC2_PARAM_RESERVED', link: '/errors/rc2-param-reserved' },
            { text: 'RC2_PARAM_UNKNOWN_KWARG', link: '/errors/rc2-param-unknown-kwarg' },
            { text: 'RC2_SYMBOL_TICKER', link: '/errors/rc2-symbol-ticker' },
            { text: 'RC2_SYMBOL_BROKER', link: '/errors/rc2-symbol-broker' },
            { text: 'RC2_SYMBOL_EXTRA_POSITIONAL', link: '/errors/rc2-symbol-extra-positional' },
            { text: 'RC2_SYMBOL_UNKNOWN_KWARG', link: '/errors/rc2-symbol-unknown-kwarg' },
            { text: 'RC2_UNKNOWN_SESSION', link: '/errors/rc2-unknown-session' },
            { text: 'RC2_DATAFEED_HELPER', link: '/errors/rc2-datafeed-helper' },
          ],
        },
        {
          text: 'Errors · Order verbs and exits',
          collapsed: true,
          items: [
            { text: 'RC2_SIG_UNKNOWN', link: '/errors/rc2-sig-unknown' },
            { text: 'RC2_SIG_SYMBOL', link: '/errors/rc2-sig-symbol' },
            { text: 'RC2_SIG_DATAFEED', link: '/errors/rc2-sig-datafeed' },
            { text: 'RC2_ENTRY_EXTRA_ARG', link: '/errors/rc2-entry-extra-arg' },
            { text: 'RC2_EXIT_NO_QTY', link: '/errors/rc2-exit-no-qty' },
            { text: 'RC2_EXIT_NO_KWARGS', link: '/errors/rc2-exit-no-kwargs' },
            { text: 'RC2_ORDER_MISSING', link: '/errors/rc2-order-missing' },
            { text: 'RC2_OVERRIDE_INVALID', link: '/errors/rc2-override-invalid' },
            { text: 'RC2_EXIT_ARG', link: '/errors/rc2-exit-arg' },
            { text: 'RC2_EXIT_UNIT', link: '/errors/rc2-exit-unit' },
          ],
        },
        {
          text: 'Errors · Using indicators',
          collapsed: true,
          items: [
            { text: 'RC2_UNKNOWN_INDICATOR', link: '/errors/rc2-unknown-indicator' },
            { text: 'RC2_IND_IN_BODY', link: '/errors/rc2-ind-in-body' },
            { text: 'RC2_IND_PERIOD', link: '/errors/rc2-ind-period' },
            { text: 'RC2_IND_ON', link: '/errors/rc2-ind-on' },
            { text: 'RC2_IND_ON_UNKNOWN', link: '/errors/rc2-ind-on-unknown' },
            { text: 'RC2_IND_ON_FIELD', link: '/errors/rc2-ind-on-field' },
            { text: 'RC2_IND_ON_MULTIVALUE', link: '/errors/rc2-ind-on-multivalue' },
            { text: 'RC2_IND_ON_MULTIVALUE_CHAIN', link: '/errors/rc2-ind-on-multivalue-chain' },
            { text: 'RC2_IND_CYCLE', link: '/errors/rc2-ind-cycle' },
            { text: 'RC2_CROSS_MULTIVALUE', link: '/errors/rc2-cross-multivalue' },
          ],
        },
        {
          text: 'Errors · Writing indicators',
          collapsed: true,
          items: [
            { text: 'RC2_IND_NO_COMPUTE', link: '/errors/rc2-ind-no-compute' },
            { text: 'RC2_IND_COMPUTE_SIG', link: '/errors/rc2-ind-compute-sig' },
            { text: 'RC2_IND_COMPUTE', link: '/errors/rc2-ind-compute' },
            { text: 'RC2_IND_METHOD', link: '/errors/rc2-ind-method' },
            { text: 'RC2_IND_BODY', link: '/errors/rc2-ind-body' },
            { text: 'RC2_IND_PARAM', link: '/errors/rc2-ind-param' },
            { text: 'RC2_IND_SERIES', link: '/errors/rc2-ind-series' },
            { text: 'RC2_IND_SERIES_CAPACITY', link: '/errors/rc2-ind-series-capacity' },
            { text: 'RC2_IND_MIXED_RETURN', link: '/errors/rc2-ind-mixed-return' },
            { text: 'RC2_IND_INCONSISTENT_OUTPUTS', link: '/errors/rc2-ind-inconsistent-outputs' },
          ],
        },
        {
          text: 'Errors · Persistent state',
          collapsed: true,
          items: [
            { text: 'RC2_STATE_PARAM_CLASH', link: '/errors/rc2-state-param-clash' },
            { text: 'RC2_STATE_SYMBOL_CLASH', link: '/errors/rc2-state-symbol-clash' },
            { text: 'RC2_STATE_RESERVED', link: '/errors/rc2-state-reserved' },
            { text: 'RC2_STATE_TYPE_REASSIGN', link: '/errors/rc2-state-type-reassign' },
            { text: 'RC2_STATE_EMPTY_LIST', link: '/errors/rc2-state-empty-list' },
            { text: 'RC2_STATE_EMPTY_DICT', link: '/errors/rc2-state-empty-dict' },
            { text: 'RC2_STATE_MIXED', link: '/errors/rc2-state-mixed' },
            { text: 'RC2_STATE_NESTED', link: '/errors/rc2-state-nested' },
            { text: 'RC2_STATE_DICT_KEY', link: '/errors/rc2-state-dict-key' },
            { text: 'RC2_STATE_REBIND_COLLECTION', link: '/errors/rc2-state-rebind-collection' },
            { text: 'RC2_STATE_AUGASSIGN_UNINIT', link: '/errors/rc2-state-augassign-uninit' },
          ],
        },
        {
          text: 'Errors · Statements and sandbox',
          collapsed: true,
          items: [
            { text: 'RC2_EXEC_STMT', link: '/errors/rc2-exec-stmt' },
            { text: 'RC2_ASSIGN_LHS', link: '/errors/rc2-assign-lhs' },
            { text: 'RC2_ASSIGN_RHS', link: '/errors/rc2-assign-rhs' },
            { text: 'RC2_FOR_TARGET', link: '/errors/rc2-for-target' },
            { text: 'RC2_FOR_ITER', link: '/errors/rc2-for-iter' },
            { text: 'RC2_FOR_RANGE', link: '/errors/rc2-for-range' },
            { text: 'RC2_FSTRING_SPEC', link: '/errors/rc2-fstring-spec' },
            { text: 'RC2_BUILTIN_ARG', link: '/errors/rc2-builtin-arg' },
            { text: 'RC2_TIMEZONE_UNKNOWN', link: '/errors/rc2-timezone-unknown' },
            { text: 'RC2_IMPORT_BLOCKED', link: '/errors/rc2-import-blocked' },
            { text: 'SDK010 — Blocked Type', link: '/errors/sdk010' },
            { text: 'SDK011 — Blocked Namespace', link: '/errors/sdk011' },
            { text: 'SDK012 — Blocked Builtin', link: '/errors/sdk012' },
          ],
        },
      ],
    },

    socialLinks: [
      { icon: 'github', link: 'https://github.com/Raam-Intelligence/raamcode-docs' },
    ],

    footer: {
      message: 'RaamCode is part of Raamtrade. Released under proprietary license.',
      copyright: `© ${new Date().getFullYear()} Raam Intelligence`,
    },

    search: {
      provider: 'local',
      options: {
        detailedView: true,
      },
    },

    outline: {
      level: [2, 3],
      label: 'On this page',
    },

    editLink: {
      pattern: 'https://github.com/Raam-Intelligence/raamcode-docs/edit/main/:path',
      text: 'Edit this page on GitHub',
    },

    lastUpdated: {
      text: 'Updated',
    },

    docFooter: {
      prev: 'Previous',
      next: 'Next',
    },
  },
})
