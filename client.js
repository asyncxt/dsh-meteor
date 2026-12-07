// 流星层 · 全屏氛围装饰
//
// 十二套主题，一套对一个 Phigros 界面：
//   游玩 / 选歌 / 主界面 / 收藏夹 / 剧情 / 异象 / 穹顶IX / 深处 / 主线 / 终章 / 魔王曲 / 全境
//
// 全部画在 shell.overlay 的 canvas 上，pointer-events: none，不挡任何点击。
// 右下角一颗星：左键开主题面板，右键切皮肤档位。
//
// 灵感来自 Phigros，同人致敬。

window.__ModuleLoader__.load({
  id: '@local/dsh-meteor',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useRef, useState, useCallback } = React

    const STORE_KEY = 'dsh-meteor-theme'
    const SKIN_KEY = 'dsh-meteor-skin'

    // ---------------- 常数 ----------------

    // Phigros 的四色音符 + 判定色
    const NOTE = ['110,168,254', '255,216,77', '255,111,174', '235,242,255']
    const PERFECT = '255,200,61'

    // 主线四段的色（冰封 / 废土 / 幽蓝 / 迷宫）
    const BANDS = ['207,232,255', '201,123,58', '58,123,213', '107,107,120']

    // 剧情里飘的句子（原创，不用游戏原文）
    const LINES = [
      '天门开了一条缝，风是从那里来的。',
      '你走过的每一步，都留在了塔里。',
      '穹顶之下，只有船记得方向。',
      '那些熄灭的星，不是死了，是去了别处。',
      '有人在黑夜里替你按住了最后一格。',
      '孤舟不问去处，只问还在不在。',
      '把所有答案留在身后，走一条没有地图的路。',
      '时间是一根回绕的线，我们都在上面打结。',
      '你以为的终点，是别人的起点。',
      '记忆会褪色，但形状还在。',
      '最亮的那颗星，最先离开。',
      '如果一切终将散场，至少现在还在亮。',
    ]

    // ---------------- 主题表 ----------------

    const THEMES = [
      { id: 'starlight', name: '星辰', base: '#05060d', a: '167,139,250', b: '110,168,254',
        bg: 'black', fx: ['nebula', 'milkyway', 'aurora', 'dust', 'stars', 'constellation', 'embers', 'meteor', 'trails', 'ripple', 'vignette'], hud: [],
        hint: '星云、银河、极光、星座、星尘、流星、萤火' },
      { id: 'play', name: '游玩', base: '#08080c', a: '110,168,254', b: '249,168,212',
        bg: 'grid', fx: ['judgment', 'notes', 'stars'], hud: ['progress', 'score', 'diff'],
        hint: '一条会动的判定线，音符落下来' },
      { id: 'select', name: '选歌', base: '#0d0d12', a: '167,139,250', b: '249,168,212',
        bg: 'none', fx: [], hud: [],
        hint: '官方选歌界面 · 复刻', hidden: true },
      { id: 'home', name: '主界面', base: '#101014', a: '235,242,255', b: '110,168,254',
        bg: 'parallelogram', fx: ['blocks'], hud: [],
        hint: '平行四边形章节块，横向漂' },
      { id: 'collection', name: '收藏夹', base: '#0c0c10', a: '249,168,212', b: '167,139,250',
        bg: 'cards', fx: ['unlock'], hud: ['collection'],
        hint: '慢慢解锁的曲绘' },
      { id: 'story', name: '剧情', base: '#050506', a: '235,242,255', b: '150,150,160',
        bg: 'black', fx: ['lines'], hud: [],
        hint: '黑底，一行诗' },
      { id: 'anomaly', name: '异象', base: '#0a0004', a: '255,45,85', b: '0,229,255',
        bg: 'strips', fx: ['glitch', 'fakenote'], hud: [],
        hint: '红蓝错位，有东西被改了' },
      { id: 'dome', name: '穹顶IX', base: '#070a18', a: '110,168,254', b: '167,139,250',
        bg: 'dome', fx: ['domearc', 'meteor', 'water', 'boat', 'stars'], hud: ['chapter'],
        hint: '第九章 · 穹顶孤舟' },
      { id: 'dome-deep', name: '深处', base: '#04060f', a: '74,125,255', b: '120,110,200',
        bg: 'dome', fx: ['domearc', 'boat', 'stars'], hud: ['chapter'],
        hint: '穹顶之下，更空的地方' },
      { id: 'mainline', name: '主线', base: '#0b0b0f', a: '207,232,255', b: '201,123,58',
        bg: 'bands', fx: ['bandshift', 'roman'], hud: ['dots'],
        hint: '一章一章往深里走' },
      { id: 'mainline-final', name: '终章', base: '#0a0a0d', a: '235,242,255', b: '160,160,170',
        bg: 'bands', fx: ['bandshift'], hud: ['dots'],
        hint: '色带收成一条线' },
      { id: 'boss', name: '魔王曲', base: '#0a0002', a: '255,45,85', b: '255,200,61',
        bg: 'darkred', fx: ['fastmeteor', 'pulse', 'stars'], hud: ['combo', 'diff'],
        hint: 'AT 18.0 · 别眨眼' },
      { id: 'all', name: '全境', base: '#070812', a: '167,139,250', b: '110,168,254',
        bg: 'dome', fx: ['domearc', 'meteor', 'water', 'tower', 'judgment', 'stars'], hud: ['score'],
        hint: '全部叠起来' },
    ]

    const SKINS = ['off', 'light', 'full']
    const SKIN_NAME = { off: '原样', light: '斜切', full: '全斜切' }

    const pick = (arr) => arr[(Math.random() * arr.length) | 0]
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))

    // ---------------- 选歌界面：曲目 ----------------
    // 原创曲名，别用游戏的（发视频会被扒）
    const SONGS = [
      { t: 'Vesperline', a: 'Rin', h: 226, d: 15, best: '998,241', s: 'S' },
      { t: 'Hollow Tide', a: 'Kuro', h: 262, d: 14, best: '992,318', s: 'V' },
      { t: 'Serein', a: 'Nyx', h: 198, d: 13, best: '985,004', s: '' },
      { t: 'Fading Ark', a: 'Sable', h: 288, d: 15, best: '971,560', s: '' },
      { t: 'Nocturne 09', a: 'Rin', h: 246, d: 16, best: '960,222', s: '' },
      { t: 'Pale Signal', a: 'Iris', h: 210, d: 12, best: '1,000,000', s: 'φ' },
      { t: 'Quiet Sky', a: 'Kuro', h: 178, d: 11, best: '954,108', s: '' },
      { t: 'Aurora Loop', a: 'Nyx', h: 300, d: 14, best: '948,733', s: '' },
    ]

    // ---------------- 选歌界面 CSS ----------------

    const SELECT_CSS = `
.ms-root {
  --ms-op: .84;
  position: absolute; inset: 0; overflow: hidden;
  opacity: var(--ms-op);
  font-family: "Noto Sans SC", "Microsoft YaHei", system-ui, sans-serif;
  color: #f2f4fa; pointer-events: none; user-select: none;
  display: flex; align-items: center; justify-content: center;
  background: radial-gradient(80% 90% at 50% 46%, #0a0b14 0%, #05060a 76%);
}
.ms-canvas { position: relative; width: 1920px; height: 1080px; flex: none; transform-origin: center center; }
.ms-bg {
  position: absolute; inset: -10%;
  background:
    radial-gradient(74% 84% at 52% 20%, hsl(var(--h, 288) 70% 42% / .52), transparent 72%),
    radial-gradient(62% 72% at 86% 80%, hsl(206 78% 40% / .34), transparent 74%),
    radial-gradient(58% 66% at 12% 62%, hsl(268 62% 28% / .40), transparent 76%),
    #06070d;
  filter: blur(56px) saturate(1.2);
}
.ms-veil {
  position: absolute; inset: 0;
  background:
    linear-gradient(180deg, rgba(4,5,10,.52) 0%, rgba(4,5,10,.16) 22%, rgba(4,5,10,.22) 60%, rgba(4,5,10,.70) 100%),
    linear-gradient(90deg, rgba(4,5,10,.60) 0%, rgba(4,5,10,.04) 30%, rgba(4,5,10,.02) 66%, rgba(4,5,10,.46) 100%);
}
.ms-top {
  position: absolute; left: 64px; right: 64px; top: 44px;
  display: flex; align-items: center; gap: 22px;
  font-size: 13px; letter-spacing: 5px; color: rgba(242,244,250,.40);
}
.ms-back { font-size: 30px; letter-spacing: 0; color: rgba(242,244,250,.66); line-height: 1; margin-top: -4px; }
.ms-chapter b { color: rgba(242,244,250,.92); font-weight: 600; letter-spacing: 2px; }
.ms-rks { margin-left: auto; display: flex; align-items: baseline; gap: 12px; letter-spacing: 0; }
.ms-rks span { font-size: 10px; letter-spacing: 5px; color: rgba(242,244,250,.34); }
.ms-rks b { font: 200 34px/1 ui-monospace, "Cascadia Mono", Consolas, monospace; color: #fff; letter-spacing: 1px; font-variant-numeric: tabular-nums; }
.ms-list { position: absolute; left: 64px; top: 50%; transform: translateY(-50%); width: 436px; display: flex; flex-direction: column; }
.ms-sort { font-size: 10px; letter-spacing: 6px; color: rgba(242,244,250,.28); padding-left: 22px; margin-bottom: 22px; }
.ms-song {
  position: relative; display: flex; align-items: center;
  height: 60px; padding-left: 22px;
  font-size: 19px; letter-spacing: .2px;
  color: rgba(242,244,250,.50);
  transition: color .45s ease;
}
.ms-song i { position: absolute; left: 0; top: 50%; width: 3px; height: 0; background: #fff; transform: translateY(-50%); transition: height .45s cubic-bezier(.2,.8,.2,1); }
.ms-song em { margin-left: auto; font-style: normal; font-size: 13px; font-family: ui-monospace, Consolas, monospace; color: rgba(242,244,250,.26); }
.ms-song.on { color: #fff; }
.ms-song.on i { height: 26px; }
.ms-song.on em { color: rgba(242,244,250,.6); }
.ms-stage { position: absolute; left: 660px; right: 64px; top: 50%; transform: translateY(-50%); }
.ms-cover { position: relative; width: 620px; height: 620px; box-shadow: 0 34px 100px rgba(0,0,0,.62), 0 0 0 1px rgba(255,255,255,.10); transform: rotate(-.8deg); }
.ms-cover-in {
  position: absolute; inset: 0;
  background:
    radial-gradient(120% 100% at 20% 10%, hsl(var(--h) 72% 62% / .95), transparent 62%),
    radial-gradient(90% 90% at 88% 82%, hsl(calc(var(--h) + 42) 70% 48% / .9), transparent 66%),
    linear-gradient(150deg, hsl(var(--h) 60% 16%), hsl(calc(var(--h) + 26) 55% 9%));
  transition: background 1s ease;
}
.ms-cover-in::after { content: ""; position: absolute; inset: 0; background-image: repeating-linear-gradient(115deg, rgba(255,255,255,.05) 0 1px, transparent 1px 7px); mix-blend-mode: overlay; }
.ms-mirror { position: absolute; left: 18px; bottom: 16px; font-size: 11px; letter-spacing: 2px; color: rgba(255,255,255,.55); border: 1px solid rgba(255,255,255,.22); padding: 3px 9px; }
.ms-title { margin-top: 38px; font-size: 48px; font-weight: 700; letter-spacing: -.4px; line-height: 1.06; color: #fff; }
.ms-artist { margin-top: 10px; font-size: 13px; letter-spacing: 4px; color: rgba(242,244,250,.42); }
.ms-diffs { display: flex; gap: 12px; margin-top: 38px; }
.ms-diff {
  position: relative; display: inline-flex; align-items: center; justify-content: center; gap: 7px;
  min-width: 112px; height: 46px; padding: 0 16px;
  font: 600 14px/1 ui-monospace, Consolas, monospace; letter-spacing: 2px;
  color: rgba(242,244,250,.38);
  border: 1px solid rgba(255,255,255,.13);
  clip-path: polygon(11px 0, 100% 0, calc(100% - 11px) 100%, 0 100%);
  transition: color .3s, background .3s, border-color .3s;
}
.ms-diff b { font-weight: 300; opacity: .55; }
.ms-diff[data-k="EZ"] { --c: #4CAF50; }
.ms-diff[data-k="HD"] { --c: #2196F3; }
.ms-diff[data-k="IN"] { --c: #F44336; }
.ms-diff[data-k="AT"] { --c: #9C27B0; }
.ms-diff.on { color: #fff; border-color: var(--c); background: color-mix(in srgb, var(--c) 30%, transparent); box-shadow: 0 0 26px color-mix(in srgb, var(--c) 26%, transparent); }
.ms-best { margin-top: 32px; display: flex; align-items: baseline; gap: 14px; font-size: 12px; letter-spacing: 3px; color: rgba(242,244,250,.36); }
.ms-best b { font: 300 26px/1 ui-monospace, Consolas, monospace; color: rgba(242,244,250,.9); font-variant-numeric: tabular-nums; }
.ms-best s { text-decoration: none; font: 600 16px/1 ui-monospace, Consolas, monospace; color: #FFC83D; }
.ms-play {
  position: absolute; right: 64px; bottom: 104px;
  width: 232px; height: 64px; display: flex; align-items: center; justify-content: center;
  font-size: 13px; font-weight: 600; letter-spacing: 8px;
  color: #06070c; background: #f2f4fa;
  clip-path: polygon(16px 0, 100% 0, calc(100% - 16px) 100%, 0 100%);
  animation: ms-play 4.6s ease-in-out infinite;
}
@keyframes ms-play { 0%,100% { box-shadow: 0 0 30px rgba(255,255,255,.10) } 50% { box-shadow: 0 0 58px rgba(255,255,255,.28) } }
`


    // ---------------- 皮肤 CSS ----------------

    const SKIN_CSS = `
html[data-meteor-skin="light"] button,
html[data-meteor-skin="light"] [role="button"] {
  border-radius: 2px !important;
  clip-path: polygon(6px 0, 100% 0, calc(100% - 6px) 100%, 0 100%);
  transition: clip-path .18s, border-radius .18s;
}
html[data-meteor-skin="light"] input,
html[data-meteor-skin="light"] textarea,
html[data-meteor-skin="light"] select {
  border-radius: 2px !important;
}
html[data-meteor-skin="full"] button,
html[data-meteor-skin="full"] [role="button"] {
  border-radius: 0 !important;
  clip-path: polygon(9px 0, 100% 0, calc(100% - 9px) 100%, 0 100%);
  box-shadow: none !important;
  transition: clip-path .18s;
}
html[data-meteor-skin="full"] input,
html[data-meteor-skin="full"] textarea,
html[data-meteor-skin="full"] select {
  border-radius: 0 !important;
}
html[data-meteor-skin="full"] [class*="tab"],
html[data-meteor-skin="full"] [class*="chip"],
html[data-meteor-skin="full"] [class*="pill"] {
  border-radius: 0 !important;
  clip-path: polygon(7px 0, 100% 0, calc(100% - 7px) 100%, 0 100%);
}
`

    // ---------------- 场景状态 ----------------

    function newScene(w, h, theme) {
      return {
        stars: [],
        notes: [],
        meteors: [],
        cards: [],
        blocks: [],
        fakes: [],
        bands: [],
        line: { x: w / 2, y: h * 0.68, ang: 0, target: 0, nextTurn: 0 },
        boat: { x: -60 },
        nextNote: 0,
        nextMeteor: 0,
        nextGlitch: 0,
        glitchT: 0,
        nextFake: 0,
        nextLine: 0,
        lineIdx: 0,
        lineT: 0,
        roman: null,
        nextRoman: 0,
        seeded: false,
        theme,
      }
    }

    function seed(s, w, h, theme) {
      s.stars.length = 0
      const n = Math.max(40, Math.min(120, Math.round((w * h) / 16000)))
      for (let i = 0; i < n; i += 1) {
        s.stars.push({
          x: Math.random() * w, y: Math.random() * h,
          r: 0.4 + Math.random() * 1.1,
          ph: Math.random() * Math.PI * 2,
          sp: 0.4 + Math.random() * 1.1,
          c: pick([theme.a, theme.b, '235,242,255']),
          vis: 1,
        })
      }
      s.cards.length = 0
      for (let i = 0; i < 15; i += 1) {
        s.cards.push({ lit: false, until: 0, x: i % 5, y: (i / 5) | 0 })
      }
      s.blocks.length = 0
      for (let i = 0; i < 8; i += 1) {
        s.blocks.push({ x: i % 4, y: (i / 4) | 0, glow: 0 })
      }
      s.bands.length = 0
      for (let i = 0; i < 4; i += 1) {
        s.bands.push({ c: BANDS[i], off: Math.random() * 2, w: 0.14 + Math.random() * 0.2 })
      }
      s.seeded = true
    }

    // ---------------- 绘制：背景 ----------------

    function bgGrid(ctx, V) {
      const step = 48
      ctx.strokeStyle = 'rgba(255,255,255,' + (V.dark ? 0.022 : 0.03) + ')'
      ctx.lineWidth = 1
      ctx.beginPath()
      for (let x = 0; x < V.w; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, V.h) }
      for (let y = 0; y < V.h; y += step) { ctx.moveTo(0, y); ctx.lineTo(V.w, y) }
      ctx.stroke()
    }

    function bgArtwork(ctx, V, t) {
      const x = V.w * 0.68 + Math.sin(t * 0.05) * 40
      const y = V.h * 0.42
      const r = Math.min(V.w, V.h) * 0.42
      const g = ctx.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, 'rgba(' + V.theme.a + ',' + (V.dark ? 0.17 : 0.11) + ')')
      g.addColorStop(0.55, 'rgba(' + V.theme.b + ',' + (V.dark ? 0.09 : 0.06) + ')')
      g.addColorStop(1, 'rgba(' + V.theme.b + ',0)')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, V.w, V.h)
      // 左侧列表的高光带，缓慢下扫
      const p = ((t * 0.09) % 1) * 1.4 - 0.2
      const gy = p * V.h
      const lg = ctx.createLinearGradient(0, gy - 90, 0, gy + 90)
      lg.addColorStop(0, 'rgba(255,255,255,0)')
      lg.addColorStop(0.5, 'rgba(255,255,255,' + (V.dark ? 0.05 : 0.07) + ')')
      lg.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = lg
      ctx.fillRect(0, gy - 90, V.w * 0.32, 180)
    }

    function bgParallelogram(ctx, V, S, t) {
      const skew = 0.24
      const bw = 190
      const bh = 112
      const gap = 26
      const total = 4 * (bw + gap)
      const drift = ((t * 12) % total)
      for (let i = 0; i < S.blocks.length; i += 1) {
        const b = S.blocks[i]
        const bx = b.x * (bw + gap) - drift
        const by = V.h * 0.34 + b.y * (bh + gap)
        if (bx < -bw - gap || bx > V.w + gap) continue
        ctx.beginPath()
        ctx.moveTo(bx + bh * skew, by)
        ctx.lineTo(bx + bw + bh * skew, by)
        ctx.lineTo(bx + bw, by + bh)
        ctx.lineTo(bx, by + bh)
        ctx.closePath()
        const lit = b.glow > 0
        ctx.fillStyle = 'rgba(255,255,255,' + (lit ? 0.05 + b.glow * 0.05 : V.dark ? 0.028 : 0.04) + ')'
        ctx.fill()
        ctx.strokeStyle = 'rgba(255,255,255,' + (lit ? 0.16 : 0.06) + ')'
        ctx.lineWidth = 1
        ctx.stroke()
      }
    }

    function bgCards(ctx, V, S, t) {
      const cols = 5
      const rows = 3
      const gap = 18
      const cw = (V.w - gap * (cols + 1)) / cols
      const ch = (V.h - gap * (rows + 1)) / rows
      for (let i = 0; i < S.cards.length; i += 1) {
        const c = S.cards[i]
        const x = gap + c.x * (cw + gap)
        const y = gap + c.y * (ch + gap)
        const lit = c.lit && t < c.until
        if (lit) {
          const k = clamp((c.until - t) / 0.6, 0, 1)
          const g = ctx.createLinearGradient(x, y, x + cw, y + ch)
          g.addColorStop(0, 'rgba(' + V.theme.a + ',' + (0.10 * k) + ')')
          g.addColorStop(1, 'rgba(' + V.theme.b + ',' + (0.06 * k) + ')')
          ctx.fillStyle = g
          ctx.fillRect(x, y, cw, ch)
        } else {
          ctx.fillStyle = 'rgba(255,255,255,' + (V.dark ? 0.018 : 0.03) + ')'
          ctx.fillRect(x, y, cw, ch)
        }
        ctx.strokeStyle = 'rgba(255,255,255,' + (lit ? 0.14 : 0.05) + ')'
        ctx.lineWidth = 1
        ctx.strokeRect(x + 0.5, y + 0.5, cw - 1, ch - 1)
      }
    }

    function bgStrips(ctx, V) {
      const step = 3
      ctx.fillStyle = 'rgba(255,45,85,' + (V.dark ? 0.05 : 0.035) + ')'
      for (let y = 0; y < V.h; y += step * 2) ctx.fillRect(0, y, V.w, step)
    }

    function bgDome(ctx, V, S, t) {
      // 水波：两组 sin 叠
      const amp = 6
      for (let l = 0; l < 2; l += 1) {
        ctx.beginPath()
        for (let x = 0; x <= V.w; x += 12) {
          const y = V.h * (0.66 + l * 0.09) + Math.sin(x * 0.012 + t * (0.5 + l * 0.3)) * amp
          if (x === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.strokeStyle = 'rgba(' + V.theme.a + ',' + (V.dark ? 0.07 : 0.05) + ')'
        ctx.lineWidth = 1
        ctx.stroke()
      }
      ctx.fillStyle = 'rgba(255,255,255,' + (V.dark ? 0.02 : 0.03) + ')'
    }

    function bgBands(ctx, V, S, t) {
      for (let i = 0; i < S.bands.length; i += 1) {
        const b = S.bands[i]
        const w = V.w * b.w
        const x = (V.w - w) * ((i + 0.5) / 4) + Math.sin(t * 0.12 + b.off) * 26
        const g = ctx.createLinearGradient(0, V.h * 0.55, 0, V.h)
        g.addColorStop(0, 'rgba(' + b.c + ',0)')
        g.addColorStop(1, 'rgba(' + b.c + ',' + (V.dark ? 0.10 : 0.07) + ')')
        ctx.fillStyle = g
        ctx.fillRect(x, V.h * 0.55, w, V.h * 0.45)
      }
    }

    function bgDarkred(ctx, V, t) {
      const cx = V.w / 2
      const cy = V.h * 0.45
      const r = Math.max(V.w, V.h) * 0.7
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
      g.addColorStop(0, 'rgba(255,45,85,' + (V.dark ? 0.09 : 0.06) + ')')
      g.addColorStop(1, 'rgba(255,45,85,0)')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, V.w, V.h)
    }

    // ---------------- 绘制：动效 ----------------

    function fxNebula(ctx, V, t) {      const x = V.w * 0.72 + Math.sin(t * 0.03) * 70
      const y = V.h * 0.28 + Math.cos(t * 0.021) * 40
      const r = Math.max(V.w, V.h) * 0.6
      const g = ctx.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, 'rgba(' + V.theme.a + ',' + (V.dark ? 0.075 : 0.045) + ')')
      g.addColorStop(0.5, 'rgba(' + V.theme.b + ',' + (V.dark ? 0.035 : 0.02) + ')')
      g.addColorStop(1, 'rgba(' + V.theme.b + ',0)')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, V.w, V.h)
    }

    // 银河带：几条斜着的柔光椭圆，慢慢漂
    function fxMilkyWay(ctx, V, t) {
      ctx.save()
      ctx.translate(V.w * 0.52, V.h * 0.40)
      ctx.rotate(-0.44 + Math.sin(t * 0.018) * 0.022)
      for (let i = 0; i < 3; i += 1) {
        const w = V.w * (1.0 + i * 0.3)
        const h = V.h * (0.16 + i * 0.07)
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.max(w, h) * 0.5)
        g.addColorStop(0, 'rgba(' + V.theme.a + ',' + (V.dark ? 0.052 - i * 0.013 : 0.028 - i * 0.007) + ')')
        g.addColorStop(1, 'rgba(' + V.theme.b + ',0)')
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.ellipse(0, 0, w * 0.5, h * 0.5, 0, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
    }

    // 星座：随机几颗星连成折线，亮起来停一会儿再退掉
    function fxConstellation(ctx, V, S, t) {
      if (!S.const) S.const = { pts: [], born: 0, until: 0 }
      const c = S.const
      if (t > c.until) {
        const n = 5 + ((Math.random() * 3) | 0)
        c.pts = []
        let x = V.w * (0.12 + Math.random() * 0.3)
        let y = V.h * (0.12 + Math.random() * 0.45)
        for (let i = 0; i < n; i += 1) {
          c.pts.push({ x, y })
          x += (Math.random() - 0.32) * V.w * 0.16
          y += (Math.random() - 0.5) * V.h * 0.19
          x = Math.max(V.w * 0.06, Math.min(V.w * 0.94, x))
          y = Math.max(V.h * 0.06, Math.min(V.h * 0.94, y))
        }
        c.born = t
        c.until = t + 24 + Math.random() * 18
      }
      const age = t - c.born
      const life = c.until - c.born
      let a = 0
      if (age < 3) a = age / 3
      else if (age < life - 4) a = 1
      else if (age < life) a = Math.max(0, 1 - (age - (life - 4)) / 4)
      if (a <= 0.01 || c.pts.length < 2) return

      ctx.strokeStyle = 'rgba(' + V.theme.b + ',' + (0.09 * a * (V.dark ? 1 : 0.7)).toFixed(3) + ')'
      ctx.lineWidth = 0.8
      ctx.beginPath()
      ctx.moveTo(c.pts[0].x, c.pts[0].y)
      for (let i = 1; i < c.pts.length; i += 1) ctx.lineTo(c.pts[i].x, c.pts[i].y)
      ctx.stroke()
      for (let i = 0; i < c.pts.length; i += 1) {
        const p = c.pts[i]
        ctx.beginPath()
        ctx.fillStyle = 'rgba(235,242,255,' + (0.46 * a * (V.dark ? 1 : 0.6)).toFixed(3) + ')'
        ctx.arc(p.x, p.y, 1.4, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    // 星尘：比星星更小更淡，慢慢飘
    function fxDust(ctx, V, S, t, dt) {
      if (!S.dust) {
        S.dust = []
        const n = Math.max(28, Math.min(80, Math.round((V.w * V.h) / 26000)))
        for (let i = 0; i < n; i += 1) {
          S.dust.push({
            x: Math.random() * V.w, y: Math.random() * V.h,
            vx: (Math.random() - 0.5) * 7, vy: (Math.random() - 0.5) * 7,
            r: 0.5 + Math.random() * 0.9,
            a: 0.05 + Math.random() * 0.11,
          })
        }
      }
      for (let i = 0; i < S.dust.length; i += 1) {
        const d = S.dust[i]
        d.x += d.vx * dt
        d.y += d.vy * dt
        if (d.x < 0) d.x += V.w
        else if (d.x > V.w) d.x -= V.w
        if (d.y < 0) d.y += V.h
        else if (d.y > V.h) d.y -= V.h
        ctx.beginPath()
        ctx.fillStyle = 'rgba(' + V.theme.b + ',' + (d.a * (V.dark ? 1 : 0.55)).toFixed(3) + ')'
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    function fxStars(ctx, V, S, t, dt) {
      for (let i = 0; i < S.stars.length; i += 1) {
        const s = S.stars[i]
        s.ph += dt * s.sp
        // 偶发爆亮：每颗星有自己的概率，亮一下再退回去
        if (!s.burst) s.burst = 0
        if (s.burst > 0) s.burst = Math.max(0, s.burst - dt * 0.55)
        else if (Math.random() < dt * (s.sp > 1.1 ? 0.09 : 0.03)) s.burst = 1
        let a = Math.max(0, (V.dark ? 0.5 : 0.24) + Math.sin(s.ph) * (V.dark ? 0.3 : 0.12))
        a = Math.min(0.98, a + s.burst * (V.dark ? 0.75 : 0.45))
        const r = s.r * (1 + s.burst * 0.8)
        if (a < 0.01) continue
        ctx.beginPath()
        ctx.fillStyle = 'rgba(' + s.c + ',' + a.toFixed(3) + ')'
        ctx.arc(s.x, s.y, r, 0, Math.PI * 2)
        ctx.fill()
        if (s.burst > 0.35) {
          ctx.beginPath()
          ctx.fillStyle = 'rgba(' + s.c + ',' + (s.burst * 0.18).toFixed(3) + ')'
          ctx.arc(s.x, s.y, r * 3.4, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    }

    // 极光幕：顶部几道波浪形的柔光，慢慢飘
    function fxAurora(ctx, V, t) {
      const bands = 4
      for (let i = 0; i < bands; i += 1) {
        const y0 = V.h * (0.04 + i * 0.055)
        const hue = i % 2 ? V.theme.a : V.theme.b
        const g = ctx.createLinearGradient(0, y0, 0, y0 + V.h * 0.30)
        g.addColorStop(0, 'rgba(' + hue + ',' + (V.dark ? 0.045 : 0.026) + ')')
        g.addColorStop(1, 'rgba(' + hue + ',0)')
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.moveTo(0, y0)
        for (let x = 0; x <= V.w; x += 18) {
          const y = y0 + Math.sin(x * 0.0042 + t * 0.28 + i * 1.7) * 20 + Math.sin(x * 0.011 + t * 0.16) * 8
          ctx.lineTo(x, y)
        }
        ctx.lineTo(V.w, y0 + V.h * 0.30)
        ctx.lineTo(0, y0 + V.h * 0.30)
        ctx.closePath()
        ctx.fill()
      }
    }

    // 上升的光点：从底部慢慢升起来，像萤火
    function fxEmbers(ctx, V, S, t, dt) {
      if (!S.embers) {
        S.embers = []
        const n = Math.max(10, Math.min(22, Math.round(V.w / 90)))
        for (let i = 0; i < n; i += 1) {
          S.embers.push({
            x: Math.random() * V.w, y: Math.random() * V.h,
            vy: -8 - Math.random() * 16,
            r: 0.6 + Math.random() * 0.8,
            a: 0.08 + Math.random() * 0.18,
            ph: Math.random() * Math.PI * 2,
          })
        }
      }
      for (let i = 0; i < S.embers.length; i += 1) {
        const e = S.embers[i]
        e.y += e.vy * dt
        e.ph += dt * 0.9
        if (e.y < -12) {
          e.y = V.h + 12
          e.x = Math.random() * V.w
        }
        const k = 0.45 + 0.55 * Math.sin(e.ph)
        const a = e.a * k * (V.dark ? 1 : 0.5)
        if (a < 0.01) continue
        ctx.beginPath()
        ctx.fillStyle = 'rgba(' + V.theme.a + ',' + a.toFixed(3) + ')'
        ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    // 光晕涟漪：很远的地方偶尔扩开一圈
    function fxRipple(ctx, V, S, t, dt) {
      if (!S.ripples) S.ripples = []
      if (Math.random() < dt * 0.12 && S.ripples.length < 3) {
        S.ripples.push({
          x: V.w * (0.1 + Math.random() * 0.8),
          y: V.h * (0.1 + Math.random() * 0.8),
          r: 0, life: 0, ttl: 7 + Math.random() * 5,
        })
      }
      for (let i = S.ripples.length - 1; i >= 0; i -= 1) {
        const rp = S.ripples[i]
        rp.life += dt
        rp.r += 26 * dt
        const k = 1 - rp.life / rp.ttl
        if (k <= 0) {
          S.ripples.splice(i, 1)
          continue
        }
        ctx.beginPath()
        ctx.strokeStyle = 'rgba(' + V.theme.b + ',' + (0.085 * k * (V.dark ? 1 : 0.6)).toFixed(3) + ')'
        ctx.lineWidth = 1
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2)
        ctx.stroke()
      }
    }

    // 流星余迹：划过之后留一道很淡的残影，慢慢散
    function fxTrails(ctx, V, S, t, dt) {
      if (!S.trails) S.trails = []
      for (let i = S.trails.length - 1; i >= 0; i -= 1) {
        const tr = S.trails[i]
        tr.life += dt
        const k = 1 - tr.life / tr.ttl
        if (k <= 0) {
          S.trails.splice(i, 1)
          continue
        }
        const g = ctx.createLinearGradient(tr.x1, tr.y1, tr.x2, tr.y2)
        g.addColorStop(0, 'rgba(' + tr.c + ',0)')
        g.addColorStop(1, 'rgba(' + tr.c + ',' + (0.22 * k).toFixed(3) + ')')
        ctx.strokeStyle = g
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(tr.x1, tr.y1)
        ctx.lineTo(tr.x2, tr.y2)
        ctx.stroke()
      }
    }

    // 暗角：四周轻轻压一下，中间更亮
    function fxVignette(ctx, V) {
      const cx = V.w / 2
      const cy = V.h / 2
      const g = ctx.createRadialGradient(cx, cy, Math.min(V.w, V.h) * 0.34, cx, cy, Math.max(V.w, V.h) * 0.78)
      g.addColorStop(0, 'rgba(0,0,0,0)')
      g.addColorStop(1, 'rgba(0,0,0,' + (V.dark ? 0.34 : 0.10) + ')')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, V.w, V.h)
    }

    function fxMeteor(ctx, V, S, t, dt, fast) {
      if (V.reduce) return
      if (t > S.nextMeteor && S.meteors.length < 8) {
        S.nextMeteor = t + (fast ? 0.35 + Math.random() * 0.9 : 0.7 + Math.random() * 1.9)
        const dir = Math.random() < 0.5 ? -1 : 1
        const tilt = 0.32 + Math.random() * 0.5
        const sp = (fast ? 620 : 380) + Math.random() * 240
        S.meteors.push({
          x: dir < 0 ? V.w * (0.4 + Math.random() * 0.7) : V.w * Math.random() * 0.6,
          y: -40, vx: dir * Math.sin(tilt) * sp, vy: Math.cos(tilt) * sp,
          len: fast ? 140 + Math.random() * 160 : 90 + Math.random() * 140,
          life: 0, ttl: fast ? 1.2 + Math.random() : 1.9 + Math.random() * 1.5,
          c: pick([V.theme.a, V.theme.b, '255,255,255']),
        })
      }
      for (let i = S.meteors.length - 1; i >= 0; i -= 1) {
        const m = S.meteors[i]
        m.life += dt
        m.x += m.vx * dt
        m.y += m.vy * dt
        const k = m.life / m.ttl
        if (k >= 1 || m.y > V.h + 200 || m.x < -300 || m.x > V.w + 300) {
          // 留一道残影再走
          if (!S.trails) S.trails = []
          const mm = Math.hypot(m.vx, m.vy) || 1
          S.trails.push({
            x1: m.x - (m.vx / mm) * m.len * 0.55,
            y1: m.y - (m.vy / mm) * m.len * 0.55,
            x2: m.x, y2: m.y,
            life: 0, ttl: 1.3, c: m.c,
          })
          S.meteors.splice(i, 1)
          continue
        }
        const fade = k < 0.12 ? k / 0.12 : k > 0.72 ? Math.max(0, (1 - k) / 0.28) : 1
        const mag = Math.hypot(m.vx, m.vy) || 1
        const tx = m.x - (m.vx / mag) * m.len
        const ty = m.y - (m.vy / mag) * m.len
        const head = (V.dark ? 0.92 : 0.5) * fade
        const g = ctx.createLinearGradient(m.x, m.y, tx, ty)
        g.addColorStop(0, 'rgba(' + m.c + ',' + head.toFixed(3) + ')')
        g.addColorStop(0.55, 'rgba(' + m.c + ',' + (head * 0.3).toFixed(3) + ')')
        g.addColorStop(1, 'rgba(' + m.c + ',0)')
        ctx.strokeStyle = g
        ctx.lineWidth = fast ? 2.2 : 1.6
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(m.x, m.y)
        ctx.lineTo(tx, ty)
        ctx.stroke()
      }
    }

    function fxDomeArc(ctx, V, S, t) {
      const cx = V.w / 2
      const cy = V.h * 1.52
      const R = V.h * 1.16
      ctx.beginPath()
      ctx.arc(cx, cy, R, Math.PI * 1.02, Math.PI * 1.98)
      ctx.strokeStyle = 'rgba(' + V.theme.a + ',' + (V.dark ? 0.24 : 0.15) + ')'
      ctx.lineWidth = 1
      ctx.stroke()
      const p = (t * 0.011) % 1
      const ang = Math.PI * (1.02 + p * 0.96)
      const px = cx + Math.cos(ang) * R
      const py = cy + Math.sin(ang) * R
      if (py > -10) {
        ctx.beginPath()
        ctx.fillStyle = 'rgba(255,255,255,' + (V.dark ? 0.55 : 0.3) + ')'
        ctx.arc(px, py, 1.8, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    function fxBoat(ctx, V, S, t) {
      const span = V.w + 160
      const x = -80 + ((t * 0.6) % span)
      const y = V.h * 0.82 + Math.sin(t * 0.7) * 2
      ctx.strokeStyle = 'rgba(' + V.theme.a + ',' + (V.dark ? 0.3 : 0.2) + ')'
      ctx.lineWidth = 1.4
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.quadraticCurveTo(x + 14, y + 7, x + 30, y)
      ctx.stroke()
      ctx.beginPath()
      ctx.strokeStyle = 'rgba(255,255,255,' + (V.dark ? 0.35 : 0.22) + ')'
      ctx.moveTo(x + 16, y - 1)
      ctx.lineTo(x + 16, y - 13)
      ctx.stroke()
    }

    function fxTower(ctx, V, S, t) {
      const n = Math.max(3, Math.min(6, Math.round(V.w / 320)))
      for (let i = 0; i < n; i += 1) {
        const cx = (V.w / (n + 1)) * (i + 1) + Math.sin(t * 0.2 + i) * 6
        const g = ctx.createLinearGradient(0, V.h, 0, V.h * 0.18)
        g.addColorStop(0, 'rgba(' + V.theme.a + ',' + (V.dark ? 0.14 : 0.08) + ')')
        g.addColorStop(1, 'rgba(' + V.theme.a + ',0)')
        ctx.fillStyle = g
        ctx.fillRect(cx - 30, V.h * 0.18, 60, V.h * 0.82)
        for (let j = 0; j < 12; j += 1) {
          const ph = (t * 0.035 + j / 12 + i * 0.13) % 1
          const y = V.h - ph * V.h * 0.82
          const a = Math.sin(ph * Math.PI) * (V.dark ? 0.5 : 0.26)
          if (a < 0.02) continue
          ctx.fillStyle = 'rgba(' + (j % 2 ? V.theme.a : V.theme.b) + ',' + a.toFixed(3) + ')'
          ctx.fillRect(cx - 1, y, 2, 2)
        }
      }
    }

    function fxJudgment(ctx, V, S, t, dt) {
      const L = S.line
      L.x = V.w / 2 + Math.sin(t * 0.07) * V.w * 0.16
      if (t > L.nextTurn) {
        L.target = (Math.random() - 0.5) * 0.14
        L.nextTurn = t + 40 + Math.random() * 60
      }
      L.ang += (L.target - L.ang) * Math.min(1, dt * 0.35)
      const half = Math.max(V.w, V.h) * 0.75
      ctx.save()
      ctx.translate(L.x, L.y)
      ctx.rotate(L.ang)
      const g = ctx.createLinearGradient(-half, 0, half, 0)
      g.addColorStop(0, 'rgba(255,255,255,0)')
      g.addColorStop(0.5, 'rgba(235,242,255,' + (V.dark ? 0.5 : 0.3) + ')')
      g.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = g
      ctx.fillRect(-half, -0.8, half * 2, 1.6)
      ctx.restore()
    }

    function fxNotes(ctx, V, S, t, dt) {
      const L = S.line
      if (!V.reduce && t > S.nextNote && S.notes.length < 6) {
        S.nextNote = t + 1.2 + Math.random() * 2.4
        S.notes.push({
          x: L.x + (Math.random() - 0.5) * V.w * 0.62,
          y: -18, v: 95 + Math.random() * 70,
          c: pick(NOTE), w: 26 + Math.random() * 10, hh: 10, flash: 0,
        })
      }
      for (let i = S.notes.length - 1; i >= 0; i -= 1) {
        const n = S.notes[i]
        n.y += n.v * dt
        if (n.flash > 0) {
          n.flash -= dt * 3.2
          if (n.flash <= 0) { S.notes.splice(i, 1); continue }
        } else if (n.y >= L.y - 4) {
          n.flash = 1
        }
        if (n.flash > 0) {
          const k = n.flash
          ctx.beginPath()
          ctx.fillStyle = 'rgba(' + n.c + ',' + (0.5 * k) + ')'
          ctx.arc(n.x, L.y, 3 + (1 - k) * 14, 0, Math.PI * 2)
          ctx.fill()
          ctx.fillStyle = 'rgba(255,255,255,' + (0.7 * k) + ')'
          ctx.fillRect(n.x - 6, L.y - 1, 12, 2)
          continue
        }
        ctx.fillStyle = 'rgba(' + n.c + ',' + (V.dark ? 0.55 : 0.42) + ')'
        ctx.fillRect(n.x - n.w / 2, n.y, n.w, n.hh)
        ctx.fillStyle = 'rgba(255,255,255,' + (V.dark ? 0.2 : 0.14) + ')'
        ctx.fillRect(n.x - n.w / 2, n.y, n.w, 2)
      }
    }

    function fxBlocks(ctx, V, S, t, dt) {
      for (let i = 0; i < S.blocks.length; i += 1) {
        const b = S.blocks[i]
        if (b.glow > 0) b.glow -= dt * 1.4
        else if (Math.random() < dt * 0.35) b.glow = 1
      }
    }

    function fxUnlock(ctx, V, S, t) {
      for (let i = 0; i < S.cards.length; i += 1) {
        const c = S.cards[i]
        if (c.lit && t > c.until) c.lit = false
        if (!c.lit && Math.random() < 0.0025) {
          c.lit = true
          c.until = t + 4.5
        }
      }
    }

    function fxLines(ctx, V, S, t) {
      if (S.lineIdx === 0 && S.lineT === 0) S.lineT = t
      if (t > S.nextLine) {
        S.lineIdx = (S.lineIdx + 1) % LINES.length
        S.nextLine = t + 52 + Math.random() * 40
        S.lineT = t
      }
      const age = t - S.lineT
      let a = 0
      if (age < 1.6) a = age / 1.6
      else if (age < 7.6) a = 1
      else if (age < 9.4) a = Math.max(0, 1 - (age - 7.6) / 1.8)
      if (a <= 0.01) return
      ctx.fillStyle = 'rgba(' + (V.dark ? '235,242,255' : '40,40,48') + ',' + (0.5 * a).toFixed(3) + ')'
      ctx.font = '300 15px "Songti SC", Georgia, serif'
      ctx.textAlign = 'center'
      ctx.fillText(LINES[S.lineIdx] || '', V.w / 2, V.h * 0.38)
      ctx.textAlign = 'left'
    }

    function fxGlitch(ctx, V, S, t, dt) {
      if (V.reduce || !V.dark) return
      if (t > S.nextGlitch) {
        S.nextGlitch = t + 26 + Math.random() * 34
        S.glitchT = 0.11
      }
      if (S.glitchT > 0) {
        S.glitchT -= dt
        const k = clamp(S.glitchT / 0.11, 0, 1)
        ctx.fillStyle = 'rgba(255,45,85,' + (0.10 * k) + ')'
        ctx.fillRect(-4, 0, V.w, V.h)
        ctx.fillStyle = 'rgba(0,229,255,' + (0.07 * k) + ')'
        ctx.fillRect(4, 0, V.w, V.h)
      }
    }

    function fxFakeNote(ctx, V, S, t) {
      if (V.reduce) return
      if (t > S.nextFake && S.fakes.length < 3) {
        S.nextFake = t + 9 + Math.random() * 14
        S.fakes.push({ x: V.w * (0.15 + Math.random() * 0.7), y: V.h * (0.2 + Math.random() * 0.5), life: 0, ttl: 4.5 })
      }
      for (let i = S.fakes.length - 1; i >= 0; i -= 1) {
        const f = S.fakes[i]
        f.life += 0.016
        const k = 1 - f.life / f.ttl
        if (k <= 0) { S.fakes.splice(i, 1); continue }
        ctx.strokeStyle = 'rgba(255,45,85,' + (0.5 * k) + ')'
        ctx.lineWidth = 1
        ctx.strokeRect(f.x - 13, f.y - 5, 26, 10)
      }
    }

    function fxPulse(ctx, V, S, t) {
      const k = (Math.sin(t * 1.5) + 1) / 2
      ctx.fillStyle = 'rgba(255,45,85,' + (0.035 * k).toFixed(3) + ')'
      ctx.fillRect(0, 0, V.w, V.h)
    }

    function fxRoman(ctx, V, S, t) {
      if (t > S.nextRoman) {
        S.nextRoman = t + 28 + Math.random() * 24
        S.roman = { n: ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][(Math.random() * 8) | 0], x: V.w + 80, life: 0 }
      }
      if (!S.roman) return
      S.roman.life += 0.016
      S.roman.x -= 46
      if (S.roman.x < -100) { S.roman = null; return }
      const a = Math.min(1, S.roman.life / 1.2)
      ctx.fillStyle = 'rgba(255,255,255,' + (0.06 * a * (V.dark ? 1 : 0.7)) + ')'
      ctx.font = '200 64px Georgia, serif'
      ctx.fillText(S.roman.n, S.roman.x, V.h * 0.3)
    }

    // ---------------- 主循环 ----------------

    function render(canvas, scene, stats, theme) {
      const ctx = canvas.getContext('2d')
      if (!ctx) return () => {}
      let w = 0
      let h = 0
      let dpr = 1
      let raf = 0
      let running = true
      let last = 0
      let t = 0
      let slow = 0

      const reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      const isDark = () => !!(document.body && document.body.hasAttribute('data-ds-dark-theme'))

      function resize() {
        dpr = Math.min(window.devicePixelRatio || 1, 2)
        w = window.innerWidth
        h = window.innerHeight
        canvas.width = Math.max(1, Math.floor(w * dpr))
        canvas.height = Math.max(1, Math.floor(h * dpr))
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        seed(scene, w, h, theme)
      }

      function frame(now) {
        if (!running) return
        if (!last) last = now
        const dt = Math.min(0.05, (now - last) / 1000)
        if (dt > 0.04) slow += dt
        else slow = Math.max(0, slow - dt * 0.5)
        last = now
        t += dt

        const V = { w, h, dark: isDark(), reduce: reduce || slow > 2, theme }
        ctx.clearRect(0, 0, w, h)
        ctx.globalCompositeOperation = V.dark ? 'lighter' : 'source-over'

        // 背景
        const bg = theme.bg
        if (bg === 'grid') bgGrid(ctx, V)
        else if (bg === 'artwork') bgArtwork(ctx, V, t)
        else if (bg === 'parallelogram') bgParallelogram(ctx, V, scene, t)
        else if (bg === 'cards') bgCards(ctx, V, scene, t)
        else if (bg === 'strips') bgStrips(ctx, V)
        else if (bg === 'dome') bgDome(ctx, V, scene, t)
        else if (bg === 'bands') bgBands(ctx, V, scene, t)
        else if (bg === 'darkred') bgDarkred(ctx, V, t)

        // 动效
        const fx = theme.fx
        if (fx.includes('nebula')) fxNebula(ctx, V, t)
        if (fx.includes('milkyway')) fxMilkyWay(ctx, V, t)
        if (fx.includes('aurora')) fxAurora(ctx, V, t)
        if (fx.includes('dust')) fxDust(ctx, V, scene, t, dt)
        if (fx.includes('constellation')) fxConstellation(ctx, V, scene, t)
        if (fx.includes('embers')) fxEmbers(ctx, V, scene, t, dt)
        if (fx.includes('stars')) fxStars(ctx, V, scene, t, dt)
        if (fx.includes('tower')) fxTower(ctx, V, scene, t)
        if (fx.includes('domearc')) fxDomeArc(ctx, V, scene, t)
        if (fx.includes('water')) { /* 水波已并进 bgDome */ }
        if (fx.includes('boat')) fxBoat(ctx, V, scene, t)
        if (fx.includes('judgment')) fxJudgment(ctx, V, scene, t, dt)
        if (fx.includes('notes')) fxNotes(ctx, V, scene, t, dt)
        if (fx.includes('blocks')) fxBlocks(ctx, V, scene, t, dt)
        if (fx.includes('unlock')) fxUnlock(ctx, V, scene, t)
        if (fx.includes('lines')) fxLines(ctx, V, scene, t)
        if (fx.includes('bandshift')) { /* 色带位移在 bgBands 里 */ }
        if (fx.includes('roman')) fxRoman(ctx, V, scene, t)
        if (fx.includes('fakenote')) fxFakeNote(ctx, V, scene, t)
        if (fx.includes('glitch')) fxGlitch(ctx, V, scene, t, dt)
        if (fx.includes('pulse')) fxPulse(ctx, V, scene, t)
        if (fx.includes('meteor')) fxMeteor(ctx, V, scene, t, dt, false)
        if (fx.includes('fastmeteor')) fxMeteor(ctx, V, scene, t, dt, true)
        if (fx.includes('trails')) fxTrails(ctx, V, scene, t, dt)
        if (fx.includes('ripple')) fxRipple(ctx, V, scene, t, dt)
        if (fx.includes('vignette')) fxVignette(ctx, V)

        raf = requestAnimationFrame(frame)
      }

      function start() {
        if (raf) cancelAnimationFrame(raf)
        last = 0
        raf = requestAnimationFrame(frame)
      }

      function onVis() {
        running = document.visibilityState !== 'hidden'
        if (running) start()
        else { cancelAnimationFrame(raf); raf = 0 }
      }

      resize()
      start()
      window.addEventListener('resize', resize)
      document.addEventListener('visibilitychange', onVis)

      return () => {
        running = false
        cancelAnimationFrame(raf)
        window.removeEventListener('resize', resize)
        document.removeEventListener('visibilitychange', onVis)
      }
    }

    // ---------------- HUD ----------------

    function pad7(n) {
      const s = String(Math.max(0, Math.floor(n)))
      return s.length >= 7 ? s : '0'.repeat(7 - s.length) + s
    }

    function Hud({ theme, stats, visible }) {
      if (!visible) return null
      const hud = theme.hud || []
      if (!hud.length) return null
      const dark = document.body && document.body.hasAttribute('data-ds-dark-theme')
      const ink = dark ? 'rgba(235,242,255,.72)' : 'rgba(30,32,40,.58)'
      const dim = dark ? 'rgba(235,242,255,.35)' : 'rgba(30,32,40,.32)'
      const now = Date.now()
      const dayP = stats && stats.dayStart
        ? clamp((now - stats.dayStart) / 86400000, 0, 1)
        : (() => { const d = new Date(); return (d.getHours() * 60 + d.getMinutes()) / 1440 })()

      const nodes = []

      if (hud.includes('progress')) {
        nodes.push(h('div', {
          key: 'p',
          style: { position: 'absolute', left: 0, top: 0, height: 2, width: (dayP * 100).toFixed(2) + '%',
            background: 'linear-gradient(90deg, rgba(110,168,254,.8), rgba(255,255,255,.9))',
            opacity: 0.5, transition: 'width 1s linear' },
        }))
      }
      if (hud.includes('score')) {
        nodes.push(h('div', {
          key: 's',
          style: { position: 'absolute', right: 20, top: 14, fontSize: 22, fontWeight: 200, letterSpacing: '.14em',
            color: ink, fontVariantNumeric: 'tabular-nums', fontFamily: 'ui-monospace, Consolas, monospace' },
        }, pad7(stats ? stats.token : 0)))
      }
      if (hud.includes('diff')) {
        nodes.push(h('div', {
          key: 'd',
          style: { position: 'absolute', right: 20, bottom: 18, fontSize: 10, letterSpacing: '.22em',
            color: dim, border: '1px solid ' + dim, padding: '3px 9px' },
        }, 'IN 15'))
      }
      if (hud.includes('rks')) {
        nodes.push(h('div', {
          key: 'r',
          style: { position: 'absolute', right: 20, bottom: 18, fontSize: 26, fontWeight: 200,
            color: ink, fontVariantNumeric: 'tabular-nums', fontFamily: 'ui-monospace, Consolas, monospace' },
        }, (stats && stats.rks ? stats.rks.toFixed(2) : '10.00')))
      }
      if (hud.includes('diffs')) {
        nodes.push(h('div', {
          key: 'ds',
          style: { position: 'absolute', left: '50%', transform: 'translateX(-50%)', bottom: 18, display: 'flex', gap: 14 },
        }, ['EZ', 'HD', 'IN', 'AT'].map((t, i) => h('span', {
          key: t,
          style: { fontSize: 10, letterSpacing: '.2em', color: i === 2 ? ink : dim,
            borderBottom: i === 2 ? '1px solid ' + ink : '1px solid transparent', paddingBottom: 2 },
        }, t))))
      }
      if (hud.includes('collection')) {
        nodes.push(h('div', {
          key: 'c',
          style: { position: 'absolute', right: 20, bottom: 18, fontSize: 11, letterSpacing: '.2em', color: dim },
        }, 'COLLECTION ' + (stats ? stats.sessions : 0) + ' / 60'))
      }
      if (hud.includes('chapter')) {
        nodes.push(h('div', {
          key: 'ch',
          style: { position: 'absolute', left: 22, top: 18, display: 'flex', alignItems: 'baseline', gap: 10 },
        },
        h('span', { style: { fontSize: 30, fontWeight: 200, color: ink, fontFamily: 'Georgia, serif', letterSpacing: '.05em' } }, 'IX'),
        h('span', { style: { writingMode: 'vertical-rl', fontSize: 10, letterSpacing: '.3em', color: dim } }, '穹顶孤舟')))
      }
      if (hud.includes('combo')) {
        const n = stats ? stats.calls : 0
        nodes.push(h('div', {
          key: 'cb',
          style: { position: 'absolute', right: 22, top: 14, textAlign: 'right' },
        },
        h('div', { style: { fontSize: 9, letterSpacing: '.3em', color: dim } }, 'COMBO'),
        h('div', { style: { fontSize: 30, fontWeight: 200, color: 'rgba(255,45,85,.72)',
          fontVariantNumeric: 'tabular-nums', fontFamily: 'ui-monospace, Consolas, monospace' } }, String(n))))
      }
      if (hud.includes('dots')) {
        nodes.push(h('div', {
          key: 'dt',
          style: { position: 'absolute', right: 22, top: 16, display: 'flex', gap: 6 },
        }, [0, 1, 2, 3, 4, 5, 6, 7].map((i) => h('span', {
          key: i,
          style: { width: 5, height: 5, borderRadius: '50%', background: i < 3 ? ink : dim },
        }))))
      }

      return h('div', {
        'aria-hidden': true,
        style: { position: 'absolute', inset: 0, pointerEvents: 'none', fontFamily: 'inherit' },
      }, nodes)
    }

    // ---------------- 选歌界面（官方布局复刻） ----------------

    function SelectScreen() {
      const [idx, setIdx] = useState(0)
      const [scale, setScale] = useState(1)

      useEffect(() => {
        const id = setInterval(() => setIdx((i) => (i + 1) % SONGS.length), 7200)
        return () => clearInterval(id)
      }, [])

      useEffect(() => {
        const calc = () => setScale(Math.min(window.innerWidth / 1920, window.innerHeight / 1080))
        calc()
        window.addEventListener('resize', calc)
        return () => window.removeEventListener('resize', calc)
      }, [])

      const cur = SONGS[idx]
      const rows = [['EZ', 4], ['HD', 9], ['IN', cur.d], ['AT', 16]]

      return h('div', { className: 'ms-root' },
        h('div', { className: 'ms-canvas', style: { transform: 'scale(' + scale + ')' } },
          h('div', { className: 'ms-bg', style: { '--h': String(cur.h) } }),
          h('div', { className: 'ms-veil' }),
          h('div', { className: 'ms-top' },
            h('div', { className: 'ms-back' }, '‹'),
            h('div', { className: 'ms-chapter' }, 'CHAPTER 9', h('b', null, ' · 穹顶孤舟')),
            h('div', { className: 'ms-rks' },
              h('span', null, 'RKS'),
              h('b', null, '15.23'),
            ),
          ),
          h('aside', { className: 'ms-list' },
            h('div', { className: 'ms-sort' }, '↓ 定数'),
            SONGS.map((s, i) =>
              h('div', { key: s.t, className: 'ms-song' + (i === idx ? ' on' : '') },
                h('i'),
                h('span', null, s.t),
                h('em', null, String(s.d)),
              ),
            ),
          ),
          h('main', { className: 'ms-stage' },
            h('div', { className: 'ms-cover', style: { '--h': String(cur.h) } },
              h('div', { className: 'ms-cover-in' }),
              h('div', { className: 'ms-mirror' }, 'MIRROR'),
            ),
            h('div', { className: 'ms-title' }, cur.t),
            h('div', { className: 'ms-artist' }, cur.a),
            h('div', { className: 'ms-diffs' },
              rows.map(([k, n]) =>
                h('div', { key: k, className: 'ms-diff' + (k === 'IN' ? ' on' : ''), 'data-k': k },
                  k,
                  h('b', null, String(n)),
                ),
              ),
            ),
            h('div', { className: 'ms-best' },
              '最高分',
              h('b', null, cur.best),
              cur.s ? h('s', null, cur.s) : null,
            ),
          ),
          h('div', { className: 'ms-play' }, 'PLAY'),
        ),
      )
    }

    // ---------------- 主组件 ----------------

    function readStore(key, fallback) {
      try {
        const v = window.localStorage.getItem(key)
        return v == null ? fallback : v
      } catch {
        return fallback
      }
    }

    function useStats() {
      const [stats, setStats] = useState(null)
      useEffect(() => {
        let alive = true
        const load = () => {
          fetch('/meteor/stats').then((r) => r.json()).then((j) => {
            if (alive && j && j.ok) setStats(j)
          }).catch(() => {})
        }
        load()
        const id = setInterval(load, 60000)
        return () => { alive = false; clearInterval(id) }
      }, [])
      return stats
    }

    function Sky() {
      const canvasRef = useRef(null)
      const sceneRef = useRef(null)
      const [themeId, setThemeId] = useState(() => {
        const id = readStore(STORE_KEY, 'starlight')
        const hit = THEMES.find((t) => t.id === id)
        return hit && !hit.hidden ? id : 'starlight'
      })
      const [skin, setSkin] = useState(() => {
        const v = readStore(SKIN_KEY, 'off')
        return SKINS.includes(v) ? v : 'off'
      })
      const [panel, setPanel] = useState(false)
      const stats = useStats()

      const theme = THEMES.find((t) => t.id === themeId) || THEMES[0]

      // canvas
      useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return
        const scene = newScene(window.innerWidth, window.innerHeight, theme)
        sceneRef.current = scene
        return render(canvas, scene, stats, theme)
      }, [theme])

      // 持久化 + 皮肤
      useEffect(() => {
        try { window.localStorage.setItem(STORE_KEY, theme.id) } catch { /* 忽略 */ }
      }, [theme.id])

      // 选歌界面的样式只注入一次
      useEffect(() => {
        let el = document.getElementById('dsh-meteor-select')
        if (!el) {
          el = document.createElement('style')
          el.id = 'dsh-meteor-select'
          el.textContent = SELECT_CSS
          document.head.appendChild(el)
        }
      }, [])

      useEffect(() => {
        try { window.localStorage.setItem(SKIN_KEY, skin) } catch { /* 忽略 */ }
        const root = document.documentElement
        if (skin === 'off') root.removeAttribute('data-meteor-skin')
        else root.setAttribute('data-meteor-skin', skin)
        let el = document.getElementById('dsh-meteor-skin')
        if (!el) {
          el = document.createElement('style')
          el.id = 'dsh-meteor-skin'
          el.textContent = SKIN_CSS
          document.head.appendChild(el)
        }
      }, [skin])

      const cycleSkin = useCallback(() => {
        setSkin((s) => SKINS[(SKINS.indexOf(s) + 1) % SKINS.length])
      }, [])

      const choose = (id) => {
        setThemeId(id)
        setPanel(false)
      }

      return h('div', {
        style: { position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 1 },
      },
        h('canvas', {
          ref: canvasRef,
          'aria-hidden': true,
          style: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', display: 'block', pointerEvents: 'none' },
        }),
        h(Hud, { theme, stats, visible: true }),
        theme.id === 'select' ? h(SelectScreen) : null,
        // 主题面板
        panel ? h('div', {
          style: {
            position: 'absolute', right: 26, bottom: 26, width: 300, padding: 14,
            pointerEvents: 'auto', zIndex: 3,
            background: 'rgba(12,12,18,.92)', border: '1px solid rgba(255,255,255,.12)',
            backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)',
            display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8,
          },
        },
        THEMES.filter((t) => !t.hidden).map((t) => h('button', {
          key: t.id,
          type: 'button',
          onClick: () => choose(t.id),
          title: t.hint,
          style: {
            padding: '9px 6px', cursor: 'pointer', font: 'inherit', fontSize: 11,
            color: t.id === theme.id ? '#fff' : 'rgba(235,242,255,.62)',
            background: t.id === theme.id ? 'rgba(167,139,250,.28)' : 'rgba(255,255,255,.04)',
            border: '1px solid ' + (t.id === theme.id ? 'rgba(167,139,250,.7)' : 'rgba(255,255,255,.08)'),
            letterSpacing: '.08em',
          },
        }, t.name)),
        h('div', { style: { gridColumn: '1 / -1', fontSize: 10, color: 'rgba(235,242,255,.4)', marginTop: 4, letterSpacing: '.08em' } },
          '右键小星切皮肤 · 当前 ' + SKIN_NAME[skin])
        ) : null,
        // 右下角那颗星
        h('button', {
          type: 'button',
          onClick: () => setPanel((p) => !p),
          onContextMenu: (e) => { e.preventDefault(); cycleSkin() },
          title: theme.name + '：' + theme.hint + '（左键换主题，右键切皮肤）',
          'aria-label': '流星主题：' + theme.name,
          style: {
            position: 'absolute', right: 10, bottom: 10, width: 13, height: 13, padding: 0,
            border: 0, borderRadius: '50%', cursor: 'pointer', pointerEvents: 'auto',
            background: 'radial-gradient(circle, rgba(255,255,255,.92), rgba(' + theme.a + ',.6) 52%, transparent 72%)',
            boxShadow: '0 0 12px rgba(' + theme.a + ',.6)',
            opacity: 0.42, transition: 'opacity .2s, transform .2s',
          },
          onMouseEnter: (e) => { e.currentTarget.style.opacity = '1'; e.currentTarget.style.transform = 'scale(1.3)' },
          onMouseLeave: (e) => { e.currentTarget.style.opacity = '.42'; e.currentTarget.style.transform = 'scale(1)' },
        }),
      )
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        ctx.slots.inject('shell.overlay', () =>
          ctx.slots.register({ name: 'shell.overlay', id: 'dsh-meteor', order: 1 }, Sky),
        )
      },
    }
  },
})
