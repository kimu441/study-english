import { useEffect, useRef } from 'react';
import { Check, Flag, Lock } from 'lucide-react';
import type { StageState } from '../lib/stats';

interface Props {
  states: StageState[];
  /** 次に進めるステージ（「つぎ」の印） */
  nextId?: string;
  /** 学習計画で「きょうここまで」のステージ */
  goalStageId?: string;
  onStart: (stageId: string) => void;
}

/** ステージを1行ずつ並べる。押すとそのステージのレッスンを始める（鍵のステージは押せない） */
export default function StageList({ states, nextId, goalStageId, onStart }: Props) {
  const nextRef = useRef<HTMLLIElement>(null);
  const listRef = useRef<HTMLOListElement>(null);

  // ステージが多いときは、一覧の中だけを「つぎ」の行までスクロールしておく
  useEffect(() => {
    const list = listRef.current;
    const row = nextRef.current;
    if (list && row && list.scrollHeight > list.clientHeight) list.scrollTop = Math.max(0, row.offsetTop - list.offsetTop - 120);
  }, []);

  return (
    <ol ref={listRef} className="max-h-[520px] overflow-y-auto">
      {states.map((s) => {
        const locked = s.status === 'locked';
        const done = s.status === 'completed';
        const isNext = s.stage.id === nextId;
        return (
          <li key={s.stage.id} ref={isNext ? nextRef : undefined} className="border-b border-slate-100">
            <button
              disabled={locked}
              onClick={() => onStart(s.stage.id)}
              className="flex w-full items-center gap-3.5 py-2.5 text-left transition hover:bg-slate-50 disabled:hover:bg-transparent"
              aria-label={`${s.stage.title}${locked ? '（まだ開いていません）' : done ? '（クリア）' : ''}`}
            >
              {done ? (
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-600">
                  <Check className="h-5 w-5" strokeWidth={3} />
                </span>
              ) : locked ? (
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                  <Lock className="h-[18px] w-[18px]" />
                </span>
              ) : (
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-black tabular-nums ${
                    isNext ? 'bg-brand-600 text-white' : 'border-2 border-brand-600 text-brand-600'
                  }`}
                >
                  {s.index + 1}
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className={`block truncate text-[15px] ${locked ? 'font-semibold text-slate-500' : isNext ? 'font-black text-ink' : 'font-bold text-ink'}`}>
                  {s.stage.title}
                </span>
                {!locked && !done && s.studied > 0 && (
                  <span className="block text-xs tabular-nums text-slate-500">
                    {s.studied} / {s.cards.length} 問
                  </span>
                )}
              </span>
              {goalStageId === s.stage.id && (
                <span className="flex shrink-0 items-center gap-1 text-xs font-black text-brand-700">
                  <Flag className="h-3.5 w-3.5" />
                  きょうここまで
                </span>
              )}
              {done ? (
                <span className="flex shrink-0 gap-1" aria-label={`星 ${s.stars} / 3`}>
                  {[0, 1, 2].map((k) => (
                    <i key={k} className={`h-2 w-2 rounded-full ${k < s.stars ? 'bg-brand-600' : 'bg-slate-200'}`} />
                  ))}
                </span>
              ) : isNext && goalStageId !== s.stage.id ? (
                <b className="shrink-0 text-[13px] text-brand-600">つぎ</b>
              ) : null}
            </button>
          </li>
        );
      })}
    </ol>
  );
}
