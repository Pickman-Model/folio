// Simplified Chinese overlay. Translations live here; upstream UI files stay in English.
// Default language is zh-CN. Settings can switch to English (folio.lang).

const LANG_KEY = 'folio.lang';

export function currentLang() {
  try {
    return localStorage.getItem(LANG_KEY) || 'zh-CN';
  } catch {
    return 'zh-CN';
  }
}

const ZH = {
  Folio: 'Folio',
  Bookshelf: '书架',
  'Back to the shelf': '返回书架',
  'All books': '全部书籍',
  All: '全部',
  Search: '搜索',
  'Arrange the shelf': '整理书架',
  Bookmark: '书签',
  Type: '排版',
  'About this book': '本书详情',
  'Light and room': '灯光与房间',
  'Add books': '添加书籍',
  Settings: '设置',
  'What was found': '搜索结果',
  'The one before': '上一条',
  'The next one': '下一条',
  'End the search': '结束搜索',
  'Add a folder': '添加文件夹',
  'Pages and tools': '页面与工具',
  'Previous page': '上一页',
  'Next page': '下一页',
  'Go to a page': '跳转到页面',
  Tools: '工具',
  Undo: '撤销',
  Redo: '重做',
  'Reading glass': '放大镜',
  Files: '文件',
  'A folder, as a shelf': '将文件夹作为书架',
  Group: '分组',
  Order: '排序',
  Lights: '灯光',
  'Dark pages': '深色页面',
  Wall: '墙壁',
  Board: '搁板',
  Table: '桌面',
  Bookcase: '书柜',
  Folders: '文件夹',
  Walnut: '胡桃木',
  'A picture of your own': '自选图片',
  Page: '页',
  'Printed on this page': '本页印刷页码',
  'These words': '所选文字',
  Copy: '复制',
  'Find in this book': '在本书中查找',
  'Another colour': '换一种颜色',
  'Remove the highlight': '去掉划线',
  'A note on the page': '页面上的笔记',
  'No tool': '收起工具',
  Tool: '工具',
  Close: '关闭',
  Catalogue: '书目',
  Dictionaries: '词典',
  Dictionary: '词典',
  'Look it up': '查词典',
  'Look up a word': '查找词语',
  'All dictionaries': '全部词典',
  'Look words up in this one': '用这部词典查词',
  'Search in this dictionary': '在这部词典中搜索',
  'Another dictionary': '另一部词典',
  'No dictionary for this script': '没有适合这种文字的词典',
  'Desktop app': '桌面应用',
  'Download the desktop app': '下载桌面应用',
  Filters: '筛选',
  Subject: '主题',
  Period: '时期',
  Back: '返回',
  Library: '书库',
  'Search free libraries': '搜索免费书库',
  Clear: '清除',
  'Fetch it': '获取',
  'Fetching it': '正在获取',
  'On the shelf': '已在书架上',
  'No connection': '无法连接',
  'Nothing found': '没有找到',
  'Ancient Greek': '古希腊语',
  Greek: '希腊语',
  'Could not start: ': '无法启动：',
  'Search your books': '搜索藏书',
  'Search in this book': '在本书中搜索',
  'Contents and notes': '目录与笔记',
  Contents: '目录',
  Pages: '页面',
  'Your notes': '我的笔记',
  'The ones before': '前面的结果',
  'This scan has pictures of its pages, but no words to search.': '这份扫描件只有页面图像，没有可搜索的文字。',
  'No bookmarks or marks yet': '还没有书签或批注',
  'Copy the highlighted words': '复制划线文字',
  "The bookmark's name": '书签名称',
  Copied: '已复制',
  'Could not copy': '无法复制',
  Pen: '钢笔',
  Pencil: '铅笔',
  Highlighter: '荧光笔',
  Eraser: '橡皮擦',
  'As it came': '恢复默认',
  Colour: '颜色',
  Color: '颜色',
  Lead: '铅芯',
  Tip: '笔尖',
  'Chisel tip': '扁头',
  'Round tip': '圆头',
  'Keep to the lines of text': '沿文字行划线',
  Thickness: '粗细',
  Strength: '浓度',
  'How much it follows your pressure': '压感跟随程度',
  Steadiness: '稳定度',
  'Delete them': '删除这些书',
  'Keep them': '保留这些书',
  'Keep it': '保留',
  'Delete the ticked books': '删除勾选的书籍',
  'Tick all': '全选',
  'Tick several': '多选',
  'Removed books': '已移除的书',
  Bin: '回收站',
  'Onto a shelf': '放入书架',
  'Put the ticked books on a shelf': '将勾选的书放入书架',
  'Delete them for good': '彻底删除',
  'Bring back': '恢复',
  'Bind all books like this': '全部书籍都用这种装帧',
  'Leave them': '保持原样',
  'Right to left': '从右向左',
  'The book is read from right to left': '这本书从右向左阅读',
  'Its own cover': '自选封面',
  'The bookmark': '书签',
  'The shelf': '书架',
  'A section': '分区',
  'New shelf': '新书架',
  'Name of a new shelf': '新书架名称',
  'Make the shelf': '创建书架',
  "The shelf's name": '书架名称',
  Sections: '分区',
  'No section': '无分区',
  "A section's name": '分区名称',
  'On no shelf': '未上架',
  'Remove the shelf; its books stay': '删除书架（书籍保留）',
  'Remove the shelf': '删除书架',
  'How to': '使用说明',
  Paper: '纸张',
  'Wears as you read': '随阅读逐渐磨损',
  'Books wear as you read them': '书籍会随阅读逐渐磨损',
  'Strong shine-through': '加强透印',
  'The other side’s print shows through more strongly': '背面印刷会更明显地透过来',
  "The other side's print shows through more strongly": '背面印刷会更明显地透过来',
  'New books': '新书',
  'Binding for new books': '新书装帧',
  Storage: '存储',
  Backup: '备份',
  'Save everything in one file': '将全部内容保存为一个文件',
  'Bring a backup back': '从备份恢复',
  'Add Folio to the Home Screen to keep your books safe.': '将 Folio 添加到主屏幕，以免书籍被浏览器清除。',
  Weight: '克重',
  Tooth: '纹理',
  Sheen: '光泽',
  Shade: '色调',
  Age: '年代感',
  Wear: '磨损',
  'Contents and marks': '目录与标记',
  'The book itself': '书籍本身',
  Title: '书名',
  Author: '作者',
  Shelf: '书架',
  'New shelf …': '新书架…',
  'Its name': '名称',
  Section: '分区',
  'Bound in': '装帧',
  'All books': '全部书籍',
  'Like the others': '与其他书相同',
  'Export the PDF with its marks': '导出带批注的 PDF',
  'Remove the book': '移除这本书',
  'Remove it, with its marks': '连同批注一并移除',
  'Open the book': '打开这本书',
  "The PDF's first page": 'PDF 第一页',
  Stamped: '烫印封面',
  "Its own colour": '原有颜色',
  "Its own color": '原有颜色',
  Cloth: '布面',
  Leather: '皮革',
  Lettering: '字母烫印',
  Label: '标签式',
  Compartments: '分栏式',
  None: '无',
  Letter: '首字母',
  Status: '状态',
  'My shelves': '我的书架',
  Added: '添加时间',
  'Recently read': '最近阅读',
  Size: '尺寸',
  Progress: '进度',
  'Most marked': '批注最多',
  'My order': '自定义顺序',
  'FULL LIBRARY': '全部藏书',
  'BY AUTHOR': '按作者',
  'A–Z': '按字母',
  'BY STATUS': '按状态',
  'MY SHELVES': '我的书架',
  ADDED: '添加',
  RECENT: '最近',
  TITLE: '书名',
  AUTHOR: '作者',
  COLOUR: '颜色',
  SIZE: '尺寸',
  PROGRESS: '进度',
  MARKED: '批注',
  'MY ORDER': '自定',
  'Reading now': '在读',
  'Not started': '未读',
  Finished: '已读完',
  'No author': '佚名',
  'Not on a shelf': '未上架',
  Plaster: '灰泥墙',
  Black: '黑色',
  'The colour of the book': '随书颜色',
  Painted: '漆面',
  Oak: '橡木',
  Glass: '玻璃',
  Candle: '蜡烛',
  'Oil lamp': '油灯',
  "Banker's lamp": '银行灯',
  Fireside: '壁炉',
  'Sunny window': '晴窗',
  'Rainy window': '雨窗',
  Brightness: '亮度',
  Wick: '灯芯',
  Dimmer: '调光',
  Fire: '炉火',
  Sun: '日光',
  Daylight: '日光',
  Flicker: '摇曳',
  Flames: '火苗',
  Breeze: '微风',
  Rain: '雨势',
  Warmth: '色温',
  'Follow the clock': '跟随当前时间',
  'Time of day': '时刻',
  Minutes: '分钟',
  'Five more minutes': '再加五分钟',
  Side: '位置',
  'On the left': '左侧',
  'On the right': '右侧',
  'Put it out': '熄灭',
  'The candle burned down': '蜡烛燃尽',
  'Candle out': '蜡烛已灭',
  'Light the lamp': '点亮油灯',
  'Turn down the wick': '拧小灯芯',
  'Switch on': '打开',
  'Switch off': '关闭',
  'Light the fire': '点燃壁炉',
  'Let it die': '让火熄灭',
  'Open the curtains': '拉开窗帘',
  'Draw the curtains': '拉上窗帘',
  'Book wove': '胶版书纸',
  Bright: '高白纸',
  Antique: '轻型纸',
  Laid: '直纹纸',
  Bible: '圣经纸',
  Newsprint: '新闻纸',
  Coated: '铜版纸',
  Papyrus: '纸莎草',
  Parchment: '羊皮纸',
  'Bamboo paper': '竹纸',
  'Letter paper': '信纸',
  'Indigo paper': '靛蓝纸',
  'Blue-black': '蓝黑',
  Red: '红',
  Blue: '蓝',
  Green: '绿',
  Yellow: '黄',
  Pink: '粉',
  Orange: '橙',
  Violet: '紫',
  Graphite: '石墨',
  '2H, hard and pale': '2H，硬而淡',
  HB: 'HB',
  '2B': '2B',
  '4B, soft and dark': '4B，软而浓',
  'Morocco red': '摩洛哥红',
  Vermilion: '朱红',
  Burgundy: '酒红',
  Aubergine: '茄紫',
  Navy: '海军蓝',
  Cobalt: '钴蓝',
  'Slate blue': '石板蓝',
  'Bottle green': '瓶绿',
  Moss: '苔绿',
  Sage: '鼠尾草绿',
  Ochre: '赭黄',
  Tan: '棕褐',
  Chestnut: '栗褐',
  Linen: '亚麻',
  Grey: '灰色',
  Novel: '小说',
  Essay: '随笔',
  Modern: '现代',
  Classic: '古典',
  Study: '学术',
  Antique: '古风',
  Style: '风格',
  Typeface: '字体',
  Curiosities: '古本样式',
  'Easier to read': '更易阅读',
  'Space between lines': '行距',
  Margins: '页边距',
  Details: '细节',
  'Even right edge': '两端对齐',
  'Space between paragraphs': '段间距',
  'Notes at the end': '注释置于文末',
  'Title on every page': '每页显示书名',
  'Divide words': '单词断字',
  'New books too': '新书也用此样式',
  'Set new books like this': '新书也按此排版',
  'Your handwriting moves along with its lines': '手写批注会随行文一起移动',
  'Go ahead': '继续',
  'Leave it as it is': '保持原样',
  'The style as it came': '恢复原样式',
  'It could not be set like this': '无法按此样式排版',
  'Papyrus roll': '纸莎草卷',
  Minuscule: '小楷抄本',
  'English scribe': '英格兰抄写体',
  Gutenberg: '古腾堡',
  Alcalá: '阿尔卡拉',
  Oxford: '牛津',
  Fraktur: '哥特体',
  'Kurrent letter': '屈伦特手写体',
  'School book': '课本',
  'New Typography': '新字体排印',
  Typescript: '打字稿',
  'Song print': '宋刻本',
  'Gold on indigo': '泥金写经',
  Shanghai: '沪上铅印',
  'Swipe, tap a side, or take the page by a corner': '滑动、点按页边，或捏住页角翻页',
  'Tap the middle to show or hide the buttons': '点按页面中央以显示或隐藏按钮',
  'Pinch, or tap the text twice': '双指捏合，或双击文字',
  'Hold a word to copy, mark or look it up; draw on for more': '长按词语可复制、划线或查找；继续拖动可选更多',
  'Touch a page in the air and it stops': '轻触空中的书页即可停住',
  'Tap a flag, then once more to go there': '点一下书签，再点一次即可前往',
  'Hold a tool for its colours and more': '长按工具可选择颜色等设置',
  'Pen in hand, tap the paper and type': '拿起钢笔后点按纸面即可打字',
  'Hold a book to move it along the shelf': '长按书籍可在书架上移动位置',
  'Page, or book': '翻页或换书',
  Open: '打开',
  'Highlighter, pen, pencil, eraser': '荧光笔、钢笔、铅笔、橡皮擦',
  'Undo; with ⇧, redo': '撤销；配合 ⇧ 为重做',
  'Back to where you were': '回到刚才的位置',
  Zoom: '缩放',
  Save: '保存',
  'The end': '已到末页',
  'Front cover': '封面',
  'Exporting…': '正在导出…',
  Exported: '已导出',
  'No books in that folder': '该文件夹中没有书籍',
  'That is not a Folio backup': '这不是 Folio 备份文件',
  'Nothing new': '没有新内容',
  'Reading on from here': '从这里继续阅读',
  'No room left: your last marks could not be saved': '存储空间不足，最近的批注未能保存',
  'Could not open this PDF.': '无法打开此 PDF。',
  'The PDF file for this book is missing.': '这本书的 PDF 文件已丢失。',
  'The PDF file is missing.': 'PDF 文件已丢失。',
  'What this book was made from is missing': '这本书的原始文本已丢失',
  'Flat view': '纯平视角',
  'Flat view on': '已开启纯平视角',
  'Flat view off': '已关闭纯平视角',
  Language: '语言',
  'Name of the new shelf': '新书架的名称',
  'Chinese typeface': '中文字体',
  'Chinese line spacing': '中文行距',
  'Paragraph style': '段落版式',
  'First-line indent': '首行缩进',
  'Paragraph spacing': '段落留白',
  Compact: '紧凑',
  'System default': '系统默认',
  'Source Han Serif': '思源宋体',
  'Source Han Sans': '思源黑体',
  'LXGW WenKai': '霞鹜文楷',
  'Setting the book again…': '正在重新排版…',
  'Type updated': '排版已更新',
  'Could not change the type': '无法更改排版',
  'Single page': '单页居中',
  'Two-page spread': '双页摊开',
  'Crop PDF margins': 'PDF 自动裁白边',
  'Crop margins on': '已开启裁白边',
  'Crop margins off': '已关闭裁白边',
  'Page colour': '页面颜色',
  Original: '原色',
  'Eye-care beige': '护眼米黄',
  'Night invert': '夜间柔和反色',
  Sepia: '护眼',
  Night: '夜间',
  'Alibaba PuHuiTi': '阿里巴巴普惠体',
  'Interface typeface': '界面字体',
  'Display / Title font': '展示标题字体',
  Default: '默认',
  'Smiley Sans': '得意黑',
  'DingTalk JinBuTi': '钉钉进步体',
  'Daolin paper': '道林纸',
  'Antique paper': '轻型纸',
  'Xuan paper': '宣纸',
  'Thread bamboo': '竹纸',
  'Parchment paper': '羊皮纸',
  'Ink night': '墨灰夜读纸',
  'Ultra-Clear': '超清纸',
  Shelves: '书架',
  'Rename shelf': '重命名书架',
  'Delete shelf': '删除书架',
  'Delete this shelf?': '删除这个书架？',
  'Move to shelf': '移至书架',
  'New shelf and move here': '新建并移入',
  'Moved to shelf': '已移至书架',
  "The shelf's name": '书架名称',
  'Next page': '下一页',
  'First or last page': '第一页或最后一页',
  'Jump to a page': '跳转到页面',
  'Sticky notes': '文字便签',
  work: '工作',
  lit: '文学',
  night: '夜读',
  garden: '闲赏',
  default: '默认',
  'Next or previous page': '下一页或上一页',
  Note: '文字便签',
  Notes: '文字便签',
  'Save note': '保存便签',
  'Delete note': '删除便签',
  'Note saved': '便签已保存',
  'Note deleted': '便签已删除',
  'Tap the page to add a note': '点击页面以添加便签',
  'Note tool off': '已关闭便签工具',
  'Export notes (Markdown)': '导出笔记（Markdown）',
  'Notes exported': '笔记已导出',
  'Open a book first': '请先打开一本书',
  Bookmarks: '书签',
  Highlights: '高亮',
  '(no words)': '（无文字）',
  '(empty note)': '（空白便签）',
  'Backup history': '历史备份',
  'No backup history': '尚无历史备份',
  'Each upload keeps a dated snapshot as well as the latest ZIP. Credentials are excluded. WebDAV may be blocked by browser CORS rules.': '每次上传保留独立的时间快照及最新 ZIP；凭证不进入备份。部分 WebDAV 服务受跨域限制。',
  'Cancel': '取消',
  'Cloud backup': '云端备份',
  'WebDAV and Google Drive keep one ZIP of this library. Browser CORS rules may block some WebDAV hosts.':
    'WebDAV 与 Google Drive 可保存这一书库的 ZIP 备份。部分 WebDAV 服务可能被浏览器的跨域（CORS）规则拦截。',
  'Server address': '服务器地址',
  'User name': '用户名',
  'App password': '应用密码',
  'Remote path': '远程路径',
  'Remember password on this device': '在此设备记住密码',
  'Test connection': '测试连接',
  'Upload backup to the cloud': '上传备份到云端',
  'Restore from the cloud': '从云端恢复备份',
  'Fill in the WebDAV server, user name and password.': '请填写 WebDAV 服务器、用户名和密码。',
  'WebDAV connection works': 'WebDAV 连接成功',
  'WebDAV login failed': 'WebDAV 登录失败',
  'WebDAV error': 'WebDAV 出错',
  'The browser blocked this request (CORS). Use a WebDAV host that allows this site, or download the backup and upload it yourself.':
    '浏览器拦截了该请求（CORS）。请换用允许本站跨域的 WebDAV 服务，或先下载备份再自行上传。',
  'Uploading backup…': '正在上传备份…',
  'Downloading backup…': '正在下载备份…',
  'Backup uploaded': '备份已上传',
  'No cloud backup yet': '云端还没有备份',
  'Google OAuth Client ID': 'Google OAuth 客户端 ID',
  'Connect Google account': '连接 Google 账号',
  'Upload backup to Google Drive': '上传备份到 Google Drive',
  'Restore from Google Drive': '从 Google Drive 恢复',
  'Enter a Google OAuth Client ID first': '请先填写 Google OAuth 客户端 ID',
  'Could not load Google sign-in': '无法加载 Google 登录',
  'Could not create the Folio folder in Google Drive': '无法在 Google Drive 中创建 Folio 文件夹',
  'Google Drive connected': '已连接 Google Drive',
  'Google Drive error': 'Google Drive 出错',
  'Connect Google Drive to see the latest backup.': '连接 Google Drive 后可查看最新备份。',
  'Create an OAuth client (Web) in Google Cloud, add this site as an authorised JavaScript origin, and paste the Client ID. Folio only asks for drive.file.':
    '在 Google Cloud 创建 Web 类型 OAuth 客户端，把本站加为授权来源，再粘贴 Client ID。Folio 只申请 drive.file 权限。',
  'Authorised origin example': '授权来源示例',
  'Connect Google Drive in your system browser. Folio only asks for drive.file.':
    '将在系统浏览器中打开 Google 授权。Folio 只申请 drive.file 权限。',
  'Disconnect Google account': '断开 Google 账号',
  'Google Drive disconnected': '已断开 Google Drive',
  'Advanced settings (custom OAuth credentials)': '高级设置（自定义 OAuth 凭据）',
  'Desktop OAuth Client ID': '桌面 OAuth 客户端 ID',
  'Desktop OAuth Client Secret (optional)': '桌面 OAuth 客户端密钥（可选）',
  'Google Drive sign-in is not configured on this desktop build':
    '此桌面版本尚未配置 Google 登录。请在高级设置中填写 Desktop 客户端，或在仓库 Secrets 中添加 FOLIO_GOOGLE_CLIENT_ID 与 FOLIO_GOOGLE_CLIENT_SECRET。',
  'If this build has no bundled Desktop OAuth client, paste a Desktop Client ID here. Add FOLIO_GOOGLE_CLIENT_ID and FOLIO_GOOGLE_CLIENT_SECRET as GitHub Actions secrets for one-click sign-in.':
    '若此安装包未内置 Desktop OAuth 客户端，请在此填写 Desktop 客户端 ID。一键登录需在仓库 Settings → Secrets 中添加 FOLIO_GOOGLE_CLIENT_ID 与 FOLIO_GOOGLE_CLIENT_SECRET。',
  'Signed in as': '已登录',
  'Reading mode': '阅读模式',
  'Connect Google Drive to keep the same Folio/folio-backup.zip on the website and the desktop app.':
    '连接 Google Drive 后，网页版与桌面版共用云端硬盘中的 Folio/folio-backup.zip。',
  'Optional override. For website and desktop to share Drive backups, create the Web and Desktop OAuth clients in the same Google Cloud project.':
    '可选覆盖。网页版与桌面版要共用云备份时，请在同一个 Google Cloud 项目中分别创建 Web 与 Desktop OAuth 客户端。',
  'Not connected': '未连接',
  Connected: '已连接',
  'Local backup': '本地备份',
  'Save backup file': '导出备份文件',
  'Restore backup file': '从备份文件恢复',
  'Connect Google Drive to keep one Folio backup in the cloud. Custom OAuth credentials stay in Advanced settings.':
    '连接 Google Drive，在云端保存一份 Folio 备份。自定义 OAuth 凭据放在高级设置中。',
  'Keep it like this, as your own shelves': '就按这样保存为我的书架',
  'Where you are': '当前位置',
  Series: '丛书',
  'BY SERIES': '按丛书',
  'BY SUBJECT': '按主题',
  'BY PERIOD': '按时期',
  New: '新书',
  Others: '其他',
  'No series': '无丛书',
  'Do it again': '重做',
  'All of it': '全部收入',
  'all of it': '全部',
  works: '部作品',
  Stop: '停止',
  'On its way': '正在获取',
  'Wrapped, on the shelf': '已包好，在书架上',
  'Wrapped': '已包好',
  'All of it is here already': '这些都已在书架上',
  'No room left': '存储空间不足',
  'The library is busy': '书库正忙',
  'Cannot be read': '无法读取',
  'Not to be had': '无法获取',
  'sorts itself': '自动归位',
  'A shelf of its own': '单独一个书架',
  'New folder': '新文件夹',
  'to the end': '末尾',
  'their places': '各自的位置',
  'Name of a new folder': '新文件夹的名称',
  'Name of the folder': '文件夹名称',
  'Name of the shelf': '书架名称',
  Replace: '替换',
  Authors: '作者',
  'By status': '按状态',
  'This replaces your own shelves and folders': '这将替换你现有的书架和文件夹',
  'Its number in the series': '丛书编号',
  'No.': '编号',
  'Hold a book, a folder’s card or a box, and carry it to its place': '长按书籍、文件夹卡片或书匣，拖到目标位置',
  "Hold a book, a folder's card or a box, and carry it to its place": '长按书籍、文件夹卡片或书匣，拖到目标位置',
  'Hold a card, or the bare wood, and let go to write on it': '长按卡片或空白搁板，松手即可书写名称',
  'In the bookcase, tap with two fingers to undo': '在书柜中双指点按即可撤销',
  'Undo, on the shelves too; with ⇧, redo': '撤销（书架操作也可撤销）；配合 ⇧ 为重做',
  Collections: '文集',
  Other: '其他',
  'Other fields': '其他门类',
  Fiction: '小说',
  Novels: '长篇小说',
  'Short stories': '短篇小说',
  Crime: '犯罪小说',
  'Science fiction & fantasy': '科幻与奇幻',
  Adventure: '冒险',
  Romance: '言情',
  'Historical novels': '历史小说',
  Humour: '幽默',
  'For children': '儿童读物',
  Poetry: '诗歌',
  Drama: '戏剧',
  'Myths & folklore': '神话与民间故事',
  Philosophy: '哲学',
  Religion: '宗教',
  History: '历史',
  Biography: '传记',
  Travel: '旅行',
  'Essays, letters & speeches': '随笔、书信与演讲',
  'Politics & society': '政治与社会',
  Science: '科学',
  'Medicine & psychology': '医学与心理',
  Nature: '自然',
  'Art & architecture': '艺术与建筑',
  Music: '音乐',
  'Language & reference': '语言与工具书',
  'Crafts & technology': '工艺与技术',
  Magazines: '杂志',
  Antiquity: '古代',
  'Middle Ages': '中世纪',
  '15th–16th century': '15–16世纪',
  '17th century': '17世纪',
  '18th century': '18世纪',
  '19th century': '19世纪',
  '20th century': '20世纪',
  Latin: '拉丁语',
  Medicine: '医学',
  Theology: '神学',
  Geography: '地理',
  Mythology: '神话',
  'Oratory and rhetoric': '演说与修辞',
  'Grammar and scholia': '语法与注疏',
  'read by a machine': '机器识别文本',
  ', no connection': '，无法连接',
  ', no room left': '，存储空间不足',
  'no connection': '无法连接',
  'no room left': '存储空间不足',
};

