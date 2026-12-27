// Support addresses are public build settings. Never expose the private forward target.
const HELP_LOCALES = [
  ['zh-CN', '/help/', '简体中文', 'zh_CN'],
  ['zh-TW', '/help/zh-tw/', '繁體中文', 'zh_TW'],
  ['en', '/help/en/', 'English', 'en_US'],
  ['ja', '/help/ja/', '日本語', 'ja_JP'],
  ['ko', '/help/ko/', '한국어', 'ko_KR'],
  ['de', '/help/de/', 'Deutsch', 'de_DE'],
  ['fr', '/help/fr/', 'Français', 'fr_FR'],
];

const COPY = {
  en: {
    title: 'Help &amp; contact',
    description:
      'Contact Opuslin maintainers, read the privacy policy and terms of use, and find account, score credit, and source license information.',
    privacy: 'Privacy policy',
    terms: 'Terms of use',
    emailNote: 'For feedback, rights concerns and private data requests.',
    updated: 'Updated December 20, 2026',
    contact: 'Contact',
    licenses: 'Source &amp; licenses',
    contactHeading: 'Contact the maintainers',
    contactBody:
      'For a correction, bug or takedown request, identify the affected page, score ID or file and describe the problem. For a rights claim, include the original source and your connection to it.',
    githubIssues: 'Public feedback on GitHub',
    securityIssue: 'Report a security issue privately',
    contactCaution:
      'Keep personal details, private links and unpublished files out of public reports. Never send passwords or verification codes. For account deletion, use My profile.',
    deviceTitle: 'On this device.',
    deviceBody:
      'The browser processes imported scores, recordings and microphone input. Importing a file alone does not save it to the cloud. Preferences, favourites, recent performances, local records, guest usage counts and offline assets can be stored in this browser. Clearing site data removes local copies. Export work you want to keep first.',
    qualityTitle: 'Playback quality &amp; analytics.',
    qualityBody:
      'Public listening sends a playback mode and startup delay range, error or timeout to Cloudflare Analytics Engine. When enabled on the hosted site, we also send anonymous product usage events (such as public repertoire searches, playback milestones and tool usage) and scrubbed frontend error reports to PostHog (US Cloud) through our own Cloudflare proxy. We use a random browser-stored ID without cookies, and an irreversible hash of your account ID when signed in—never cookies, emails, private filenames, imported score contents, recordings or private share tokens. All reports are skipped when Do Not Track or Global Privacy Control is enabled. Listening positions stay in this browser.',
    accountsTitle: 'Accounts and cloud saves.',
    accountsBody:
      'Clerk handles email verification, account information and sessions. When you save a score we upload its source file. Saving a performance uploads the selected MIDI, title, take label and available notation and timing data. We use your account ID to keep your library private. Older recordings can include audio.',
    publicLinksTitle: 'Public links.',
    publicLinksBody:
      'Anyone with a performance link can play it, download the MIDI and view any included notation. Older recording links stream audio. Revoking a link stops new access through it. Recipients may keep copies they already downloaded.',
    hostingTitle: 'Hosting and protection.',
    hostingBody:
      'Cloudflare hosts the site and stores cloud files and library records. Network providers, including the EdgeOne fallback where used, process request information such as network addresses, requested paths and browser details for delivery, abuse prevention and troubleshooting. Public searches can be sent to our catalogue.',
    retentionTitle: 'Retention and deletion.',
    retentionBody:
      'Saved work stays in your library until you delete it or your account is closed. Open My profile and use the item menu to remove cloud files or revoke links. Incomplete uploads become eligible for cleanup after 24 hours. Daily counters expire at the next UTC day and are cleared during maintenance. Backups may persist until the provider’s recovery window ends.',
    closeAccount:
      'To close an account, sign in on the main site and submit a request under Cloud storage &amp; account. We store your account ID and request time for review. Links are revoked immediately. Withdraw the request before processing starts or let the maintainers remove the cloud library and Clerk account. Local files remain on the device.',
    myProfile: 'My profile',
    terms1:
      'Listen to complete public performances and follow the music without an account. On the main site guests can start three manual performance generations and three transcriptions per browser per UTC day. Sign in to continue or to save and share work online. Cloud limits appear in My profile.',
    terms2:
      'Only upload and share material you are allowed to use. Check the separate terms for software, music, models and samples before reuse. Keep a backup of important files. Generated notation and performances may contain mistakes.',
    terms3:
      'Do not access other people’s private data, bypass limits, spam accounts or disrupt playback through excessive automated downloads. We may throttle excessive traffic, suspend uploads and disable links to address abuse or rights complaints. Report mistakes through the contact options above.',
    back: 'Back to Opuslin',
  },
  'zh-CN': {
    title: '联系与帮助',
    description: '联系 Opuslin 谱林维护者，查阅隐私政策、使用条款、账号注销说明与开源许可证信息。',
    privacy: '隐私政策',
    terms: '使用条款',
    emailNote: '可发送使用反馈、权利投诉或私人数据请求。',
    updated: '更新于 2026 年 12 月 20 日',
    contact: '联系方式',
    licenses: '源代码与许可证',
    contactHeading: '联系维护者',
    contactBody:
      '反馈故障、乐谱纠错或请求下架时，请说明相关页面、谱本 ID 或文件及问题。权利投诉请提供原始出处和你与作品的关系。',
    githubIssues: '在 GitHub 公开反馈',
    securityIssue: '私密报告安全问题',
    contactCaution:
      '不要在公开反馈里填写个人信息、私人链接或未发表的文件。请勿发送密码或验证码。注销账号可在个人中心直接申请。',
    deviceTitle: '本机处理。',
    deviceBody:
      '浏览器处理导入的乐谱、录音和麦克风输入。仅导入文件不会将其保存到云端。偏好、收藏、最近演奏、本机唱片、游客使用次数和离线资源可能保存在此浏览器。清除网站数据会删除本机副本，请先导出需要保留的作品。',
    qualityTitle: '播放质量与匿名产品分析。',
    qualityBody:
      '试听公开曲目时，会向 Cloudflare Analytics Engine 报告播放方式和起播耗时区间、失败或超时状态。线上站点启用产品分析时，还会通过自有 Cloudflare 同域代理向 PostHog（US Cloud）发送匿名功能使用事件（如公开曲库搜索、听曲完成度与工具使用情况）以及脱敏后的前端异常堆栈。统计使用无 Cookie 的本机随机标识，登录后仅发送账号 ID 的不可逆哈希，绝不收集 Cookie、邮箱、私谱标题、本机文件名、私有分享链接令牌或录音内容。开启“请勿跟踪”或“全球隐私控制”时将跳过所有上报。续播进度仅保存在本浏览器。',
    accountsTitle: '账号与云端保存。',
    accountsBody:
      'Clerk 处理邮箱验证、账号信息与登录会话。保存乐谱时会上传源文件。保存演奏时会上传选中的 MIDI、标题、演奏标签和可用的谱面与时间信息。我们通过账号标识隔离私人曲库。旧版录音可能包含音频。',
    publicLinksTitle: '公开分享。',
    publicLinksBody:
      '持有演奏链接的人可以试听、下载 MIDI、查看附带的谱面。旧录音链接可播放音频。撤销会阻止后续访问，已下载的副本可能仍由接收者保留。',
    hostingTitle: '托管与防护。',
    hostingBody:
      'Cloudflare 托管网站，存储云端文件和曲库记录。网络服务商（包括启用备用线路时的 EdgeOne）会处理网络地址、访问路径、浏览器信息等，以提供内容、防范滥用和排查故障。公开曲目搜索可能会发送至目录服务。',
    retentionTitle: '保留和删除。',
    retentionBody:
      '云端作品保留到你删除作品或完成账号注销。可在个人中心的作品操作中删除云端作品或撤销链接。未完成的上传在 24 小时后进入清理范围。每日计数在 UTC 零时失效，并由维护任务清理。备份可能保留至服务商的恢复窗口结束。',
    closeAccount:
      '请在主站登录，在“云端存储与账号”提交注销申请。系统记录账号标识和申请时间供审核，并立即撤销所有分享。处理前可撤回，开始处理后由维护者删除云端曲库和 Clerk 账号。本机文件仍由你管理。',
    myProfile: '个人中心',
    terms1:
      '无需登录即可完整聆听公开演奏和跟谱。主站游客每个浏览器每个 UTC 日可手动生成演奏和开始扒谱各三次。登录后可继续使用，也可在云端保存和分享。个人中心显示云端额度。',
    terms2:
      '请仅上传和分享你有权使用的内容。再使用前请核对软件、乐谱、模型与采样各自的授权条件。重要文件请自行备份，生成的乐谱和演奏可能有误。',
    terms3:
      '请勿访问他人私有数据、绕过限额、滥发注册请求或通过自动化批量下载影响正常播放。为处理滥用或权利投诉，我们可能限制过量请求、暂停上传或停止分享。若有误判，请通过本页联系方式反馈。',
    back: '返回 Opuslin',
  },
  'zh-TW': {
    title: '聯絡與說明',
    description: '聯絡 Opuslin 譜林維護團隊，查閱隱私權政策、使用條款、帳號註銷與開源授權條款。',
    privacy: '隱私權政策',
    terms: '使用條款',
    emailNote: '可寄送使用回饋、版權申訴或個人資料請求。',
    updated: '更新於 2026 年 12 月 20 日',
    contact: '聯絡方式',
    licenses: '原始碼與授權條款',
    contactHeading: '聯絡維護團隊',
    contactBody:
      '回報故障、樂譜勘誤或下架請求時，請提供相關頁面、譜本 ID 或檔案與問題描述。版權申訴請附上原始出處及您與作品的關係。',
    githubIssues: '於 GitHub 公開回報',
    securityIssue: '私密回報安全性問題',
    contactCaution:
      '請勿在公開回報中填寫個人資料、私人連結或未公開檔案，切勿傳送密碼或驗證碼。若需註銷帳號，請至個人中心直接申請。',
    deviceTitle: '本機處理。',
    deviceBody:
      '瀏覽器會在本機處理匯入的樂譜、錄音與麥克風輸入。單純匯入檔案不會上傳至雲端。偏好設定、收藏、最近演奏、本機唱片、訪客使用次數與離線資源可能儲存在此瀏覽器中。清除網站資料將刪除本機副本，請先匯出欲保留的作品。',
    qualityTitle: '播放品質與匿名產品分析。',
    qualityBody:
      '聆聽公開曲目時，會向 Cloudflare Analytics Engine 回報播放模式、起播延遲區間、錯誤或逾時狀態。線上站點啟用產品分析時，亦會透過自有 Cloudflare 同網域代理向 PostHog（US Cloud）傳送匿名功能使用事件（如公開曲庫搜尋、聽曲完成度與工具使用情形）及去識別化前端錯誤報告。統計採用無 Cookie 的本機隨機識別碼，登入後僅傳送帳號 ID 的不可逆雜湊，絕不蒐集 Cookie、電子郵件、私人樂譜名稱、本機檔名、私人分享權杖或錄音內容。啟用「請勿追蹤」或「全球隱私控制」時將略過所有回報。續播進度僅留存於本機瀏覽器。',
    accountsTitle: '帳號與雲端儲存。',
    accountsBody:
      'Clerk 負責電子郵件驗證、帳號資訊與登入工作階段。儲存樂譜時會上傳原始檔；儲存演奏時會上傳所選 MIDI、標題、演奏標籤以及可用的譜面與時間資料。我們以帳號識別碼隔離私人曲庫，較早期的錄音可能包含音訊。',
    publicLinksTitle: '公開分享。',
    publicLinksBody:
      '任何持有演奏連結的人皆可聆聽、下載 MIDI 並檢視隨附譜面；舊版錄音連結可串流播放音訊。撤銷連結後將停止新的存取，但接收者可能已保留先前下載的副本。',
    hostingTitle: '託管與防護。',
    hostingBody:
      '網站由 Cloudflare 託管並儲存雲端檔案與曲庫紀錄。網路服務供應商（包含啟用備援路線時的 EdgeOne）會處理 IP 位址、請求路徑與瀏覽器資訊，以提供傳輸、防止濫用及排除故障。公開曲目搜尋可能會傳送至目錄服務。',
    retentionTitle: '保留與刪除。',
    retentionBody:
      '雲端作品會保留至您主動刪除或完成帳號註銷。您可於個人中心的項目選單刪除雲端檔案或撤銷連結。未完成的上傳於 24 小時後進入清理排程；每日額度於 UTC 零時重設並於維護時清理。備份可能保留至供應商的復原期間屆滿。',
    closeAccount:
      '若欲註銷帳號，請於主站登入後至「雲端儲存與帳號」提出申請。系統會記錄帳號識別碼與申請時間以供審核，並立即撤銷所有公開連結。處理開始前可撤回申請；開始處理後，維護者將刪除雲端曲庫與 Clerk 帳號，本機檔案仍由您保留。',
    myProfile: '個人中心',
    terms1:
      '無須登入即可完整聆聽公開演奏並跟譜。主站訪客每瀏覽器每 UTC 日可手動生成演奏及採譜各三次；登入後可繼續使用，並可於雲端儲存及分享。雲端額度顯示於個人中心。',
    terms2:
      '請僅上傳與分享您有權使用的內容。再利用前請先查閱軟體、樂譜、模型與取樣各自的授權條款。重要檔案請自行備份；自動產生的樂譜與演奏可能存在誤差。',
    terms3:
      '請勿存取他人私人資料、規避額度限制、濫發註冊請求或以大量自動化下載干擾正常播放。為處理濫用或版權申訴，我們可能限制過量流量、暫停上傳或停用分享連結。如有誤判，請透過上方方式與我們聯絡。',
    back: '返回 Opuslin',
  },
  ja: {
    title: 'ヘルプとお問い合わせ',
    description:
      'Opuslin へのお問い合わせ、プライバシーポリシー、利用規約、アカウント管理およびライセンス情報をご案内します。',
    privacy: 'プライバシーポリシー',
    terms: '利用規約',
    emailNote: 'ご意見・不具合報告・権利に関するご相談・個人情報のご請求はこちらへ。',
    updated: '2026年12月20日 更新',
    contact: 'お問い合わせ',
    licenses: 'ソースコードとライセンス',
    contactHeading: 'メンテナーへのお問い合わせ',
    contactBody:
      '楽譜の訂正、不具合報告、削除依頼の際は、対象ページや楽譜ID・ファイル名と状況を明記してください。権利に関する申し立ての場合は、原典およびご自身との関係もご記載ください。',
    githubIssues: 'GitHub で公開フィードバックを送る',
    securityIssue: 'セキュリティ問題を非公開で報告する',
    contactCaution:
      '公開フォームに個人情報、非公開リンク、未公開ファイルを含めないでください。パスワードや確認コードは絶対に送信しないでください。アカウント削除はマイページから申請できます。',
    deviceTitle: 'お使いの端末での処理。',
    deviceBody:
      '読み込んだ楽譜、録音、マイク入力はブラウザ内で処理されます。ファイルを読み込むだけではクラウドに保存されません。設定、お気に入り、最近の演奏、ローカル録音、ゲスト利用回数、オフライン資産はこのブラウザに保存される場合があります。サイトデータを消去するとローカルコピーも削除されるため、必要なデータは事前に書き出してください。',
    qualityTitle: '再生品質と匿名プロダクト分析。',
    qualityBody:
      '公開曲の再生時には再生方式・開始遅延範囲・エラー・タイムアウトを Cloudflare Analytics Engine に送信します。また公開サイトで有効な場合、自社 Cloudflare プロキシ経由で PostHog（US Cloud）へ匿名の機能利用イベント（公開カタログ検索、試聴完了、ツール利用など）および機密情報を除去したフロントエンドエラーを送信します。Cookie を使わないブラウザ内ランダムIDと、ログイン時はアカウントIDの不可逆ハッシュのみを使用し、Cookie・メールアドレス・個人ファイル名・非公開楽譜・録音・共有トークンは送信しません。Do Not Track または Global Privacy Control が有効な場合はすべての送信を省略します。再生位置はこのブラウザ内にのみ保存されます。',
    accountsTitle: 'アカウントとクラウド保存。',
    accountsBody:
      'メール認証・アカウント管理・セッションは Clerk が処理します。楽譜を保存すると元ファイルがアップロードされ、演奏を保存すると選択した MIDI・タイトル・テイク名・利用可能な譜面およびタイミング情報がアップロードされます。プライベートライブラリはアカウントIDで分離されます。旧形式の録音には音声が含まれる場合があります。',
    publicLinksTitle: '公開リンク。',
    publicLinksBody:
      '演奏の共有リンクを知る人は誰でも再生、MIDI のダウンロード、付属譜面の閲覧ができます。旧録音リンクでは音声が再生されます。共有を取り消すと以降のアクセスは停止されますが、既にダウンロードされたコピーは受信者側に残る場合があります。',
    hostingTitle: 'ホスティングと保護。',
    hostingBody:
      '本サイトは Cloudflare でホストされ、クラウドファイルとライブラリ記録を保管します。通信事業者（代替経路使用時の EdgeOne を含む）は、配信・不正防止・障害対応のためにIPアドレス、リクエストパス、ブラウザ情報などを処理します。公開カタログの検索クエリはカタログサービスへ送信される場合があります。',
    retentionTitle: '保管期間と削除。',
    retentionBody:
      '保存された作品は削除するかアカウントを閉鎖するまで保持されます。マイページのメニューからクラウドファイルの削除や共有リンクの取消が可能です。未完了のアップロードは24時間後に削除対象となり、日次カウントは UTC 0時にリセットされメンテナンス時に整理されます。バックアップは提供元の復旧期間終了まで残る場合があります。',
    closeAccount:
      'アカウントを閉鎖するには、メインサイトにログインし「クラウド保存とアカウント」から申請してください。確認のためアカウントIDと申請日時を記録し、公開リンクは直ちに無効化されます。処理開始前であれば申請を取り消せます。処理後、クラウドライブラリと Clerk アカウントは削除されますが、端末内のファイルはそのまま残ります。',
    myProfile: 'マイページ',
    terms1:
      'アカウントなしで公開演奏のフル試聴や譜面追従をご利用いただけます。メインサイトのゲスト利用はブラウザごとに UTC 1日あたり手動演奏生成3回・採譜3回までです。続けて利用する場合やクラウド保存・共有にはログインが必要です。クラウド上限はマイページで確認できます。',
    terms2:
      '利用権限のある素材のみアップロード・共有してください。ソフトウェア・楽譜・AIモデル・音源サンプルを再利用する際は、それぞれのライセンス条件をご確認ください。重要なファイルは必ずバックアップしてください。自動生成された楽譜や演奏には誤りが含まれる場合があります。',
    terms3:
      '他者の非公開データへのアクセス、利用制限の回避、アカウントの大量作成、過度な自動ダウンロードによる妨害行為を禁じます。不正利用や権利申し立てに対応するため、通信制限・アップロード停止・リンク無効化を行う場合があります。誤認と思われる場合は上記連絡先よりご連絡ください。',
    back: 'Opuslin に戻る',
  },
  ko: {
    title: '도움말 및 문의',
    description:
      'Opuslin 관리자에게 문의하고 개인정보 처리방침, 이용약관, 계정 관리 및 오픈소스 라이선스를 확인하세요.',
    privacy: '개인정보 처리방침',
    terms: '이용약관',
    emailNote: '피드백, 저작권 문의 및 개인정보 관련 요청을 보낼 수 있습니다.',
    updated: '2026년 12월 20일 업데이트',
    contact: '문의',
    licenses: '소스 코드 및 라이선스',
    contactHeading: '관리자에게 문의하기',
    contactBody:
      '악보 오류 수정, 버그 제보 또는 게시 중단 요청 시 해당 페이지, 악보 ID 또는 파일과 문제 내용을 알려 주세요. 권리 관련 요청에는 원출처와 본인의 관계를 함께 기재해 주세요.',
    githubIssues: 'GitHub에서 공개 피드백 남기기',
    securityIssue: '보안 문제 비공개 제보',
    contactCaution:
      '공개 제보에는 개인정보, 비공개 링크, 미공개 파일을 포함하지 마세요. 비밀번호나 인증 코드는 절대 전송하지 마세요. 계정 삭제는 내 프로필에서 직접 신청할 수 있습니다.',
    deviceTitle: '기기 내 처리.',
    deviceBody:
      '가져온 악보, 녹음 파일 및 마이크 입력은 브라우저 내에서 처리됩니다. 파일을 가져오는 것만으로 클라우드에 저장되지 않습니다. 환경설정, 즐겨찾기, 최근 연주, 로컬 음반, 게스트 사용 횟수 및 오프라인 리소스는 이 브라우저에 저장될 수 있으며, 사이트 데이터를 삭제하면 로컬 사본도 지워집니다. 보관할 작업은 미리 내보내세요.',
    qualityTitle: '재생 품질 및 익명 제품 분석.',
    qualityBody:
      '공개 곡 감상 시 재생 방식, 시작 지연 범위, 오류 및 시간 초과 정보를 Cloudflare Analytics Engine으로 전송합니다. 호스팅 사이트에서 분석이 활성화된 경우 자체 Cloudflare 프록시를 통해 PostHog(US Cloud)로 익명 기능 사용 이벤트(공개 카탈로그 검색, 재생 완료, 도구 사용 등)와 민감 정보가 제거된 프런트엔드 오류를 전송합니다. 쿠키 없는 로컬 무작위 ID와 로그인 시 계정 ID의 비가역 해시만 사용하며 쿠키, 이메일, 개인 파일명, 비공개 악보, 녹음 또는 공유 토큰은 수집하지 않습니다. Do Not Track 또는 Global Privacy Control이 켜져 있으면 모든 전송을 건너뜁니다. 이어 듣기 위치는 이 브라우저에만 저장됩니다.',
    accountsTitle: '계정 및 클라우드 저장.',
    accountsBody:
      'Clerk가 이메일 인증, 계정 정보 및 로그인 세션을 처리합니다. 악보를 저장하면 원본 파일이 업로드되며, 연주를 저장하면 선택한 MIDI, 제목, 테이크 라벨과 사용 가능한 악보·타이밍 데이터가 업로드됩니다. 계정 ID로 개인 보관함을 분리하며, 이전 녹음에는 오디오가 포함될 수 있습니다.',
    publicLinksTitle: '공개 링크.',
    publicLinksBody:
      '연주 공유 링크가 있는 사람은 누구나 감상하고 MIDI를 다운로드하며 포함된 악보를 볼 수 있습니다. 이전 녹음 링크는 오디오를 스트리밍합니다. 공유를 취소하면 이후 접근이 차단되지만, 이미 다운로드된 사본은 수신자가 보관할 수 있습니다.',
    hostingTitle: '호스팅 및 보호.',
    hostingBody:
      'Cloudflare가 사이트를 호스팅하고 클라우드 파일 및 보관함 기록을 저장합니다. 네트워크 제공업체(대체 경로 사용 시 EdgeOne 포함)는 콘텐츠 전송, 악용 방지 및 문제 해결을 위해 IP 주소, 요청 경로, 브라우저 정보 등을 처리합니다. 공개 곡 검색은 카탈로그 서비스로 전송될 수 있습니다.',
    retentionTitle: '보관 및 삭제.',
    retentionBody:
      '저장된 작품은 직접 삭제하거나 계정을 해지할 때까지 보관됩니다. 내 프로필의 항목 메뉴에서 클라우드 파일을 삭제하거나 공유 링크를 취소할 수 있습니다. 완료되지 않은 업로드는 24시간 후 정리 대상이 되며, 일일 한도는 UTC 자정에 초기화됩니다. 백업은 제공업체의 복구 기간이 끝날 때까지 유지될 수 있습니다.',
    closeAccount:
      '계정을 해지하려면 메인 사이트에 로그인한 뒤 ‘클라우드 저장소 및 계정’에서 요청을 제출하세요. 검토를 위해 계정 ID와 요청 시각을 기록하며, 모든 공개 링크는 즉시 취소됩니다. 처리가 시작되기 전에 요청을 철회할 수 있으며, 처리 후에는 클라우드 보관함과 Clerk 계정이 삭제됩니다. 기기 내 파일은 그대로 유지됩니다.',
    myProfile: '내 프로필',
    terms1:
      '로그인 없이도 공개 연주 전곡 감상과 악보 따라보기를 이용할 수 있습니다. 메인 사이트의 게스트는 브라우저당 UTC 하루 기준 수동 연주 생성 3회 및 채보 3회를 시작할 수 있습니다. 계속 이용하거나 온라인 저장·공유를 하려면 로그인하세요. 클라우드 한도는 내 프로필에서 확인할 수 있습니다.',
    terms2:
      '사용 권한이 있는 자료만 업로드하고 공유하세요. 소프트웨어, 악보, 모델 및 음원 샘플을 재사용하기 전에 각각의 라이선스 조건을 확인하세요. 중요한 파일은 별도로 백업해 두세요. 자동 생성된 악보와 연주에는 오류가 있을 수 있습니다.',
    terms3:
      '타인의 비공개 데이터에 접근하거나 한도를 우회하거나 계정을 대량 생성하거나 과도한 자동 다운로드로 재생을 방해하지 마세요. 악용이나 권리 침해 신고에 대응하기 위해 트래픽을 제한하거나 업로드를 일시 중지하거나 링크를 비활성화할 수 있습니다. 오판이 있다면 위 연락처로 알려 주세요.',
    back: 'Opuslin으로 돌아가기',
  },
  de: {
    title: 'Hilfe &amp; Kontakt',
    description:
      'Kontakt zu den Opuslin-Betreibern, Datenschutzerklärung, Nutzungsbedingungen, Kontoverwaltung und Lizenzhinweise.',
    privacy: 'Datenschutz',
    terms: 'Nutzungsbedingungen',
    emailNote: 'Für Feedback, Urheberrechtsanfragen und Datenschutzanliegen.',
    updated: 'Aktualisiert am 20. Dezember 2026',
    contact: 'Kontakt',
    licenses: 'Quellcode &amp; Lizenzen',
    contactHeading: 'Kontakt zu den Betreibern',
    contactBody:
      'Bitte nennen Sie bei Korrekturen, Fehlermeldungen oder Löschanträgen die betroffene Seite, Partitur-ID oder Datei und beschreiben Sie das Problem. Bei Rechteansprüchen geben Sie bitte die Originalquelle und Ihre Verbindung zum Werk an.',
    githubIssues: 'Öffentliches Feedback auf GitHub',
    securityIssue: 'Sicherheitsproblem vertraulich melden',
    contactCaution:
      'Geben Sie in öffentlichen Meldungen keine persönlichen Daten, privaten Links oder unveröffentlichten Dateien an. Senden Sie niemals Passwörter oder Bestätigungscodes. Zur Kontolöschung nutzen Sie bitte „Mein Profil“.',
    deviceTitle: 'Lokal auf Ihrem Gerät.',
    deviceBody:
      'Ihr Browser verarbeitet importierte Noten, Aufnahmen und Mikrofoneingaben direkt auf dem Gerät. Ein reiner Dateiimport lädt nichts in die Cloud hoch. Einstellungen, Favoriten, letzte Einspielungen, lokale Aufnahmen, Gast-Nutzungszähler und Offline-Daten können lokal im Browser gespeichert werden. Beim Löschen der Websitedaten werden lokale Kopien entfernt; exportieren Sie wichtige Dateien vorher.',
    qualityTitle: 'Wiedergabequalität &amp; anonyme Produktanalyse.',
    qualityBody:
      'Beim Anhören öffentlicher Werke werden Wiedergabemodus, Startverzögerungsbereich, Fehler oder Zeitüberschreitungen an Cloudflare Analytics Engine gesendet. Wenn auf der gehosteten Website aktiviert, senden wir zudem über unseren eigenen Cloudflare-Proxy anonyme Nutzungsereignisse (z. B. öffentliche Katalogsuchen, Hörfortschritt und Werkzeugnutzung) sowie bereinigte Frontend-Fehlermeldungen an PostHog (US Cloud). Dabei verwenden wir eine zufällige lokale Browser-ID ohne Cookies und nach Anmeldung lediglich einen nicht umkehrbaren Hash der Konto-ID – niemals Cookies, E-Mail-Adressen, private Dateinamen, importierte Noten, Aufnahmen oder private Freigabe-Tokens. Bei aktiviertem Do Not Track oder Global Privacy Control werden alle Berichte übersprungen. Wiedergabepositionen bleiben in diesem Browser.',
    accountsTitle: 'Konten und Cloud-Speicherung.',
    accountsBody:
      'Clerk verwaltet E-Mail-Bestätigung, Kontodaten und Sitzungen. Beim Speichern einer Partitur wird die Quelldatei hochgeladen; beim Speichern einer Einspielung werden ausgewählte MIDI-Daten, Titel, Take-Bezeichnung sowie verfügbare Notations- und Timing-Daten hochgeladen. Ihre Konto-ID trennt Ihre private Bibliothek. Ältere Aufnahmen können Audio enthalten.',
    publicLinksTitle: 'Öffentliche Links.',
    publicLinksBody:
      'Jeder mit einem Freigabelink kann die Einspielung anhören, die MIDI-Datei herunterladen und die gespeicherte Notation ansehen. Ältere Aufnahmelinks streamen Audio. Das Widerrufen eines Links stoppt weitere Zugriffe; bereits heruntergeladene Kopien können bei Empfängern verbleiben.',
    hostingTitle: 'Hosting und Schutz.',
    hostingBody:
      'Cloudflare hostet die Website und speichert Cloud-Dateien sowie Bibliothekseinträge. Netzwerkanbieter (einschließlich des EdgeOne-Fallbacks, wo genutzt) verarbeiten Verbindungsdaten wie IP-Adressen, angeforderte Pfade und Browserangaben für Auslieferung, Missbrauchsschutz und Fehlerbehebung. Öffentliche Katalogsuchen können an unseren Katalogdienst gesendet werden.',
    retentionTitle: 'Speicherdauer und Löschung.',
    retentionBody:
      'Gespeicherte Werke bleiben in Ihrer Bibliothek, bis Sie sie löschen oder Ihr Konto schließen. Über das Menü in „Mein Profil“ können Sie Cloud-Dateien entfernen oder Links widerrufen. Unvollständige Uploads werden nach 24 Stunden zur Bereinigung freigegeben. Tageszähler verfallen am nächsten UTC-Tag. Sicherungen können bis zum Ende des Wiederherstellungsfensters des Anbieters bestehen bleiben.',
    closeAccount:
      'Um ein Konto zu schließen, melden Sie sich auf der Hauptseite an und stellen Sie unter „Cloud-Speicher &amp; Konto“ einen Antrag. Wir speichern Konto-ID und Zeitpunkt zur Prüfung; alle Freigabelinks werden sofort widerrufen. Vor Beginn der Bearbeitung können Sie den Antrag zurückziehen; danach löschen die Betreiber Cloud-Bibliothek und Clerk-Konto. Lokale Dateien bleiben auf Ihrem Gerät.',
    myProfile: 'Mein Profil',
    terms1:
      'Hören Sie vollständige öffentliche Einspielungen und folgen Sie den Noten ohne Konto. Gäste auf der Hauptseite können pro Browser und UTC-Tag drei manuelle Einspielungen und drei Transkriptionen starten. Melden Sie sich an, um weiterzuarbeiten oder Werke online zu speichern und zu teilen. Cloud-Limits finden Sie in „Mein Profil“.',
    terms2:
      'Laden und teilen Sie nur Material, zu dessen Nutzung Sie berechtigt sind. Prüfen Sie vor einer Weiterverwendung die jeweiligen Lizenzbedingungen für Software, Noten, Modelle und Samples. Sichern Sie wichtige Dateien lokal. Erzeugte Notationen und Einspielungen können Fehler enthalten.',
    terms3:
      'Greifen Sie nicht auf private Daten anderer zu, umgehen Sie keine Limits, erstellen Sie keine Spam-Konten und stören Sie den Betrieb nicht durch übermäßige automatisierte Downloads. Bei Missbrauch oder Rechtebeschwerden können wir Anfragen drosseln, Uploads aussetzen und Links deaktivieren. Melden Sie Irrtümer über die obigen Kontaktwege.',
    back: 'Zurück zu Opuslin',
  },
  fr: {
    title: 'Aide et contact',
    description:
      'Contacter l’équipe Opuslin, consulter la politique de confidentialité, les conditions d’utilisation et les licences open source.',
    privacy: 'Politique de confidentialité',
    terms: 'Conditions d’utilisation',
    emailNote:
      'Pour vos retours, questions de droits ou demandes relatives aux données personnelles.',
    updated: 'Mis à jour le 20 décembre 2026',
    contact: 'Contact',
    licenses: 'Code source et licences',
    contactHeading: 'Contacter l’équipe',
    contactBody:
      'Pour signaler une erreur de partition, un bug ou demander un retrait, indiquez la page, l’identifiant de partition ou le fichier concerné ainsi que le problème. Pour une demande liée aux droits, précisez la source d’origine et votre lien avec l’œuvre.',
    githubIssues: 'Retours publics sur GitHub',
    securityIssue: 'Signaler une faille en privé',
    contactCaution:
      'N’incluez ni données personnelles, ni liens privés, ni fichiers non publiés dans un signalement public. N’envoyez jamais de mots de passe ni de codes de vérification. Pour supprimer votre compte, passez par Mon profil.',
    deviceTitle: 'Sur votre appareil.',
    deviceBody:
      'Le navigateur traite localement les partitions importées, les enregistrements et le microphone. L’importation seule n’envoie rien dans le cloud. Les préférences, favoris, interprétations récentes, disques locaux, compteurs invités et ressources hors ligne peuvent être stockés dans ce navigateur. Effacer les données du site supprime les copies locales : exportez d’abord ce que vous souhaitez conserver.',
    qualityTitle: 'Qualité de lecture et analyse anonyme.',
    qualityBody:
      'L’écoute d’œuvres publiques transmet le mode de lecture, une plage de délai de démarrage, ou un état d’erreur ou d’expiration à Cloudflare Analytics Engine. Lorsque l’analyse est activée sur le site hébergé, nous envoyons également via notre propre proxy Cloudflare des événements d’usage anonymes (recherches publiques, paliers d’écoute, utilisation des outils) et des rapports d’erreurs front-end anonymisés à PostHog (US Cloud). Nous utilisons un identifiant aléatoire local sans cookie et, une fois connecté, un hachage irréversible de votre identifiant de compte—jamais de cookies, d’e-mails, de noms de fichiers privés, de partitions importées, d’enregistrements ni de jetons de partage privés. Tous les rapports sont désactivés lorsque Do Not Track ou Global Privacy Control est actif. Les positions de lecture restent sur votre appareil.',
    accountsTitle: 'Comptes et sauvegarde cloud.',
    accountsBody:
      'Clerk gère la vérification par e-mail, les informations de compte et les sessions. L’enregistrement d’une partition téléverse son fichier source ; celui d’une interprétation téléverse le MIDI sélectionné, le titre, le libellé de prise ainsi que la notation et la synchronisation disponibles. Votre identifiant isole votre bibliothèque privée. D’anciens enregistrements peuvent contenir de l’audio.',
    publicLinksTitle: 'Liens publics.',
    publicLinksBody:
      'Toute personne disposant d’un lien de partage peut écouter l’interprétation, télécharger le MIDI et consulter la notation incluse. Les anciens liens d’enregistrement diffusent l’audio. Révoquer un lien bloque tout nouvel accès ; les destinataires peuvent conserver les copies déjà téléchargées.',
    hostingTitle: 'Hébergement et protection.',
    hostingBody:
      'Cloudflare héberge le site et stocke les fichiers cloud ainsi que les entrées de bibliothèque. Les fournisseurs réseau (y compris le relais EdgeOne le cas échéant) traitent les adresses IP, chemins demandés et informations de navigateur pour la diffusion, la lutte contre les abus et le diagnostic. Les recherches publiques peuvent être envoyées à notre catalogue.',
    retentionTitle: 'Conservation et suppression.',
    retentionBody:
      'Vos œuvres restent enregistrées jusqu’à leur suppression ou la clôture du compte. Ouvrez Mon profil pour supprimer des fichiers cloud ou révoquer des liens. Les téléversements incomplets deviennent éligibles au nettoyage après 24 heures ; les compteurs quotidiens expirent au jour UTC suivant. Des sauvegardes peuvent subsister jusqu’à la fin de la fenêtre de récupération du fournisseur.',
    closeAccount:
      'Pour fermer un compte, connectez-vous sur le site principal puis soumettez une demande dans Stockage cloud et compte. Nous conservons votre identifiant et la date de demande pour traitement ; les liens publics sont révoqués immédiatement. Vous pouvez annuler avant le début du traitement ; ensuite, la bibliothèque cloud et le compte Clerk sont supprimés. Vos fichiers locaux restent sur l’appareil.',
    myProfile: 'Mon profil',
    terms1:
      'Écoutez des interprétations publiques complètes et suivez la partition sans compte. Sur le site principal, les visiteurs peuvent lancer trois générations manuelles et trois transcriptions par navigateur et par jour UTC. Connectez-vous pour continuer ou enregistrer et partager en ligne. Les quotas cloud figurent dans Mon profil.',
    terms2:
      'Ne téléversez et ne partagez que des contenus que vous êtes autorisé à utiliser. Vérifiez les licences distinctes du logiciel, des partitions, des modèles et des échantillons avant toute réutilisation. Conservez une sauvegarde de vos fichiers importants. Les partitions et interprétations générées peuvent contenir des erreurs.',
    terms3:
      'N’accédez pas aux données privées d’autrui, ne contournez pas les limites, ne créez pas de comptes abusifs et ne perturbez pas le service par des téléchargements automatisés excessifs. En cas d’abus ou de réclamation, nous pouvons limiter le trafic, suspendre les téléversements et désactiver les liens. Signalez toute erreur via les moyens de contact ci-dessus.',
    back: 'Retour à Opuslin',
  },
};

