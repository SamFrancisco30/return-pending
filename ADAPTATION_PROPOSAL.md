# 已有两集的改编提案（待审，不动成片）

> 2026-11-29。依据《宏观创作纲领》和 `ANOMALY_TRAVEL_V5.md`（草案 3）。
> 原则：优先保留已有的成片、地图、动画、配音、头盔镜头；**不靠只换片头片尾来假装适配**，也**不因为调整基调推翻整集**。
> 每集给两档：**最小改动**和**理想改动**。屏幕文字和对白用英文。

## 两集现状

| | DEATH ROW | Skunk Ape |
| --- | --- | --- |
| 现有成片 | `episodes/file_001_deathrow/FILE001_DEATH_ROW_engine_v4.mp4`，约 4:35，100 句配音 | `episodes/ep01_skunk/EP01_SKUNK_APE_v2.mp4`，6:30，53 句配音 |
| 头盔镜头 | 3 段，都在第二幕（点名、REYES 被带走、MILLER 看见整排转头），**已认可，锁定不动** | 4 段（售票亭、指节印、REYES 枪指 KNOX、战利品墙），用户还没认可 |
| 包装 | 旧的卷宗卡（WAYFARER RECOVERY PROGRAM / FILE 001）、信标回放、回收报告 | ATC 的广告、订单、结算、评价 |
| 和两条标准的差距 | **没有客户**：公司派队伍去找失联的 Team 04，没有付费客户进禁区 | 有客户；问题在基调：企业讽刺太多，没有吓人的地方，探索感弱 |
| 剧本 | `FILE_001_SCRIPT_V4.md`，成片和它有出入（MILLER 最后活着被抬出来） | `SCRIPT_V3.md` 是纯恐怖版，还没制作；按纲领它也要再调（见下） |

纲领恢复了等级和异常装备的 CLASS，所以 DEATH ROW 里的 `RANK A // CAPTAIN` 名牌和 `CLASS II · LIGHT SHIELD` 技能卡**都可以留着**，这比 V5 草案 2 计划的改动少。

---

## 一、DEATH ROW

### 核心问题：客户从哪来

**提案：让 COLE 成为客户。** 他是 Team 04 第四名向导的哥哥（候选名：Team 04 的 **ELI COLE**，客户是 **DANIEL COLE**）。弟弟的队伍一周没有消息，他要求随搜救队一起进去：**"I'll know him."**（我认得出他。）

为什么选 COLE，而不是新加一个客户：

1. **COLE 在成片里本来就是"认人的人"。** 他一路在确认遗体：第二幕空牢房里一具，后来又两具，第三幕死囚区大厅里第四具。把"回收确认员"换成"来找弟弟的家属"，他的每一个动作都有了私人的分量，不用改走位。
2. **他已有的遭遇正好构成客户的故事线。** 他在弟弟的遗体旁跪下的那一刻被换进了牢房，被关在弟弟死去的地方，最后靠向导的计划被换了出来。
3. **信标回放会变得完全不同。** 结尾那段"一个白点在牢房和大厅之间跳了十二次，每次都往门口挪一点"，原来只是 Team 04 的记录；现在是客户的弟弟最后的十二次尝试，而客户刚刚从同一间牢房里出来。
4. **其他办法代价太大。** 比如让当初买镣铐的收藏家亲自跟来，就要新做人物、新录大量台词、改结局。

Team 04 原来那一趟的设定：给一位海上收藏家回收那副镣铐，客户留在船上，四名向导进去，没有出来。这一条只在订单卡上用一行小字交代。

### DEATH ROW · 最小改动

| 类别 | 改什么 |
| --- | --- |
| **剧情** | COLE 是客户（家属），来找弟弟。其他剧情不变：MILLER 重伤被抬出来，Team 04 四人遗体全部带回，镣铐留在原处 |
| **对白**（COLE 重录 3 句，原配音演员） | 第二幕 "One of ours. Gone." → **"Not him."**；第二幕 "Two more of ours. That makes three." → **"Two more. Not him."**（后面 MILLER 接 "Where's the fourth?"，不用改）；第三幕 "Team Four. Gone." → **"...It's him."**，然后他就被换进了牢房 |
| **镜头** | 不动。三段头盔镜头不动；时长尽量不变，新台词按原来的空档录 |
| **HUD** | COLE 的标记改成客户标记（白色加外圈，标签 `CLIENT`），名牌改成 `COLE // CLIENT · NEXT OF KIN`（`cast_ui.mjs`）。其他人的等级名牌、光盾 CLASS II 卡保留 |
| **包装** | 卷宗卡换成 ATC 的 **A 广告**（搜救服务，沉稳的深蓝色调："When someone doesn't come back, we go in after them."）和 **B 订单**（见下）。回收报告换成 **D 结算**。信标回放保留，标题改成 `T04 BEACON // E. COLE // LOCAL LOG`。**E 评价**用一句真实的话，不打星 |
| **工作量** | 约 1 天。重录 3 句 + 广告 2 句（约 120 credits）；广告 1 张图（约 $0.1）；改卡片和 HUD 文字；整集重渲约 28 分钟 |

