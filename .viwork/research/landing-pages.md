# 开源项目 / 开发者产品官网竞品调研

> 调研对象：给 **嗯哌 / NPIE**（开源 AI 编程智能体控制台）做宣传落地页。
> 调研时间：2026-11-29。全部页面均以 1440×900 视口真机渲染后读取（headless Chromium，抓 DOM 文案 + 量字号/字重/配色/圆角 + 整页截图），不是凭记忆写。

> 抓取说明：`web_fetch` 工具本轮不可用（后端 402），改用 curl + headless Chromium 直接渲染。**没能抓到 / 主动排除**的见文末「抓取情况与排除名单」。

---

## 0. 先给结论：这批页面做对了什么

13 个页面在结构上高度收敛，几乎都是同一条骨架：

1. **首屏只讲一句话**：H1 实测集中在 **46–96px**（Linear 64 / Resend 96 / Cal 80 / Vercel 64 / Payload 64 / Clerk 56 / Framer 54 / Warp 54；例外是 Cursor 26、Ollama 22），下面一行副标题，**一个主 CTA**（+ 一个弱化的次 CTA）。
2. **紧接着一块「信任条」**：客户 logo / 用户数 / 装机量。**13 家里 12 家有，且都紧贴首屏、不隔屏。**
3. **中间 3–5 个功能块**，每块都是「一句小标题 + 一句解释 + 一个真实产品界面」，界面用**真实 UI 截图或可交互 demo**，不用插画。
4. **一块代码 / 终端 / 命令行**（Resend、Payload、Clerk、Warp、Zed、Supabase 都有），把「这是给开发者用的」用证据而不是形容词说清楚。
5. **收尾是客户证言 + 一个大号收尾 CTA**，最后才是 footer。**Cal.com、Payload 还额外在 footer 上压了一个被裁切的巨大品牌字**。

差异全在**执行精度**：字距（-0.02em 到 -0.06em）、留白节奏、暗色层级、动效克制程度。这些才是「高级感」的来源，不是某个特效。

---

## 1. Linear — https://linear.app/

**首屏**

- 主张（原文）：「**The product development system for teams and agents**」（团队与智能体的产品开发系统）
- 副标题（原文）：「**Purpose-built for planning and building products. Designed for the AI era.**」（专为规划与构建产品而生，为 AI 时代设计）
- 行动按钮：「**Sign up**」为主（右上角，白底黑字胶囊），旁边只有「Log in」。首屏没有第二个彩色按钮；「New Loops →」是个文字型新功能入口，不是按钮。
- 字号实测：H1 64px / 字重 510 / 行高 64px / 字距 **-1.408px**（-0.022em）。这个「超紧字距 + 负行高」是它气质的一半。

**功能展示的顺序与节奏**

1. 首屏 = 一句话 + 一整块**真实 Linear 应用界面**（左侧边栏 Inbox/My issues/Reviews…，中间 issue 详情「Faster app launch」，右下角浮着 Linear Agent 的执行气泡「Worked for 8 sec」+「Three issues ranked by customer impact:」）。这块界面比首屏还高。
2. 客户 logo 条（OpenAI / Vercel / Salesforce / Figma / Cursor / Coinbase / ramp），**等宽、等视觉重量、去色**，上方一行小字「POWERING THE COMPANIES BUILDING THE FUTURE」。
3. 一段大字宣言，用**两种颜色断句**：前半句白色（「A new species of product tool.」），后半句灰色。这是它最标志性的排版手法——用颜色而不是换行来做语义停顿。
4. 三栏「FIG 0.1」「FIG 0.2」「FIG 0.3」+ 三张**极细线描的等轴测几何图**（层叠的盘、四个立方体、斜向堆叠的板），下方各配 3 行以内说明。文献图注（Fig）的措辞把「工程感」直接写进版式。
5. 四个产品模块，**每个都是同一套模板**：左侧两行大字标题（「Intake」/「and integrations」、「Planning」/「and monitoring」、「AI and」/「automations」、「Build, review,」/「and ship」——每块都是固定两行断行，是排版决定的，不是语义），右侧一段解释 + 「Learn more →」，下面一张**超宽的产品界面截图**横贯整屏，截图底部再挂一排细小的功能子项（Linear Agent + / Triage + / Linear Asks + …）。
6. Changelog 区块：**四张小卡**，每张只有标题 + 两行摘要 + 「NOV 12, 2026」式的全大写日期，下面一个「View all →」。克制到几乎没有装饰。
7. 两张引述卡并排：左边一张**淡蓝到淡紫的渐变大卡**（背景浮着一个巨大的、半透明的 Linear logo 水印），引语「**"You'll probably build a better product, just because of the craft that using Linear infuses on your brain."**」—— Gabriel Peal, Staff Software Engineer, OpenAI；右边一张**纯荧光黄底**（实测 `rgb(228, 242, 34)`，接近荧光黄绿 `#E4F222`），引语「**"Our speed is intense and Linear helps us be action biased."**」—— Nik Koblov, Head of Engineering, Ramp。**这是整页唯一的饱和色，且放在最靠近底部的位置。**
   下面一行小字「Linear powers over **50,000** product teams. From ambitious startups to major enterprises.」+「Customer stories →」——**把用户数放在引述卡下方而不是首屏**，这也是它克制的地方。
8. 收尾「**Built for the future. Available today.**」+ 白底「Get started」+ 描边「Contact sales」。

**值得借鉴的手法**

- **滚动到功能块的入场方式**：模块标题是从下方淡入的，产品截图则是「上边缘先出现、随滚动继续下移」，不是整体一起动。实测在 y=2100 处，标题已完整、截图只露出顶部约 1/3。
- **负字距 + 紧行高**造高级感：64px 字号配 -1.4px 字距、1.0 行高。松垮的字距是廉价的直接来源。
- **灰度断句**：同一段大字里，主张句用 `#fff`、补充句用约 `#8a8f98`。不换行、不加粗、不换字体，只改亮度就分层了。
- **文献图注体系**：「FIG 0.1」「POWERING THE COMPANIES…」全大写 + 小字号 + 宽字距，作为视觉标点，成本极低但极显「编辑过的」。
- **整页只有一个饱和色**，且放在靠后的引述卡上。前景灰阶、背景 `rgb(8,9,10)`（近黑但不是纯黑）。
- 圆角只有三档：`8px`（卡片）、`9999px`（胶囊按钮）、`50%`（头像）。没有 12/16/24 混用。

**高级感来自哪里**

> 来自**「几乎什么都没有」的克制**：近黑背景 + 灰阶层级 + 一个荧光黄点缀 + 超紧字距的大字，和大量让产品界面自己说话的留白。它把营销文案压到最少，把「产品长什么样」放到最大。

---

## 2. Resend — https://resend.com/

**首屏**

- 主张（原文）：「**Email for developers**」（给开发者的邮件）
- 副标题（原文）：「**The best way to reach humans instead of spam folders. Deliver transactional and marketing emails at scale.**」（触达人而不是垃圾箱。规模化投递事务性与营销邮件）
- 行动按钮：「**Get started**」（白底实心）+「**Documentation**」（纯文字链接，无边框）
- 字号实测：H1 **96px / 字重 400 / 行高 96px / 字距 -0.96px**，字体是衬线体 `domaine`。

**功能展示的顺序与节奏**

