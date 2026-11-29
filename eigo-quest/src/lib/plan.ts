import type { BookId, Card, Deck, ReviewLog, ScopeKey, Stage, StudyPlan, WordLevel } from '../types';
import { BOOK_META, DECK_META, LEVELS, LEVEL_LABEL, bookOfLevel } from '../data/decks';
import { addDays, diffDays } from './srs';
import { isDue } from './stats';
import { SESSION_SIZE } from './session';

/** 1クエスト = ステージのレッスン1回（新出 5 問） */
export const QUEST_SIZE = SESSION_SIZE.stage;
/** 復習のクエスト1回あたりの問題数 */
const REVIEW_QUEST_SIZE = SESSION_SIZE.weak;
/** ペース判定に使う直近の日数 */
const PACE_WINDOW = 7;

export const ALL_SCOPES: ScopeKey[] = [
  ...LEVELS.map((l) => `word:${l}` as const),
  'core800',
  'custom',
  ...LEVELS.map((l) => `composition:${l}` as const),
];
/** TOEIC（Bridge・L&R）の単語・英作文はレベル別、それ以外の単語帳は単語帳ごとに1つの範囲 */
export const scopeKey = (deck: Deck, book: BookId, level: WordLevel): ScopeKey =>
  book === 'toeic' || book === 'toeiclr' ? `${deck}:${level}` : book;
export const scopeOf = (c: Card): ScopeKey => scopeKey(c.deck, c.book, c.level);

/** 範囲の表示名（「Bridge・中学」「TOEIC・730点」「L&R英作文・600点」「高校必修800」など） */
export function scopeLabel(key: ScopeKey) {
  if (key === 'core800' || key === 'custom') return BOOK_META[key].label;
  const [deck, level] = key.split(':') as [Deck, WordLevel];
  const book = bookOfLevel(level);
  const name = deck === 'word' ? BOOK_META[book].short : `${book === 'toeiclr' ? 'L&R' : ''}${DECK_META[deck].short}`;
  return `${name}・${LEVEL_LABEL[level]}`;
}

/** 新出 n 問を終えるのに必要なクエスト（レッスン）の回数 */
export const questsFor = (n: number) => Math.ceil(n / QUEST_SIZE);

/** 今日の新出の残り（目標を超えて解いた分はマイナスにしない） */
export const newLeftOf = (p: { todayNew: number; dailyNew: number }) => Math.max(0, p.dailyNew - p.todayNew);

/** 今日の新出の達成率（%）。目標が 0 なら 100 */
export const todayNewPct = (p: { todayNew: number; dailyNew: number }) =>
  p.dailyNew ? Math.min(100, (p.todayNew / p.dailyNew) * 100) : 100;

const cardsInScope = (cards: Card[], plan: StudyPlan) => {
  const scope = new Set(plan.scope);
  return cards.filter((c) => scope.has(scopeOf(c)));
};

/** 各カードを初めて学習した日（cardId → YYYY-MM-DD） */
export function firstStudyDates(logs: ReviewLog[]): Map<string, string> {
  const first = new Map<string, string>();
  for (const l of logs) {
    const d = first.get(l.cardId);
    if (!d || l.date < d) first.set(l.cardId, l.date);
  }
  return first;
}

export type DayKind = 'past' | 'learn' | 'review' | 'exam' | 'after';

export interface DayPlan {
  date: string;
  kind: DayKind;
  /** 予定している新出の数（今日以降の学習日） */
  plannedNew: number;
  /** 実際に初めて学習した数（今日以前） */
  actualNew: number;
  /** 回答した問題の数（今日以前） */
  answers: number;
  /** 今日の新出の残り（今日の日付のみ。それ以外は 0） */
  newLeft: number;
  /** 今日の復習日の問題の残り（今日の日付のみ。それ以外は 0） */
  dueLeft: number;
}

export interface ScopeProgress {
  key: ScopeKey;
  total: number;
  done: number;
  /** 今日初めて学習した数 */
  todayNew: number;
  /** この範囲の1日あたりの新出の目標数 */
  dailyNew: number;
}

export interface PlanSummary {
  /** 今日から試験前日までの日数（今日を含む）。0 なら今日が試験日、負なら試験日を過ぎている */
  daysLeft: number;
  /** 新出を進める最終日（この翌日から総復習期間） */
  learnEndDate: string;
  inFinalReview: boolean;
  scopes: ScopeProgress[];
  total: number;
  done: number;
  remaining: number;
  /** 1日あたりの新出の目標数（範囲ごとの目標の合計） */
  dailyNew: number;
  /** 1日あたりの新出クエスト数 */
  dailyQuests: number;
  /** 今日初めて学習した数 */
  todayNew: number;
  /** 今日の新出の残り（範囲ごとの残りの合計。ほかの範囲で多く解いても減らない） */
  newLeft: number;
  /** 今日復習日の問題数（範囲内） */
  dueToday: number;
  /** 今日あと何問解けばいいか（新出の残り + 復習日の問題） */
  todayLeft: number;
  reviewQuests: number;
  /** 直近 PACE_WINDOW 日の1日平均の新出数（今日を除く） */
  recentPace: number;
  /** 直近のペースで続けたときに全範囲を学習し終える日 */
  projectedFinish: string | null;
}

/**
 * 試験日までの学習計画を計算する（純粋関数）。
 *  - 試験前日から plan.reviewDays 日間は総復習期間とし、新出はそれまでに終える
 *  - 範囲ごとに、残りの新出を学習日数で均等に割って1日の目標数を出す。今日学習した分は今日の目標に
 *    含めるので、1日の途中で目標数が変わらない
 *  - 総復習期間に入っても新出が残っていれば、試験前日までで割り直す
 */
