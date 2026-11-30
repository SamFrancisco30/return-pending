# 第一集 · Skunk Ape 狩猎：成片剧本 v4

> 2026-11-29。**和成片 `EP01_SKUNK_APE_v7.mp4`（6:30）一致。** 对白和时间点从各幕排位文件（`build_act*.mjs` → `timeline_*.json`）的字幕导出，和成片逐字相同。
> - **2026-11-30 更新（B 版，成片 v7）**：孢子规则提前交代。REYES 那句 "It's here..." 提前到 3:08，盖在她自己的头盔镜头上；KNOX 的 "Spore drill" 和 Field Band 插入随之提前约 2 秒。实验记录在 `renders/exp/`（A/B 片段、`gemini_AB.md`）：Gemini 看懂的时间从片段第 31 秒（成片 3:14）提前到第 25 秒（3:08）。
> - **来历**：剧本 v2（第一版成片的底本）+ 宏观纲领之后的"最小改动"（见 `ADAPTATION_PROPOSAL.md`）。v1、v2、v3（没采用的纯恐怖版）都在 git 历史里。
> - **基调**：超自然探险惊悚剧（`ANOMALY_TRAVEL_V5.md` 第 4 节）。不写为了好笑的台词。
> - **语言**：屏幕文字和对白用英文，其余是给我们看的说明。台词清单在 `lines.json`，共 52 句。

## 相对 v2 改了什么

| 位置 | v2 | v4 |
| --- | --- | --- |
| 1 进场 | HARLAN "I'm on television." / HOUND "You're on the insurance record." | 删掉。船滑进码头、引擎熄火那几秒没有台词，镜头拉成全景看这个地方 |
| 2 追踪结尾 | 正常的环境声 | "The mud's breathing" 之后虫鸣和环境声全部抽空，只剩泥里冒泡的声音，一直到它破泥而出 |
| 3 第一次接触 | 它在阳光下整只站起来 | 只起到肩膀，一截黑背和头，看了他们一眼就沉回去 |
| 4 孢子云（彩色） | 黄褐色的云直接漫过来 | 云先是夕阳里金色的一片，REYES 先说 "...It's beautiful."，KNOX 才说 "Masks. Now." |
| 4 孢子云（热成像） | Trip Band 播报 "Enjoy your private hunt!" | 改成中性的安全提示 "Warning. Your guide is more than thirty metres away." |
| 4、5 | 没有铺底 | 低频铺底；它两次扑人之前先安静 |
| Field Band 插入 | 时钟 17:13:42 | 17:15:32 |
| 结算 | 有 `Taxidermy deposit: non-refundable`、`1 priority alert` | 删掉，只写事实 |
| 评价 | "Best week of my life." + 再订一单的推送 | "My father paid two dollars to see a man in a suit. I saw the real thing."，没有推送 |

## 本集依赖的规矩（只供制作，不出现在画面文字里）

| 项目 | 内容 |
| --- | --- |
| 画面模式 | 默认 **VISUAL**（彩色航拍）。孢子云挡住画面时 DISPATCH 切到 **THERMAL**；出雾线后切回 VISUAL |
| 泥浆伪装 | 埋在泥里时，VISUAL 看不见它（在泥下面），THERMAL 里冷泥盖住了体温。只有追踪标记能锁住它 |
| 孢子（本集唯一要弄懂的事） | 吸入后，看眼前每个会动的身体都是它。**机器不受影响**：SRS、头盔镜头、无线电、Field Band、Trip Band 显示的都是真相。离开孢子云约一分钟后消退 |
| 孢子程序 | 在孢子里不信眼睛，看手上的屏幕：每个人的点都标着名字，红点就是它 |
| 谁中招 | REYES：新人，面罩没扣严。HARLAN：被抓时面罩被撕掉 |
| 它怎么猎 | 聪明，抢上风口（风从北边来），拿猎物当诱饵，收集猎人的东西（帽子） |
| 时钟 | 第 1 段 17:12:19 开始；HARLAN 被抓 17:15:55（结算单用这个数）；到巢穴 17:38 前后（路上剪掉） |