1. 首屏：纯黑底，96px **衬线**标题，中央一颗**缓慢自转的 3D 立方体**（autoplay muted loop 的 `<video>`，poster 是 `cube-fallback.jpg`）。全屏唯一的运动元素，且很慢。
2. 客户 logo 墙——**12 家，两行六列，全白、等高等宽对齐**（Warner Bros. / max / Raycast / Mistral AI / Replit / Anghami / Gumroad / Decathlon / Supabase / Leap / Payload / Paper），上方一句「Companies of all sizes trust Resend to deliver their most important emails.」，下方一个「Explore Enterprise ›」。
3. 「Integrate」：**语言选择器**（Node.js / Serverless / Ruby / Python / PHP / CLI / Go / Rust / Java / Elixir / .NET / REST / SMTP 一排圆角方块），选中后下方代码块即时切换；代码块右上角有复制按钮。再下面一排框架 tab（Next.js / Remix / Nuxt / Express / Hono / …）。
4. 「First-class developer experience」：标题 + 一段「We are a team of engineers who love building tools for other engineers.」的自述；下面**两张等宽的大卡**——左卡「Test mode」里是一个真实的小控件（`Delivered ● delivered@resend.dev ▾` + 一个 `Send` 按钮），右卡「Modular webhooks」里是一根细竖线 + 逐条冒出的 `HTTP 200: { "id": "..." }` 响应（不是静态图，是逐条追加的动画）。卡下方各有图标 + 标题 + 一句解释 + Learn more。
5. 「Write using a delightful editor」：一张**邮件编辑器**截图（From/To/Subject + 正文），页面级大字居中，图在下方。
6. 「Go beyond editing」：两栏卡（Contact management / Broadcast analytics），每张卡上面一个**大留白方框**（抓取时内容还没加载出来，实际应为产品截图）+ 图标 + 标题 + 一句解释 + Learn more。
7. 「Develop emails using React」：居中标题 + 一句「Create beautiful templates without having to deal with `<table>` layouts and HTML.」（**直接把 `<table>` 这个 HTML 邮件的老痛点写进正文**）+ 双 CTA（Get started / Check the docs）。下面是一个**仿 macOS 窗口的三栏编辑器**：左栏文件列表（`user-welcome.tsx` / `reset-password.tsx` / `user-invite.tsx` / `weekly-digest.tsx`），中栏是 `react-email` 的 TSX 源码（带行号），右栏是**实时渲染出来的邮件**「Welcome to ACME, user!」。右上角还有亮/暗色切换。**这是全页最有说服力的一块——它不是截图，是一个真的编辑器界面。**
8. 「Reach humans, not spam folders」：标题 + 一段说明，下面**一整块深色区域**里浮着一个 3D 物体（`<video>` 循环播放，抓整页图时正好停在最暗的一帧，只能看到轮廓）。再往下是 9 条小字能力项（Proactive blocklist tracking / Faster time to inbox / Build confidence with BIMI / Managed dedicated IPs / Dynamic suppression list / IP and domain monitoring / Verify DNS records / Battle-tested infrastructure / Prevent spoofing with DMARC）。
9. 「Everything in your control」：**三张胶囊形 tab**（Intuitive analytics / Full visibility / Domain authentication，每张一个圆角图标 + 一行字），下面跟一张大的控制台界面（抓整页图时截图区还没加载出来）。
10. 「Beyond expectations」：三张带真实头像的客户引述卡。
11. 收尾：「**Email reimagined. Available today.**」+ 一个「Get started」。

**值得借鉴的手法**

- **衬线大标题 + 纯黑背景**：几乎所有开发者工具都用无衬线，它用 `domaine` 衬线体做 96px 标题，**一下就把自己从「又一个 SaaS」里区分出来**。衬线在暗底上的纤细笔画是「贵」的强信号。
- **语言/框架选择器**：一排方块的选中态驱动下方代码块内容。做法很土但极有效——把「支持多少种语言」从形容词变成可点的东西。
- **代码块用真代码**：`const resend = new Resend('re_xxxxxxxxx')` 这种连占位符都像真的。
- **3D 物体极慢自转**（loop 视频，非 WebGL），一屏一个，不做视差不做粒子。
- **排版节奏统一**：所有 section 都是「居中大标题（H2，约 40–48px）+ 居中一行副标题 + 内容」，间距一致。因为每块长得一样，用户不需要重新学习怎么读。
- 注意：它**首屏没有客户 logo**，logo 墙在第一屏之下——但依然是紧邻的下一块。

**高级感来自哪里**

> 来自**「字体选择 + 绝对的黑」**：把开发者产品做成杂志质感（衬线标题、纯黑、极细分割线），再用一个缓慢自转的 3D 立方体提供唯一的「活气」。

---

## 3. Supabase — https://supabase.com/

**首屏**

- 主张（原文，两行）：「**Build in a weekend**」/「**Scale to millions**」（周末就能做出来 / 撑到千万级）
- 副标题（原文）：「**Start your project with a Postgres database. Add Authentication, Data APIs, Edge Functions, Realtime Data, Storage, and Vector embeddings.**」
- 行动按钮：「**Start your project**」（绿色实心）+「**Request a demo**」（白底描边）
- 实测：H1 46px / 字重 500 / 字体 Manrope；**第二行是品牌绿 `oklch(0.525 0.12 157.5)`，第一行是黑**。左对齐，与右侧说明文字形成左右分栏。

**功能展示的顺序与节奏**

1. 首屏左文右文（不对称两栏），下方立刻是**九宫格产品卡**：Postgres Database / Authentication / Edge Functions / Storage / Realtime / Vector / Data APIs，每张卡里有**迷你界面示意图**（一张头像列表、一段 `supabase functions deploy` 终端、几个文件图标）。卡片高度不一，像 bento box。
2. 底部一句话收束这张网格：「**Use one or all. Best of breed products. Integrated as a platform.**」
3. 客户 logo 条（Lovable / mozilla / PwC / Figma / v0 / bolt / GitHub / betashares / Mobbin / Resend / LangChain / 1Password，两行六列、全部灰度）。
4. 「Stay productive and manage your app without leaving the dashboard」：三个 tab（Table Editor / SQL Editor / RLS Policies）+ 一张大 dashboard 截图。
5. 「Use Supabase with React」：左侧代码（`createClient`），右侧空着——**故意留白**，只有右下角一个「Read docs for React →」。
6. 「Kickstart your next project with production ready templates」：模板卡网格（Stripe Starter / AI Chatbot / 等），每张带缩略图 + 一句描述。
7. 「How industry leaders are building with Supabase」：**一整排竖条客户卡**，Lovable 那张是橙红渐变实色块（全页唯一的强色），其余是深色，鼠标悬停才展开。
8. 「Join the community」：**Masonry 排布的推特/论坛引用卡**，头像 + 原话，密度很高。
9. 「Open source from day one」：一句话 + GitHub 链接。
10. 收尾重复主标题「Build in a weekend, scale to millions」+ 双 CTA。

**值得借鉴的手法**

- **Bento grid 做功能总览**：首屏下方立刻给「我们有 7 个产品」的全景，每格一个迷你界面而不是图标。用户 3 秒就知道体量。
- **双色标题**：同一句话里「Build in a weekend」黑、「Scale to millions」绿——用品牌色把承诺句标出来。
- **社区卡墙**：把真实用户的推文做成 masonry，比精修证言更可信，也更省成本。
- **悬停展开的竖条**：一排窄卡，hover 时某一张变宽并显色。信息密度高、默认又安静。
- **故意留白的一格**：React 那块的右侧空白是整个页面「呼吸」的来源，说明它敢不填满。
- 大量使用 `10px`/`8px` 圆角 + 极浅灰描边（`oklch` 体系的 light 主题），不做重投影。

**高级感来自哪里**

> 来自**「密度 + 秩序」**：信息极多但网格极严，每个功能都配一张真实界面缩略图；加上只有一处品牌绿和一张橙色渐变卡作为视觉重心，热闹但不脏。

---

## 4. Cal.com — https://cal.com/

**首屏**

- 主张（原文，一句话被拆成多段、中间嵌入了图片和时钟小组件）：「**Where people find the time to meet**」（人们找到见面时间的地方；DOM 文本里被组件切成 `Where` / `people` / `find` / `the time to meet` 几段）
- 副标题（原文）：「**Making time for millions of people every month.**」
- 行动按钮：「**Sign up with Google**」（黑底实心，带 Google 彩色 G）+「**Sign up with Microsoft**」（白底描边），下方小字「Sign up with email. No credit card required. For Agents: Read cal.com/auth.md」
- 实测：H1 **80px / 字重 700 / 字距 -0.8px**，自研字体 `calSans`。

**功能展示的顺序与节奏**

1. 首屏最妙的一手：标题里的「people」被替换成**一张团队合影的小圆角照片**，「find」后面嵌了一个**真的能走动的时钟组件**（显示 SHA 时区），右上角还浮着一张会议卡片，上面三行分别是「Intro call」「30m」「20:30」。文字与真实 UI 混排。
2. 紧接着一整块 **macOS Safari 窗口里的真实预约页**（`cal.com/rick`），可以看见日期栅格、时区、时长选项——全页最大的视觉资产，横贯整个屏幕宽度。
3. 客户 logo 条（Deel / Vercel / Retell AI / PlanetScale / Framer / Raycast / Ramp / Rho / Storyblok / AngelList / Udemy …）+「The fastest-growing companies use Cal.com for scheduling」。
4. 「**Finding a time took a week of emails. Now it's one link.**」——**这一块是全页叙事最强的一段**：左边是标题 + **三步手风琴**（第一步「Stop chasing a time over email」，展开后一句「Four people, three time zones, eleven emails and still no slot.」；第二步「Send one link with your free hours」；第三步「Let them pick the time」），默认展开第一步；右边是一个**米色大色块**，下沿露出一个真实的 Inbox 面板（Clara Voss / Felix Moreau / Ida Lund 十几封来回扯时间的邮件，带时间戳和「3 unread」）。**用「痛苦的旧方式」做对比，再给答案。**
5. 「One assistant, wherever you ask.」：一排 AI 入口（Claude / ChatGPT / Grok / Perplexity 的图标），把「AI 也能帮你订会」讲清楚。
6. 「One calendar for every way people meet.」：日历/日程的多形态展示。
7. 「All your key tools in sync with your meetings.」：集成墙。
8. 「Give your agents a calendar.」：左文右图（一张「Find a time」AI 面板）。
9. 「Trusted by teams that meet at scale.」：三个客户视频/大图卡，可点播放。
10. 「See why our users love Cal.com.」：**三列证言瀑布**（Trustpilot/G2/Product Hunt 的评分条 + 几十条真实用户原话，带头像、带平台来源）。
11. 「Hosting more than a meeting? Events…」「Open time on your calendar? Discover…」：两个子产品，各配一张 UI。
12. FAQ 手风琴 → 「**Scheduling for absolutely everyone.**」→ 双 CTA → 三平台评分（4.5 Trustpilot / 4.8 Product Hunt / 4.5 G2）。
13. footer 上方有一个**巨大的、被裁切的「Cal.com」字样**，只露出上半部分。

