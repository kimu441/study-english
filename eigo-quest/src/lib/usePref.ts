import { useCallback, useState } from 'react';
import { readPref, writePref } from './storage';

/**
 * LocalStorage に保存する設定値の state。
 * 初回は保存済みの値を parse して読み込み、変更すると保存する。
 */
export function usePref<T extends string>(key: string, parse: (raw: string | null) => T): [T, (value: T) => void] {
  const [state, setState] = useState(() => ({ key, value: parse(readPref(key)) }));
  // キーが変わったとき（単語帳ごとのレベルなど）は、そのキーの保存値を読み直す
  const value = state.key === key ? state.value : parse(readPref(key));
  const set = useCallback(
    (v: T) => {
      setState({ key, value: v });
      writePref(key, v);
    },
    [key],
  );
  return [value, set];
}