## 地图

| 地图 | 内容 | 用在哪 |
| --- | --- | --- |
| **A · 雾线和登陆点** | 开阔水道、雾线、码头、栈道、废弃售票亭 | 1 |
| **B · 小岛和泥滩** | 约 60 × 34 米；泥潭、芦苇、柏树 | 2、3、4 |
| **C · 巢穴** | 小岛、半沉的纪念品小屋（屋里有战利品墙）、一圈泥、水道、观察栈道（REYES 的高位） | 5、6 |

底图在 `concepts/ep01_*_visual.png` / `_thermal.png`，地图数据由 `make_maps.py` 生成。

---

## A · 广告（0:00–0:08）

R1 狩猎风格。黄金时刻，银发猎人和向导坐在气垫船上。

> ANNOUNCER: Some trophies can't be bought.
> ANNOUNCER: But the experience can.

Logo、三个音符加一声"叮"、小字条款，最后一行 `A work of fiction.`

## B · 订单（0:08–0:18）

```
BOOKING ATC-0719 · CONFIRMED
CLIENT          HARLAN PIKE            [photo]
DESTINATION     MERCY SLOUGH LAPSE
SERVICE         PRIVATE HUNT — SKUNK APE (FULL MOUNT)
PRICE           $1,250,000
ADD-ON          TRIP BAND (LIVE MAP + TRIP CAM)
SPECIAL REQUEST "I take the shot. Guides stay 30 m back."
```

字段逐行打出，Special Request 最后出现，盖 `CONFIRMED` 章，卡片缩进 HUD 左上角。

## 1 · 进场（0:18–1:03）· 地图 A · VISUAL · 17:12:19

气垫船从雾线里出来（HUD `ENTERING MERCY SLOUGH LAPSE`）。

> 0:19 DISPATCH: Trip zero-seven-one-nine, you're inside. Feed is live.

**船滑进码头的几秒没有台词**：镜头拉成全景，水面、柏树、雾线；引擎熄火，声音掉下来，只剩虫鸣。

> 0:29 DISPATCH: Reyes, first trip. Stay on Knox's shoulder.
> 0:31 REYES: Copy.

上岸顺序：HOUND、HARLAN、KNOX、REYES。沿栈道走到尽头的售票亭（HUD `STRUCTURE // TICKET BOOTH (DISUSED)`）。

**头盔镜头（HOUND，0:47，1.8 秒）**：傍晚的阳光斜照在售票亭上；手绘招牌 `GUARANTEED SKUNK APE SIGHTING — $2`；窗口里一只褪色发霉的猿猴玩偶，玻璃眼珠看着镜头。

> 0:49 HARLAN: My father brought me here in eighty-four. It was a man in a suit.
> 0:53 HARLAN: Two dollars.
> 0:55 KNOX: Thirty metres, Mr. Pike. That's the contract.
> 0:59 HARLAN: I wrote the contract.

## 2 · 追踪（1:03–2:13）· 地图 B · VISUAL · 17:13:20

队形：HARLAN 在最前面，HOUND 在他身后 25 米，KNOX 和 REYES 殿后。

> 1:07 KNOX: Contract says thirty. Hound walks twenty-five.

HOUND 在泥地前蹲下（HUD `TRACKS // FRESH`）。**头盔镜头（HOUND，1:14，1.8 秒）**：指节印和后脚印，积着水。

> 1:16 HOUND: Knuckles. Heavy. This morning.
> 1:18 REYES: What is that smell?
> 1:20 HOUND: Him.

芦苇倒伏的方向变了。HARLAN 停下来，抬手感受风。