**值得借鉴的手法**

- **标题内嵌真实组件**：把时钟、照片、会议卡塞进 H1 的行内。这是最贵也最有效的一招——它证明「我们做的东西是可以动的」，而不是一张静图。
- **一本正经的对比叙事**：用 11 封真实的邮件往来（甚至有时间戳和语气）把痛点演出来，再给「一键解决」。比任何「效率提升 300%」都可信。
- **评分徽章组**：收尾放 Trustpilot / Product Hunt / G2 三个分数，用第三方背书替代自夸。
- **证言用三列瀑布而不是轮播**：轮播只让用户看到 1 条，瀑布能看到 12 条，可信度完全不同。
- **footer 上的超大裁切字体**：一个几乎零成本的品牌记忆点。
- **圆角 10/12px + 极淡阴影（217 处阴影但都极浅）**，整体是「软」的，与 Linear 的「硬」形成对比——说明高级感不是只有暗色一种解法。

**高级感来自哪里**

> 来自**「把产品本身当主视觉」**：标题里塞真组件、第二屏直接放一整块可辨认的真实预约页；再配上自研几何无衬线字体（calSans）和极其讲究的圆角/阴影层次。

---

## 5. Raycast — https://www.raycast.com/

**首屏**

- 主张（原文）：「**Your shortcut to everything.**」（通往一切快捷键）
- 副标题（原文）：「**A collection of powerful productivity tools all within an extendable launcher. Fast, ergonomic and reliable.**」
- 行动按钮：「**Download for Mac**」（白色实心，带 Apple 图标）。次行三行小字按钮：「macOS Tahoe and Apple Silicon required」「Install via Homebrew」「Download V1」——**全部是等宽字体**。
- 实测：H1 64px / 字重 600 / 字体 Inter。

**功能展示的顺序与节奏**

1. 首屏：黑底，中间一颗**发光的红橙色圆点**（品牌 logo 的放大版）在上方，标题居中。下方立刻开始一段**「键盘演示」**——满屏的键帽 `esc F1 F2 … delete`，随后是三行短语「Fast.」「Think in milliseconds.」「Ergonomic.」「Keyboard First.」依次出现。
2. 一段宣言式大字：「**It's not about saving time. It's about feeling like you're never wasting it.**」——情感诉求，不是功能。
3. 「**There's an extension for that.**」：一个横向滚动的扩展卡墙（Linear / Google Translate / Spotify / Arc / TinyPNG / 1Password / JIRA / Slack / Zoom / Notion / Obsidian…），每张卡一个彩色插画 + 一句功能说明。鼠标可拖。
4. 「Meet your new virtual assistant」：Raycast AI，一整块**可交互的 launcher 界面**（左边聊天列表，右边 AI 面板，写着「Check Linear for tasks assigned to me and create a task in Things for each one.」→ 然后逐条执行「Fetching assigned tasks」→「Fetching issue details 5」→「Create Things task 5」）。**把 AI 执行过程一步步演出来**。
5. 「Built for professionals like you.」：**头像 + 姓名 + 头衔 + 一句话**的三列推荐墙（Guillermo Rauch / Marques Brownlee / Koen Bok / Adam Wathan / Wes Bos / …），下面还有「Favorite Feature:」标签（如 AI Chat、Notion Search）。
6. 「Don't repeat yourself.」：Snippets / Quicklinks / Clipboard History / Calculator / Window Management 的**键帽 + 快捷键组合**（⌘ ⇧ L）排版。
7. 「What else can Raycast do?」：一段清单式的排比句（notes / flights / convert anything / search files / run scripts / windows / translate / block distractions / find text in screenshots / insert emojis）+「And much, much more.」，再跟一块 Notes & 任务清单的真实界面。
8. 「Stay in the loop.」：Slack（37k members）/ X（90k followers）两个社区入口 + 一串博客/视频卡片标题。
9. 「Build the perfect tools.」：**开发商故事**——一个 4 格不对称网格（Cross-platform / Built in UI / Batteries included / Publish to the Store），每格一句解释 + 一个「Learn more」。
10. 一块**全屏的 Mac 键盘俯视图**（QWERTY 键帽 + fn/control/option/command 标注）——把「键盘优先」这件事物化成一张渲染图。这是全站第三次用「键盘」这个物件，收尾也靠它。
11. 收尾：「**Take the short way.**」+「Download and use Raycast for free.」+ 再次「Download for Mac」+ 三行等宽小字（系统要求 / Homebrew / V1）。**和大标题完全对称：开头「Your shortcut to everything.」，结尾「Take the short way.」——首尾同一个隐喻。**

**值得借鉴的手法**

- **一个物件贯穿全站**：从首屏的发光圆点 → 键帽墙 → 快捷键组合 → 整张键盘。同一个隐喻反复出现，形成记忆。
- **把 AI 的执行过程做成动画**：不是「AI 帮你干活」而是把步骤逐条打出来——「Fetching assigned tasks」→「Fetching issue details 5」→「Create Things task 5」。**过程比结论可信。**
- **等宽字体做辅助信息**：`Install via Homebrew`、版本号、快捷键全部用 mono，成本极低但立刻有「工程师做的」味道。
- **情感型副标题**：「It's not about saving time. It's about feeling like you're never wasting it.」——功能页里插一句价值观，节奏会被拉起来。
- **可拖拽横向卡墙**：扩展墙用横向滚动而不是分页，用户会主动滑，停留时间变长。
- **人名字墙**：与其说「被 10 万开发者使用」，不如列 20 个真名 + 头衔。

**高级感来自哪里**

> 来自**「一个极简物件（键帽/圆点）的反复放大」**：它没有用任何复杂的插画或 3D 场景，只把「按键」这一件事做到极致，再配上大量等宽字体的技术细节。

---

## 6. Warp — https://www.warp.dev/

**首屏**

- 主张（原文）：「**The software factory infrastructure platform**」（软件工厂基础设施平台）
- 副标题（原文）：「build on Warp: **factories as code, any model or harness, with evals, benchmarks, and self-improvement built in.**」（刻意用**小写开头**）
- 行动按钮：「**request early access**」（深紫黑实心，4px 小圆角）+「**download warp terminal**」（白底描边）
- 实测：H1 **54px / 字重 400 / 行高 63.7px / 字距 normal**，字体 `azeretSemiMono`（半等宽！）——**用一个半等宽字体做 H1，是它最独特的识别点**。底色是近白的淡紫灰，背景铺了一层**极淡的点阵网格**。

**功能展示的顺序与节奏**

