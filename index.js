// 流星层 · 宿主半边
//
// 只干一件事：给网页那边的 HUD 供一份「今天的数字」。
// 扫 DSH 的会话记录（$DSH_HOME/sessions/*/*/*.zstd），只统计今天，缓存在内存里。

import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import zlib from 'node:zlib'

export const name = 'meteor'
export const inject = ['webServer']

const MAGIC = Buffer.from([0x28, 0xb5, 0x2f, 0xfd])
const PREFIX = '/meteor'

export function apply(ctx) {
  const DSH = process.env.DSH_HOME || path.join(os.homedir(), '.dsh')
  const sessionsRoot = path.join(DSH, 'sessions')

  let cache = { at: 0, data: null }
  const TTL = 45_000

  const dayStart = () => {
    const d = new Date()
    d.setHours(0, 0, 0, 0)
    return d.getTime()
  }

  function zstdChunks(file) {
    let buf
    try {
      buf = fs.readFileSync(file)
    } catch {
      return []
    }
    const pos = []
    let idx = buf.indexOf(MAGIC, 0)
    while (idx !== -1) {
      pos.push(idx)
      idx = buf.indexOf(MAGIC, idx + 4)
    }
    if (!pos.length) return []
    const parts = []
    for (let i = 0; i < pos.length; i += 1) {
      const start = pos[i]
      const end = i + 1 < pos.length ? pos[i + 1] : buf.length
      try {
        parts.push(zlib.zstdDecompressSync(buf.subarray(start, end)))
      } catch {
        /* 半截的块跳过 */
      }
    }
    return parts.length ? [Buffer.concat(parts)] : []
  }

  function sessionFiles() {
    const out = []
    let dirs
    try {
      dirs = fs.readdirSync(sessionsRoot, { withFileTypes: true })
    } catch {
      return out
    }
    for (const d of dirs) {
      if (!d.isDirectory()) continue
      const ws = path.join(sessionsRoot, d.name)
      let subs
      try {
        subs = fs.readdirSync(ws, { withFileTypes: true })
      } catch {
        continue
      }
      for (const s of subs) {
        if (!s.isDirectory()) continue
        const sdir = path.join(ws, s.name)
        let names
        try {
          names = fs.readdirSync(sdir)
        } catch {
          continue
        }
        const z = names.filter((f) => f.endsWith('.zstd')).sort().pop()
        if (z) out.push({ file: path.join(sdir, z), sid: s.name })
      }
    }
    return out
  }

  function collect() {
    const since = dayStart()
    const now = Date.now()
    let calls = 0
    let tokens = 0
    const worlds = new Set()
    const seen = new Set()

    for (const entry of sessionFiles()) {
      let st
      try {
        st = fs.statSync(entry.file)
      } catch {
        continue
      }
      // 今天没动过的会话不用读
      if (st.mtimeMs < since) continue
      const bufs = zstdChunks(entry.file)
      if (!bufs.length) continue
      const text = bufs[0].toString('utf8')
      for (const line of text.split('\n')) {
        if (!line || !line.includes('"assistant/message"')) continue
        let j
        try {
          j = JSON.parse(line)
        } catch {
          continue
        }
        if (j.type !== 'assistant/message') continue
        const t = Number(j.time) || 0
        if (t < since || t > now) continue
        const u = j.data?.usage
        if (!u) continue
        calls += 1
        tokens += Number(u.inputTokens || 0) + Number(u.cacheReadTokens || 0) + Number(u.outputTokens || 0)
        seen.add(entry.sid)
      }
      worlds.add(entry.file)
    }

    // rks 是个游戏化的数：今天越投入越高，封顶 16.9（AT 满级下面那一档）
    const heat = calls + tokens / 40000
    const rks = Math.min(16.9, 10 + Math.log10(heat + 1) * 2.6)

    return {
      ok: true,
      now,
      dayStart: since,
      today: { calls, tokens, cost: 0 },
      sessions: seen.size,
      rks: Math.round(rks * 100) / 100,
      token: tokens,
    }
  }

  function stats() {
    const now = Date.now()
    if (cache.data && now - cache.at < TTL) return cache.data
    try {
      cache = { at: now, data: collect() }
    } catch (e) {
      ctx.logger?.warn?.('流星层统计失败：' + e.message)
      cache = { at: now, data: { ok: false, now, today: { calls: 0, tokens: 0 }, sessions: 0, rks: 10 } }
    }
    return cache.data
  }

  ctx.effect(() => {
    const off = ctx.webServer.register({
      kind: 'exact',
      path: PREFIX + '/stats',
      handler: (req, res) => {
        res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
        res.end(JSON.stringify(stats()))
      },
    })
    return () => {
      if (typeof off === 'function') off()
    }
  })
}