> 1:31 HARLAN: Wind's turned. It's working the wind.
> 1:35 HOUND: ...He's right.
> 1:38 KNOX: Masks round your necks. Not on yet.

HUD `CLIENT // 30 M AHEAD`。他们走到泥滩边，泥潭完全静止；然后一个气泡慢慢冒上来，又一个。观众比人物先看到。

> 2:00 REYES: Knox. The mud's breathing.

**抽空**：虫鸣停，环境声全部抽掉，只剩泥里冒泡的声音，约 10 秒，一直延续到下一幕的爆发。

## 3 · 第一次接触（2:13–2:43）· 地图 B · VISUAL · 17:14:30

离 HARLAN 八米的泥潭炸开。它**只从泥里起到肩膀**：一截黑背、一个头。

> 2:13 HARLAN: THERE!

HARLAN 开枪，打偏，子弹钻进它肩后的芦苇。HOUND 的箭已经在空中，`TAG 01` 锁定。

> 2:16 HOUND: Tag's in.

它没有冲，看了这些人一眼，沉回泥里，消失。只剩追踪标记在泥下面慢慢滑动。低频铺底从这里开始。

> 2:23 HARLAN: You touched my trophy.
> 2:25 KNOX: Contract says no kill shot. A tag isn't a kill shot.
> 2:30 DISPATCH: Visual lost. It's under the mud. Tag's moving.

## 4 · 孢子云（2:43–3:03）· 地图 B · VISUAL · 17:15:00

追踪标记绕着队伍转，滑向北岸（HUD `TAG 01 // UPWIND OF PARTY`）。

> 2:46 HOUND: It's going round us. Upwind.

北岸漫下来一片云。在傍晚低角度的阳光里，**它先是金色的**，像飘着的花粉。

> 2:49 REYES: ...It's beautiful.
> 2:51 KNOX: Masks. Now.

三声面罩扣紧。云越来越浓，变成黄褐色，直到彩色画面一片浑浊（HUD `VISUAL OBSCURED // SPORE DENSITY HIGH`）。

> 2:58 DISPATCH: Visual's gone. Switching to thermal.

## 4 · 孢子云（3:03–4:08）· 地图 B · THERMAL · 17:15:20

**画面切换**，有一下信号干扰。冷蓝黑色，人是白的，云是红的。HUD `REYES // EXHALE ANOMALOUS`。

> 3:04 DISPATCH: Reyes, your breath reads red. Your seal's open.

REYES 的枪口抬起来，对准 KNOX。**头盔镜头（REYES，3:08，2 秒）**：雾里三米外是 KNOX，手臂上挂着盾；她的呼吸很急。她的话就在这个镜头上说出来：她说"它就在我面前"，她自己的镜头里却是 KNOX。观众知道那是 KNOX，她不知道。

> 3:08 REYES: It's here. It's right in front of me.
> 3:11 KNOX: Spore drill, Reyes. Check your band.

**插入：REYES 的 Field Band（3:13，1.2 秒，时钟 17:15:32）**：落在 KNOX 说 "band" 那个词上。正前方三米一个白点标着 `KNOX`；红色的 `TAG 01` 在她身后，正在靠近。插入之后约 2 秒没有对白，她在看手环。

> 3:16 KNOX: Where's the red?
> 3:18 REYES: ...Behind me.
> 3:19 KNOX: Then the one in front of you is me.

**抽空**，约 2 秒。红点从她身后的云里冲出来；KNOX 从她身边跨过去，光盾（热成像下是光墙）把它掀回泥里。

> 3:23 KNOX: On me. Swap your filter.

REYES 跪下换滤芯。追踪标记没有再冲上来，拐向 30 米外的白点：HARLAN（HUD `TAG 01 // 4.1 M/S`）。

> 3:29 DISPATCH: Tag's moving fast. Toward the client.
> 3:33 HARLAN: Come on, then. Come on—