1. 首屏：**上下结构，不是分栏**。左上角是大字标题（占两行），下面一行小写副标题，再下面两个小圆角按钮；然后立刻是一整块 **`[ fig. 1 — the factory ]` 图框**——一个 8×28 的**字符点阵**，用 `▩ ■ ▨ □` 表示 queued / working / waiting / shipped，图例在左下，右下角是实时数字「224 tasks · 51 active · 1,438 PRs shipped」（数字会变，说明是真数据）。**这个「字符点阵 + 实时数字 + 图注编号」的组合是整页的灵魂**——把「软件工厂」这个抽象概念画成了一张可读的仪表盘，且几乎零渲染成本。
2. 「Trusted by 800k+ devs at」客户 logo 条（Google / VMware / ramp / DOORDASH / PELOTON / TEAMWORKS / ANTHROP\C / OpenAI…，灰度、跑马灯式横向滚动——`w-logos-scroll 38s` 一条 CSS 动画）。
3. 「Your software factory, defined in code.」：**左侧文件树（factory.yaml / agents / automations / runners / skills / webhooks / scorers / benchmarks）+ 右侧带行号和逐行批注的 YAML**。批注用蓝色小字挂在代码行旁——像一份注释过的规范书。
4. 「Beyond CI/CD to automating the whole SDLC」：左侧手风琴（Optimized but flexible / Features as code / API, CLI, SDK and MCP / Integrations / Any surface / Evals, self-improvement, and memory），右侧跟进切换的 UI。
5. 「Baked-in measurement and self-improvement」：三张**指标卡**（96% 平均分 / 1.90× 吞吐 / +3.7 分类器…），带迷你折线，全部标注 `[ fig. 2 · factory scorecard ]`。
6. 「Cutting our cost per PR from $80 to $30」：**一个具体的、带数字的客户案例标题**——标题本身就是一个数字结论，不用形容词。
7. 「Warp is enterprise ready」+ 两张客户故事（Rectangle Health / Docker）。
8. 「Open at every layer」：**四层横向色带堆叠**（Layer 01 Any agent / Layer 02 Any model / Layer 03 Your compute or ours / Layer 04 Data lives where you want），最上层淡紫、最下层亮蓝，像一个分层的堆栈图。
9. 「Control your coding agent chaos」：一张控制平面 UI（$18.09 -33% 的成本图 + 右侧「approved — merging」的 agent 卡片）。
10. 「Agents prove their work with computer use」。
11. 「Use Warp everywhere」：三张卡（Factories / Terminal / Agent CLI），其中 Agent CLI 卡里直接放 `$ curl -fsSL … | bash`。
12. FAQ 手风琴（9 条，小写开头、口语化回答：「yes — most teams start with a single low-risk workflow, like dependency bumps or flaky test triage」）。
13. 收尾：「Building a factory for your team?」+「Schedule session」（企业销售 CTA，与前面的 self-serve 区分）。

**值得借鉴的手法**

- **用「图注编号」统一所有配图**：`[ fig. 1 — the factory ]`、`[ fig. 2 · factory scorecard ]`、`[ fig. 3 · open at every layer ]`。所有可视化都有编号，像一篇技术论文。这是**零成本的高级感**。
- **字符点阵当主视觉**：不用 3D、不用插画、不用视频，只用 `▩ ■ ▨ □` 和一个小色卡图例 + 一行实时统计，就讲清了「工厂在跑」。**这是整份调研里「性价比最高」的一招，NPIE 完全可抄方法**（比如用 `■` 表示 running 的会话、`□` 表示 idle）。
- **YAML 带旁注**：代码不裸放，每一行旁边挂一句人话解释，非工程师也能读懂，工程师会觉得「他们懂」。
- **标题里放数字**：「Cutting our cost per PR from $80 to $30」——把案例结论前置成标题。
- **半等宽字体做 H1**：`azeretSemiMono` 立刻让它区别于所有 Inter 网站。
- **分层色带**：用横条的颜色深浅表达「开放程度」，是最省字的结构图。
- **FAQ 写得像人话**（小写开头、直接说 "no." / "yes —"），反而显专业。

**高级感来自哪里**

> 来自**「工程文档的美学」**：图注编号、半等宽字、ASCII 点阵、带批注的 YAML——它把自己做旧成一份严肃的规范书，而不是一个营销页。

---

## 7. Zed — https://zed.dev/

**首屏**

- 主张（原文）：「**Tools for building software together**」（一起构建软件的工具）
- 副标题：首屏**没有传统副标题**，取而代之的是两块产品卡的文字：——左边「**Zed**」+「Est 2021」+「**The world's fastest IDE. Open source.**」，右边「**Delta**」+「Est 2026」+「**A code forge built for agents.**」
- 行动按钮：「**Download Z**」「**Download D**」（都用各自产品色：Zed 蓝、Delta 红；底色 8% 透明、描边 25% 透明）
- 实测：H1 **44.8px / 字重 340**（极细！）/ 衬线斜体字体 `writer` / 字距 -0.896px。

**功能展示的顺序与节奏**

1. 首屏背景是一张**极细的浅灰网格纸**（不是纯色、不是渐变），H1 用**衬线斜体**横跨，左右各一条细横线。下面并排两块**真实编辑器窗口截图**（左边 Zed 打开 `sum_tree.rs`，右边 Delta 的 PR 讨论），每块窗口下方挂一条产品条（logo + 名字 + 口号 + 下载按钮）。
2. 「Trusted by world-class developers & industry leading teams」+ 6 个 logo：NVIDIA / ANTHROP\C / Apple / ATLASSIAN / ramp / Vercel（**ANTHROP\C 的 O 被写成反斜杠**——这是 Anthropic 官方 wordmark 的写法，不是 Zed 的创意）。
3. 「A code forge built for agents」：左侧是**四条手风琴式要点**（Share Agents Instead of Diffs / Keep Code and Context Together with DeltaDB / Review in Context / Pick Up Work on Any Machine），默认只展开第一条，点击其余条目会展开说明文字（行末是 `+` / `−` 符号，实测点击可展开）；右侧是一整块**带悬浮菜单的真实 UI**（Thread 菜单展开，选项 Copy Link / Invite by email / Only people invited / Everyone at Zed）。**右侧图片是固定的，不随点击切换——它靠手风琴的展开动作提供交互感，成本比「点左换右」低得多。**
   再往下是三栏小字（Delta Desktop / Delta CLI / DeltaDB）。
4. 「Built with ultimate care」：左侧四个功能行（Language Server Protocol / Native Git Support / Debugger / Text and Line Manipulation），右侧一个**终端窗口**（`cargo test --all` 的输出）。下面是 **8 个能力方块**（Remote Development / MultiBuffer Editing / Vim & Helix modes / Dev Containers / Syntax-aware Selections / Inlay Hints / Built-in REPL / CLI）。
5. 「Zed builds tools developers love」：三张卡（Agent Client Protocol / GPUI / Tree-sitter），下方一排**四个统计数字**（Forks / Stars / Contributors / PRs merged last month），我抓取时还是 `0`（数据异步加载未完成），说明它们是**真实拉取**而不是写死的。
6. 「Growing extensions ecosystem」：**扩展列表**（HTML / Git Firefly / TOML / Java / Catppuccin / Dockerfile / SQL / PHP / Vue / Ruby / …），每行：图标 + 名字 + 下载量 + 一句能力说明。像一个真的插件市场。
7. 博客卡片 3+3 两行（Zed 与 Delta 各三个，带日期）。
8. 收尾：**两个品牌方块并排**（橙红圆角方块里一个三角形 + 黑白圆角方块里一个回形），下面「**Get started with Zed and Delta**」+ 一句「Build software together, with your team and your agents.」+ 双下载按钮。

**值得借鉴的手法**

- **网格纸背景**：不是纯白也不是渐变，而是一层极淡的工程网格线（配合细十字定位符）。**成本极低、气质极强**，而且暗示「这是编辑器/工具」。
- **衬线斜体 H1 + 极细字重（340）**：一个开发工具用「书籍/杂志」的排版语气，反差感极强。
- **左侧手风琴 → 右侧固定大图**：四条要点只展开文字、不换图。比「点左换右」便宜得多，但仍然让人有「点了有反应」的满足感——**对预算有限的落地页，这是最划算的交互**。
- **产品条（Product strip）**：把 logo + 名字 + 一句 slogan + 下载按钮做成一条「标签条」，贴在每个产品截图下面，解决了「一个公司多个产品」的表达难题。
- **能力方块网格（8 格）**：把长尾功能压缩成 8 个等高格子，不展开、不啰嗦。
- **扩展市场式的列表**：用「名字 + 下载量 + 一句话」的真实数据表，比图标墙可信。
- **收尾用两个图形符号而不是文字**：视觉记忆点。

**高级感来自哪里**

> 来自**「纸质/印刷质感」**：网格纸、衬线斜体、细分割线、极细字重——把 IDE 官网做成一本文艺技术刊物，而不是一块屏幕。

---

## 8. Payload — https://payloadcms.com/

**首屏**

- 主张（原文）：「**The Agentic Content Framework**」（智能体内容框架）
- 副标题（原文）：「**Move from intention to implementation faster with the AI-ready, open-source framework to help you build anything.**」
- 行动按钮：**两个非典型按钮**，上下叠放、等宽——「`npx create-payload-app`」（行首有 `$` 提示符、带复制图标）和「**Get a Demo**」（带 ↗ 箭头）。**主 CTA 是一条可以直接复制的命令**，这是开发者产品的正确做法。
- 实测：H1 64px / 字重 500 / 字距 **-3.2px**（非常紧）/ 字体 `untitledSans`。

**功能展示的顺序与节奏**