最小改动的订单和结算：

```
BOOKING ATC-0613-R · CONFIRMED
CLIENT          DANIEL COLE  (next of kin)
DESTINATION     GREYROCK ISLAND PENITENTIARY LAPSE
SERVICE         SEARCH & RECOVERY — GUIDE TEAM 04 (4)
GUIDES          KNOX · FUSE · REYES · MILLER
SPECIAL REQUEST "I go in with you. I'll know him."
                Team 04 original trip ATC-0598 · artifact retrieval · client offshore
```
```
TRIP SUMMARY · ATC-0613-R
CLIENT      RETURNED          Daniel Cole
OBJECTIVE   RECOVERED         Guide Team 04 · 4 of 4 · deceased
GUIDES      RETURNED          Knox · Fuse · Reyes · Miller (wounded)
RECOVERED   Team 04 beacon · local log intact
LEFT IN PLACE   Transfer shackles · CLASS unassessed
```
```
CUSTOMER REVIEW
"He tried twelve times to reach that door. You brought him through it."  — D. Cole
```

**最小改动的不足：COLE 作为客户还是太被动。** 他认人、被换、被救出来，没有一个自己做出的决定，达不到纲领说的"客户真正影响剧情"。他在第二幕还开了枪，客户开枪也需要解释。

### DEATH ROW · 理想改动（推荐）

在最小改动的基础上，补三处，让客户真正参与解开这一集：

| # | 改什么 | 怎么做 |
| --- | --- | --- |
| 1 | **一开始就交代动机** | 第一幕直升机上，REYES 问 "And Team 04?"，原来是 KNOX 答 "That's why we're here."，改成 COLE 答 **"My brother's on Team Four."**，KNOX 接 **"Then he's why we're here."**（新录 2 句）。REYES 也在找失踪的家人，两人在这一刻有了呼应，不用台词点破 |
| 2 | **规则是客户发现的** | COLE 被换进牢房后，他是唯一能看到牢房里面的人。新增一段**客户的随行摄像头镜头**（订单上加一项 `ESCORT CAM`，消费级画质，约 1.5 秒）：牢房墙上一排刻痕，十二组，旁边刻着 `E.C.`。他看懂了弟弟在这里试过什么，说出原来 REYES 那句规则：**"He tried. It takes whoever's closest."**（新录 1 句；REYES 原句 "It swaps with whoever's closest." 删掉或改成她的确认 "Cole's right."） |
| 3 | **最后一步是他自己走的** | 第四幕最后那次换位前，KNOX 说 "Cole. Land running."，改成先给 COLE 选择："Cole. Come to the bars. Right behind him."（新录 1 句），COLE 停顿，然后走过去，站到死囚背后。走位可能要微调（他从后墙走到栅栏的路线），重渲第四幕 |
| 4 | 客户的样子 | COLE 的角色模型换配色（便装外套套着公司发的防护背心），**去掉他在第二幕的开枪动作**，第二幕战斗改由其他四人收尾。重渲第二幕，三段头盔镜头不动 |

- 结局三个结果：客户回来；目标达成（找到弟弟、带回遗体）；向导的代价是 MILLER 重伤。片尾评价用最小改动里那一句，它现在有前面的刻痕和信标回放两处呼应。
- **工作量：约 2 天。** 新录约 6 句（约 250 credits）；新做 1 段客户摄像头镜头（约 $0.5）；COLE 换配色（Blender 半天）；重渲第一、二、三、四幕；包装同最小改动。
- **风险：** 第二幕去掉 COLE 的射击后要重新检查火力是否够（原来是五人收尾）；第四幕微调走位要重跑换位自检（`build_act4.mjs` 自带检查）。

---

## 二、Skunk Ape

### 核心问题

已有一个客户，而且是好客户（行家、读风向、"I'm the goat"、最后一枪）。问题在基调：
1. **企业讽刺太多**：电视台玩笑、"Enjoy your private hunt!"、账单笑点、"Best week of my life"。
2. **不吓人**：第 3 幕大白天整只亮相，节奏匀速，没有安静的地方。
3. **探索感弱**：Mercy Slough 只是一个"有怪物的沼泽"，没有让人想去的瞬间。
4. **向导的专业感**已经不错（读痕迹、只标记不射杀、孢子程序、KNOX 走进枪口），保留。