export function computePlan(cards: Card[], logs: ReviewLog[], plan: StudyPlan, today: string): PlanSummary {
  const inScope = cardsInScope(cards, plan);
  const first = firstStudyDates(logs);

  const daysLeft = diffDays(plan.examDate, today);
  const learnDays = daysLeft - plan.reviewDays;
  const learnEndDate = addDays(plan.examDate, -plan.reviewDays - 1);
  const spreadDays = learnDays > 0 ? learnDays : daysLeft;
  const perDay = (remainingAtStart: number) =>
    remainingAtStart === 0 ? 0 : spreadDays > 0 ? Math.ceil(remainingAtStart / spreadDays) : remainingAtStart;

  const scopes = plan.scope.map((key) => {
    const sc = inScope.filter((c) => scopeOf(c) === key);
    const done = sc.filter((c) => c.totalAttempts > 0).length;
    const todayNew = sc.filter((c) => first.get(c.id) === today).length;
    return { key, total: sc.length, done, todayNew, dailyNew: perDay(sc.length - done + todayNew) };
  });
  const sum = (f: (s: ScopeProgress) => number) => scopes.reduce((n, s) => n + f(s), 0);
  const total = sum((s) => s.total);
  const done = sum((s) => s.done);
  const remaining = total - done;
  const todayNew = sum((s) => s.todayNew);
  const dailyNew = sum((s) => s.dailyNew);
  const newLeft = sum(newLeftOf);

  const dueToday = inScope.filter((c) => isDue(c, today)).length;

  const windowStart = addDays(today, -PACE_WINDOW);
  const recentNew = inScope.filter((c) => {
    const d = first.get(c.id);
    return !!d && d >= windowStart && d < today;
  }).length;
  const recentPace = recentNew / PACE_WINDOW;
  const pace = Math.max(recentPace, todayNew);
  const projectedFinish = remaining === 0 ? today : pace > 0 ? addDays(today, Math.ceil(remaining / pace)) : null;

  return {
    daysLeft,
    learnEndDate,
    inFinalReview: daysLeft > 0 && learnDays <= 0,
    scopes,
    total,
    done,
    remaining,
    dailyNew,
    dailyQuests: questsFor(dailyNew),
    todayNew,
    newLeft,
    dueToday,
    todayLeft: newLeft + dueToday,
    reviewQuests: Math.ceil(dueToday / REVIEW_QUEST_SIZE),
    recentPace,
    projectedFinish,
  };
}

export interface StageGoal {
  /** 今日のうちに進めておきたいステージ */
  stage: Stage;
  /** マップ上の何番目のステージか（0 始まり） */
  index: number;
  /** 今日の新出の残り */
  left: number;
}

/**
 * 範囲の1日の目標数を、マップのステージに置き換える。
 * マップを上から順に進める前提で、「昨日までに学習した数 + 今日の目標数」に届くステージを返す。
 */
export function stageGoal(stages: Stage[], cards: Card[], progress: ScopeProgress): StageGoal | null {
  if (progress.dailyNew === 0 || stages.length === 0) return null;
  const target = progress.done - progress.todayNew + progress.dailyNew;
  const left = newLeftOf(progress);
  let cumulative = 0;
  for (const [index, stage] of stages.entries()) {
    cumulative += cards.filter((c) => c.stageId === stage.id).length;
    if (cumulative >= target) return { stage, index, left };
  }
  return { stage: stages[stages.length - 1], index: stages.length - 1, left };
}

/** カレンダー表示用に、指定した日付それぞれの予定と実績を返す */
export function planDays(
  dates: string[],
  summary: PlanSummary,
  plan: StudyPlan,
  cards: Card[],
  logs: ReviewLog[],
  today: string,
): DayPlan[] {
  const inScope = new Set(cardsInScope(cards, plan).map((c) => c.id));
  const newByDate = new Map<string, number>();
  for (const [id, d] of firstStudyDates(logs)) if (inScope.has(id)) newByDate.set(d, (newByDate.get(d) ?? 0) + 1);
  const answersByDate = new Map<string, number>();
  for (const l of logs) answersByDate.set(l.date, (answersByDate.get(l.date) ?? 0) + 1);

  // 今日から新出を dailyNew ずつ割り当てていく（今日の分は今日学習した数も含む）
  const remainingAtStart = summary.remaining + summary.todayNew;
  const learnEnd = summary.inFinalReview ? addDays(plan.examDate, -1) : summary.learnEndDate;

  return dates.map((date) => {
    const isToday = date === today;
    const base = {
      date,
      plannedNew: 0,
      actualNew: newByDate.get(date) ?? 0,
      answers: answersByDate.get(date) ?? 0,
      newLeft: isToday ? summary.newLeft : 0,
      dueLeft: isToday ? summary.dueToday : 0,
    };
    if (date === plan.examDate) return { ...base, kind: 'exam' };
    if (date > plan.examDate) return { ...base, kind: 'after' };
    if (date < today) return { ...base, kind: 'past' };
    if (date > learnEnd) return { ...base, kind: 'review' };
    const i = diffDays(date, today);
    const plannedNew = Math.max(0, Math.min(summary.dailyNew, remainingAtStart - i * summary.dailyNew));
    return { ...base, kind: 'learn', plannedNew };
  });
}
