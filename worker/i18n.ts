import { resolveLocale, type Locale } from '../src/i18n/catalog';

export { resolveLocale, type Locale };

const WORKER_MESSAGES = {
  '请求来源无效': {
    'zh-CN': '请求来源无效',
    'zh-TW': '請求來源無效',
    en: 'Invalid request origin',
    ja: '無効なリクエスト元です',
    ko: '잘못된 요청 출처입니다',
    de: 'Ungültige Anfragequelle',
    fr: 'Origine de requête invalide',
  },
  '未找到接口': {
    'zh-CN': '未找到接口',
    'zh-TW': '找不到介面',
    en: 'Endpoint not found',
    ja: 'エンドポイントが見つかりません',
    ko: '엔드포인트를 찾을 수 없습니다',
    de: 'Endpunkt nicht gefunden',
    fr: 'Point de terminaison introuvable',
  },
  '账户服务尚未启用': {
    'zh-CN': '账户服务尚未启用',
    'zh-TW': '帳號服務尚未啟用',
    en: 'Account service is not enabled',
    ja: 'アカウント機能は有効になっていません',
    ko: '계정 서비스가 아직 활성화되지 않았습니다',
    de: 'Der Kontodienst ist nicht aktiviert',
    fr: 'Le service de compte n’est pas activé',
  },
  '请求未完成，请重试。': {
    'zh-CN': '请求未完成，请重试。',
    'zh-TW': '請求未完成，請重試。',
    en: 'The request didn’t finish. Try again.',
    ja: 'リクエストを完了できませんでした。もう一度お試しください。',
    ko: '요청을 완료하지 못했습니다. 다시 시도해 주세요.',
    de: 'Die Anfrage konnte nicht abgeschlossen werden. Bitte erneut versuchen.',
    fr: 'La requête n’a pas abouti. Veuillez réessayer.',
  },
  '请先登录': {
    'zh-CN': '请先登录',
    'zh-TW': '請先登入',
    en: 'Sign in first',
    ja: '先にログインしてください',
    ko: '먼저 로그인해 주세요',
    de: 'Bitte zuerst anmelden',
    fr: 'Veuillez d’abord vous connecter',
  },
  '未找到作品': {
    'zh-CN': '未找到作品',
    'zh-TW': '找不到作品',
    en: 'Work not found',
    ja: '作品が見つかりません',
    ko: '작품을 찾을 수 없습니다',
    de: 'Werk nicht gefunden',
    fr: 'Œuvre introuvable',
  },
  '单次保存上限为 12 MB': {
    'zh-CN': '单次保存上限为 12 MB',
    'zh-TW': '單次儲存上限為 12 MB',
    en: 'Each save is limited to 12 MB',
    ja: '1回の保存上限は 12 MB です',
    ko: '한 번에 저장할 수 있는 최대 크기는 12 MB입니다',
    de: 'Jede Speicherung ist auf 12 MB begrenzt',
    fr: 'Chaque enregistrement est limité à 12 Mo',
  },
  '文件格式无效': {
    'zh-CN': '文件格式无效',
    'zh-TW': '檔案格式無效',
    en: 'Invalid file format',
    ja: 'ファイル形式が無効です',
    ko: '파일 형식이 올바르지 않습니다',
    de: 'Ungültiges Dateiformat',
    fr: 'Format de fichier invalide',
  },
  '乐谱文件或名称无效': {
    'zh-CN': '乐谱文件或名称无效',
    'zh-TW': '樂譜檔案或名稱無效',
    en: 'Invalid score file or title',
    ja: '楽譜ファイルまたはタイトルが無効です',
    ko: '악보 파일 또는 제목이 올바르지 않습니다',
    de: 'Ungültige Notendatei oder ungültiger Titel',
    fr: 'Fichier de partition ou titre invalide',
  },
  '这场演奏暂不可用': {
    'zh-CN': '这场演奏暂不可用',
    'zh-TW': '這場演奏暫時無法使用',
    en: 'Performance unavailable',
    ja: 'この演奏は現在利用できません',
    ko: '이 연주는 현재 이용할 수 없습니다',
    de: 'Diese Einspielung ist nicht verfügbar',
    fr: 'Cette interprétation est indisponible',
  },
  '演奏录音': {
    'zh-CN': '演奏录音',
    'zh-TW': '演奏錄音',
    en: 'Performance',
    ja: '演奏録音',
    ko: '연주 녹음',
    de: 'Einspielung',
    fr: 'Interprétation',
  },
  '链接无效，或作者已取消分享。': {
    'zh-CN': '链接无效，或作者已取消分享。',
    'zh-TW': '連結無效，或作者已取消分享。',
    en: 'This link is invalid or sharing has ended.',
    ja: 'リンクが無効か、作成者が共有を終了しました。',
    ko: '링크가 올바르지 않거나 작성자가 공유를 종료했습니다.',
    de: 'Dieser Link ist ungültig oder die Freigabe wurde beendet.',
    fr: 'Ce lien est invalide ou le partage a pris fin.',
  },
} as const;

export type WorkerMessageKey = keyof typeof WORKER_MESSAGES;

export function workerMessage(locale: Locale, key: WorkerMessageKey): string {
  return WORKER_MESSAGES[key][locale] ?? WORKER_MESSAGES[key].en;
}