1. 首屏：三分构图。左侧大字 + 命令条；中右是一整块**三窗叠放的编辑器截图**（左边 VS Code 文件树展开 `collections/` / `globals/` / `payload.config.ts`，中右是 Payload 后台的一篇文章编辑界面，标题栏写着「Payload: The best way to build something you truly own」——这是后台界面里的示例内容，不是 Payload 自己的 slogan）；背景是一条**斜向的深蓝-金色渐变光带**（全页唯一的彩色装饰）。
2. 客户 logo 条（Microsoft / ASICS / Blue Origin / Hello Bello / Tekton …，灰度）。_注：这一条文字是从页面 DOM 里读到的客户名，logo 图本身在首屏下方，没有逐一目视核对图像。_
3. 「**Code-first for builders. Content-first for marketers.**」——一句话同时对着两个受众说话。
4. 「Use Payload to power content-rich applications」：**四个用例的 tab**（Headless CMS / Headless eCommerce / Enterprise App Builder / Digital Asset Management），选中项高亮，下方是一堆**漂浮的产品截图拼贴**（后台、代码、移动预览、卡片列表），像桌面摊开的一堆窗口。
5. 「From indie developers to Fortune 500 companies…」：**五条客户引述**横排，每条一个真人头像 + 姓名职位 + 「Case Study」链接。
6. 「FULLY-TYPED. AI-READY.」（全大写小字）+ 一句**左栏的三行标题**：「Define your schema in code, and get a full backend.」（源码里每个词各包一个 `<span>`、强制三行断行）；左栏下方是四个**手风琴条目**（Next.js Native / Visual Editing / RAG + Vector Embedding / Define your schema in code），默认展开第一条并带「Learn more →」；右侧是一大块留白/图表区。**左侧窄栏（约 1/4 宽）+ 右侧大片墨色，是它这段的构图。**
7. 「We're building a better way.」：一段长文宣言——「Open source isn't just a feature—it's freedom. Freedom for everything from freelance projects to large-scale enterprise needs…」——最后收束到「With Payload, finally build something you truly own.」+ 双 CTA。
8. 收尾 footer 背景是一个**巨大的、被裁切的「Payload」字样**（灰黑）——与 Cal.com 手法相同。

**值得借鉴的手法**

- **命令条当主 CTA**：`$ npx create-payload-app` 直接可复制。对开发者来说，这比「Free trial」有用一百倍。**注意它给了两个入口但只有一个视觉重点**：命令条是实心块，Demo 是描边。
- **斜向渐变光带做背景**：只在首屏，只一条，斜 45°，深蓝→金。不用图片、不用 3D，却让纯黑首屏有了空间感。CSS `linear-gradient` 即可复刻这种「光」的感觉。
- **一句话对两个受众**：「Code-first for builders. Content-first for marketers.」——产品有两类用户时，用对仗句一次说清。
- **窄栏大标题 + 右侧大留白**：把一句长标题塞进左侧 1/4 宽的窄栏里强制三行断行，右边留一大片黑。**留白本身就是构图元素**，不需要任何图。
- **用例 tab + 截图拼贴**：四个用例共用一个版式，切换只换图，维护成本低。
- **footer 的巨型裁切字**：再次出现（与 Cal.com 同一手法），说明这是「高级感」的通用廉价手段。
- 全站 **0 圆角**（`radius: 0` 大量出现）——**直角**是它「硬核/工程」的语气来源。

**高级感来自哪里**

> 来自**「直角 + 命令条 + 超紧字距」的硬派排版**：整个站点没有一个圆角按钮，用一条可复制的命令代替「立即注册」，再配一条斜向光带，显得既克制又有技术自信。

---

## 9. Cursor — https://cursor.com/（中文站 https://cursor.com/zh）

**首屏**

- 主张（中文原文）：「**Cursor 是您的编程智能体，助您构建雄心勃勃的软件。**」（英文站是「Cursor is your coding agent for building ambitious software.」）
- 副标题：无独立副标题，主张句即全部。
- 行动按钮：「**下载 macOS 版本 ⤓**」（深橄榄黑实心胶囊）+「**申请演示 →**」（浅米色胶囊）
- 实测：H1 **26px / 字重 400 / 行高 32.5px / 字距 -0.325px**——**这是十个案例里唯一「首屏标题只有 26px」的**，它把大小让给了下面的产品 demo。整体是**米白/暖灰底 `rgb(247,247,244)`**、深橄榄黑文字 `rgb(38,37,30)`，字体 `CursorGothic`。

**功能展示的顺序与节奏**

1. 首屏：米白底，一句黑体大字，双胶囊按钮。下方是一整块**产品界面 demo**（左侧任务列表「构建落地页 / Reading docs / 规划 Mission Control / 待审查 3 / PyTorch MNIST 实验…」，中右是编辑器 + 一个 `http://localhost:3000` 的浏览器预览窗口）。带一行无障碍说明「This element contains an interactive demo for sighted users…」。
2. 客户 logo 条（Stripe / Samsung / Linear / NVIDIA / Figma / ramp / DECAGON / Adobe）。
3. 「**让智能体把创意变成代码** / 把任务交给 Cursor，加快开发速度，而您则专注于决策。」：左文右图（编辑器里正在生成 Mission Control 界面）。
4. 「**自主工作，并行运行** / 智能体使用各自的计算机端到端完成功能、测试和演示，供您审查。」：左图右文。
5. 「**覆盖所有工具，贯穿每一步** / Cursor 可在您的终端中运行、在 Slack 中协作、并在 GitHub 中审查 PR。」：中间一个终端浮窗，`$ agent` + `/restart` 命令。
6. 「将工作交给 AI 队友」：一个空的卡片位（截图未加载）。
7. 「**构建软件的全新方式**」：**六条真人引述**，每条带姓名职位（Dana Hu / Jensen Huang / Aaron Katz / Patrick Collison / shadow / Greg Brockman），两列排布。**把黄仁勋、Greg Brockman 放进来**是它最贵的一张牌。
8. 「**始终保持前沿**」：三张能力卡（为您的任务筛选最佳模型 / 用于生成的原型构建 / 打造经久不衰的软件）。
9. 收尾：「**立即试用 Cursor。**」+「下载 macOS 版本」。

**值得借鉴的手法**

- **暖白底而不是纯白**：`#f7f7f4` 米白 + `#26251e` 深橄榄，全套设计围绕「纸」的色温。开发工具里极少见，一眼就记住。
- **全站胶囊化**：所有按钮都是 `border-radius: 9999px` 的胶囊，圆润、克制、不用阴影。
- **首屏即 demo**：不是一张静态截图，而是一块**标注了是交互 demo 的真实界面**（还写了无障碍说明）。这是一种「我们不怕你玩」的自信。
- **左右交替的分栏**：文-图 / 图-文 / 文-图，节奏有呼吸感，不会一路同侧。
- **引述墙请真大佬**：六条里两条是行业顶级人物的原话 + 职位。**宁少勿滥**——6 条真名 > 20 条匿名。
- **中文站做了本地化**：文案不是翻译腔（「而您则专注于决策」），排版也按中文重新调过。

**高级感来自哪里**

> 来自**「纸质色温 + 全胶囊几何」**：没有一处纯黑纯白，暖白底上的深橄榄文字像印在纸上；加上首屏那块敢于被玩的产品 demo，显得松弛又自信。

---

## 10. Clerk — https://clerk.com/

**首屏**

- 主张（原文）：「**Everything you need for authentication**」（认证所需的一切）
- 副标题（原文）：「**More than APIs. The complete user layer for modern apps.**」
- 行动按钮：**没有传统 CTA**！取而代之的是右侧一颗**「Copy prompt」黑色胶囊**，左边是一个浮动的产品选择器（Clerk 图标 + Claude/Codex/Cursor 的小圆标），配合顶部黑条——左边「**Configure Clerk with your agent**」，右边「Install the MCP ▸」。首屏正中间是一块**真实的注册表单 UI**。
- 实测：H1 56px / 字重 700 / 字距 **-1.96px**（-0.035em，极紧）/ 字体 `geistNumbers, suisse`。全站典型圆角 `9999px` 胶囊 131 处、`12px` 32 处。

**功能展示的顺序与节奏**