`SCRIPT_V3.md`（纯恐怖版）解决了第 2 点，但按纲领看又走过了头：船工 DUVAL 的死是为了制造气氛，有"员工当消耗品"的味道；结尾"同样的特殊要求再订一次，加一条空船"是冷讽刺。理想方案会在 v3 的基础上把这两处改回来。

### Skunk · 最小改动（以现有 v2 成片为底）

| 类别 | 改什么 |
| --- | --- |
| **删讽刺对白** | 第 1 幕删 HARLAN "Look at that. I'm on television." 和 HOUND "You're on the insurance record."（他看手环的动作留着，不说话），重排第 1 幕时间 |
| **自动播报** | "You are more than thirty metres from your guide. Enjoy your private hunt!" 改成中性的安全提示 **"Warning. Your guide is more than thirty metres away."**（Trip Band 重录 1 句）。它在客户被抓前响起，冷，但不讽刺 |
| **第 3 幕：不再整只亮相** | 它从泥里只起到肩膀，一截黑色的背和头，看了他们一眼就沉回去（用现有"沉下"动作停在不同深度），重渲第 3 幕 |
| **加一个惊叹的瞬间** | 第 4 幕孢子云刚漫过来时，在傍晚的光里是金色的，像飘着的花粉。REYES 先说 **"...It's beautiful."**，KNOX 接原有的 "Masks. Now."（新录 1 句）。美和危险在同一个画面里 |
| **加一段探索** | 第 1 幕开头气垫船穿过雾线，多给 3–4 秒没有台词的全景：Mercy Slough 在傍晚的光里，柏树、水道、远处倒闭的景点招牌 |
| **声音** | 加低频铺底；三次爆发前先抽空环境声（第 3 幕破泥、第 4 幕扑向 REYES、第 5 幕扑向 HOUND） |
| **修错** | Field Band 时钟 17:13:42 → 17:15:32 |
| **结算** | 删 `Taxidermy deposit: non-refundable`、`Used · 1 priority alert`；其余是事实，保留，包括 `1 hat — retained on site` |
| **评价** | "Best week of my life" 换成真实的一句，回收父亲的那条线：**"My father paid two dollars to see a man in a suit. I saw the real thing."**，五星，去掉再订一次的推送 |
| **工作量** | 约 1 天。新录 2 句（约 50 credits）；不出新图；重渲第 1、3、4v、4t 幕；声音半天；卡片重出 |

### Skunk · 理想改动（v3 按纲领修订为 v3.1）

保留 v3 里真正让它变吓人的手法，去掉冷讽刺，加回惊叹：

| 保留（来自 v3） | 去掉（v3 里过头的） | 新加 |
| --- | --- | --- |
| 怪物只露局部：俯视里是背、气泡、追踪标记；第一视角里是眼睛、手、前臂 | 船工 DUVAL 之死和空船（员工当气氛道具） | 金色孢子云的惊叹镜头（头盔镜头，约 2 秒）：美，然后才危险 |
| **Trip Cam**：HARLAN 手腕上的摄像头，泥里睁开的一只眼；被抓时的一秒 | "Probably the cypress. Continue."（把公司写冷了） | 第 1 幕穿过雾线的探索全景 |
| **它会拔追踪标记**：标记停住不动，所有人盯着它，客户在 30 米外被抓；HOUND 拔出一支空箭 "It's not wearing it anymore."。事故来源是"情报错误"，向导没犯蠢，是被它骗了 | "同样的特殊要求再订一次" + 空船的结尾 | 最后一个镜头：它站在泥里看着船离开，傍晚的光里第一次露出大半个身子，既是威胁也是一种壮观 |
| 安静然后爆发；紧张度曲线 | 战利品墙上的船工耳机（随 DUVAL 一起删） | 评价同最小改动那一句 |

- 片长约 5:30（v2 6:30，v3 5:00）。
- **工作量：约 2–3 天。**
  - 新做第一视角 5 段：Trip Cam 眼睛、Trip Cam 被抓、HOUND 拔出空箭、HOUND 近身搏斗、金色孢子云，约 $2.5。
  - 新录约 10 句，约 350 credits；声音约 300 credits。
  - 重新排位第 3、4t、5 幕（追踪标记停住的长静止、近身搏斗），重渲大部分幕。
  - 地图、人物、特效、3 段原有头盔镜头沿用。
- 制作前先把 v3.1 剧本写出来给你审。

---

## 三、两集共同的包装调整

| 段 | 调整 |
| --- | --- |
| A 广告 | 语气从"讽刺的漂亮包装"改成"专业、神秘、让人想去"。Skunk 的广告已经接近，保留；DEATH ROW 新做搜救版 |
| B 订单 | 只交代客户、目的地、服务、向导、特殊要求；不写笑点 |
| D 结算 | 只写事实。一行一个结果：客户、目标、向导，加上带回和留下的东西 |
| E 评价 | 可选，情绪按当集定。DEATH ROW 是感激，Skunk 是惊叹 |
| 名牌 | 恢复等级：`RANK A // LEAD GUIDE` 这种写法，客户用 `CLIENT` 标记 |

