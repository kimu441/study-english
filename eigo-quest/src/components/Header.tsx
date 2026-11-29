import { Flame } from 'lucide-react';
import Logo from './Logo';

interface Props {
  streak: number;
  studiedToday: boolean;
  xpToday: number;
  dailyGoal?: number;
}

/** 上部: ロゴ・連続日数・今日の目標XP（輪） */
export default function Header({ streak, studiedToday, xpToday, dailyGoal = 50 }: Props) {
  const pct = Math.min(1, xpToday / dailyGoal);
  const R = 16;
  const C = 2 * Math.PI * R;
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-xl items-center gap-3 px-5 py-2.5">
        <Logo />
        <span
          className={`ml-auto flex items-center gap-1 text-[15px] font-black ${studiedToday ? 'text-ink' : 'text-slate-400'}`}
          title="連続学習日数"
        >
          <Flame className={`h-[18px] w-[18px] ${studiedToday ? 'text-brand-600' : ''}`} />
          {streak}日
        </span>
        <span className="relative h-10 w-10" role="img" aria-label={`今日の目標 ${Math.min(xpToday, dailyGoal)} / ${dailyGoal} XP`} title="今日の目標XP">
          <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden>
            <circle cx="20" cy="20" r={R} fill="none" stroke="#EEF0F4" strokeWidth="5" />
            <circle
              cx="20"
              cy="20"
              r={R}
              fill="none"
              stroke={pct >= 1 ? '#00A63E' : '#6A00FF'}
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={`${C * pct} ${C}`}
              transform="rotate(-90 20 20)"
              className="transition-all duration-700"
            />
          </svg>
          <b className="absolute inset-0 flex items-center justify-center text-[11px] font-black tabular-nums text-ink">{xpToday}</b>
        </span>
      </div>
    </header>
  );
}