1. 首屏：左上大标题，右侧「Copy prompt」，下面一个**四 tab 的大展示板**（User Authentication / Multi-tenancy / Enterprise Authentication / Agent Authentication），每个 tab 内是一块真实可看的 UI（注册表单、用户按钮、用户资料）。整块展示板是一个**白色圆角大卡**，嵌在 `#f7f7f8` 的浅灰底上。
2. 黑底区块「**Auth that keeps evolving**」：**12 张深色小卡**排成 4×3（Multifactor Authentication / Fraud and Abuse Prevention / Advanced security / Session Management / Social Sign-On / Bot Detection / Email and SMS OTP / Magic Links / Passwords / API Keys / Clerk CLI），每张卡里放一小段真实 UI（被拦截的邮箱列表、设备信息三个字段「MacBook Pro」「Chrome」「San Francisco, CA」、验证码短信…）。**这是全页最密的一块，也是最显功力的一块**：12 张卡里没有一张是插画，全是 UI 片段。
3. 白底「**Everything your B2B SaaS needs**」：三张小卡（Custom roles / Auto-join / Invitations）+ 一张「Organization UI Components」卡。
4. 「**Agents build faster and more securely with Clerk**」：一整块**终端命令流**——`$ npx clerk@latest init` / `$ clerk doctor` / `$ clerk config pull` / `$ clerk impersonate` …，等宽字体滚动。中间夹着灰色说明文字。
5. 黑底：「Build with SDKs for modern frameworks」+「Integrate with the tools you love」，两栏，每栏下面一排框架 logo（空白占位）。
6. FAQ 手风琴（6 条，每条约一行，右对齐的 `⌄`）。
7. 「Trusted around the world」：一段「加入 Clerk 的客户和开发者」的文字 + Trustpilot 评分条 + 一排客户 logo（Meta / Browserbase / Inngest / David AI / Braintrust / Durable / OpenRouter / Higgsfield / Upstash / Samaya AI / Consensus / Cartesia）。
8. **推特引述墙**：十几条真实推文卡（Guillermo Rauch / WebDevCody / Theo - t3.gg / Parth Gupta …，带头像、handle、原文），其中一条被单独放大成一张带渐变底的大卡。
9. 收尾即 footer（没有第二个大 CTA，因为它首屏的 CTA 已经是「让 agent 帮你接」）。

**值得借鉴的手法**

- **CTA 创新为「Copy prompt」**：不让你注册，而是给你一段可以直接丢给 AI 的提示词（`Add Clerk auth to my app: clerk.com/SKILL.md`）。**这是 2026 年开发者产品最聪明的一招**——它承认用户根本不点按钮了。
- **顶部一条细黑横幅**（左「Configure Clerk with your agent」· 右「Install the MCP ▸」）——一条 40px 高的全宽条，几乎零成本地把「我们支持 agent」放在最显眼处。
- **12 张深色小卡的密排**：把「功能全」这件事用密度表达，而且每张都有真实 UI 片段。它敢密，是因为每张都有信息。
- **浅灰底 + 白色大卡**的嵌套：`#f7f7f8` 底上浮一块纯白圆角卡，制造极浅的层次，不用阴影也不用边框。
- **黑/白区块交替**：白（首屏）→ 黑（12 卡）→ 白（B2B）→ 黑（SDK）→ 白（FAQ）。整页靠明暗切换分段，比分割线有力得多。
- **终端命令流当功能展示**：`clerk doctor` / `clerk impersonate` 这些子命令本身就是产品能力的清单。

**高级感来自哪里**

> 来自**「几乎不用营销语言」**：首屏直接把真实注册表单放出来当主视觉，CTA 是一句可复制的 prompt，功能靠 12 张 UI 片段堆密度——它显得高级是因为它**看起来像一个产品页，而不是一个广告页**。

---

## 11. Vercel — https://vercel.com/

**首屏**

- 主张（原文）：「**Agentic Infrastructure**」（智能体基础设施）
- 副标题：**不是一句话，而是右上角三行右对齐的短句**：「For coding agents」「To ship apps and agents」「Automated by agents」——**用三行短句代替副标题**，且右对齐。
- 行动按钮：「**Deploy now**」（黑底胶囊）+「**Talk to sales**」（白底描边）
- 实测：H1 64px / 字重 400 / 字距 **-3.84px**（-0.06em，极其紧）/ 字体 GeistSans；底色 `rgb(250,250,250)`。

**功能展示的顺序与节奏**

1. 首屏：极简三分——左边「Agentic Infrastructure」两行大字 + 双按钮；中间一个**纯黑的巨大三角形**（Vercel 的 logo，占约 200×140px，是全屏最重的视觉元素）；右边三行右对齐的小字。大量留白。
2. 客户 logo 条（Meta / DoorDash / OpenAI / SpaceXAI / The Weather Company / Polymarket），等间距、灰度。
3. 「Build agents on infrastructure that thinks like them」：左一张产品卡（Notion 的聊天界面），右上「Notion powers millions of agent conversations daily on Vercel.」，右下列出 4 条 features（Durable Orchestration / Sandboxed Environments / AI Model Gateway / Fluid Compute）。
4. 「Ship apps that scale from zero to millions instantly」：同样的版式，换成 Zapier 的案例（「Zapier serves over 100 million monthly website visits on Vercel.」）+ 4 条 features（Global Delivery / Deployment Environments / Serverless Functions / Web Application Firewall）。
5. 「Host platforms that serve every customer」：第三个同构块（配图是一张 Mintlify 的移动端界面，浅色/深色两套 `-light` / `-dark` 图按配色切换）。
6. 「Recently shipped」：一排新功能条目（Connect / Passport / eve / Vercel CI / Sandbox…）——**把 changelog 搬进首页**，用产品更新频率本身当证据。
7. 「Built by you, or your agents」+ CTA（Deploy now / Get a Demo）。
8. footer 的巨量文本链接网格（Agent Stack / Core Platform / Security / Tools / Frameworks / SDKs / Build / Learn / Explore / Company / Legal & Trust / Social）——**十栏**，刻意做得很长。

**值得借鉴的手法**

- **三行右对齐短句代替副标题**：不用一个长句解释自己，而是三行名词短语，右对齐贴在标题对面。**结构感极强**，也省掉了「副标题写什么」的纠结。
- **一个纯黑几何体当主视觉**：三角形，无渐变、无描边、无动画。这是「少即是多」的极端样本——什么都不画，只画一个形状。
- **极紧字距（-0.06em）**：64px 字配 -3.84px 字距，几乎贴在一起。这是 Vercel 的招牌。
- **同构的功能块**：三个功能块版式完全一致（左图 + 右文案 + 4 条 features），只换客户和内容。**复制粘贴式的一致性本身就是高级感**。
- **只用一个客户案例数字当证据**（「Zapier serves over 100 million monthly website visits on Vercel.」「Notion powers millions of agent conversations daily on Vercel.」），不堆砌。
- **把 changelog 摆到首页**：「Recently shipped」一整块新功能列表。对「迭代快」这个卖点，列出发版记录比写在文案里更有力。

**高级感来自哪里**

> 来自**「极端的减法」**：一屏只有一句话、一个黑三角、三行小字。没有任何装饰，靠比例、留白和极紧的字距撑住。

---

## 12. Framer — https://www.framer.com/

**首屏**

- 主张（原文）：「**Framer is the pro website builder with a world-class design agent**」（Framer 是拥有世界级设计智能体的专业网站构建器）
- 副标题（原文）：「**Build your website with agents and make it your own on an editable design canvas.**」
- 行动按钮：「**Get started for free**」（白底，蓝字 `rgb(0,0,238)`——注意是浏览器默认蓝的「原始蓝」，一种刻意的反设计）
- 实测：H1 **54px / 字重 500 / 行高 54px / 字距 -2.16px**（-0.04em，紧到几乎相碰），整体纯黑底。

**功能展示的顺序与节奏**

1. 首屏：黑底，左上角大标题 + 白底按钮「Get started for free」+ 一行小字「Connect with」；下方一整块**带发光蓝边的输入框**（「Ask Framer…」，左下角 `Opus 4.8 ▾`，右侧发送/加号/上传三个图标），外面是一层深蓝到黑的径向光晕，右下角一个 `0:36` 时间标（**说明这块是一段 36 秒的演示视频**）。右上角「Black Friday: 50% off Pro, free credits & more」。
2. 客户 logo 条（Duolingo / LICORES / dropbox / Perplexity / minimax / ramp / miro / superhuman）。
3. 「**The website builder for shipping standout sites**」：一整块**Framer 编辑器界面**——顶部 `Canvas ▾` 工具栏、左侧 Pages 树（Home / work / services / about / contact / news）、中间画布是「Haus」这个站点（大标题「HAUS」+ 一张蓝天照片；图上那行小字是我从截图里目视读的，DOM 里没有，故不作引用）、右上角 Publish 按钮 + 协作者头像。下方三栏小字：「Start with the agent」「Refine on the canvas」「Publish complete sites instantly」。
4. 「**Build your website together with agents**」：右侧 Agent 面板里有一段**真实的 prompt**——「**Add a 3D image ticker to the hero section and write a short introduction about Haus studio.**」，下面标着模型 `GPT 6.1 Sol`；左边是画布上的三张探索缩略图（Exploration / Big Intro / Side Nav）。
5. 「Not just vibes, a full platform」：**八格产品能力网格**（CMS / Authentication / Localization / SEO / Hosting / Security / A/B Testing / Analytics），每格一个迷你 UI（CMS 那格是**真实的文章列表**：标题 / 状态 / 分类 / 封面，「Designing calmer interfaces inspired by nature · Inspiration · Live」）。
6. 「Shipped with Framer」+「Trusted by teams shipping big sites」：客户作品墙。
7. 「Explore the marketplace」：一个**应用市场界面**的完整截图（Templates 分类、搜索框、卡片网格）。
8. 收尾：「**Your next idea starts here**」+ 输入框（直接输网址开始）。

