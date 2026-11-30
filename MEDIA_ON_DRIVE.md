# 视频和素材在 Google Drive 上

> 2026-11-30。仓库里放脚本、提示词、文档和图片；**视频不进 git**，放在 Google Drive（账号 sam@connu.ai）的文件夹 `Anomaly Travel Co - media 2026-11-30` 里。
> - 本机的上传暂存文件夹：`_drive_upload/`（硬链接，不占额外空间，已被 .gitignore 排除）。重新生成：见本次提交里的做法（按下面的清单把文件硬链接进对应子文件夹）。
> - Drive 文件夹链接：上传后补在这里。
> - 没放上去的：EP01 各幕分段 `episodes/ep01_skunk/segments/part_*.mp4`（约 2 GB，随时可以用 `render_ep01.py` 重渲），以及旧版本、旧预览和测试片（约 1 GB）。

```
Anomaly Travel Co. — media (videos) as of 2026-11-30
Repository: github.com/SamFrancisco30/return-pending, branch anomaly-travel-v5 (scripts, prompts, docs, images live there; videos live here).
Each file: where it is in this folder <- where it comes from in the repository, size.

[A 成品 finished films]
  A 成品 finished films/EP01_SKUNK_APE_v7.mp4  <-  episodes/ep01_skunk/EP01_SKUNK_APE_v7.mp4  (415.3 MB)
  A 成品 finished films/FILE001_DEATH_ROW_engine_v7.mp4  <-  episodes/file_001_deathrow/FILE001_DEATH_ROW_engine_v7.mp4  (372.7 MB)
  A 成品 finished films/FILE001_DEATH_ROW_engine_v7_small.mp4  <-  episodes/file_001_deathrow/FILE001_DEATH_ROW_engine_v7_small.mp4  (47.6 MB)

[B EP01 素材 Skunk assets]
  B EP01 素材 Skunk assets/episodes__ep01_skunk__hcam/hcam_booth.mp4  <-  episodes/ep01_skunk/hcam/hcam_booth.mp4  (4.1 MB)
  B EP01 素材 Skunk assets/episodes__ep01_skunk__hcam/hcam_booth_clean.mp4  <-  episodes/ep01_skunk/hcam/hcam_booth_clean.mp4  (4.5 MB)
  B EP01 素材 Skunk assets/episodes__ep01_skunk__hcam/hcam_print.mp4  <-  episodes/ep01_skunk/hcam/hcam_print.mp4  (5.0 MB)
  B EP01 素材 Skunk assets/episodes__ep01_skunk__hcam/hcam_print_clean.mp4  <-  episodes/ep01_skunk/hcam/hcam_print_clean.mp4  (5.5 MB)
  B EP01 素材 Skunk assets/episodes__ep01_skunk__hcam/hcam_spores.mp4  <-  episodes/ep01_skunk/hcam/hcam_spores.mp4  (2.5 MB)
  B EP01 素材 Skunk assets/episodes__ep01_skunk__hcam/hcam_spores_clean.mp4  <-  episodes/ep01_skunk/hcam/hcam_spores_clean.mp4  (2.7 MB)
  B EP01 素材 Skunk assets/episodes__ep01_skunk__hcam/hcam_wall.mp4  <-  episodes/ep01_skunk/hcam/hcam_wall.mp4  (2.9 MB)
  B EP01 素材 Skunk assets/episodes__ep01_skunk__hcam/hcam_wall_clean.mp4  <-  episodes/ep01_skunk/hcam/hcam_wall_clean.mp4  (3.2 MB)
  B EP01 素材 Skunk assets/episodes__ep01_skunk__segments/insert_fieldband.mp4  <-  episodes/ep01_skunk/segments/insert_fieldband.mp4  (0.2 MB)
  B EP01 素材 Skunk assets/episodes__ep01_skunk__segments/insert_tripband.mp4  <-  episodes/ep01_skunk/segments/insert_tripband.mp4  (0.3 MB)
  B EP01 素材 Skunk assets/episodes__ep01_skunk__segments/seg_ad.mp4  <-  episodes/ep01_skunk/segments/seg_ad.mp4  (18.2 MB)
  B EP01 素材 Skunk assets/episodes__ep01_skunk__segments/seg_booking.mp4  <-  episodes/ep01_skunk/segments/seg_booking.mp4  (3.6 MB)
  B EP01 素材 Skunk assets/episodes__ep01_skunk__segments/seg_review.mp4  <-  episodes/ep01_skunk/segments/seg_review.mp4  (1.2 MB)
  B EP01 素材 Skunk assets/episodes__ep01_skunk__segments/seg_summary.mp4  <-  episodes/ep01_skunk/segments/seg_summary.mp4  (2.5 MB)

[C DEATH ROW 素材 assets]
  C DEATH ROW 素材 assets/episodes__file_001_deathrow__boards/AUDITION_actions_sounds_v1.mp4  <-  episodes/file_001_deathrow/boards/AUDITION_actions_sounds_v1.mp4  (7.5 MB)
  C DEATH ROW 素材 assets/episodes__file_001_deathrow__boards/AUDITION_candidates_ABC_v1.mp4  <-  episodes/file_001_deathrow/boards/AUDITION_candidates_ABC_v1.mp4  (9.4 MB)
  C DEATH ROW 素材 assets/episodes__file_001_deathrow__boards/loop_boss.mp4  <-  episodes/file_001_deathrow/boards/loop_boss.mp4  (0.8 MB)
  C DEATH ROW 素材 assets/episodes__file_001_deathrow__boards/loop_inmate.mp4  <-  episodes/file_001_deathrow/boards/loop_inmate.mp4  (0.4 MB)
  C DEATH ROW 素材 assets/episodes__file_001_deathrow__bodycam/a2_count.mp4  <-  episodes/file_001_deathrow/bodycam/a2_count.mp4  (2.7 MB)
  C DEATH ROW 素材 assets/episodes__file_001_deathrow__bodycam/a2_count_r.mp4  <-  episodes/file_001_deathrow/bodycam/a2_count_r.mp4  (4.0 MB)
  C DEATH ROW 素材 assets/episodes__file_001_deathrow__bodycam/a2_grab_r.mp4  <-  episodes/file_001_deathrow/bodycam/a2_grab_r.mp4  (7.2 MB)
  C DEATH ROW 素材 assets/episodes__file_001_deathrow__bodycam/a2_grab_r_cut.mp4  <-  episodes/file_001_deathrow/bodycam/a2_grab_r_cut.mp4  (7.1 MB)
  C DEATH ROW 素材 assets/episodes__file_001_deathrow__bodycam/a2_grab_take2.mp4  <-  episodes/file_001_deathrow/bodycam/a2_grab_take2.mp4  (6.8 MB)
  C DEATH ROW 素材 assets/episodes__file_001_deathrow__bodycam/a2_heads_r.mp4  <-  episodes/file_001_deathrow/bodycam/a2_heads_r.mp4  (2.6 MB)
  C DEATH ROW 素材 assets/episodes__file_001_deathrow__bodycam/a2_heads_r2.mp4  <-  episodes/file_001_deathrow/bodycam/a2_heads_r2.mp4  (2.5 MB)
  C DEATH ROW 素材 assets/episodes__file_001_deathrow__bodycam/a2_inside.mp4  <-  episodes/file_001_deathrow/bodycam/a2_inside.mp4  (2.9 MB)
  C DEATH ROW 素材 assets/episodes__file_001_deathrow__bodycam/a2_wake.mp4  <-  episodes/file_001_deathrow/bodycam/a2_wake.mp4  (2.4 MB)
  C DEATH ROW 素材 assets/episodes__file_001_deathrow__bodycam/a4_escort_marks.mp4  <-  episodes/file_001_deathrow/bodycam/a4_escort_marks.mp4  (17.3 MB)
  C DEATH ROW 素材 assets/episodes__file_001_deathrow__segments/seg_ad.mp4  <-  episodes/file_001_deathrow/segments/seg_ad.mp4  (10.4 MB)
  C DEATH ROW 素材 assets/episodes__file_001_deathrow__segments/seg_booking.mp4  <-  episodes/file_001_deathrow/segments/seg_booking.mp4  (3.0 MB)
  C DEATH ROW 素材 assets/episodes__file_001_deathrow__segments/seg_review.mp4  <-  episodes/file_001_deathrow/segments/seg_review.mp4  (1.2 MB)
  C DEATH ROW 素材 assets/episodes__file_001_deathrow__segments/seg_summary.mp4  <-  episodes/file_001_deathrow/segments/seg_summary.mp4  (2.3 MB)

[D 配音 voice]
  D 配音 voice/audio__vo__f001_auditions/AUDITION_FUSE_r3.mp4  <-  audio/vo/f001_auditions/AUDITION_FUSE_r3.mp4  (0.9 MB)
  D 配音 voice/audio__vo__f001_auditions/DISPATCH_radio_ABC.mp4  <-  audio/vo/f001_auditions/DISPATCH_radio_ABC.mp4  (0.5 MB)
  D 配音 voice/audio__vo__f001_dialogue/ACT2_dialogue_AB.mp4  <-  audio/vo/f001_dialogue/ACT2_dialogue_AB.mp4  (2.4 MB)
  D 配音 voice/audio__vo__f001_dialogue/ACT4_takes_AB.mp4  <-  audio/vo/f001_dialogue/ACT4_takes_AB.mp4  (1.1 MB)
  D 配音 voice/audio__vo__f001_dialogue/AUDITION_KNOX_FUSE_r4.mp4  <-  audio/vo/f001_dialogue/AUDITION_KNOX_FUSE_r4.mp4  (2.8 MB)

[E 头盔镜头模型测试 bodycam model tests]
  E 头盔镜头模型测试 bodycam model tests/beat_klingv3.mp4  <-  renders/bodycam_test/beat_klingv3.mp4  (61.4 MB)
  E 头盔镜头模型测试 bodycam model tests/beat_klingv3_small.mp4  <-  renders/bodycam_test/beat_klingv3_small.mp4  (12.5 MB)
  E 头盔镜头模型测试 bodycam model tests/beat_magi2.mp4  <-  renders/bodycam_test/beat_magi2.mp4  (62.2 MB)
  E 头盔镜头模型测试 bodycam model tests/beat_magi2_small.mp4  <-  renders/bodycam_test/beat_magi2_small.mp4  (12.1 MB)
  E 头盔镜头模型测试 bodycam model tests/beat_sd25_end.mp4  <-  renders/bodycam_test/beat_sd25_end.mp4  (46.9 MB)
  E 头盔镜头模型测试 bodycam model tests/beat_sd25_end_small.mp4  <-  renders/bodycam_test/beat_sd25_end_small.mp4  (9.8 MB)
  E 头盔镜头模型测试 bodycam model tests/beat_sd25_free.mp4  <-  renders/bodycam_test/beat_sd25_free.mp4  (45.9 MB)
  E 头盔镜头模型测试 bodycam model tests/beat_sd25_free_small.mp4  <-  renders/bodycam_test/beat_sd25_free_small.mp4  (9.5 MB)
  E 头盔镜头模型测试 bodycam model tests/compare_omni_grid.mp4  <-  renders/bodycam_test/compare_omni_grid.mp4  (13.5 MB)
  E 头盔镜头模型测试 bodycam model tests/compare_v5_omni_magi.mp4  <-  renders/bodycam_test/compare_v5_omni_magi.mp4  (16.9 MB)
  E 头盔镜头模型测试 bodycam model tests/take_klingv3.mp4  <-  renders/bodycam_test/take_klingv3.mp4  (77.4 MB)
  E 头盔镜头模型测试 bodycam model tests/take_magi2.mp4  <-  renders/bodycam_test/take_magi2.mp4  (34.2 MB)
  E 头盔镜头模型测试 bodycam model tests/take_omni12_end.mp4  <-  renders/bodycam_test/take_omni12_end.mp4  (13.6 MB)
  E 头盔镜头模型测试 bodycam model tests/take_omni12_free.mp4  <-  renders/bodycam_test/take_omni12_free.mp4  (14.1 MB)
  E 头盔镜头模型测试 bodycam model tests/take_sd25_end.mp4  <-  renders/bodycam_test/take_sd25_end.mp4  (55.0 MB)
  E 头盔镜头模型测试 bodycam model tests/take_sd25_free.mp4  <-  renders/bodycam_test/take_sd25_free.mp4  (52.1 MB)
  E 头盔镜头模型测试 bodycam model tests/take_v5_magi2.mp4  <-  renders/bodycam_test/take_v5_magi2.mp4  (34.2 MB)
  E 头盔镜头模型测试 bodycam model tests/take_v5_omni12.mp4  <-  renders/bodycam_test/take_v5_omni12.mp4  (38.1 MB)

[F 孢子戏 AB spore A-B]
  F 孢子戏 AB spore A-B/excerpt_A.mp4  <-  renders/exp/excerpt_A.mp4  (68.6 MB)
  F 孢子戏 AB spore A-B/excerpt_B.mp4  <-  renders/exp/excerpt_B.mp4  (69.0 MB)

60 files, 1737 MB
```
