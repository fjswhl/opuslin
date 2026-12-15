// Support addresses are public build settings. Never expose the private forward target.
export function helpPage(language,style) {
  const address = process.env.OPUSLIN_SUPPORT_EMAIL?.trim();
  if (address && !/^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(address))
    throw new Error('Invalid public support address');
  const en = language==='en';
  const text = (english,chinese) => en ? english : chinese;
  const title = text('Help &amp; contact','联系与帮助');
  const privacy = text('Privacy policy','隐私政策');
  const terms = text('Terms of use','使用条款');
  const email = address ? `<p><a href="mailto:${address}">${address}</a> · ${text('For feedback, rights concerns and private data requests.','可发送使用反馈、权利投诉或私人数据请求。')}</p>` : '';
  const issues = 'https://github.com/fjswhl/opuslin/issues';
  const security = 'https://github.com/fjswhl/opuslin/security/advisories/new';
  return `<!doctype html>
<html lang="${language}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} · Opuslin</title><link rel="icon" href="/icons/opuslin.svg"><style>${style}</style>
</head><body><main>
<a class="brand" href="/"><img src="/icons/opuslin-signature.svg" alt="Opuslin" width="150"></a>
<a class="language" href="${en?'/help/':'/help/en/'}">${en?'中文':'English'}</a>
<h1>${title}</h1>
<p>${text('Updated December 15, 2026','更新于 2026 年 12 月 15 日')}</p>
<nav><a href="#contact">${text('Contact','联系方式')}</a><a href="#privacy">${privacy}</a><a href="#terms">${terms}</a><a href="/licenses/">${text('Source &amp; licenses','源代码与许可证')}</a></nav>
<section id="contact"><h2>${text('Contact the maintainers','联系维护者')}</h2>
${email}
<p>${text('For a correction, bug or takedown request, identify the affected page, score ID or file and describe the problem. For a rights claim, include the original source and your connection to it.','反馈故障、乐谱纠错或请求下架时，请说明相关页面、谱本 ID 或文件及问题。权利投诉请提供原始出处和你与作品的关系。')}</p>
<p><a href="${issues}">${text('Public feedback on GitHub','在 GitHub 公开反馈')}</a> · <a href="${security}">${text('Report a security issue privately','私密报告安全问题')}</a></p>
<p>${text('Keep personal details, private links and unpublished files out of public reports. Never send passwords or verification codes. For account deletion, use My profile.','不要在公开反馈里填写个人信息、私人链接或未发表的文件。请勿发送密码或验证码。注销账号可在个人中心直接申请。')}</p>
</section>
<section id="privacy"><h2>${privacy}</h2>
<p><strong>${text('On this device.','本机处理。')}</strong> ${text('The browser processes imported scores, recordings and microphone input. Importing a file alone does not save it to the cloud. Preferences, favourites, recent performances, local records, guest usage counts and offline assets can be stored in this browser. Clearing site data removes local copies. Export work you want to keep first.','浏览器处理导入的乐谱、录音和麦克风输入。仅导入文件不会将其保存到云端。偏好、收藏、最近演奏、本机唱片、游客使用次数和离线资源可能保存在此浏览器。清除网站数据会删除本机副本，请先导出需要保留的作品。')}</p>
<p><strong>${text('Playback quality.','播放质量。')}</strong> ${text('Public listening sends a playback mode and a startup delay range, error or timeout to Cloudflare Analytics Engine. Reports omit cookies, titles, private scores, exact positions, account details and page links. We skip reports when Do Not Track or Global Privacy Control is enabled. Listening positions stay in this browser.','试听公开曲目时，仅向 Cloudflare Analytics Engine 报告播放方式和起播耗时区间、失败或超时状态。报告不包含 Cookie、曲名、私谱、具体播放位置、账号信息或页面链接。开启“请勿跟踪”或“全球隐私控制”时跳过报告。续播进度仅保存在本浏览器。')}</p>
<p><strong>${text('Accounts and cloud saves.','账号与云端保存。')}</strong> ${text('Clerk handles email verification, account information and sessions. When you save a score we upload its source file. Saving a performance uploads the selected MIDI, title, take label and available notation and timing data. We use your account ID to keep your library private. Older recordings can include audio.','Clerk 处理邮箱验证、账号信息与登录会话。保存乐谱时会上传源文件。保存演奏时会上传选中的 MIDI、标题、演奏标签和可用的谱面与时间信息。我们通过账号标识隔离私人曲库。旧版录音可能包含音频。')}</p>
<p><strong>${text('Public links.','公开分享。')}</strong> ${text('Anyone with a performance link can play it, download the MIDI and view any included notation. Older recording links stream audio. Revoking a link stops new access through it. Recipients may keep copies they already downloaded.','持有演奏链接的人可以试听、下载 MIDI、查看附带的谱面。旧录音链接可播放音频。撤销会阻止后续访问，已下载的副本可能仍由接收者保留。')}</p>
<p><strong>${text('Hosting and protection.','托管与防护。')}</strong> ${text('Cloudflare hosts the site and stores cloud files and library records. Network providers, including the EdgeOne fallback where used, process request information such as network addresses, requested paths and browser details for delivery, abuse prevention and troubleshooting. Public searches can be sent to our catalogue.','Cloudflare 托管网站，存储云端文件和曲库记录。网络服务商（包括启用备用线路时的 EdgeOne）会处理网络地址、访问路径、浏览器信息等，以提供内容、防范滥用和排查故障。公开曲目搜索可能会发送至目录服务。')}</p>
<p><a href="https://clerk.com/legal/privacy">Clerk</a> · <a href="https://www.cloudflare.com/privacypolicy/">Cloudflare</a></p>
<p><strong>${text('Retention and deletion.','保留和删除。')}</strong> ${text('Saved work stays in your library until you delete it or your account is closed. Open My profile and use the item menu to remove cloud files or revoke links. Incomplete uploads become eligible for cleanup after 24 hours. Daily counters expire at the next UTC day and are cleared during maintenance. Backups may persist until the provider’s recovery window ends.','云端作品保留到你删除作品或完成账号注销。可在个人中心的作品操作中删除云端作品或撤销链接。未完成的上传在 24 小时后进入清理范围。每日计数在 UTC 零时失效，并由维护任务清理。备份可能保留至服务商的恢复窗口结束。')}</p>
<p>${text('To close an account, sign in on the main site and submit a request under Cloud storage &amp; account. We store your account ID and request time for review. Links are revoked immediately. Withdraw the request before processing starts or let the maintainers remove the cloud library and Clerk account. Local files remain on the device.','请在主站登录，在“云端存储与账号”提交注销申请。系统记录账号标识和申请时间供审核，并立即撤销所有分享。处理前可撤回，开始处理后由维护者删除云端曲库和 Clerk 账号。本机文件仍由你管理。')} <a href="https://opuslin.uk/#profile">${text('My profile','个人中心')}</a></p></section>
<section id="terms"><h2>${terms}</h2>
<p>${text('Listen to complete public performances and follow the music without an account. On the main site guests can start three manual performance generations and three transcriptions per browser per UTC day. Sign in to continue or to save and share work online. Cloud limits appear in My profile.','无需登录即可完整聆听公开演奏和跟谱。主站游客每个浏览器每个 UTC 日可手动生成演奏和开始扒谱各三次。登录后可继续使用，也可在云端保存和分享。个人中心显示云端额度。')}</p>
<p>${text('Only upload and share material you are allowed to use. Check the separate terms for software, music, models and samples before reuse. Keep a backup of important files. Generated notation and performances may contain mistakes.','请仅上传和分享你有权使用的内容。再使用前请核对软件、乐谱、模型与采样各自的授权条件。重要文件请自行备份，生成的乐谱和演奏可能有误。')}</p>
<p>${text('Do not access other people’s private data, bypass limits, spam accounts or disrupt playback through excessive automated downloads. We may throttle excessive traffic, suspend uploads and disable links to address abuse or rights complaints. Report mistakes through the contact options above.','请勿访问他人私有数据、绕过限额、滥发注册请求或通过自动化批量下载影响正常播放。为处理滥用或权利投诉，我们可能限制过量请求、暂停上传或停止分享。若有误判，请通过本页联系方式反馈。')}</p></section>
<footer><a href="/">${text('Back to Opuslin','返回 Opuslin')}</a></footer>
</main></body></html>`;
}