const PATTERNS = [
  [/^Arrange the shelf: (.+)$/i, (_, s) => `整理书架：${translate(s)}`],
  [/^(.+), reversed: tap to turn round$/i, (_, s) => `${translate(s)}，已倒序：点按可切换`],
  [/^Back to page (.+), where you were reading$/, (_, p) => `回到第 ${p} 页（上次读到这里）`],
  [/^Go to page (.+)$/, (_, p) => `转到第 ${p} 页`],
  [/^Go to (.+)$/, (_, s) => `前往 ${s}`],
  [/^(.+): its name$/, (_, s) => `${s}：名称`],
  [/^One folder now: (\d+)$/, (_, n) => `已合并为 1 个文件夹，涉及 ${n} 处`],
  [/^twice there: (.+)$/, (_, s) => `重复出现：${s}`],
  [/^Page (.+)$/, (_, p) => `第 ${p} 页`],
  [/^(\d+) percent read$/, (_, p) => `已读 ${p}%`],
  [/^(\d+) books?$/, (_, n) => `${n} 本书`],
  [/^Go on reading at page (.+)$/, (_, p) => `从第 ${p} 页继续阅读`],
  [/^Bookmark, page (.+)$/, (_, p) => `书签，第 ${p} 页`],
  [/^Your marks on page (.+)$/, (_, p) => `第 ${p} 页的批注`],
  [/^(.+) as it came$/, (_, s) => `${translate(s)}恢复默认`],
  [/^(.+): hold for its settings$/, (_, s) => `${translate(s)}：长按打开设置`],
  [/^(.+): up$/, (_, s) => `${s}：上移`],
  [/^(.+): down$/, (_, s) => `${s}：下移`],
  [/^Highlight, (.+)$/, (_, s) => `划线，${translate(s)}`],
  [/^(Pen|Pencil|Highlighter), (.+)$/, (_, tool, color) => `${translate(tool)}，${translate(color)}`],
  [/^Light and room: (.+)$/, (_, rest) => `灯光与房间：${rest.split(': ').map(translate).join('：')}`],
  [/^candle, (\d+) minutes left$/, (_, m) => `蜡烛剩余 ${m} 分钟`],
  [/^(\d+) minutes$/, (_, m) => `${m} 分钟`],
  [/^Exported with (\d+) marks?$/, (_, n) => `已导出，含 ${n} 处批注`],
  [/^Export failed: (.+)$/, (_, e) => `导出失败：${e}`],
  [/^Import failed: (.+)$/, (_, e) => `导入失败：${e}`],
  [/^The backup failed: (.+)$/, (_, e) => `备份失败：${e}`],
  [/^Could not start: (.+)$/, (_, e) => `无法启动：${e}`],
  [/^(\d+) books? saved$/, (_, n) => `已保存 ${n} 本书`],
  [/^(\d+) added$/, (_, n) => `已添加 ${n} 本`],
  [/^(\d+) already here$/, (_, n) => `${n} 本已在书架上`],
  [/^(\d+) more to come$/, (_, n) => `还有 ${n} 项待加入`],
  [/^can’t read (.+)$/, (_, s) => `无法读取 ${s}`],
  [/^can't read (.+)$/, (_, s) => `无法读取 ${s}`],
  [/^missing: (.+)$/, (_, s) => `缺失：${s}`],
  [/^(.+) and (\d+) more$/, (_, a, n) => `${a} 等另外 ${n} 项`],
  [/^Nothing new for (.+)$/, (_, s) => `${s} 没有新书`],
  [/^(\d+) added to (.+) in (\d+) folders?$/, (_, n, s, f) => `已向 ${s} 添加 ${n} 本，分 ${f} 个文件夹`],
  [/^(\d+) added to (.+)$/, (_, n, s) => `已向 ${s} 添加 ${n} 本`],
  [/^ in (\d+) sections?$/, (_, n) => `，分 ${n} 个分区`],
  [/^ in (\d+) folders?$/, (_, n) => `，分 ${n} 个文件夹`],
  [/^The candle burned down: (.+)$/, (_, s) => `蜡烛燃尽：${translateSitting(s)}`],
  [/^Candle out: (.+)$/, (_, s) => `蜡烛已灭：${translateSitting(s)}`],
  [/^(\d+) min, (\d+) pages?$/, (_, m, p) => `${m} 分钟，${p} 页`],
  [/^(.+): (\d+) of (\d+)$/, (_, q, a, b) => `${q}：第 ${a} / ${b} 条`],
  [/^(.+): (\d+)$/, (_, q, n) => `${q}：${n} 条`],
  [/^Could not open this PDF\.$/, () => '无法打开此 PDF。'],
  [/^Bring back (.+)$/, (_, t) => `恢复 ${t}`],
  [/^Remove (.+)$/, (_, t) => `移除 ${t}`],
  [/^(\d+) gsm · ([\d.]+) mm · (\d+) % opaque$/, (_, g, mm, o) => `${g} 克 · ${mm} 毫米 · 不透明度 ${o}%`],
  [/^([\d,]+) works?$/, (_, n) => `${n} 部作品`],
  [/^about (.+)$/, (_, s) => `约 ${s}`],
  [/^Fetch (.+): (.+), about (.+)$/, (_, name, works, size) => `获取${translate(name)}：${translate(works)}，约 ${size}`],
  [/^Yes, fetch (.+), about (.+)$/, (_, works, size) => `确认获取 ${translate(works)}，约 ${size}`],
  [/^No room for about (.+)$/, (_, size) => `空间不足，大约需要 ${size}`],
  [/^(.+) on the way$/, (_, works) => `${translate(works)}正在获取`],
  [/^([\d,]+) here already$/, (_, n) => `${n} 本已在书架上`],
  [/^([\d,]+) of (.+)$/, (_, n, rest) => `${translate(rest)}中的 ${n}`],
  [/^([\d.]+ [KMGT]?B) of ([\d.]+ [KMGT]?B)$/, (_, a, b) => `${a} / ${b}`],
  [/^([\d,]+) on the way$/, (_, n) => `${n} 本正在获取`],
  [/^Not to be had: (.+)$/, (_, t) => `无法获取：${t}`],
  [/^(.+) did not come$/, (_, t) => `${t} 未能获取`],
  [/^Bound anew: (.+)$/, (_, n) => `已重新装帧：${n}`],
  [/^Removed: (.+)$/, (_, s) => `已移除：${s}`],
  [/^Shelf removed: (.+)$/, (_, s) => `已删除书架：${s}`],
  [/^No folder any more: (.+)$/, (_, s) => `文件夹已取消：${s}`],
  [/^(\d+) books to (.+)$/, (_, n, to) => `${n} 本书 → ${translate(to)}`],
  [/^over (.+)$/, (_, s) => `${s} 之上`],
  [/^Up to (.+)$/, (_, s) => `返回 ${translate(s)}`],
  [/^Put it away: (.+)$/, (_, s) => `放入 ${s}`],
  [/^no\. (.+)$/, (_, n) => `第 ${n} 号`],
];

function translateSitting(s) {
  return s.replace(/(\d+) min/, '$1 分钟').replace(/(\d+) pages?/, '$1 页');
}

export function translate(input) {
  if (currentLang() !== 'zh-CN') return input;
  if (input == null) return input;
  const raw = String(input);
  const s = raw.trim();
  if (!s) return raw;
  if (ZH[s]) return raw.replace(s, ZH[s]);
  const lower = s.toLowerCase();
  for (const [en, zh] of Object.entries(ZH)) {
    if (en.toLowerCase() === lower) return raw.replace(s, zh);
  }
  for (const [re, fn] of PATTERNS) {
    const m = s.match(re);
    if (m) return raw.replace(s, fn(...m));
  }
  if (s.includes(' · ')) return raw.replace(s, s.split(' · ').map((p) => translate(p)).join(' · '));
  if (s.includes(', ')) {
    const parts = s.split(', ');
    const mapped = parts.map((p) => translate(p));
    if (mapped.some((p, i) => p !== parts[i])) return raw.replace(s, mapped.join('，'));
  }
  return raw;
}

window.folioT = (s) => translate(s);

const SKIP_TEXT = [
  '.this-book h1',
  '.this-book p',
  '.rows.books:not(.folders):not(.all) .w',
  '.rows.checks .w',
  '.finds .w',
  '#find-what span',
  '#rb-left',
  '#rb-right',
  '#goto-of',
  '[data-pane="contents"]',
  '[data-pane="reading"] .rows',
  '[data-pane="notes"] mark',
  '[data-pane="notes"] .rows.notes .w',
  '#d-flags',
  '#note-layer',
  '#note-edit textarea',
  '#note-in',
  '#ap-shelves [data-shelf] span:not(.n)',
  '.found .rows.books:not(.folders):not(.all) .w',
].join(', ');

const UI_PANEL_TITLES = new Set(['Settings', '设置', 'Type', '排版', 'About this book', '本书详情', 'Catalogue', '书目', 'Dictionaries', '词典', 'Bin', '回收站']);

function isUiPanelTitle(text) {
  const s = String(text || '').trim();
  if (!s) return true;
  if (UI_PANEL_TITLES.has(s)) return true;
  if (/^\d+ books?$/.test(s) || /^\d+ 本书$/.test(s)) return true;
  return false;
}

function skipUserContent(el) {
  if (!el) return true;
  if (el.closest('script, style, textarea, canvas')) return true;
  if (el.closest('#bar-name') && document.body?.dataset?.mode === 'reading') return el.id !== 'bar-name';
  if (el.closest(SKIP_TEXT)) return true;
  if (el.id === 'panel-name' || el.closest('#panel-name')) {
    const panel = document.getElementById('panel');
    const label = (panel && panel.getAttribute('aria-label')) || '';
    const name = (document.getElementById('panel-name') && document.getElementById('panel-name').textContent) || '';
    // Book titles and shelf names land in the panel head; keep Settings / Type / "N books".
    if (!isUiPanelTitle(label) && !isUiPanelTitle(name)) return true;
    if (label === 'About this book' || label === '本书详情') return true;
  }
  if (el.matches && el.matches('#f-shelf option')) {
    const t = (el.textContent || '').trim();
    if (t !== 'On no shelf' && t !== '未上架' && t !== 'New shelf …' && t !== '新书架…') return true;
  }
  return false;
}

function skipText(node) {
  const el = node.nodeType === 1 ? node : node.parentElement;
  if (!el) return true;
  if (el.closest('#bar-name') && document.body?.dataset?.mode === 'reading') return true;
  if (skipUserContent(el)) return true;
  if (el.matches && el.matches('input, textarea')) return true;
  return false;
}

function translateEl(el) {
  if (!(el instanceof Element)) return;
  if (el.closest('script, style')) return;
  const skipUser = skipUserContent(el);
  for (const attr of ['aria-label', 'title', 'placeholder', 'data-n']) {
    if (!el.hasAttribute(attr)) continue;
    if (el.id === 'panel' && attr === 'aria-label' && !isUiPanelTitle(el.getAttribute(attr))) continue;
    if (skipUser && attr !== 'data-n' && !(el.matches('[data-flag]') && attr === 'aria-label')) continue;
    if (el.matches('[data-flag]') && attr === 'placeholder') {
      const p = el.getAttribute('placeholder');
      if (p !== 'Bookmark' && p !== '书签') continue;
    }
    if (el.classList.contains('note-pin') && attr === 'title') continue;
    const v = el.getAttribute(attr);
    const n = translate(v);
    if (n !== v) el.setAttribute(attr, n);
  }
}

function translateText(node) {
  if (node.nodeType !== 3 || skipText(node)) return;
  const v = node.nodeValue;
  if (!v || !v.trim()) return;
  const n = translate(v);
  if (n !== v) node.nodeValue = n;
}

function walk(root) {
  if (!root) return;
  if (root.nodeType === 3) return translateText(root);
  if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
  if (root.nodeType === 1) translateEl(root);
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  let n;
  while ((n = tw.nextNode())) {
    if (n.nodeType === 3) translateText(n);
    else translateEl(n);
  }
}

let observing = false;
function observe() {
  if (observing) return;
  observing = true;
  const mo = new MutationObserver((records) => {
    if (currentLang() !== 'zh-CN') return;
    for (const r of records) {
      if (r.type === 'characterData') translateText(r.target);
      if (r.type === 'attributes' && r.target instanceof Element) translateEl(r.target);
      for (const n of r.addedNodes) walk(n);
    }
  });
  mo.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['aria-label', 'title', 'placeholder', 'data-n'] });
}

function applyStatic() {
  document.documentElement.lang = currentLang() === 'zh-CN' ? 'zh-CN' : 'en';
  if (currentLang() !== 'zh-CN') return;
  document.title = 'Folio';
  const desc = document.querySelector('meta[name="description"]');
  if (desc) desc.setAttribute('content', '个人藏书：PDF、EPUB 与文本。三维书架与阅读器，支持荧光笔、钢笔和铅笔，可完全离线使用。');
  walk(document.body);
}

export function bootI18n() {
  applyStatic();
  observe();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', applyStatic);
  else applyStatic();
}

bootI18n();