他的通讯断了。SRS 上：白点被撞倒，头顶的帽子圆盘不见了（被一把抓走），白点被飞快拖进水里，滑出地图（HUD `CLIENT // SIGNAL MOVING`）。他的 Trip Band 用平静的合成音播报：

> 3:40 TRIP BAND: Warning. Your guide is more than thirty metres away.
> 3:46 DISPATCH: Client signal moving. Four hundred metres. Stopped. His earpiece is down.

HUD 角落的订单卡一闪：`SERVICE // PRIVATE HUNT -> EMERGENCY RECOVERY`。

> 3:56 KNOX: Contract's void. We're going in.

## 5 · 巢穴（4:08–5:43）· 地图 C · THERMAL · 黄昏 17:38:28

沿水边交替推进，两人掩护一人移动。纪念品小屋立在小岛上，屋里一个客户标记坐着不动（HUD `CLIENT // SEATED // HR 140`），头顶没有帽子圆盘。

**头盔镜头（HOUND，4:32，2 秒）：战利品墙。** 黄昏最后的光从屋顶破洞漏进来。墙上挂得非常整齐：几顶褪色的猎帽、一支生锈的步枪、一台相机、一件印着 WAYFARER 的别家公司向导马甲。最右边一枚新钉子上挂着 HARLAN 的宽檐帽，还是干净的。没有台词。

追踪标记一动不动地躺在小屋屋顶上（HUD `TAG 01 // DETACHED`）。

> 4:35 HOUND: It pulled the tag.
> 4:37 DISPATCH: Client's alive. Heart rate one-forty. Breathing red.

HARLAN 朝黑暗里喊，声音很远，是 HOUND 的麦克风收进来的：

> 4:41 HARLAN: Don't come straight in! It's a blind! I'm the goat!
> 4:46 HOUND: He's right again.
> 4:48 KNOX: He's armed and he'll see us as it. Whoever walks in gets shot.
> 4:52 KNOX: So I walk in. Hound, water side. Reyes, high.

KNOX 举着盾，径直穿过开阔地。HARLAN 看到"它"走过来，开枪：五枪，每一枪都在盾上闪一下、震一下。KNOX 始终没有抬起霰弹枪。

> 5:07 REYES: Three. Four. Five.
> 5:14 KNOX: He's the client. Nobody fires on him.
> 5:17 HOUND: He's keeping one.

HOUND 从水那一侧无声靠近。**抽空**，约 3 秒。小屋旁的泥炸开，它冲向 HOUND，近身搏斗；HOUND 抽出短斧，被它扫中一下，没有倒。

> 5:22 REYES: No shot! Hound's on it!

在 HARLAN 眼里，三个身影是三只它；左轮在三个目标之间来回移动。

> 5:25 REYES: He's got a band. Dispatch, push it to his wrist. Eyes lie in the cloud. Screens don't.
> 5:30 DISPATCH: Pushing.

**插入：HARLAN 的 Trip Band（5:32，2 秒）**：两个白点、一个红点，一行字 `RED IS IT.`

HARLAN 转身，把最后一发打进红色的那个。它松开 HOUND，往后一仰，撞进水道，负伤消失。

## 6 · 撤离（5:43–5:58）· 地图 C · THERMAL · 17:40:06

公司的气垫船远程开过来（HUD `ATC CRAFT 07 // REMOTE PILOT`）。HOUND 的牵引箭横跨水道，HARLAN 扣上绳被拉过去，KNOX 掩护。

## 6 · 撤离（5:58–6:10）· 地图 C · VISUAL · 17:40:21

船驶出孢子云，**画面切回 VISUAL**，水面上是最后一点阳光。低频铺底撤掉。

> 5:58 HARLAN: Did I get it?
> 6:00 HOUND: You got its attention.

最后一个镜头：对岸泥滩上，它站在齐膝深的泥里，一侧肩膀颜色发暗，看着船离开。然后慢慢躺回泥里，只剩一圈波纹。

