import { useEffect } from 'react';
import { X } from 'lucide-react';
import type { BookId, ComposeMode, Deck, WordLevel, WordMode } from '../types';
import type { ModeOption } from './ModePicker';
import Segmented from './ui/Segmented';
import VoicePicker from './VoicePicker';
import { CardHole } from './Logo';
import { BTN_PRIMARY, choiceClass } from './ui/styles';
import { BOOK_META, COMPOSE_NOTE, LEVEL_LABEL } from '../data/decks';

interface Props {
  deck: Deck;
  /** 選べる単語帳・教材 */
  books: BookId[];
  book: BookId;
  onBook: (b: BookId) => void;
  levels: WordLevel[];
  level: WordLevel;
  onLevel: (l: WordLevel) => void;
  wordModes: ModeOption<WordMode>[];
  wordMode?: WordMode;
  onWordMode?: (m: WordMode) => void;
  composeModes: ModeOption<ComposeMode>[];
  composeMode?: ComposeMode;
  onComposeMode?: (m: ComposeMode) => void;
  onClose: () => void;
}

/** 「学ぶもの」のシート: 単語帳・レベル・解き方・声をまとめて選ぶ */
export default function LearnSheet(p: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && p.onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [p]);

  const modes = p.deck === 'word' ? p.wordModes : p.composeModes;
  const mode = p.deck === 'word' ? p.wordMode : p.composeMode;
  const onMode = (p.deck === 'word' ? p.onWordMode : p.onComposeMode) as ((m: string) => void) | undefined;

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-ink/40" onClick={p.onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="学ぶものを選ぶ"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[88vh] w-full max-w-xl animate-slide-up overflow-y-auto rounded-t-[22px] bg-white px-5 pb-8 pt-2.5"
      >
        <i aria-hidden className="mx-auto block h-1 w-9 rounded-full bg-slate-200" />
        <div className="mt-1 flex items-center">
          <h2 className="flex-1 text-[19px] font-black text-ink">学ぶもの</h2>
          <button onClick={p.onClose} aria-label="閉じる" className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100">
            <X className="h-[22px] w-[22px]" />
          </button>
        </div>

        <div className="space-y-4">
          {p.books.length > 1 && (
            <section>
              <p className="mb-2 text-xs font-black text-slate-500">{p.deck === 'word' ? '単語帳' : '教材'}</p>
              <div className="grid gap-2">
                {p.books.map((b) => (
                  <button
                    key={b}
                    aria-pressed={p.book === b}
                    onClick={() => p.onBook(b)}
                    className={`relative rounded-2xl border-2 py-3 pl-9 pr-3.5 text-left transition ${choiceClass(p.book === b)}`}
                  >
                    <CardHole className={p.book === b ? 'border-brand-600 bg-brand-50' : 'border-slate-200'} />
                    <b className="block text-[15px] text-ink">{BOOK_META[b].label}</b>
                    <span className="block text-xs text-slate-500">{(p.deck === 'composition' && COMPOSE_NOTE[b]) || BOOK_META[b].note}</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {p.levels.length > 1 && (
            <section>
              <p className="mb-2 text-xs font-black text-slate-500">レベル</p>
              <Segmented options={p.levels.map((l) => ({ id: l, label: `${LEVEL_LABEL[l]}レベル` }))} value={p.level} onChange={p.onLevel} />
            </section>
          )}

          {mode && onMode && (
            <section>
              <p className="mb-2 text-xs font-black text-slate-500">{p.deck === 'word' ? '解き方' : '答え方'}</p>
              <div className="grid grid-cols-2 gap-2">
                {modes.map(({ id, label, sub, Icon }) => (
                  <button
                    key={id}
                    aria-pressed={mode === id}
                    onClick={() => onMode(id)}
                    className={`flex items-center gap-2 rounded-xl border-2 px-3 py-2.5 text-left transition ${choiceClass(mode === id)}`}
                  >
                    <Icon className="h-5 w-5 shrink-0" />
                    <span>
                      <span className="block text-sm font-black">{label}</span>
                      <span className="block text-[11px] font-bold opacity-80">{sub}</span>
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {p.deck === 'word' && <VoicePicker />}

          <button onClick={p.onClose} className={`${BTN_PRIMARY} h-14 w-full text-base`}>
            これで学ぶ
          </button>
        </div>
      </div>
    </div>
  );
}