## 四、我的推荐

| 集 | 推荐 | 理由 |
| --- | --- | --- |
| DEATH ROW | **理想改动** | 最小改动只让 COLE 换了身份，客户依然被动，没有真正满足"每集一个客户、客户影响剧情"。理想改动只多 1 天，三段已认可的头盔镜头都不碰 |
| Skunk | **最小改动** | 它已经有一个好客户，缺的是基调。最小改动就能去掉讽刺、补上惊叹和第一次接触的悬念，不花新钱。做完你看了还觉得不够吓人，再上理想改动 |

两集合计（按推荐）：约 3 天，约 $0.6，约 420 ElevenLabs credits。

## 需要你定的

1. **COLE 作为客户（Team 04 成员的哥哥）**，这个方向行不行。
2. DEATH ROW 用最小还是理想改动。
3. Skunk 用最小还是理想改动（理想的话，我先写 v3.1 剧本）。
4. 两集的播出顺序。我建议 **Skunk 第 1 集**（狩猎，介绍公司和三位主角），**DEATH ROW 第 3 集**（严肃，有人重伤；第 2 集留给一个安静的探视）。

---

## 执行记录（2026-11-29，用户批准"按推荐做"）

### DEATH ROW · 理想改动（已做）

- **剧情**：COLE = 客户 Daniel Cole，Team 04 第四名向导 Eli Cole 的哥哥。他不带武器、不开枪（第二幕的战斗由另外四人收尾，自检全部通过）。
- **台词**（新录 6 句，本地听写全部核对过）：
  - 第一幕 FUSE 的 "Four in, none out. My kind of place." 改成 COLE "My brother's on Team Four."：有家属在场，这句玩笑不合适。KNOX 原有的 "That's why we're here." 正好接上。
  - 第二幕 "Not him." / "Two more. Not him."。
  - 第三幕 "...It's him."，然后他被换进牢房。
  - 第四幕：REYES 说出规则后，COLE 自己提出 **"Then leave me in here."**，KNOX 才下令 "Everyone out. Then it swaps Cole."。客户想到了出路，并且选择把自己留在里面。为了让出时间，FUSE 的 "He's riding your shield." 和 KNOX 的 "He will." 删掉，改成 KNOX "On my mark."。
- **新镜头**：第四幕 COLE 一个人在牢房里等那一圈涟漪时，插入他的随行摄像头（ESCORT CAM，1.8 秒）：墙上十二组刻痕和 `E.C.`，镜头转向栅栏外的黑暗大厅。约 $0.34。
- **画面**：
  - COLE 身上加客户标记（虚线圆环），名牌改成 `CLIENT // NEXT OF KIN`。
  - 画面左上角的 `FILE 001 // ...` 改成 `BOOKING ATC-0613-R // ...`。
  - 信标回放的标题改成 `T04 BEACON // E. COLE // LOCAL LOG`。
- **包装**：旧卷宗卡和回收报告换成 ATC 的广告（搜救版）、订单、结算（COMPLETE）、评价（"He tried twelve times to reach that door. You brought him through it."）。
- **没改**：已认可的三段头盔镜头；人物的等级名牌；光盾 CLASS II 卡。

### Skunk · 最小改动（已做）

- **第 1 幕**：删掉电视台和保险两句；船滑进码头那几秒没有台词，镜头拉成全景看这个地方。
- **第 2 幕结尾**："The mud's breathing" 之后虫鸣和环境声全部抽空，只剩泥里冒泡的声音，一直到第 3 幕它破泥而出。
- **第 3 幕**：它只从泥里起到肩膀，不再整只站出来。
- **第 4 幕（彩色）**：孢子云先是夕阳里金色的一片，REYES 说 "...It's beautiful."，KNOX 接 "Masks. Now."。
- **第 4 幕（热成像）**：
  - 自动播报改成中性的 "Warning. Your guide is more than thirty metres away."。
  - 它从 REYES 身后扑出来之前先安静下来；加了低频铺底。
  - Field Band 的时钟改成 17:15:32。
- **第 5 幕**：它从 HOUND 身边的泥里扑出来之前先安静下来；加了低频铺底。
- **结算和评价**：删掉笑点项。评价换成 "My father paid two dollars to see a man in a suit. I saw the real thing."，没有再订一单的推送。
- **新做的工具**：混音器加了 `hush`（爆发前抽空环境声）；合成器加了 `hud: false`（自带 HUD 的镜头按原样放）。
