# ShyCritters — PRD v0.3 定稿
2026-12-15 | shycritters.com | 已确认产品及视觉方向；授权基础架构开发，素材并行交付。

## 产品目标
面向英语市场教师的免费游戏化课堂音量管理工具。学生无需设备、账号或操作。以适合教学活动的音量为目标，不把安静等同于好学生。借鉴 ShySafari 的发现、躲避、恢复机制，不复制其代码、素材、品牌或视觉设计。原创差异化：神秘孵化、跨课堂栖息地成长、生灵图鉴。RealTimeSoundMeter 独立实用型 Classroom Noise Meter 负责相关导流。

## 范围
首发目标森林12、海洋10、星空10，共32原创生灵；先完成森林六角色垂直切片：Leaf Fox、Moss Dragon、Cloud Bunny、Mushroom Sprite、Sky Chirper、Firefly Deer。免费、无广告、无登录。英语优先，预留国际化。暂不做学生账号、排行榜、惩罚扣分、付费随机奖励、录音、语音识别、联网多人、复杂经济或订阅。

## 视觉与 UI（已确认，覆盖旧稿）
精品简约扁平卡通，自然动物比例，侧面为主，清晰轮廓、少量幻想元素，避免花哨装饰。远距离观察的开阔风景，远中近景丰富但低信息密度，少量池塘岩石，避免贴脸大树。生灵比背景醒目，绿色角色须验证对比。空场景舒适，5/10/20只生灵逐渐丰富；以实际投影测试决定上限，不能默认旧稿6只为最终上限。首屏直接沉浸场景，无固定侧栏，边缘悬浮教师控制，设置/班级/图鉴/栖息地用可收起浮层。Start、Pause、Resume、End、Reset、Settings、Fullscreen、Demo 可达；Reset 不删除永久成果。默认关闭游戏音效（SFX），不表示关闭麦克风检测；教师 Start 并授权麦克风后应立即开始 Discovery。支持 reduced motion、键盘、触摸。全屏隐藏营销及非必要控件，保留可唤出控制及退出；Fullscreen API 不可用时 CSS 沉浸模式。支持16:9、16:10、4:3、Chromebook、iPad横屏及手机体验，安全区避免裁掉角色。SEO正文在工具下方。

## 游戏规则
Discovery 默认：累计15秒有效音量首次出现，后续默认120秒，教师可调60/120/300秒。Shy Mode 默认躲藏，Gentle 暂停动作，Sleepy 休息；恢复原角色，不重复奖励。短暂噪音容错，永久成果不扣除。角色按地面、飞行等活动区域移动，避免重叠；满员可平静轮换。
融合模式累计8分钟出现蛋，再累计5分钟孵化；教师可关闭。独立 Hatch Mode 开始即有蛋，目标2/5/10/15/20分钟或自定义1–60分钟；20/50/80%阶段变化，揭晓2–4秒，可关闭或延后。暂停、超阈值、后台不累计，不倒退。发现与孵化事务幂等，事件排队。未完成蛋可保存继续或确认放弃。
栖息地每累计10分钟有效时间解锁预设装饰，跨课堂保留余数；孵化角色成为居民，发现记录与居民分离。图鉴优先未发现角色，记录名称、介绍、首次发现日期、来源；未发现剪影。保存随机结果，刷新不重抽。稀有标签不绑定付费、限时或签到。
2026-12-18 补充：森林18种采用 Common/Uncommon/Rare/Legendary；普通发现与神秘孵化使用独立权重池。同一物种可重复出现，累计发现不设玩法上限。同屏绘制上限与发现/奖励/居民数据分离，满员只减少画面演员，不停止发现。细则见 `docs/DISCOVERY_RARITY.md`。
班级默认 My Class，本地创建/重命名/切换/删除（建议10个），删除确认，切换前暂停或结束，不收学生姓名。所有时间参数为工程默认值，待课堂验证。

## 音频与状态机
getUserMedia + Web Audio API，HTTPS，尝试关闭 echoCancellation/noiseSuppression/autoGainControl，检查实际 settings；不接扬声器、不录音、不上传。RMS 转 dBFS 再映射0–100相对音量，不标为真实 dB SPL。100ms采样、300ms平滑；Silent/Independent/Partner 三种课堂活动使用不同有效上限（工程默认对应舒适上限约35/60/75，可调）。可选5秒背景+5秒正常讲话校准，分位数映射，差异不足/削波提示重试，换设备清除旧校准；校准不得与课堂检测并行开启第二路麦克风。
轻度超阈值与明显超阈值分别连续计时：普通超阈持续3秒、明显超阈（+20单位）持续1秒才触发；短暂尖峰不得继承另一档累计时间。低于上限减5持续2秒恢复；恢复等待期间若已处于舒适音量可累计有效时间，超阈采样不累计。游戏计时仅使用当前有效音频采样；无首帧、采样过期、断开、AudioContext suspended、后台休眠不得累计，不得沿用最后一次有效音量，恢复后不补算中断时间。monotonic clock，限制增量。
idle → requesting → running(quiet/pending/loud/recovering) → paused/completed/error/ended。主动暂停优先。权限拒绝、无设备、断开、AudioContext suspended、隐藏页面明确提示；停止/离开释放 tracks；旧启动任务只能释放自身资源，不得停止新音频源。纯函数模拟测试覆盖尖峰、抖动、持续超阈值、恢复、重复启动、后台、刷新、设备错误和释放。

