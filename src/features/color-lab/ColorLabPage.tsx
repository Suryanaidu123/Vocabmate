import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  Copy,
  Lock,
  Mic,
  Moon,
  Sparkles,
  Sun,
  Trophy,
  Volume2,
} from 'lucide-react';
import {
  COLOR_PALETTES,
  TOP_3_PALETTE_IDS,
  type PaletteTokens,
  type VocabMatePalette,
} from '@/data/colorPalettes';
import { cn } from '@/lib/utils';

type PreviewScreen = 'dashboard' | 'speak' | 'roadmap';
type ModeView = 'light' | 'dark' | 'both';

const STORAGE_KEY = 'vocabmate.color-lab.favorite';

function SwatchRow({ tokens, onCopy }: { tokens: PaletteTokens; onCopy: (hex: string) => void }) {
  const items = [
    ['Primary', tokens.primary],
    ['Secondary', tokens.secondary],
    ['Accent', tokens.accent],
    ['Background', tokens.bg],
    ['Card', tokens.card],
    ['Heading', tokens.heading],
    ['Body', tokens.body],
    ['Border', tokens.border],
    ['Success', tokens.success],
    ['Warning', tokens.warning],
    ['Error', tokens.error],
  ] as const;

  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-11">
      {items.map(([label, hex]) => (
        <button
          key={`${label}-${hex}`}
          type="button"
          onClick={() => onCopy(hex)}
          className="group flex flex-col items-start gap-1 text-left cursor-pointer"
          title={`Copy ${hex}`}
        >
          <span
            className="h-9 w-full rounded-lg border transition-transform group-hover:scale-[1.04]"
            style={{ backgroundColor: hex, borderColor: 'rgba(128,128,128,0.22)' }}
          />
          <span className="text-[10px] font-semibold leading-none opacity-80">{label}</span>
          <span className="inline-flex items-center gap-0.5 font-mono text-[9.5px] opacity-65">
            {hex}
            <Copy className="h-2.5 w-2.5 opacity-0 transition-opacity group-hover:opacity-100" />
          </span>
        </button>
      ))}
    </div>
  );
}

/**
 * Identical UI layout rendered purely via inline palette tokens
 * so all 8 palettes are compared fairly without affecting the production theme.
 */
