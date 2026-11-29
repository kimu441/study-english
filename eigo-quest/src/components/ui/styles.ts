/** すみれの主役ボタン（決定・開始など）。余白と文字サイズは使う側で足す */
export const BTN_PRIMARY =
  'rounded-2xl bg-brand-600 font-black text-white transition hover:bg-brand-700 active:scale-[.98] disabled:bg-slate-200 disabled:text-slate-400 disabled:active:scale-100';

/** 白地に枠の、2番目のボタン */
export const BTN_SECONDARY =
  'rounded-2xl border-2 border-slate-200 bg-white font-black text-slate-600 transition hover:border-slate-300 active:scale-[.98]';

/** 選択肢カードの枠と文字色（選択中 / 未選択） */
export const choiceClass = (on: boolean) => (on ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-slate-200 text-slate-500');