## 技术与数据
建议 Next.js + TypeScript + React 静态导出 Cloudflare Pages；已有合理栈则保留。无必需 Worker/D1/KV/R2。客户端音频和游戏，静态 SEO。模块 audio-engine、noise-policy、session-engine、creature-registry、scene-renderer、class-store、demo-engine、share-card、SEO/i18n。版本化本地存储，IndexedDB 进度、localStorage 设置；班级、场景隔离。ClassProfile、Settings、Session（seed、角色、蛋、有效时间、状态）、Discovery、Habitat（居民、装饰、余数）。保存失败提示，清除浏览器数据会丢失进度。不得保存音频、学生身份、音量历史。
素材 manifest 通过 ID、URL、尺寸、锚点、活动区、遮挡层、动画类型解耦；资源缺失可用明确标记的开发占位，禁止作为正式上线素材。优先 CSS transform/animation，必要时独立肢体或 sprite；不引入大型3D引擎。背景无UI及生灵，独立透明角色、环境遮挡、蛋四状态、栖息地装饰。WebP/PNG，首场景目标3MB以内，按需加载，普通设备目标60FPS、低端30FPS、连续60分钟测试。素材生产与基础架构并行，不阻塞初始化。

## Demo、传播与 SEO
Demo 不请求麦克风，明确模拟标识，约15秒加速展示发现、躲藏、恢复、孵化；独立临时状态，不污染班级。成就卡1200×630及1080×1920，本地Canvas，默认无班级名、学生信息、课堂画面；Demo注明。教师可下载/分享，不自动发布。
首页直接工具，Title: Shy Critters – Free Interactive Classroom Noise Meter；H1: Make Quiet Time Magical。下方 How it works、FAQ、隐私、课堂场景。/shy-safari-alternative/ 客观比较；/guides/what-is-shy-safari/、/guides/best-classroom-noise-meters/ 仅在有真实内容时发布；/privacy/、/about/、/help/。独立 metadata、canonical、OG、sitemap、robots、404、内链。不得冒充竞品或宣称官方关联；上线前商标排查。RTSM 相关页面推荐链接带UTM，不在课堂全屏推广。
隐私默认无第三方行为追踪；上线前审查儿童隐私及学校政策，不凭本地音频宣称合规。匿名聚合事件候选 start_clicked、mic_granted/denied、session_started/completed、hatch_completed、demo_started、share_card_created、referral_arrival；不上传班级名、设备ID、音量序列。审查前不接GA4。教师试用5–10人，观察误触发、课堂干扰、重复使用、分享意愿，不保证病毒传播。

## 分阶段开发与验收
- Phase 0A：视觉方向已确认；独立素材生产并行，真实投屏和动画尚待验证。
- Phase 0B（本次授权）：审查仓库、初始化架构、静态部署配置、类型与模块边界、素材注册表、测试框架、沉浸式页面骨架、模拟音量接口。不得等待完整素材；不得擅自改变画风或开发全部功能。
- Phase 1：音频引擎、Discovery、三种反馈、全屏；真实设备及模拟测试。
- Phase 2：神秘蛋及 Hatch Mode；进度、幂等、刷新、动画开关。
- Phase 3：班级、图鉴、栖息地、本地持久化。
- Phase 4：森林扩充、海洋、星空；统一画风及投屏验收。
- Phase 5：Demo、分享、SEO、隐私、部署。
- Phase 6：教师试用、修复、推广、发布确认。
每阶段独立提交，记录 IMPLEMENTATION_STATUS.md、测试命令、结果、截图、阻塞及未测试项。CI lint/typecheck/unit test/build。模拟测试不等于真实设备测试。首批正式独立素材尚未提交，不得标记为已完成。发布须功能、隐私、SEO、兼容、视觉及真实课堂验收通过。

## Cursor 当前指令
仅执行 Phase 0B，先输出架构及任务计划，再实现基础骨架和测试。素材按 manifest 可替换设计，开发占位明确标记，不使用 Emoji 作为正式生灵。完成后提交代码及状态文档，等待负责人验收再进入 Phase 1。
