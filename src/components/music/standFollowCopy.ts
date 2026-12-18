import { getLocale } from '../../i18n';

const EN = {
  '自动翻谱': 'Auto turn',
  '听音自动翻谱': 'Listen & auto-turn',
  '停止自动翻谱': 'Stop auto-turn',
  '恢复听音': 'Resume',
  '恢复听音翻谱': 'Resume listening',
  '轻点恢复听音': 'Tap to resume',
  '跟谱中': 'Following',
  '翻谱设置': 'Auto-turn',
  '输入': 'Input',
  '麦克风': 'Microphone',
  '电脑/标签页声音': 'System / tab audio',
  'MIDI 电钢': 'MIDI piano',
  '本机实时听音': 'On-device audio',
  '小节纠偏': 'Sync bar',
  '点选当前小节以纠偏': 'Tap current bar to sync',
  '定位到第 {0} 小节': 'Sync to bar {0}',
  '取消定位': 'Cancel sync',
  '正在启动听音…': 'Starting mic…',
  '听音已暂停，轻点恢复': 'Paused — tap to resume',
  '等待 MIDI 电钢…': 'Waiting for MIDI…',
  '开弹即自动跟随': 'Play to follow',
  '请允许麦克风权限后重试。': 'Allow microphone access and retry.',
  '未检测到麦克风。': 'No microphone found.',
  '无法启动听音翻谱。': 'Could not start auto-turn.',
  '双页': '2-page',
  '单页': '1-page',
  '一次翻两页': 'Turn both pages together',
  '交替单页预翻（先翻左页，再翻右页）': 'Alternate single-page pre-turn (left first, then right)',
  '已弹完': 'Done',
} as const;

export type FollowCopyKey = keyof typeof EN;

export function tf(key: FollowCopyKey, ...values: (string | number)[]): string {
  const template: string = getLocale() === 'en' ? EN[key] : key;
  return template.replace(/\{(\d+)\}/g, (_, i) => String(values[Number(i)] ?? ''));
}
