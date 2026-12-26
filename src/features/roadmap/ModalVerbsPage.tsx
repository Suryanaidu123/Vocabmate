import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ChevronDown, Volume2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EASE_PREMIUM } from '@/components/motion/MotionPrimitives';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import { MODAL_COMPARISONS, MODAL_VERBS_BANK } from '@/data/modalVerbsBank';
import { speakText } from '@/lib/speech';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';

export function ModalVerbsPage() {
  const learningLanguage = useAppStore((s) => s.learningLanguage);
  const [openId, setOpenId] = useState<string>(MODAL_VERBS_BANK[0].id);

  return (
    <div className="space-y-8">
      <div>
        <Link
          to="/roadmap"
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-foreground-muted hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Learning Roadmap
        </Link>
        <PageHeader
          eyebrow="Grammar & Sentence Skills · 12 Modals"
          title="Modal Verbs"
          description="Practical usage for Can, Could, Will, Would, Shall, Should, May, Might, Must, Have to, Need to, and Ought to — with politeness guides and real-life comparisons."
          badge="Reviewed guide"
        />
      </div>

      {/* Key Comparisons Grid */}
      <section className="space-y-3">
        <p className="vm-eyebrow">Commonly Confused Pairs</p>
        <div className="grid grid-cols-1 gap-px border border-border-strong bg-border md:grid-cols-2">
          {MODAL_COMPARISONS.map((cmp) => (
            <div key={cmp.pair} className="space-y-2 bg-surface p-5 sm:p-6">
              <h2 className="font-display text-xl font-semibold text-foreground">{cmp.pair}</h2>
              <p className="text-sm text-foreground-secondary">{cmp.difference}</p>
              <div className="space-y-1 border-t border-border pt-2.5 text-xs text-foreground">
                <p>• {cmp.a}</p>
                <p>• {cmp.b}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Expandable 12 Modal Ledger */}
      <section className="divide-y divide-border border-y border-border-strong bg-surface">
        {MODAL_VERBS_BANK.map((m) => {
          const isOpen = openId === m.id;
          return (
            <div key={m.id}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenId(isOpen ? '' : m.id)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-surface-muted/50 cursor-pointer sm:px-6"
              >
                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="font-display text-xl font-semibold text-foreground">
                    {m.modal}
                  </span>
                  <span className="text-sm text-foreground-secondary">{m.coreMeaning}</span>
                </div>
                <ChevronDown
                  className={cn(
                    'h-4 w-4 shrink-0 text-foreground-muted transition-transform duration-200',
                    isOpen && 'rotate-180 text-primary',
                  )}
                  aria-hidden="true"
                />
              </button>

              <AnimatePresence initial={false}>
                {isOpen ? (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.22, ease: EASE_PREMIUM }}
                    className="overflow-hidden border-t border-border bg-surface-muted/35"
                  >
                    <div className="space-y-5 px-5 py-6 sm:px-6">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="primary">{m.structure}</Badge>
                        <Badge variant="neutral">{m.registerNote}</Badge>
                      </div>

                      {learningLanguage === 'te' ? (
                        <p lang="te" className="text-sm font-semibold text-primary">
                          {m.teMeaning}
                        </p>
                      ) : learningLanguage === 'hi' ? (
                        <p lang="hi" className="text-sm font-semibold text-primary">
                          {m.hiMeaning}
                        </p>
                      ) : null}

                      <div className="grid grid-cols-1 gap-5 text-sm md:grid-cols-2">
                        <div className="space-y-2">
                          <p className="vm-eyebrow">Real-life examples</p>
                          {m.examples.map((ex) => (
                            <div key={ex.en} className="flex items-start justify-between gap-2">
                              <p>
                                <span className="font-mono text-[11px] text-foreground-muted me-2">
                                  {ex.label}:
                                </span>
                                <span className="text-foreground">{ex.en}</span>
                              </p>
                              <button
                                type="button"
                                aria-label={`Listen to ${ex.en}`}
                                onClick={() => speakText(ex.en, 'en-US')}
                                className="text-foreground-muted hover:text-primary cursor-pointer"
                              >
                                <Volume2 className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </div>
                          ))}
                        </div>

                        <div className="space-y-2">
                          <p className="vm-eyebrow">Conversation &amp; Common Mistake</p>
                          {m.conversation.map((turn, idx) => (
                            <p key={idx} className="text-foreground-secondary">
                              <strong className="font-mono text-xs text-foreground">
                                {turn.speaker}:
                              </strong>{' '}
                              {turn.line}
                            </p>
                          ))}
                          <div className="border-t border-border pt-2 text-xs">
                            <p className="text-danger line-through">{m.commonMistake.wrong}</p>
                            <p className="font-semibold text-success">{m.commonMistake.correct}</p>
                            <p className="text-foreground-muted">{m.commonMistake.note}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          );
        })}
      </section>
    </div>
  );
}