export function helpPage(language, style) {
  const address = process.env.OPUSLIN_SUPPORT_EMAIL?.trim();
  if (address && !/^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(address))
    throw new Error('Invalid public support address');
  const c = COPY[language] ?? COPY.en;
  const email = address ? `<p><a href="mailto:${address}">${address}</a> · ${c.emailNote}</p>` : '';
  const issues = 'https://github.com/fjswhl/opuslin/issues';
  const security = 'https://github.com/fjswhl/opuslin/security/advisories/new';
  const langLinks = HELP_LOCALES.map(
    ([code, href, label]) =>
      `<a href="${href}" lang="${code}"${code === language ? ' aria-current="page"' : ''}>${label}</a>`,
  ).join('');
  const currentEntry = HELP_LOCALES.find(([code]) => code === language) ?? HELP_LOCALES[2];
  const canonicalUrl = 'https://opuslin.uk' + currentEntry[1];
  const ogLocale = currentEntry[3];
  const hreflangTags = [
    ...HELP_LOCALES.map(
      ([code, href]) =>
        `<link rel="alternate" hreflang="${code}" href="https://opuslin.uk${href}">`,
    ),
    '<link rel="alternate" hreflang="x-default" href="https://opuslin.uk/help/en/">',
  ].join('\n');
  return `<!doctype html>
<html lang="${language}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="${c.description}">
<link rel="canonical" href="${canonicalUrl}">
${hreflangTags}
<meta property="og:type" content="website">
<meta property="og:site_name" content="Opuslin">
<meta property="og:locale" content="${ogLocale}">
<meta property="og:url" content="${canonicalUrl}">
<meta property="og:title" content="${c.title} · Opuslin">
<meta property="og:description" content="${c.description}">
<meta property="og:image" content="https://opuslin.uk/social/opuslin.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${c.title} · Opuslin">
<meta name="twitter:description" content="${c.description}">
<meta name="twitter:image" content="https://opuslin.uk/social/opuslin.jpg">
<title>${c.title} · Opuslin</title><link rel="icon" href="/icons/opuslin.svg"><style>${style}</style>
</head><body><main>
<div class="top-bar"><a class="brand" href="/"><img src="/icons/opuslin-signature.svg" alt="Opuslin" width="150"></a><div class="language">${langLinks}</div></div>
<h1>${c.title}</h1>
<p>${c.updated}</p>
<nav><a href="#contact">${c.contact}</a><a href="#privacy">${c.privacy}</a><a href="#terms">${c.terms}</a><a href="/licenses/">${c.licenses}</a></nav>
<section id="contact"><h2>${c.contactHeading}</h2>
${email}
<p>${c.contactBody}</p>
<p><a href="${issues}">${c.githubIssues}</a> · <a href="${security}">${c.securityIssue}</a></p>
<p>${c.contactCaution}</p>
</section>
<section id="privacy"><h2>${c.privacy}</h2>
<p><strong>${c.deviceTitle}</strong> ${c.deviceBody}</p>
<p><strong>${c.qualityTitle}</strong> ${c.qualityBody}</p>
<p><strong>${c.accountsTitle}</strong> ${c.accountsBody}</p>
<p><strong>${c.publicLinksTitle}</strong> ${c.publicLinksBody}</p>
<p><strong>${c.hostingTitle}</strong> ${c.hostingBody}</p>
<p><a href="https://clerk.com/legal/privacy">Clerk</a> · <a href="https://www.cloudflare.com/privacypolicy/">Cloudflare</a> · <a href="https://posthog.com/privacy">PostHog</a></p>
<p><strong>${c.retentionTitle}</strong> ${c.retentionBody}</p>
<p>${c.closeAccount} <a href="https://opuslin.uk/profile">${c.myProfile}</a></p></section>
<section id="terms"><h2>${c.terms}</h2>
<p>${c.terms1}</p>
<p>${c.terms2}</p>
<p>${c.terms3}</p></section>
<footer><a href="/">${c.back}</a></footer>
</main></body></html>`;
}