function RealisticUiPreview({
  tokens,
  screen,
  modeLabel,
}: {
  tokens: PaletteTokens;
  screen: PreviewScreen;
  modeLabel: 'Light' | 'Dark';
}) {
  return (
    <div
      className="overflow-hidden rounded-2xl border shadow-sm transition-colors"
      style={{
        backgroundColor: tokens.bg,
        borderColor: tokens.border,
        color: tokens.body,
      }}
    >
      {/* Mini App Shell */}
      <div className="grid min-h-[268px] grid-cols-[4.75rem_1fr] sm:grid-cols-[8.5rem_1fr]">
        {/* Mini Sidebar */}
        <aside
          className="flex flex-col justify-between border-e p-2.5 sm:p-3"
          style={{
            backgroundColor: tokens.sidebar,
            borderColor: tokens.border,
          }}
        >
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 px-1">
              <span
                className="h-5 w-5 shrink-0 rounded-md"
                style={{ backgroundColor: tokens.primary }}
              />
              <span
                className="hidden text-[11px] font-bold tracking-tight sm:inline"
                style={{ color: tokens.heading }}
              >
                VocabMate
              </span>
            </div>

            <div className="space-y-1 text-[10px]">
              {[
                { id: 'dashboard', label: 'Dashboard' },
                { id: 'roadmap', label: 'Roadmap' },
                { id: 'speak', label: 'Speak AI' },
                { id: 'translate', label: 'Translate' },
                { id: 'practice', label: 'Practice' },
              ].map((nav) => {
                const active = nav.id === screen;
                return (
                  <div
                    key={nav.id}
                    className="truncate rounded-lg px-2 py-1.5 font-medium"
                    style={{
                      backgroundColor: active ? tokens.primarySoft : 'transparent',
                      color: active ? tokens.primary : tokens.muted,
                    }}
                  >
                    {nav.label}
                  </div>
                );
              })}
            </div>
          </div>

          <span
            className="rounded-md px-1.5 py-0.5 text-center font-mono text-[9px] font-medium uppercase"
            style={{ backgroundColor: tokens.surfaceMuted, color: tokens.muted }}
          >
            {modeLabel}
          </span>
        </aside>

        {/* Mini Main Workspace */}
        <div className="p-3.5 sm:p-4">
          {screen === 'dashboard' ? (
            <div className="space-y-3">
              {/* Welcome Header */}
              <div
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3"
                style={{ backgroundColor: tokens.card, borderColor: tokens.border }}
              >
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: tokens.secondary }}>
                    A2 Elementary · Day 12
                  </p>
                  <p className="text-sm font-bold tracking-tight" style={{ color: tokens.heading }}>
                    Welcome back, Surya
                  </p>
                </div>
                <span
                  className="rounded-lg px-3 py-1.5 text-[10.5px] font-semibold"
                  style={{ backgroundColor: tokens.primary, color: tokens.primaryFg }}
                >
                  Continue →
                </span>
              </div>

              {/* Learning Progress & Streak */}
              <div className="grid grid-cols-2 gap-2.5">
                <div
                  className="space-y-1.5 rounded-xl border p-2.5"
                  style={{ backgroundColor: tokens.card, borderColor: tokens.border }}
                >
                  <div className="flex justify-between text-[10px]">
                    <span style={{ color: tokens.muted }}>Progress</span>
                    <strong style={{ color: tokens.heading }}>64%</strong>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: tokens.surfaceMuted }}>
                    <div className="h-full w-[64%] rounded-full" style={{ backgroundColor: tokens.primary }} />
                  </div>
                </div>
                <div
                  className="rounded-xl border p-2.5"
                  style={{ backgroundColor: tokens.card, borderColor: tokens.border }}
                >
                  <p className="text-[10px]" style={{ color: tokens.muted }}>Daily Streak</p>
                  <p className="text-xs font-bold" style={{ color: tokens.secondary }}>
                    12 days active
                  </p>
                </div>
              </div>

              {/* Daily 5 Words */}
              <div
                className="space-y-2 rounded-xl border p-3"
                style={{ backgroundColor: tokens.card, borderColor: tokens.border }}
              >
                <div className="flex items-center justify-between text-[10px]">
                  <strong style={{ color: tokens.heading }}>Daily 5 Words</strong>
                  <span style={{ color: tokens.success }}>3/5 learned</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-[10px] sm:grid-cols-5">
                  {['Improve', 'Confident', 'Schedule', 'Prepare', 'Natural'].map((w, i) => (
                    <div
                      key={w}
                      className="truncate rounded-md border px-2 py-1.5 text-center font-semibold"
                      style={{
                        backgroundColor: i < 3 ? tokens.primarySoft : tokens.surfaceMuted,
                        borderColor: i < 3 ? tokens.primary : tokens.border,
                        color: i < 3 ? tokens.primary : tokens.body,
                      }}
                    >
                      {w}
                    </div>
                  ))}
                </div>
              </div>

              {/* Mini Status Pills */}
              <div className="flex flex-wrap gap-1.5 text-[9.5px] font-semibold">
                <span className="rounded px-2 py-0.5" style={{ backgroundColor: tokens.surfaceMuted, color: tokens.success }}>
                  ✓ Grammar Clean
                </span>
                <span className="rounded px-2 py-0.5" style={{ backgroundColor: tokens.surfaceMuted, color: tokens.warning }}>
                  ! 2 Due Review
                </span>
                <span className="rounded px-2 py-0.5" style={{ backgroundColor: tokens.surfaceMuted, color: tokens.error }}>
                  × Retry Verb V2
                </span>
              </div>
            </div>
          ) : screen === 'speak' ? (
            <div className="space-y-2.5">
              {/* Header */}
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold" style={{ color: tokens.heading }}>
                    Job Interview Coach
                  </p>
                  <p className="text-[9.5px]" style={{ color: tokens.muted }}>
                    Live turn · Gentle feedback
                  </p>
                </div>
                <span
                  className="rounded-md px-2 py-0.5 text-[10px] font-bold"
                  style={{ backgroundColor: tokens.primarySoft, color: tokens.primary }}
                >
                  88% clean
                </span>
              </div>

              {/* Messages */}
              <div
                className="flex items-start justify-between gap-2 rounded-xl border p-2.5 text-[10.5px]"
                style={{ backgroundColor: tokens.card, borderColor: tokens.border, color: tokens.heading }}
              >
                <span>“Tell me about a project you completed recently.”</span>
                <Volume2 className="h-3.5 w-3.5 shrink-0" style={{ color: tokens.primary }} />
              </div>

              <div className="flex justify-end">
                <div
                  className="max-w-[85%] rounded-xl px-3 py-2 text-[10.5px] font-medium"
                  style={{ backgroundColor: tokens.primary, color: tokens.primaryFg }}
                >
                  “Yesterday I go to college and finish my demo.”
                </div>
              </div>

              {/* Feedback Card */}
              <div
                className="rounded-xl border-s-2 p-2.5 text-[10px]"
                style={{
                  backgroundColor: tokens.surfaceMuted,
                  borderColor: tokens.secondary,
                }}
              >
                <p style={{ color: tokens.heading }}>
                  <span className="line-through opacity-60 me-1.5">go ... finish</span>
                  <strong style={{ color: tokens.success }}>→ went ... finished</strong>
                </p>
                <p style={{ color: tokens.muted }}>Use V2 past forms after “Yesterday”.</p>
              </div>

              {/* Mic Bar */}
              <div className="flex items-center gap-2 pt-0.5">
                <span
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full"
                  style={{ backgroundColor: tokens.secondary, color: '#FFFFFF' }}
                >
                  <Mic className="h-3.5 w-3.5" />
                </span>
                <div
                  className="h-8 flex-1 rounded-lg border px-2.5 text-[10px] leading-8"
                  style={{ backgroundColor: tokens.card, borderColor: tokens.border, color: tokens.muted }}
                >
                  Speak or edit transcript...
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold" style={{ color: tokens.heading }}>
                  CEFR A1–C2 Path
                </p>
                <span className="text-[10px] font-semibold" style={{ color: tokens.accent }}>
                  1/6 passed
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[
                  { code: 'A1', status: 'Completed', state: 'done' },
                  { code: 'A2', status: 'In progress', state: 'active' },
                  { code: 'B1', status: 'Locked', state: 'locked' },
                  { code: 'B2', status: 'Locked', state: 'locked' },
                  { code: 'C1', status: 'Locked', state: 'locked' },
                  { code: 'C2', status: 'Locked', state: 'locked' },
                ].map((lvl) => (
                  <div
                    key={lvl.code}
                    className="rounded-xl border p-2.5"
                    style={{
                      backgroundColor: lvl.state === 'active' ? tokens.primarySoft : tokens.card,
                      borderColor:
                        lvl.state === 'active'
                          ? tokens.primary
                          : lvl.state === 'done'
                            ? tokens.success
                            : tokens.border,
                      opacity: lvl.state === 'locked' ? 0.65 : 1,
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold" style={{ color: tokens.heading }}>
                        {lvl.code}
                      </span>
                      {lvl.state === 'done' ? (
                        <Check className="h-3 w-3" style={{ color: tokens.success }} />
                      ) : lvl.state === 'locked' ? (
                        <Lock className="h-3 w-3" style={{ color: tokens.muted }} />
                      ) : (
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: tokens.secondary }} />
                      )}
                    </div>
                    <p className="mt-1 text-[9.5px]" style={{ color: tokens.muted }}>
                      {lvl.status}
                    </p>
                  </div>
                ))}
              </div>

              <div
                className="flex items-center justify-between rounded-xl border p-2.5 text-[10px]"
                style={{ backgroundColor: tokens.card, borderColor: tokens.border }}
              >
                <div>
                  <strong style={{ color: tokens.heading }}>Module 2 · Past Tense</strong>
                  <p style={{ color: tokens.muted }}>Verb Forms · Modal Verbs</p>
                </div>
                <span
                  className="rounded-md px-2 py-1 font-semibold"
                  style={{ backgroundColor: tokens.primary, color: tokens.primaryFg }}
                >
                  Open
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function ColorLabPage() {
  const [screen, setScreen] = useState<PreviewScreen>('dashboard');
  const [modeView, setModeView] = useState<ModeView>('both');
  const [favoriteId, setFavoriteId] = useState<string>(() => {
    try {
      return window.localStorage.getItem(STORAGE_KEY) ?? '';
    } catch {
      return '';
    }
  });
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  const handleCopy = (hex: string) => {
    void navigator.clipboard?.writeText(hex).catch(() => {});
    setCopiedHex(hex);
    window.setTimeout(() => setCopiedHex((c) => (c === hex ? null : c)), 1400);
  };

  const handlePick = (id: string) => {
    setFavoriteId(id);
    try {
      window.localStorage.setItem(STORAGE_KEY, id);
    } catch {
      // Ignore storage errors
    }
  };

  const top3 = TOP_3_PALETTE_IDS.map((id) =>
    COLOR_PALETTES.find((p) => p.id === id)!,
  );
  const favoritePalette = COLOR_PALETTES.find((p) => p.id === favoriteId);

  return (
    <div className="space-y-9">
      {/* Page Header */}
      <header className="space-y-3 border-b border-border pb-6">
        <p className="vm-eyebrow">Brand Identity Lab · Existing theme unchanged</p>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          VocabMate — 8 Colour Directions
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-foreground-secondary">
          Compare eight distinct, Apple-inspired Light &amp; Dark colour palettes side by side on
          identical VocabMate layouts (Dashboard, Speak with AI, and Learning Roadmap). Your current
          production theme will not change until you approve a favourite.
        </p>

        {copiedHex ? (
          <p className="text-xs font-mono font-semibold text-primary">Copied {copiedHex}</p>
        ) : null}
      </header>

      {/* Sticky Fair-Comparison Controls */}
      <div className="sticky top-[var(--topbar-height)] z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-strong bg-surface/95 px-4 py-3 backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Preview screen">
          {(
            [
              ['dashboard', 'Dashboard'],
              ['speak', 'Speak with AI'],
              ['roadmap', 'Learning Roadmap'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setScreen(id)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                screen === id
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-surface-muted text-foreground-secondary hover:text-foreground',
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5" role="group" aria-label="Theme mode">
          <button
            type="button"
            onClick={() => setModeView('light')}
            className={cn(
              'inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer',
              modeView === 'light'
                ? 'bg-foreground text-background'
                : 'bg-surface-muted text-foreground-secondary',
            )}
          >
            <Sun className="h-3.5 w-3.5" /> Light
          </button>
          <button
            type="button"
            onClick={() => setModeView('dark')}
            className={cn(
              'inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer',
              modeView === 'dark'
                ? 'bg-foreground text-background'
                : 'bg-surface-muted text-foreground-secondary',
            )}
          >
            <Moon className="h-3.5 w-3.5" /> Dark
          </button>
          <button
            type="button"
            onClick={() => setModeView('both')}
            className={cn(
              'rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer',
              modeView === 'both'
                ? 'bg-foreground text-background'
                : 'bg-surface-muted text-foreground-secondary',
            )}
          >
            Both
          </button>
        </div>
      </div>

      {/* Selected Favourite Banner */}
      {favoritePalette ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary-border bg-primary-soft px-5 py-3.5 text-sm">
          <p className="font-medium text-foreground">
            <Sparkles className="me-1.5 inline h-4 w-4 text-primary" />
            Selected favourite: <strong>#{favoritePalette.number} {favoritePalette.name}</strong>{' '}
            ({favoritePalette.light.primary} / {favoritePalette.light.secondary}). Tell me in chat
            when you want to apply it everywhere!
          </p>
        </div>
      ) : null}

      {/* All 8 Palettes with Actual UI Previews */}
      <div className="space-y-12">
        {COLOR_PALETTES.map((palette: VocabMatePalette) => {
          const isFav = favoriteId === palette.id;
          const isTop3 = TOP_3_PALETTE_IDS.includes(
            palette.id as (typeof TOP_3_PALETTE_IDS)[number],
          );
          return (
            <motion.section
              key={palette.id}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{ duration: 0.25 }}
              className={cn(
                'space-y-5 rounded-2xl border bg-surface p-5 sm:p-7',
                isFav ? 'border-2 border-primary' : 'border-border',
              )}
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-foreground-muted">
                      {palette.number}
                    </span>
                    <h2 className="font-display text-2xl font-semibold text-foreground">
                      {palette.name}
                    </h2>
                    {palette.rank === 1 ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-bold text-primary-foreground">
                        <Trophy className="h-3 w-3" /> #1 Recommended
                      </span>
                    ) : isTop3 ? (
                      <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-[11px] font-semibold text-foreground-secondary">
                        Top 3 · #{palette.rank}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-xs font-medium text-foreground-muted">
                    {palette.family} · {palette.mood}
                  </p>
                  <p className="text-sm text-foreground-secondary">{palette.tagline}</p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="font-mono text-[10px] uppercase text-foreground-muted">Score</p>
                    <p className="font-display text-xl font-semibold text-foreground">
                      {palette.totalScore}/80
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handlePick(palette.id)}
                    className={cn(
                      'inline-flex h-10 items-center gap-1.5 rounded-xl border px-4 text-xs font-bold transition-all cursor-pointer',
                      isFav
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border-strong bg-surface text-foreground hover:bg-surface-muted',
                    )}
                  >
                    {isFav ? <Check className="h-3.5 w-3.5" /> : null}
                    {isFav ? 'Selected' : 'Select Favourite'}
                  </button>
                </div>
              </div>

              {/* Actual UI Previews */}
              <div
                className={cn(
                  'grid gap-4',
                  modeView === 'both' ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1',
                )}
              >
                {modeView === 'light' || modeView === 'both' ? (
                  <RealisticUiPreview tokens={palette.light} screen={screen} modeLabel="Light" />
                ) : null}
                {modeView === 'dark' || modeView === 'both' ? (
                  <RealisticUiPreview tokens={palette.dark} screen={screen} modeLabel="Dark" />
                ) : null}
              </div>

              {/* Exact HEX Codes */}
              <div className="space-y-3 pt-1">
                {modeView === 'light' || modeView === 'both' ? (
                  <div className="space-y-1.5">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-foreground-muted">
                      Light Theme Tokens (click any swatch to copy HEX)
                    </p>
                    <SwatchRow tokens={palette.light} onCopy={handleCopy} />
                  </div>
                ) : null}
                {modeView === 'dark' || modeView === 'both' ? (
                  <div className="space-y-1.5 pt-2">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-foreground-muted">
                      Dark Theme Tokens
                    </p>
                    <SwatchRow tokens={palette.dark} onCopy={handleCopy} />
                  </div>
                ) : null}
              </div>

              <div className="grid grid-cols-1 gap-3 border-t border-border pt-4 text-xs sm:grid-cols-2">
                <p className="text-foreground-secondary">
                  <strong className="text-foreground">Why it stands out:</strong>{' '}
                  {palette.whyStandOut}
                </p>
                <p className="text-foreground-secondary">
                  <strong className="text-foreground">Trade-off:</strong> {palette.tradeoff}
                </p>
              </div>
            </motion.section>
          );
        })}
      </div>

      {/* Evaluation Scorecard Matrix */}
      <section className="space-y-4 border-t border-border pt-8">
        <div>
          <p className="vm-eyebrow">Expert Evaluation (Out of 10 each · Max 80)</p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-foreground">
            All 8 Palettes Compared
          </h2>
        </div>

        <div className="overflow-x-auto rounded-xl border border-border bg-surface">
          <table className="w-full min-w-[720px] text-left text-xs">
            <thead className="border-b border-border bg-surface-muted font-mono text-[10.5px] uppercase text-foreground-muted">
              <tr>
                <th className="px-4 py-3">Palette</th>
                <th className="px-2 py-3 text-center">Prof.</th>
                <th className="px-2 py-3 text-center">Prem.</th>
                <th className="px-2 py-3 text-center">Harm.</th>
                <th className="px-2 py-3 text-center">Attr.</th>
                <th className="px-2 py-3 text-center">Uniq.</th>
                <th className="px-2 py-3 text-center">Read.</th>
                <th className="px-2 py-3 text-center">A11y</th>
                <th className="px-2 py-3 text-center">Edu Fit</th>
                <th className="px-4 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {[...COLOR_PALETTES]
                .sort((a, b) => b.totalScore - a.totalScore)
                .map((p) => (
                  <tr key={p.id} className={p.rank === 1 ? 'bg-primary-soft/60' : ''}>
                    <td className="px-4 py-3 font-semibold text-foreground">
                      {p.number}. {p.name}
                    </td>
                    <td className="px-2 py-3 text-center">{p.scores.professional}</td>
                    <td className="px-2 py-3 text-center">{p.scores.premium}</td>
                    <td className="px-2 py-3 text-center">{p.scores.harmony}</td>
                    <td className="px-2 py-3 text-center">{p.scores.attractiveness}</td>
                    <td className="px-2 py-3 text-center">{p.scores.uniqueness}</td>
                    <td className="px-2 py-3 text-center">{p.scores.readability}</td>
                    <td className="px-2 py-3 text-center">{p.scores.accessibility}</td>
                    <td className="px-2 py-3 text-center">{p.scores.learningFit}</td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-foreground">
                      {p.totalScore}/80
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Top 3 & #1 Pick Summary */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {top3.map((p, idx) => (
          <div
            key={p.id}
            className="space-y-2 rounded-2xl border border-border-strong bg-surface p-5"
          >
            <p className="vm-eyebrow">
              {idx === 0 ? '#1 Overall Pick' : `#${idx + 1} Finalist`}
            </p>
            <div className="flex gap-1.5">
              <span className="h-5 w-5 rounded-full" style={{ backgroundColor: p.light.primary }} />
              <span className="h-5 w-5 rounded-full" style={{ backgroundColor: p.light.secondary }} />
              <span className="h-5 w-5 rounded-full" style={{ backgroundColor: p.light.accent }} />
            </div>
            <h3 className="font-display text-xl font-semibold text-foreground">{p.name}</h3>
            <p className="text-xs leading-relaxed text-foreground-secondary">{p.whyStandOut}</p>
          </div>
        ))}
      </section>
    </div>
  );
}

