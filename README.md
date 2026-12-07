# dsh-meteor · 穹顶孤舟

给 [DeepSeek Harness](https://github.com/deepseek-ai) 的一层流星。

灵感来自 Phigros 第九章「穹顶孤舟」：**穹顶**把世界罩住，**幽蓝边界**是清洗程序，
**记忆**会熄灭又在别处亮起，**像素塔**往天上长。

五套主题。右下角一颗小星，点一下换一个。

## 主题

| 主题 | 画面 |
| --- | --- |
| 穹顶 | 顶部一道极淡的弧，流星只在穹顶里划，弧上有一点光在巡游 |
| 幽蓝 | 屏幕四周冷蓝光带，缓慢流动，偶尔整屏「呼吸」一次 |
| 记忆 | 星尘偶尔熄灭，过一会儿在附近重新亮起——舍弃，不是消失 |
| 塔 | 几道垂直光柱，光点从底部向上飘，像塔往天上长 |
| 全境 | 以上全部 |

## 安装

### 方式一：tarball（推荐）

从 Release 下载 `local-dsh-meteor-1.0.0.tgz`，然后：

```powershell
dsh plugin add ./local-dsh-meteor-1.0.0.tgz --profile <你的 profile>
```

### 方式二：源码

1. 克隆到任意目录
2. 建 junction 到 profile 的 `node_modules\@local\dsh-meteor`
3. 在 profile 的 `package.json` 里加：
   - `dependencies`: `"@local/dsh-meteor": "file:<克隆路径>"`
   - `dsh.profile.bundles`: `"@local/dsh-meteor"`
4. 重启 DSH

## 使用

- 右下角 12px 的小星点：点一下换下一个主题
- 当前主题存在 `localStorage` 的 `dsh-meteor-theme`
- 系统开了 `prefers-reduced-motion` 就只留星尘呼吸，不放流星
- 切走窗口自动暂停 `requestAnimationFrame`，不空转

## 它不做什么

- 不挡任何点击（`pointer-events: none`）
- 不替换界面、不读别的插件的 DOM 或样式
- 深色主题亮、浅色主题自动变淡，不抢字

## 许可

MIT。

Phigros 是同人致敬，与 Pigeon Games 无关。穹顶、孤舟、幽蓝边界等意象属于原作的叙事。
