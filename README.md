# dsh-meteor · 穹顶孤舟

给 [DeepSeek Harness](https://github.com/deepseek-ai) 的一层 Phigros 氛围。

十二套主题，一套对一个 Phigros 界面。全部画在 `shell.overlay` 的 canvas 上，
`pointer-events: none`，不挡任何点击，不改 DSH 的真实界面。

## 主题

| # | 主题 | 对应界面 | 画面 |
| --- | --- | --- | --- |
| 0 | 星辰 | 纯氛围 | 只有星云、星尘和流星（默认） |
| 1 | 游玩 | 打歌界面 | 一条会动的判定线，音符落下来，顶部进度条 + 七位分数 |
| 2 | 选歌 | 选曲界面 | 官方布局复刻（**已隐藏**，改代码去掉 hidden 可见） |
| 3 | 主界面 | 章节选择 | 平行四边形方块阵列，横向缓慢漂移 |
| 4 | 收藏夹 | 收藏品页 | 5×3 网格，暗剪影一张张「解锁」 |
| 5 | 剧情 | 剧情文字 | 黑底，一行原创短句淡入淡出 |
| 6 | 异象 | 异象触发 | 红色细条纹，偶尔整屏红蓝错位 + 假音符 |
| 7 | 穹顶IX | 第九章 | 穹顶弧、流星、水波、一叶孤舟、章节号 IX |
| 8 | 深处 | 第九章（更暗） | 穹顶和孤舟，别的都收起来了 |
| 9 | 主线 | Chapter 1–8 | 四条章节色带，罗马数字掠过，八个进度点 |
| 10 | 终章 | 第八章终章 | 色带压扁，几乎只剩一条线 |
| 11 | 魔王曲 | 魔王曲谱面 | 高速流星、低频脉冲、COMBO 计数 |
| 12 | 全境 | 全部叠起来 | 穹顶 + 塔 + 判定线 + 星 |

## 皮肤

右键右下角那颗星，在原样 / 斜切 / 全斜切之间切：

- **原样**：什么都不动
- **斜切**：按钮、输入框改成平行四边形（6px 斜切）
- **全斜切**：按钮、页签、胶囊全部斜切，去掉柔光阴影

写在 `html[data-meteor-skin]` 上，随时能关。

## HUD

HUD 的数字是真的，来自宿主半边的 `/meteor/stats`：

- 扫 `$DSH_HOME/sessions/*/*/*.zstd`，只统计今天的 assistant 消息
- 返回调用次数、token 总量、活跃会话数、一个游戏化的 rks（10–16.9）
- 缓存 45 秒，不反复扫盘

## 安装

### tarball

从 Release 下载 `local-dsh-meteor-1.1.0.tgz`：

```powershell
dsh plugin add ./local-dsh-meteor-1.1.0.tgz --profile <你的 profile>
```

### 源码

1. 克隆到任意目录
2. junction 到 profile 的 `node_modules\@local\dsh-meteor`
3. profile `package.json`：
   - `dependencies`: `"@local/dsh-meteor": "file:<克隆路径>"`
   - `dsh.profile.bundles`: `"@local/dsh-meteor"`
4. 重启 DSH

## 使用

- 右下角小星：左键开主题面板，右键切皮肤档位
- 主题和皮肤存在 `localStorage`
- `prefers-reduced-motion` 只留星尘，不放流星和故障
- 切走窗口暂停 `requestAnimationFrame`
- 帧率掉下来会自动降级

## 它不做什么

- 不挡点击、不替换界面、不读别的插件的 DOM
- 浅色主题自动变淡，不抢字
- 不闪：异象错位每 26–60 秒一次、每次 0.11 秒；魔王曲脉冲 ±4%

## 许可

MIT。

Phigros 是同人致敬，与 Pigeon Games 无关。穹顶、孤舟、幽蓝边界等意象属于原作的叙事。
