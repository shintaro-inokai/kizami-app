// =========================================================
// punches.ts … 打刻の記録を「保存する・読み出す・計算する」ところ
// 画面(src/app の中)からはここの関数を呼ぶだけにして、
// 保存のしかたや計算の中身は、このファイルにまとめておく。
// =========================================================

import Storage from 'expo-sqlite/kv-store';
import { useSyncExternalStore } from 'react';

// ---------- 1. データの形(TypeScript の型) ----------
export type Action = '出勤' | '休憩開始' | '休憩終了' | '退勤';

export type Punch = {
  id: string;     // 1件ごとの番号(消すときに使う)
  action: Action; // 何をしたか
  time: number;   // いつか(1970年からのミリ秒。Date.now() の値)
};

// 今の状態:勤務外 / 勤務中 / 休憩中
export type Status = 'off' | 'working' | 'break';

const STORAGE_KEY = 'kizami.punches';


// ---------- 2. 記録を保存する・読み出す ----------
// アプリを開いたときに、スマホの中に保存してある記録を読み込む
let punches: Punch[] = JSON.parse(Storage.getItemSync(STORAGE_KEY) ?? '[]');

// 記録が変わったときに知らせる相手(画面)のリスト
const listeners = new Set<() => void>();

function save(next: Punch[]) {
  punches = next;
  Storage.setItemSync(STORAGE_KEY, JSON.stringify(punches)); // スマホの中に保存
  listeners.forEach((listener) => listener());               // 画面に「変わったよ」と知らせる
}

// 画面から使う:記録の一覧を受け取り、変わったら自動で画面を書き直す
// (打刻の画面で押すと、履歴の画面にもすぐ反映される)
export function usePunches(): Punch[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => punches,
  );
}

export function addPunch(action: Action) {
  const punch: Punch = { id: String(Date.now()), action, time: Date.now() };
  save([...punches, punch]);
}

export function clearAll() {
  save([]);
}


// ---------- 3. 日付と時間の表し方 ----------
// "2026-12-01" の形(日ごとにまとめるための目印)
export function dayKey(time: number): string {
  const d = new Date(time);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// "09:05" の形
export function clockText(time: number, withSeconds = false): string {
  const d = new Date(time);
  const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return withSeconds ? `${hm}:${String(d.getSeconds()).padStart(2, '0')}` : hm;
}

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];

// "12月1日(火)" の形
export function dateLabel(time: number): string {
  const d = new Date(time);
  return `${d.getMonth() + 1}月${d.getDate()}日(${WEEKDAYS[d.getDay()]})`;
}

// ミリ秒 → "7時間30分" の形
export function durationText(ms: number): string {
  const totalMinutes = Math.floor(ms / 60000);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return h > 0 ? `${h}時間${m}分` : `${m}分`;
}


// ---------- 4. 今の状態と、押せるボタン ----------
// その日の最後の打刻を見て、今の状態を決める
export function statusOf(dayPunches: Punch[]): Status {
  const last = dayPunches[dayPunches.length - 1];
  if (!last || last.action === '退勤') return 'off';
  if (last.action === '休憩開始') return 'break';
  return 'working'; // 出勤 または 休憩終了 のあと
}

// 状態ごとに押せるボタン(押せない順番の打刻を防ぐ)
export const allowedActions: Record<Status, Action[]> = {
  off: ['出勤'],
  working: ['休憩開始', '退勤'],
  break: ['休憩終了'],
};


// ---------- 5. 1日分の集計 ----------
export type DaySummary = {
  key: string;
  date: number;
  punches: Punch[];
  start?: number;   // 最初の出勤
  end?: number;     // 最後の退勤
  workMs: number;   // 休憩を除いた勤務時間
  breakMs: number;  // 休憩時間
};

export function summarize(dayPunches: Punch[], now = Date.now()): Omit<DaySummary, 'key'> {
  let workMs = 0;
  let breakMs = 0;
  let workFrom: number | null = null;  // 働き始めた時刻(出勤 or 休憩終了)
  let breakFrom: number | null = null; // 休憩を始めた時刻

  for (const p of dayPunches) {
    if (p.action === '出勤' || p.action === '休憩終了') {
      if (breakFrom !== null) { breakMs += p.time - breakFrom; breakFrom = null; }
      workFrom = p.time;
    } else if (p.action === '休憩開始') {
      if (workFrom !== null) { workMs += p.time - workFrom; workFrom = null; }
      breakFrom = p.time;
    } else if (p.action === '退勤') {
      if (workFrom !== null) { workMs += p.time - workFrom; workFrom = null; }
    }
  }
  // まだ勤務中・休憩中なら、今の時刻までを数える
  if (workFrom !== null) workMs += now - workFrom;
  if (breakFrom !== null) breakMs += now - breakFrom;

  return {
    date: dayPunches[0]?.time ?? now,
    punches: dayPunches,
    start: dayPunches.find((p) => p.action === '出勤')?.time,
    end: [...dayPunches].reverse().find((p) => p.action === '退勤')?.time,
    workMs,
    breakMs,
  };
}

// 全部の記録を、日ごとにまとめる(新しい日が上)
export function groupByDay(all: Punch[]): DaySummary[] {
  const map = new Map<string, Punch[]>();
  for (const p of [...all].sort((a, b) => a.time - b.time)) {
    const key = dayKey(p.time);
    map.set(key, [...(map.get(key) ?? []), p]);
  }
  return [...map.entries()]
    .map(([key, list]) => ({ key, ...summarize(list) }))
    .sort((a, b) => b.date - a.date);
}
