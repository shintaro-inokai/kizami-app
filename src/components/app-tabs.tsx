import { NativeTabs } from 'expo-router/native-tabs';

import { K } from '@/constants/kizami';

// 画面下のタブ。name は src/app の中のファイル名(index.tsx → "index"、history.tsx → "history")
export default function AppTabs() {
  return (
    <NativeTabs
      backgroundColor={K.white}
      indicatorColor={K.yellowSoft}
      labelStyle={{ selected: { color: K.ink } }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>打刻</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          src={require('@/assets/images/tabIcons/home.png')}
          renderingMode="template"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="history">
        <NativeTabs.Trigger.Label>履歴</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          src={require('@/assets/images/tabIcons/explore.png')}
          renderingMode="template"
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