**值得借鉴的手法**

- **首屏主视觉 = 一个输入框 + 一段 36 秒演示视频**：不是截图，是一个「Ask Framer…」的输入框，带发光蓝边 + 径向光晕，右下角一个 `0:36` 时间标（说明它是视频）。它把「AI 帮你做网站」这个抽象承诺，变成用户已经熟悉的那个动作。
- **prompt 写得像真的**：「Add a 3D image ticker to the hero section and write a short introduction about Haus studio.」——**具体到「3D 图片跑马灯」「Haus studio」这种细节**，比「AI 强大」有力一百倍。这是最容易抄、也最容易被忽略的一招。
- **八格能力网格**：长尾功能全部压缩成等高格子，每格一个迷你 UI（CMS 显示真实文章列表、Localization 显示语言下拉…）。**格子越多越显平台感，但每格必须有内容**。
- **收尾用输入框**：最后一屏不是一个按钮，而是一个「输入你的想法」的框。把转化动作变成创造动作。
- **蓝色用的是浏览器默认蓝 `rgb(0,0,238)`**：一种刻意的「未设计感」，在满屏精心调配的品牌色里反而显眼。
- 圆角统一 8px，几乎没有阴影。

**高级感来自哪里**

> 来自**「把承诺做成一个可以点击的控件」**：整站反复出现输入框、聊天窗、画布，用户看到的不是「我们能做网站」，而是「这就是做网站的那个界面」。

---

## 13. Ollama — https://ollama.com/

**首屏**

- 主张（原文）：「**Ollama is the most popular way to build with open models.**」
- 副标题（原文）：「**Access the latest open models with complete privacy locally or in the cloud. Your prompts are never stored or trained on.**」
- 行动按钮：「**Get started**」（黑色圆角胶囊）+「Download」（导航栏）
- 实测：H1 只有 **22px / 字重 500**（比副标题的 20px 只大 2px！），纯白底、无衬线、**左侧几乎没有装饰**，整屏只有文字 + 三个数字 + 两行客户 logo。

**功能展示的节奏**

1. 首屏：白底、左对齐、**巨大留白**。一句话主张 + 一段副标题 + 一个黑色按钮。没有任何产品截图！
2. 下方三个数字：**9M+ installs a month / 1B+ model downloads / 200T+ tokens served**——字号 30px / 字重 500 + 12px 灰色标签。
3. 再下方 12 个客户 logo（Apple / NVIDIA / Microsoft / Meta / intel / NASA / IBM / Nike / Visa / Mercedes…），两行六列布局，灰度。
4. 然后就结束了——footer。

**值得借鉴的手法**

- **首屏不放产品截图**：在所有人都把大截图怼在首屏的时代，Ollama 只放一段字。这是一种「品牌足够强才敢」的做法，但**对新产品是危险的**（NPIE 不宜照搬）。
- **三个数字当第二屏**：9M+ / 1B+ / 200T+，30px 数字 + 12px 灰标签，对比悬殊。**数字是最便宜的信任状**。
- **一句话主张 = 定位陈述**：「the most popular way to build with open models」——用「最流行的」而不是「最好的」，是一个可验证的定位。
- **极致的白**：没有渐变、没有网格、没有插画，连 H1 都和正文差不多大。

**高级感来自哪里**

> 来自**「敢空」**：整屏只有两段字和一个按钮，把「自信」直接做成版式。但它是靠已有的品牌势能（188.5K GitHub stars）撑的，不建议新产品模仿。

---

## 抓取情况与排除名单

**成功抓取（13 个页面，全部为真机渲染 + 整页截图）**：12 个主案例 —— Linear、Resend、Supabase、Cal.com、Raycast、Warp、Zed、Payload、Cursor、Clerk、Vercel、Framer；另有 1 个极简反例 Ollama。

**主动排除的候选**：

| 站点                      | 原因                                                                                                        | 是否打开验证 |
| ------------------------- | ----------------------------------------------------------------------------------------------------------- | ------------ |
| continue.dev              | 已被 Cursor 收购，首页只剩一页公告（首屏 H1「Continue has joined Cursor」），无落地页可分析                 | 已抓取，确认 |
| Tremor (tremor.so)        | 设计偏中规中矩（浅色卡片 + 组件示例），且页首横幅已声明「Tremor is joining Vercel」，代表性不足，未纳入正文 | 已抓取，确认 |
| Anthropic (anthropic.com) | 首页是新闻/研究聚合页（H1 为「AI research and products that put safety at the frontier.」），不是产品落地页 | 已抓取，确认 |
| arc.net                   | **未抓取**（未验证是否仍在维护），不作结论                                                                  | 未抓         |
| OpenAI Codex              | **未抓取**（推测入口在 chatgpt.com，需登录），不作结论                                                      | 未抓         |

**技术备注**：所有页面均用 headless Chromium 以 1440×900 视口渲染，等待 5–7 秒让入场动画与懒加载完成，再提取 DOM 文案与 computed style（字号/字重/字距/行高/颜色/圆角/阴影数量），并截整页图人工核对。`web_fetch` 工具当前因后端额度问题不可用（HTTP 402），故改用 curl + Chromium 直连。

**引文核验**：全文 198 条英文引文用脚本回原文做了子串匹配，剩 11 条未逐字命中，原因均已查明、不是编造：

- 箭头/符号字形差异（`Explore Enterprise ›`、`Read docs for React →`、`Install the MCP ▸`、`Learn more →`）——文字对，符号在内层 SVG 里；
- Vercel 的三个 h2（`Host platforms that serve every customer` / `Recently shipped` / `Built by you, or your agents`）——已在其 rendered HTML 的 `<h2>` 里逐字确认，只是 `innerText` 抓取时被流式渲染跳过；
- Cal.com 的 H1 被内嵌组件切成片段（`Where` / `people` / `find` / `the time to meet`），组合后即原句；
- Payload 的 `npx create-payload-app`——行首的 `$` 是视觉提示符，不是文本节点；
- Cursor 的英文原句单独从 `https://cursor.com/en` 抓取确认。

---

# 第二部分：给 NPIE 的设计原则

## 5 条「可以直接用在 NPIE 上的设计原则」

**1. 首屏的「文字层」只留一句话 + 一行副标题 + 一个主按钮；图可以铺满，字不能多。**
证据：Vercel 首屏的文字只有「Agentic Infrastructure」+ 三行右对齐短句 + 两个按钮，其余全是一个黑三角；Linear 首屏文字层只有一句主张 + 一行副标题 + 一个「Sign up」，产品界面从标题下方就开始铺满整屏。**没有一家在首屏塞第二段解释。**（反面样本：Cal.com 首屏信息量最大，但它把额外信息做成了「贴纸」而不是文字段落。）

**2. 产品截图必须是真界面，且视觉重量大于文案。**
证据：Linear 首屏的 Linear app 界面占满整屏宽度、高度超过标题区；Clerk 首屏直接把「Create your account」注册表单当主视觉；Warp 在标题下立刻接一整块 `[ fig. 1 ]` 实时点阵仪表盘。**13 个案例里，首屏主视觉没有一个是插画或抽象图形**（Vercel 的三角形是唯一例外，那是 logo）。

**3. 给 NPIE 一个贯穿全站的「物件」——建议就是「终端 / 会话」本身，并让它反复出现。**
证据：Raycast 用键帽贯穿（首屏键帽墙 → 快捷键组合 `⌘ ⇧ L` → 结尾整张 Mac 键盘俯视图）；Payload 用「窗口叠窗口」贯穿（首屏三窗叠放 → 用例 tab 里的漂浮截图拼贴）。同一个隐喻出现 3 次以上，用户就会记住。

**4. 主 CTA 用「一条可复制的命令」或「一句可复制的 prompt」，而不是「免费注册」。**
证据：Payload 的首屏第一 CTA 是一条 `$ npx create-payload-app` 命令条（带复制图标，只有上下两条细线，不是实心按钮）；Clerk 干脆把「Copy prompt」（`Add Clerk auth to my app: clerk.com/SKILL.md`）做成首屏唯一的黑胶囊。对开发者，可复制的命令比注册表单有用。

**5. 只用一套字号阶梯 + 一个饱和色，靠灰阶和留白分层；字距要收紧到 -0.02em 以下。**
证据：Linear 64px 字配 -1.408px 字距（-0.022em），全页只有一个荧光黄；Vercel 64px 配 -3.84px（-0.06em）；Payload 64px 配 -3.2px（-0.05em）；Clerk 56px 配 -1.96px（-0.035em）。**松字距是所有「廉价感」最直接的来源。**

