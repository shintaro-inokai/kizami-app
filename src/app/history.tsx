// =========================================================
// 履歴の画面(タブの2つ目)
// =========================================================

import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { K } from '@/constants/kizami';
import { BottomTabInset } from '@/constants/theme';
import {
  clearAll,
  clockText,
  dateLabel,
  dayKey,
  durationText,
  groupByDay,
  usePunches,
} from '@/lib/punches';

export default function HistoryScreen() {
  const punches = usePunches();   // 打刻の画面で押すと、ここも自動で書き直される
  const days = groupByDay(punches);

  // 今月の合計(今日と同じ年・月の日だけ足す)
  const thisMonth = dayKey(Date.now()).slice(0, 7); // "2026-12"
  const monthMs = days
    .filter((d) => d.key.startsWith(thisMonth))
    .reduce((sum, d) => sum + d.workMs, 0);

  // 全部消す前に確認する
  function confirmClear() {
    Alert.alert('記録をすべて消しますか?', '消した記録は元に戻せません。', [
      { text: 'やめる', style: 'cancel' },
      { text: '消す', style: 'destructive', onPress: clearAll },
    ]);
  }

  return (
    <SafeAreaView style={styles.safe}>
      <FlatList
        data={days}
        keyExtractor={(d) => d.key}
        contentContainerStyle={styles.container}
        ListHeaderComponent={
          <View style={styles.month}>
            <Text style={styles.monthLabel}>今月の勤務時間</Text>
            <Text style={styles.monthValue}>{durationText(monthMs)}</Text>
            <Text style={styles.monthDays}>{days.filter((d) => d.key.startsWith(thisMonth)).length}日 出勤</Text>
          </View>
        }
        ListEmptyComponent={<Text style={styles.empty}>まだ記録がありません。</Text>}
        renderItem={({ item }) => (
          <View style={styles.day}>
            <View style={styles.dayHead}>
              <Text style={styles.dayDate}>{dateLabel(item.date)}</Text>
              <Text style={styles.dayWork}>{durationText(item.workMs)}</Text>
            </View>
            <Text style={styles.dayDetail}>
              {item.start ? clockText(item.start) : '--:--'} 〜 {item.end ? clockText(item.end) : '勤務中'}
              {'  '}休憩 {durationText(item.breakMs)}
            </Text>
          </View>
        )}
        ListFooterComponent={
          days.length > 0 ? (
            <Pressable onPress={confirmClear} style={styles.clear} accessibilityRole="button">
              <Text style={styles.clearText}>記録をすべて消す</Text>
            </Pressable>
          ) : undefined
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: K.white },
  container: { padding: 20, paddingBottom: BottomTabInset + 32, gap: 10 },

  month: {
    backgroundColor: K.yellow,
    borderWidth: 3,
    borderColor: K.ink,
    borderRadius: 24,
    padding: 20,
    marginBottom: 12,
  },
  monthLabel: { fontSize: 14, fontWeight: '700', color: K.ink },
  monthValue: { fontSize: 36, fontWeight: '700', color: K.ink, fontVariant: ['tabular-nums'] },
  monthDays: { fontSize: 14, color: K.ink },

  empty: { color: K.sub, textAlign: 'center', marginTop: 24 },

  day: { borderWidth: 2, borderColor: K.line, borderRadius: 16, padding: 16 },
  dayHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  dayDate: { fontSize: 16, fontWeight: '700', color: K.ink },
  dayWork: { fontSize: 18, fontWeight: '700', color: K.ink, fontVariant: ['tabular-nums'] },
  dayDetail: { marginTop: 4, color: K.sub, fontVariant: ['tabular-nums'] },

  clear: { marginTop: 24, alignItems: 'center', padding: 12 },
  clearText: { color: K.sub, textDecorationLine: 'underline' },
});
