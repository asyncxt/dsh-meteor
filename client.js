// 流星层 · 全局氛围装饰
//
// 灵感：Phigros 第九章「穹顶孤舟」
//   穹顶（把世界罩住）、幽蓝边界（清洗程序）、记忆（舍弃之路）、像素塔（往天上长）
//
// 规矩：
// - 全屏 canvas 铺在 shell.overlay 里，pointer-events: none，不挡任何点击；
// - 右下角一颗很小的星点，点一下换主题（存 localStorage）；
// - 深色主题用 lighter 叠加发光，浅色主题自动变淡；
// - prefers-reduced-motion 时只留星尘呼吸，不放流星；
// - 页面切走就停 rAF，不空转。

window.__ModuleLoader__.load({
  id: '@local/dsh-meteor',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useRef, useState } = React

    const METEOR_ID = 'dsh-meteor'
    const STORE_KEY = 'dsh-meteor-theme'

    // 每个主题 = 一套配色 + 开了哪几层
    const THEMES = [
      {
        id: 'dome',
        name: '穹顶',
        star: ['176,206,255', '214,196,255', '255,214,236'],
        meteor: ['255,255,255', '226,214,255'],
        glow: '167,139,250',
        gap: [1800, 4200],
        layers: { dome: true, boundary: false, memory: false, tower: false },
      },
      {
        id: 'abyss',
        name: '幽蓝',
        star: ['110,168,254', '127,209,193', '176,206,255'],
        meteor: ['190,220,255', '127,209,193'],
        glow: '74,125,255',
        gap: [2600, 5200],
        layers: { dome: false, boundary: true, memory: false, tower: false },
      },
      {
        id: 'memory',
        name: '记忆',
        star: ['249,168,212', '255,235,245', '200,180,255'],
        meteor: ['255,214,236', '255,240,250'],
        glow: '249,168,212',
        gap: [3200, 7000],
        layers: { dome: false, boundary: false, memory: true, tower: false },
      },
      {
        id: 'tower',
        name: '塔',
        star: ['167,139,250', '127,209,193', '190,220,255'],
        meteor: ['226,214,255', '127,209,193'],
        glow: '140,110,255',
        gap: [2400, 5000],
        layers: { dome: false, boundary: false, memory: false, tower: true },
      },
      {
        id: 'full',
        name: '全境',
        star: ['110,168,254', '249,168,212', '167,139,250'],
        meteor: ['255,214,236', '226,214,255', '190,220,255'],
        glow: '167,139,250',
        gap: [1600, 3800],
        layers: { dome: true, boundary: true, memory: true, tower: true },
      },
    ]

    function loadThemeIndex() {
      try {
        const id = window.localStorage.getItem(STORE_KEY)
        const i = THEMES.findIndex((t) => t.id === id)
        return i >= 0 ? i : 0
      } catch {
        return 0
      }
    }

    const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
    const pick = (arr) => arr[(Math.random() * arr.length) | 0]

    function Sky() {
      const canvasRef = useRef(null)
      const [themeIndex, setThemeIndex] = useState(loadThemeIndex)
      const theme = THEMES[themeIndex] || THEMES[0]

      useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return
        const ctx = canvas.getContext('2d')
        if (!ctx) return

        const reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
        let raf = 0
        let running = true
        let w = 0
        let h = 0
        let dpr = 1
        let elapsed = 0
        const stars = []
        const meteors = []
        const towers = []
        let nextMeteor = 1400
        let nextForget = 3600

        const isDark = () => {
          const b = document.body
          return !!(b && b.hasAttribute('data-ds-dark-theme'))
        }

        function seedStars() {
          stars.length = 0
          const n = Math.max(40, Math.min(130, Math.round((w * h) / 15000)))
          for (let i = 0; i < n; i++) {
            stars.push({
              x: Math.random() * w,
              y: Math.random() * h,
              r: 0.4 + Math.random() * 1.1,
              phase: Math.random() * Math.PI * 2,
              speed: 0.4 + Math.random() * 1.1,
              color: pick(theme.star),
              vis: 1,
              target: 1,
              rebornAt: 0,
            })
          }
        }

        function seedTowers() {
          towers.length = 0
          if (!theme.layers.tower) return
          const n = Math.max(3, Math.min(6, Math.round(w / 320)))
          for (let i = 0; i < n; i++) {
            const x = (w / (n + 1)) * (i + 1)
            towers.push({
              x: x + (Math.random() - 0.5) * 40,
              w: 46 + Math.random() * 60,
              n: 10 + ((Math.random() * 8) | 0),
              drift: Math.random() * 0.02,
            })
          }
        }

        function resize() {
          dpr = Math.min(window.devicePixelRatio || 1, 2)
          w = window.innerWidth
          h = window.innerHeight
          canvas.width = Math.max(1, Math.floor(w * dpr))
          canvas.height = Math.max(1, Math.floor(h * dpr))
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
          seedStars()
          seedTowers()
        }

        function spawn() {
          const dir = Math.random() < 0.5 ? -1 : 1
          const tilt = 0.32 + Math.random() * 0.5
          const speed = 300 + Math.random() * 380
          const x = dir < 0 ? w * (0.35 + Math.random() * 0.75) : w * Math.random() * 0.65
          meteors.push({
            x,
            y: -30 - Math.random() * 60,
            vx: dir * Math.sin(tilt) * speed,
            vy: Math.cos(tilt) * speed,
            len: 80 + Math.random() * 150,
            life: 0,
            ttl: 1.8 + Math.random() * 1.6,
            color: pick(theme.meteor),
          })
        }

        // ---------- 各层 ----------

        function drawDome(dark) {
          const cx = w / 2
          const cy = h * 1.52
          const R = h * 1.16
          const base = dark ? 0.26 : 0.16
          // 弧线本身
          ctx.beginPath()
          ctx.arc(cx, cy, R, Math.PI * 1.02, Math.PI * 1.98)
          ctx.strokeStyle = 'rgba(' + theme.glow + ',' + base.toFixed(3) + ')'
          ctx.lineWidth = 1
          ctx.stroke()
          // 弧外侧压暗一点，像真的有层罩子
          if (dark) {
            ctx.save()
            ctx.beginPath()
            ctx.rect(0, 0, w, h)
            ctx.arc(cx, cy, R, 0, Math.PI * 2, true)
            ctx.fillStyle = 'rgba(5,5,12,0.30)'
            ctx.fill()
            ctx.restore()
          }
          // 沿弧巡游的一点光
          const t = (elapsed * 0.06) % 1
          const ang = Math.PI * (1.02 + t * 0.96)
          const px = cx + Math.cos(ang) * R
          const py = cy + Math.sin(ang) * R
          if (px > -20 && px < w + 20 && py > -20) {
            ctx.beginPath()
            ctx.fillStyle = 'rgba(255,255,255,' + (dark ? 0.5 : 0.32) + ')'
            ctx.arc(px, py, 1.6, 0, Math.PI * 2)
            ctx.fill()
          }
        }

        function drawBoundary(dark) {
          const edge = 74
          const pulse = 0.72 + Math.sin(elapsed * 0.7) * 0.28
          const base = (dark ? 0.26 : 0.15) * pulse
          const rgb = theme.glow
          let g

          g = ctx.createLinearGradient(0, 0, edge, 0)
          g.addColorStop(0, 'rgba(' + rgb + ',' + base.toFixed(3) + ')')
          g.addColorStop(1, 'rgba(' + rgb + ',0)')
          ctx.fillStyle = g
          ctx.fillRect(0, 0, edge, h)

          g = ctx.createLinearGradient(w, 0, w - edge, 0)
          g.addColorStop(0, 'rgba(' + rgb + ',' + base.toFixed(3) + ')')
          g.addColorStop(1, 'rgba(' + rgb + ',0)')
          ctx.fillStyle = g
          ctx.fillRect(w - edge, 0, edge, h)

          g = ctx.createLinearGradient(0, 0, 0, edge)
          g.addColorStop(0, 'rgba(' + rgb + ',' + (base * 0.8).toFixed(3) + ')')
          g.addColorStop(1, 'rgba(' + rgb + ',0)')
          ctx.fillStyle = g
          ctx.fillRect(0, 0, w, edge)

          g = ctx.createLinearGradient(0, h, 0, h - edge)
          g.addColorStop(0, 'rgba(' + rgb + ',' + (base * 0.8).toFixed(3) + ')')
          g.addColorStop(1, 'rgba(' + rgb + ',0)')
          ctx.fillStyle = g
          ctx.fillRect(0, h - edge, w, edge)
        }

        function drawTowers(dark) {
          for (let i = 0; i < towers.length; i++) {
            const tw = towers[i]
            const cx = tw.x + Math.sin(elapsed * 0.2 + i) * 6
            const g = ctx.createLinearGradient(0, h, 0, h * 0.18)
            g.addColorStop(0, 'rgba(' + theme.glow + ',' + (dark ? 0.16 : 0.09) + ')')
            g.addColorStop(1, 'rgba(' + theme.glow + ',0)')
            ctx.fillStyle = g
            ctx.fillRect(cx - tw.w / 2, h * 0.18, tw.w, h * 0.82)

            for (let j = 0; j < tw.n; j++) {
              const ph = (elapsed * 0.035 + j / tw.n + tw.drift) % 1
              const y = h - ph * h * 0.82
              const a = Math.sin(ph * Math.PI) * (dark ? 0.55 : 0.3)
              if (a <= 0.01) continue
              ctx.fillStyle = 'rgba(' + theme.star[j % theme.star.length] + ',' + a.toFixed(3) + ')'
              ctx.fillRect(cx - 0.9, y, 1.8, 1.8)
            }
          }
        }

        // ---------- 主循环 ----------

        let last = 0
        function frame(now) {
          if (!running) return
          if (!last) last = now
          const dt = Math.min(0.05, (now - last) / 1000)
          last = now
          elapsed += dt
          const dark = isDark()
          ctx.clearRect(0, 0, w, h)
          ctx.globalCompositeOperation = dark ? 'lighter' : 'source-over'

          if (theme.layers.tower) drawTowers(dark)
          if (theme.layers.boundary) drawBoundary(dark)
          if (theme.layers.dome) drawDome(dark)

          // 星尘：呼吸 + （记忆主题）偶尔熄灭又亮起
          if (theme.layers.memory) {
            nextForget -= dt * 1000
            if (nextForget <= 0) {
              const alive = stars.filter((s) => s.vis > 0.9 && s.target === 1)
              if (alive.length > 6) {
                const s = alive[(Math.random() * alive.length) | 0]
                s.target = 0
                s.rebornAt = now + 2200 + Math.random() * 4200
              }
              nextForget = 1300 + Math.random() * 2600
            }
          }
          for (let i = 0; i < stars.length; i++) {
            const s = stars[i]
            s.phase += dt * s.speed
            if (s.target === 0 && s.vis < 0.06 && now >= s.rebornAt) {
              s.x = clamp(s.x + (Math.random() - 0.5) * 180, 10, w - 10)
              s.y = clamp(s.y + (Math.random() - 0.5) * 180, 10, h - 10)
              s.target = 1
            }
            s.vis += (s.target - s.vis) * Math.min(1, dt * 2.2)
            const base = dark ? 0.5 : 0.25
            const amp = dark ? 0.32 : 0.14
            const a = Math.max(0, (base + Math.sin(s.phase) * amp) * s.vis)
            if (a <= 0.004) continue
            ctx.beginPath()
            ctx.fillStyle = 'rgba(' + s.color + ',' + a.toFixed(3) + ')'
            ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
            ctx.fill()
          }

          // 流星
          if (!reduce) {
            nextMeteor -= dt * 1000
            if (nextMeteor <= 0 && meteors.length < 3) {
              spawn()
              nextMeteor = theme.gap[0] + Math.random() * (theme.gap[1] - theme.gap[0])
            }
            for (let i = meteors.length - 1; i >= 0; i--) {
              const m = meteors[i]
              m.life += dt
              m.x += m.vx * dt
              m.y += m.vy * dt
              const t = m.life / m.ttl
              if (t >= 1 || m.x < -260 || m.x > w + 260 || m.y > h + 260) {
                meteors.splice(i, 1)
                continue
              }
              const fade = t < 0.12 ? t / 0.12 : t > 0.72 ? Math.max(0, (1 - t) / 0.28) : 1
              const mag = Math.hypot(m.vx, m.vy) || 1
              const nx = m.vx / mag
              const ny = m.vy / mag
              const tx = m.x - nx * m.len
              const ty = m.y - ny * m.len
              const head = (dark ? 0.95 : 0.55) * fade
              const g = ctx.createLinearGradient(m.x, m.y, tx, ty)
              g.addColorStop(0, 'rgba(' + m.color + ',' + head.toFixed(3) + ')')
              g.addColorStop(0.55, 'rgba(' + m.color + ',' + (head * 0.32).toFixed(3) + ')')
              g.addColorStop(1, 'rgba(' + m.color + ',0)')
              ctx.strokeStyle = g
              ctx.lineWidth = dark ? 1.7 : 1.2
              ctx.lineCap = 'round'
              ctx.beginPath()
              ctx.moveTo(m.x, m.y)
              ctx.lineTo(tx, ty)
              ctx.stroke()
              ctx.beginPath()
              ctx.fillStyle = 'rgba(' + m.color + ',' + head.toFixed(3) + ')'
              ctx.arc(m.x, m.y, dark ? 1.9 : 1.3, 0, Math.PI * 2)
              ctx.fill()
            }
          }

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
          else {
            cancelAnimationFrame(raf)
            raf = 0
          }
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
      }, [theme])

      const nextTheme = () => {
        const i = (themeIndex + 1) % THEMES.length
        setThemeIndex(i)
        try {
          window.localStorage.setItem(STORE_KEY, THEMES[i].id)
        } catch {
          /* 存不了就算了，下次从第一个开始 */
        }
      }

      return h(
        'div',
        {
          style: {
            position: 'fixed',
            inset: 0,
            pointerEvents: 'none',
            zIndex: 1,
          },
        },
        h('canvas', {
          ref: canvasRef,
          'aria-hidden': true,
          style: {
            position: 'absolute',
            left: 0,
            top: 0,
            width: '100%',
            height: '100%',
            display: 'block',
            pointerEvents: 'none',
          },
        }),
        // 右下角那颗星：点一下换主题
        h('button', {
          type: 'button',
          onClick: nextTheme,
          title: '主题：' + theme.name + '（点一下换下一个）',
          'aria-label': '切换流星主题，当前：' + theme.name,
          style: {
            position: 'absolute',
            right: 10,
            bottom: 10,
            width: 12,
            height: 12,
            padding: 0,
            border: 0,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(255,255,255,.9), rgba(167,139,250,.55) 55%, transparent 72%)',
            boxShadow: '0 0 10px rgba(167,139,250,.55)',
            opacity: 0.4,
            cursor: 'pointer',
            pointerEvents: 'auto',
            transition: 'opacity .2s, transform .2s',
          },
          onMouseEnter: (e) => {
            e.currentTarget.style.opacity = '0.95'
            e.currentTarget.style.transform = 'scale(1.25)'
          },
          onMouseLeave: (e) => {
            e.currentTarget.style.opacity = '0.4'
            e.currentTarget.style.transform = 'scale(1)'
          },
        }),
      )
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        ctx.slots.inject('shell.overlay', () =>
          ctx.slots.register(
            {
              name: 'shell.overlay',
              id: METEOR_ID,
              order: 1,
            },
            Sky,
          ),
        )
      },
    }
  },
})
