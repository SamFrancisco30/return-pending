# 第一集新角色试音（2026-11-29 夜，Claude 选的，你还没听过）

每个角色 3 个候选，念同一句正片台词（方向、stability 与正片一致）。我听不出语气，只能按声音库描述、Whisper 听写（字对不对）、语速和音高挑。
**换人方法：** 把 `episodes/ep01_skunk/vo_direction.json` 里 `voices` 的对应 id 换成下表的 id，再跑 `py -3.12 tools/vo_ep01.py`，只会重做这个角色的台词（每个角色约 6–14 句，HARLAN 约 140 credits，HOUND 约 90）。

| 角色 | # | 文件 | 声音（id） | 库里的描述 | 语速 / 音高 | 选中 |
| --- | --- | --- | --- | --- | --- | --- |
| HARLAN | 1 | HARLAN_1_Shelton.wav | Shelton (BqrxDT5WoicVMMk115Ui) | 老年，受过教育的南方口音，共鸣好，吐字清楚 | 3.5 词/秒，116 Hz，起伏最大 | ✓ |
| HARLAN | 2 | HARLAN_2_HarrySouthernSenior.wav | Harry - Southern Senior Narrator (5Jfxy1x2Df4No3LQBZXE) | 老年南方男声，旁白 | 2.8 词/秒，135 Hz | |
| HARLAN | 3 | HARLAN_3_Wyatt.wav | Wyatt - Wise Rustic Cowboy (YXpFCvM1S3JbWEJhoskW) | 老牛仔，低沉粗粝 | 4.1 词/秒，114 Hz；多念了一个 "his" | |
| HOUND | 1 | HOUND_1_Pyle.wav | Pyle (weNdhGmYaizQlfiLlyJq) | 中年低男中音，从容，冷面、干巴巴的讲述 | 98 Hz（最低），和 KNOX 分得开 | ✓ |
| HOUND | 2 | HOUND_2_MilesReed.wav | Miles Reed - Calm Grit (AbC8oPOKZtEsnzX1POyd) | 平静，中低音，沙哑 | 2.3 词/秒（偏慢） | |
| HOUND | 3 | HOUND_3_JThomas.wav | J Thomas - Warm, Raspy & Real (f5gk6ENs9vgDBvfkTj7e) | 温暖，低音区有沙哑，口语化 | 3.2 词/秒 | |
| ANNOUNCER | 1 | ANNOUNCER_1_Clyde.wav | Clyde - Vintage and Warm Radio Announcer (QMJTqaMXmGnG8TCm8WQG) | 复古、温暖的老式电台播音员 | 126 Hz，温暖低沉 | ✓ |
| ANNOUNCER | 2 | ANNOUNCER_2_AndrewFifties.wav | Andrew - Fifties Announcer (p0Gik0TBCfzjohLCb7Mr) | 正宗 50 年代播音腔，Mid-Atlantic 口音，偏兴奋 | 183 Hz，更亮更夸张 | |
| ANNOUNCER | 3 | ANNOUNCER_3_Bill.wav | Bill (pqHfZKP75CvOlQylNhV4，预置) | 老年美国男声，广告用，沉稳 | 较克制，不复古 | |
| TRIP BAND | 1 | TRIP_BAND_1_EvaRobotHelper.wav | Eva - Futuristic Robot Helper (weA4Q36twV5kwSaTEL0Q) | AI 助手 / 导航 / 机器人角色，带一点合成感 | 235 Hz，明亮 | ✓ |
| TRIP BAND | 2 | TRIP_BAND_2_KatieIVR.wav | Katie - IVR & Customer Service (kfGEdprt9Oe4pbdP8VTo) | 电话语音菜单、自动客服，自然 | 180 Hz，像真人客服 | |
| TRIP BAND | 3 | TRIP_BAND_3_Remi.wav | Remi - Bright, Upbeat (bnTR7KqyVKMHBsS2Dt4z) | 明亮、有感染力的年轻女声 | 245 Hz，最"真人" | |

KNOX / REYES / DISPATCH 沿用 FILE 001 已认可的 id（Nick / Veda Sky / Sarah），没有试音。
试音一共花了 408 credits。