## D · 旅程结算（6:10–6:22）

```
TRIP SUMMARY · ATC-0719
CLIENT      RETURNED        Harlan Pike · minor injuries
GUIDES      RETURNED        Knox · Hound (minor injuries) · Reyes
OBJECTIVE   NOT ACQUIRED    Skunk Ape, full mount
                 BOOKED                          ACTUAL
SERVICE          Private Hunt — Skunk Ape        Emergency Recovery
DESTINATION      Mercy Slough Lapse              + 400 m off route
ADD-ON           Trip Band                       Used
SPECIAL REQUEST  "Guides stay 30 m back"         Honored until 17:15:55
EXTRA   Emergency recovery surcharge          $180,000
        Respirators (1 filter, 1 mask lost)   $1,400
        Shield refinish (5 impacts)           $12,500
CLIENT PROPERTY   1 hat — retained on site
CONTRACT    PARTIAL
```

## E · 客户评价（6:22–6:30）

★★★★★ "My father paid two dollars to see a man in a suit. I saw the real thing." — Harlan P.

---

## 订单 · 事件 · 账单对照

| 结算单上的项目 | 正片里的出处 |
| --- | --- |
| CLIENT RETURNED, minor injuries | 被撞倒、被拖走；第 6 幕被拉过水道 |
| GUIDES RETURNED; Hound minor injuries | 第 5 幕 HOUND 被扫中一下 |
| OBJECTIVE NOT ACQUIRED | 第 3 幕打偏；第 5 幕打伤没打死；第 6 幕它沉回泥里 |
| SERVICE → Emergency Recovery | 第 4 幕订单卡改写 |
| + 400 m off route | 第 4 幕 "Four hundred metres." |
| ADD-ON Trip Band: Used | 第 4 幕的安全提示；第 5 幕的 `RED IS IT.` |
| Honored until 17:15:55 | 第 4 幕被抓的时刻 |
| Respirators: 1 filter, 1 mask lost | 第 4 幕 REYES 换滤芯；HARLAN 的面罩被撕掉 |
| Shield refinish (5 impacts) | 第 5 幕五枪 |
| 1 hat — retained on site | 第 4 幕帽子被抓走；第 5 幕挂在战利品墙上 |
| 评价里的"两美元" | 第 1 幕 HARLAN 讲父亲 |

## 制作文件

- **排位**：`build_act1.mjs` … `build_act6v.mjs`，公共部分在 `common.mjs`。
- **出片**：`python episodes/ep01_skunk/render_ep01.py [act…]`。
- **品牌段落**：`renderer/src/ep01_segments.ts`。
- **头盔镜头**：`hcam/`。
- **配音**：`audio/vo/ep01_skunk/`（`py -3.12 tools/vo_ep01.py`）。

## 已知的下一轮修改（Gemini 审片 2026-11-29，未做）

- ~~**孢子规则交代偏晚**~~：2026-11-30 用 B 版处理了（见开头的更新说明），没有重新生成素材。
- **两段走路偏拖**：1:23–1:42、3:58–4:08。
- **木屋里的左轮枪声太干**。

## B 版带出的小问题（2026-11-30，未做）

- **3:08.2–3:10.0 REYES 那句没有字幕**：字幕烧在航拍画面上，被头盔镜头盖住了；切回航拍后才出现。
- **Field Band 插入里的时钟 17:15:32 比航拍时钟快约 1.4 秒**：插入提前到 act4t 10.6 秒，航拍那时是 17:15:30.6。插入画面是做好的素材，时钟写死在里面。
- **举枪（3:05.6）仍然比任何解释早约 2.6 秒**。可选的修法：把 REYES 举枪推迟到 act4t 4.8 秒（`build_act4t.mjs` 里 REYES 的 `aim`）。
- 手环插入之后约 2 秒的空白（3:14.8–3:16.9），节奏是否合适还没人看过。
