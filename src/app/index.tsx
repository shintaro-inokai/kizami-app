// =========================================================
// 打刻の画面(タブの1つ目)
// =========================================================

import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { K } from '@/constants/kizami';
import { BottomTabInset } from '@/constants/theme';
import {
  Action,
  addPunch,
  allowedActions,
  clockText,
  dateLabel,
  dayKey,
  durationText,
  statusOf,
  summarize,
  usePunches,
} from '@/lib/punches';

// 状態ごとの表示の文章
const STATUS_TEXT = {
  off: 'まだ出勤していません',
  working: '勤務中です',
  break: '休憩中です',
};

const BUTTONS: Action[] = ['出勤', '休憩開始', '休憩終了', '退勤'];

export default function PunchScreen() {
  // ---- 1秒ごとに時計を進める(サンプルサイトの setInterval と同じ考え方) ----
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer); // 画面を閉じたら止める
  }, []);

  // ---- 今日の記録だけを取り出す ----
  const punches = usePunches();
  const today = punches.filter((p) => dayKey(p.time) === dayKey(now));
  const status = statusOf(today);
  const summary = summarize(today, now);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.shop}>テスト店</Text>

        {/* 時計 */}
        <View style={styles.card}>
          <Text style={styles.date}>{dateLabel(now)}</Text>
          <Text style={styles.clock}>{clockText(now, true)}</Text>
          <Text style={styles.status}>
            {/* 勤務外でも、今日すでに打刻があれば「退勤したあと」 */}
            {status === 'off' && today.length > 0 ? '退勤しました。おつかれさまでした' : STATUS_TEXT[status]}
          </Text>
        </View>

        {/* ボタン:今の状態で押せないものは薄くして、押せなくする */}
        <View style={styles.buttons}>
          {BUTTONS.map((action) => {
            const enabled = allowedActions[status].includes(action);
            return (
              <Pressable
                key={action}
                onPress={() => addPunch(action)}
                disabled={!enabled}
                accessibilityRole="button"
                accessibilityState={{ disabled: !enabled }}
                style={({ pressed }) => [
                  styles.button,
                  !enabled && styles.buttonDisabled,
                  pressed && styles.buttonPressed,
                ]}>
                <Text style={[styles.buttonText, !enabled && styles.buttonTextDisabled]}>
                  {action}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* 今日の合計 */}
        <View style={styles.totals}>
          <View style={styles.total}>
            <Text style={styles.totalLabel}>今日の勤務</Text>
            <Text style={styles.totalValue}>{durationText(summary.workMs)}</Text>
          </View>
          <View style={styles.total}>
            <Text style={styles.totalLabel}>休憩</Text>
            <Text style={styles.totalValue}>{durationText(summary.breakMs)}</Text>
          </View>
        </View>

        {/* 今日の記録(新しいものが上) */}
        <Text style={styles.heading}>今日の記録</Text>
        {today.length === 0 ? (
          <Text style={styles.empty}>出勤ボタンを押すと、ここに記録が出ます。</Text>
        ) : (
          [...today].reverse().map((p) => (
            <View key={p.id} style={styles.logRow}>
              <Text style={styles.logTime}>{clockText(p.time)}</Text>
              <Text style={styles.logAction}>{p.action}</Text>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// ---- 見た目(CSS に近い書き方。ただし数字は px を付けず、名前はキャメルケース) ----
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: K.yellow },
  container: { padding: 20, paddingBottom: BottomTabInset + 32, gap: 16 },
  shop: { fontSize: 14, fontWeight: '700', color: K.ink },

  card: {
    backgroundColor: K.white,
    borderWidth: 3,
    borderColor: K.ink,
    borderRadius: 28,
    paddingVertical: 28,
    alignItems: 'center',
  },
  date: { fontSize: 16, color: K.sub },
  clock: {
    fontSize: 56,
    fontWeight: '700',
    color: K.ink,
    fontVariant: ['tabular-nums'], // 数字の幅をそろえて、秒が変わっても文字がずれない
  },
  status: { fontSize: 16, fontWeight: '700', color: K.ink },

  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  button: {
    flexBasis: '47%',
    flexGrow: 1,
    paddingVertical: 20,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: K.ink,
    backgroundColor: K.ink,
    alignItems: 'center',
  },
  buttonDisabled: { backgroundColor: K.yellowSoft, borderColor: K.disabled },
  buttonPressed: { opacity: 0.7 },
  buttonText: { fontSize: 18, fontWeight: '700', color: K.yellow },
  buttonTextDisabled: { color: K.disabled },

  totals: { flexDirection: 'row', gap: 10 },
  total: { flex: 1, backgroundColor: K.white, borderRadius: 16, padding: 14 },
  totalLabel: { fontSize: 13, color: K.sub },
  totalValue: { fontSize: 22, fontWeight: '700', color: K.ink, fontVariant: ['tabular-nums'] },

  heading: { fontSize: 16, fontWeight: '700', color: K.ink, marginTop: 8 },
  empty: { color: K.sub },
  logRow: {
    flexDirection: 'row',
    gap: 16,
    backgroundColor: K.white,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  logTime: { fontSize: 16, fontWeight: '700', color: K.ink, fontVariant: ['tabular-nums'] },
  logAction: { fontSize: 16, color: K.ink },
});