## 3 条「常见但廉价的套路，NPIE 应当避免」

**1. 满屏飘浮的 3D 玻璃球 / 流体渐变球 / 粒子背景。**
这类装饰来自模板站（Webflow/Framer 模板），与产品能力零关联，且必须持续渲染，直接踩中 NPIE「不得有持续重绘动画」的性能红线。要做「活气」，用 Resend 那种「一屏一个极慢自转的实体」或 Linear 那种「一条入场淡入」，不要铺满屏。

**2. 「Trusted by 100,000+ developers」配一排假的/泛泛的灰度 logo 墙，且没有任何具体数字。**
对比：Warp 写「Trusted by 800k+ devs at」**再加**具体客户故事（Docker、Rectangle Health）；Vercel 只用一个具体数字（「Zapier serves over 100 million monthly website visits on Vercel.」）；Raycast 在 logo 墙之外**另开一块人名牌**（Guillermo Rauch / Marques Brownlee / Adam Wathan…，带头像和头衔）。**NPIE 没有可对外引用的用户数（`features.md` §4.6），那就别放 logo 墙，改成可核对的结构性事实（「内置 10 个智能体驱动」「8 家代码托管」）——宁可少一块，也不要放一块假的。**

**3. 「AI 赋能 · 一站式 · 全流程提效」这类四字词堆砌 + 功能介绍用「图标 + 两行字」。**
13 个案例里没有一家用「线性图标 + 两行字」做功能展示——全部用真实 UI 片段或代码。图标网格是模板化最明显的信号。Zed 的 8 格能力方块、Clerk 的 4×3 深色小卡之所以不廉价，是因为每格都有真实的终端/UI 片段，而不是一个 icon。**自检方法：把那个图标换成别的项目的图标，读者能发现吗？能发现就说明它在传递信息；发现不了就说明它只是装饰。**

---

## 附：给 NPIE 的落地建议（结构草图）

> 只借鉴方法，不搬任何一家的视觉。
> **本节的事实口径以同目录 `features.md`（严格基于本仓库取证）为准**，不看上游 T3 Code 的宣传语。

1. **首屏**：一句话主张（≤14 字）+ 一行副标题（说清「给谁、解决什么」）+ 一个主 CTA + 一张真界面截图（控制台 + 会话 + 多 provider 面板）。
   - CTA 只能用真实存在的入口：**`npx @npie/cli@latest`**（`README.md:75`，首次运行会拉源码、装依赖、构建服务端，之后复用）。**不要写「下载 macOS 版 / App Store / TestFlight / Docker 镜像」**——`features.md` §4.8 明确：本仓库只有源码归档，没有二进制发布通道。
2. **信任条**：**不要放「50 万用户」**（`features.md` §4.6：那是上游 T3 Code 的数字，且仓库内无可核对指标）。可用的替代表述是**可核对的结构性事实**：
   - 「MIT 开源，可自行部署」（`LICENSE`）
   - 「内置 **10** 个智能体驱动 + 任意 ACP 智能体」（`builtInDrivers.ts:33-45`）
   - 「**8** 家代码托管、**5** 个 issue 追踪器、**4** 档权限、**10** 种界面语言」（`features.md` §5.3）
   - 若必须放第三方 logo，只放**技术栈**（React / Electron / Expo / Effect / Rust），不要放「客户 logo」——本仓库没有客户授权。
3. **三个功能块**（同构版式，左文右图 / 右文左图交替）：
   - ① **一个控制台驱动你已装的智能体**（不训练模型、不转售 token —— F01，这是最干净的差异点）
   - ② **Web / 桌面 / 移动三端同一会话**（`apps/web`、`apps/desktop`、`apps/mobile` 三个客户端都在本仓库；同一会话跨端续接属于 F 系列里需核对具体条目的能力，写文案前先查 `features.md`）
   - ③ **远程可达**：LAN 直连 / Tailscale / SSH —— **不要写 Npie Connect 托管隧道**（`features.md` §4.4：本仓库默认不带 relay 与 Clerk，Connect 入口全关）。
4. **一块代码 / 终端**：真实的启动命令 + 一行 ACP 协议说明（学 Warp 的「YAML 带旁注」）。真实命令从 `README.md` 取，不要编。
5. **一段引述**：**本仓库没有可引用的用户证言**。与其编造，不如换成**上游出处声明**（学 Payload 的坦率）：「嗯哌是 T3 Code 的 MIT 开源分支，上游架构与大部分能力来自 T3 Code 团队，品牌与本地化由本仓库维护。」（`README.md:137` 原文口径）——**这比编 3 条假证言高级得多。**
6. **收尾**：一句短句 + 主 CTA + 「MIT 开源，代码在你手里，可自托管」的声明。

**避坑清单（写作时自检）**

- 有没有一句超过 30 字的副标题？删。
- 有没有一个「图标 + 两行字」的功能块？换成界面截图。
- 全页饱和色是否超过 1 个？超过就砍。
- 每屏是否都有东西在动？如果有，砍到只剩 1–2 处。
- 主 CTA 是不是「免费注册 / 立即体验 / 下载 App」？换成源码启动或阅读 README。
- **每个数字都回 `features.md` 查一遍**：用户数、star、下载量、语言数、托管数、issue 数、权限档——凡是它标了「不要写」的，一律不写。

---

## 附录：核验方法与可信度说明

这份文档里的每一条「原文」，都是从**页面渲染后的 DOM 文本**里读出来再抄进来的，不是凭记忆。核验过程：

1. 用 headless Chromium（Chrome for Testing 1228）以 1440×900 视口打开每个页面，等待 5–7 秒；
2. 全文滚动一遍（每次 800px、停 420ms）触发入场动画与懒加载，再回顶部截图；
3. 用 `document.body.innerText` 取纯文本，用 `getComputedStyle` 取字号 / 字重 / 字距 / 行高 / 颜色 / 圆角 / 阴影；
4. 写完初稿后，**用脚本把文档里所有 `「...」` 引号内的句子抽出来，逐条回原文里做子串匹配**，不匹配的人工复核、改掉或删掉。

**因此更正过的几处（初稿有误，已按实际渲染结果改）**：

| 站点    | 初稿写的                                   | 实际是                                                                     |
| ------- | ------------------------------------------ | -------------------------------------------------------------------------- |
| Warp    | 首屏左右分栏                               | 上下结构，标题在上、`[ fig. 1 ]` 点阵图在下                                |
| Zed     | 点左侧条目会切换右侧大图                   | 左侧是手风琴（展开文字），右侧大图固定                                     |
| Payload | 「Define your schema…」是竖排断行的大标题  | 是左栏窄栏里的三行普通标题                                                 |
| Framer  | 首屏是「New chat / Cursor 4.8」输入框      | 是「Ask Framer…」输入框 + 36 秒演示视频                                    |
| Framer  | 有 AI 对话「Could you adjust the timing?」 | 页面无此文案；实际 prompt 是「Add a 3D image ticker to the hero section…」 |
| Cursor  | H1 是大字（未量）                          | 实测 26px / 400，比副标题大一点而已                                        |
| Ollama  | H1 是大字                                  | 实测 22px / 500，只比正文 20px 稍大                                        |
| Cal.com | 「一周邮件」块是左收件箱右预约卡           | 左侧三步手风琴 + 右侧米色块下沿露出 Inbox                                  |
| Raycast | 结尾是「There's no place like home」       | 实际是「Take the short way.」                                              |
| Raycast | 开发商块叫「Built the perfect tools」      | 实际是「Build the perfect tools.」                                         |

**没核到的部分（如实标注）**：

- **动效细节**：我能看到 CSS `animation-name` 和时长（例如 Linear 的 `grid-dot-0-0-upDown`、Supabase 的 `marquee 35s`、Warp 的 `w-logos-scroll 38s`），但**「滚动到第几屏时触发什么」是靠截图对比推出来的**，没有逐帧录屏，个别描述（例如 Linear 截图的入场顺序）标记为观察推测。
- **滚动联动 / 钉住视口**：我搜索了 `position: sticky/fixed` 的大尺寸元素，只有 Cal.com 命中一个 `sticky top-28`；但这不代表别处没有用 JS 驱动的滚动叙事，**JS 驱动的视差/吸附我没有逐站验证**。
- **hover 态、点击态**：只对 Zed 的手风琴做了一次真实点击验证，其余站点的 hover/展开态没有逐一触发。
- **客户 logo 墙**：Linear / Resend / Supabase / Vercel / Warp / Zed / Cal / Clerk 的 logo 是通过截图目视 + DOM `aria-label` 交叉确认的；**Payload 的客户名只从 DOM 文本读到，没有逐一看图核对**。
