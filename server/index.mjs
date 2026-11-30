import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)
const ROOT = path.resolve('out')
const BRIDGE_SCRIPT = path.resolve('server/media-bridge.ps1')
const AUDIO_BRIDGE_SCRIPT = path.resolve('server/audio-bridge.ps1')
const PROFILES_FILE = path.resolve('server/profiles.json')
const TODOS_FILE = path.resolve('server/todos.json')
const PORT = Number(process.env.PORT || 3000)

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.apk': 'application/vnd.android.package-archive',
  '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain; charset=utf-8',
}

let mediaCache = { ts: 0, data: null }
let mixerCache = { ts: 0, data: null }
let hnCache = { ts: 0, data: null }
let newsCache = { ts: 0, data: null }
let cryptoCache = new Map() // key -> { ts, data }
let coinItemCache = new Map() // `${currency}:${id}` -> { ts, coin }
let coinMetaCache = new Map([
  ['bitcoin', { symbol: 'BTC', name: 'Bitcoin' }],
  ['ethereum', { symbol: 'ETH', name: 'Ethereum' }],
  ['solana', { symbol: 'SOL', name: 'Solana' }],
  ['ripple', { symbol: 'XRP', name: 'XRP' }],
  ['dogecoin', { symbol: 'DOGE', name: 'Dogecoin' }],
  ['cardano', { symbol: 'ADA', name: 'Cardano' }],
  ['binancecoin', { symbol: 'BNB', name: 'BNB' }],
  ['avalanche-2', { symbol: 'AVAX', name: 'Avalanche' }],
  ['the-open-network', { symbol: 'TON', name: 'Toncoin' }],
  ['sui', { symbol: 'SUI', name: 'Sui' }],
  ['pepe', { symbol: 'PEPE', name: 'Pepe' }],
  ['chainlink', { symbol: 'LINK', name: 'Chainlink' }],
  ['polkadot', { symbol: 'DOT', name: 'Polkadot' }],
  ['shiba-inu', { symbol: 'SHIB', name: 'Shiba Inu' }],
  ['arbitrum', { symbol: 'ARB', name: 'Arbitrum' }],
  ['kaspa', { symbol: 'KAS', name: 'Kaspa' }],
])
let fxCache = { ts: 0, rates: { usd: 1, inr: 84.5, eur: 0.92, gbp: 0.79 } }
let weatherCache = new Map() // place -> { ts, data }
const metaCache = new Map() // key -> { coverUrl, syncedLyrics, lyrics }

const DEFAULT_CRYPTO_IDS = ['bitcoin', 'ethereum', 'solana', 'ripple', 'dogecoin']
const CURRENCY_SYMBOLS = { usd: '$', inr: '₹', eur: '€', gbp: '£' }
const COIN_COLORS = {
  BTC: '#f2a03a',
  ETH: '#8a9bff',
  SOL: '#3fd0a0',
  XRP: '#53a6ff',
  DOGE: '#e8c458',
  BNB: '#f3ba2f',
  ADA: '#3cc8c8',
  AVAX: '#e84142',
  TON: '#0098ea',
  SUI: '#4da2ff',
  LINK: '#2a5ada',
  DOT: '#e6007a',
  PEPE: '#3fd07a',
  SHIB: '#f58a3c',
  ARB: '#28a0f0',
}

function colorForSymbol(sym) {
  if (COIN_COLORS[sym]) return COIN_COLORS[sym]
  const palette = ['#46d4bb', '#4d8bff', '#f2b53a', '#e8825a', '#be82f5', '#3fd07a']
  let hash = 0
  for (let i = 0; i < sym.length; i++) hash = (hash * 31 + sym.charCodeAt(i)) >>> 0
  return palette[hash % palette.length]
}

async function searchCrypto(query) {
  const q = String(query || '').trim()
  if (!q) return []
  try {
    const res = await fetch(`https://api.coingecko.com/api/v3/search?query=${encodeURIComponent(q)}`, {
      headers: { 'User-Agent': 'DOKIDEK-Aurora/1.0' },
      signal: AbortSignal.timeout(4500),
    })
    if (!res.ok) return []
    const json = await res.json()
    return (json?.coins || []).slice(0, 10).map((c) => {
      const item = {
        id: c.id,
        symbol: String(c.symbol || '').toUpperCase(),
        name: c.name,
        thumb: c.thumb || null,
      }
      coinMetaCache.set(c.id, { symbol: item.symbol, name: item.name, image: item.thumb })
      return item
    })
  } catch {
    return []
  }
}

async function getFxRate(currency) {
  if (currency === 'usd') return 1
  const now = Date.now()
  if (now - fxCache.ts > 3600000) {
    try {
      const res = await fetch('https://open.er-api.com/v6/latest/USD', { signal: AbortSignal.timeout(3500) })
      if (res.ok) {
        const json = await res.json()
        if (json?.rates) {
          fxCache = {
            ts: now,
            rates: {
              usd: 1,
              inr: Number(json.rates.INR || 84.5),
              eur: Number(json.rates.EUR || 0.92),
              gbp: Number(json.rates.GBP || 0.79),
            },
          }
        }
      }
    } catch {}
  }
  return fxCache.rates[currency] || 1
}

async function fetchFallbackCoin(id, currency) {
  const meta = coinMetaCache.get(id) || { symbol: id.toUpperCase(), name: id }
  const sym = meta.symbol
  const fx = await getFxRate(currency)

  // Try Binance
  try {
    const r = await fetch(`https://api.binance.com/api/v3/ticker/24hr?symbol=${encodeURIComponent(sym)}USDT`, {
      signal: AbortSignal.timeout(3000),
    })
    if (r.ok) {
      const t = await r.json()
      return {
        id,
        symbol: sym,
        name: meta.name,
        image: meta.image || null,
        color: colorForSymbol(sym),
        price: Number(t.lastPrice) * fx,
        change24h: Number(t.priceChangePercent || 0),
        currencySymbol: CURRENCY_SYMBOLS[currency] || '$',
      }
    }
  } catch {}

  // Try KuCoin
  try {
    const r = await fetch(`https://api.kucoin.com/api/v1/market/stats?symbol=${encodeURIComponent(sym)}-USDT`, {
      signal: AbortSignal.timeout(3000),
    })
    if (r.ok) {
      const json = await r.json()
      const d = json?.data
      if (d?.last) {
        return {
          id,
          symbol: sym,
          name: meta.name,
          image: meta.image || null,
          color: colorForSymbol(sym),
          price: Number(d.last) * fx,
          change24h: Number(d.changeRate || 0) * 100,
          currencySymbol: CURRENCY_SYMBOLS[currency] || '$',
        }
      }
    }
  } catch {}

  return null
}

async function getCryptoState(idsParam = '', vs = 'usd', force = false) {
  const currency = ['usd', 'inr', 'eur', 'gbp'].includes(vs.toLowerCase()) ? vs.toLowerCase() : 'usd'
  const idsList = idsParam
    ? idsParam
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean)
        .slice(0, 12)
    : DEFAULT_CRYPTO_IDS

  const cacheKey = `${currency}:${idsList.join(',')}`
  const now = Date.now()
  const cached = cryptoCache.get(cacheKey)
  if (!force && cached && now - cached.ts < 15000) {
    return cached.data
  }

  // Check per-coin cache so removing/reordering coins never triggers a rate-limited refetch
  const missingIds = force
    ? idsList
    : idsList.filter((id) => {
        const entry = coinItemCache.get(`${currency}:${id}`)
        return !entry || now - entry.ts >= 45000
      })

  if (missingIds.length > 0) {
    try {
      const url = `https://api.coingecko.com/api/v3/coins/markets?vs_currency=${currency}&ids=${encodeURIComponent(missingIds.join(','))}&order=market_cap_desc&per_page=20&page=1&sparkline=false&price_change_percentage=24h`
      const res = await fetch(url, {
        headers: { 'User-Agent': 'DOKIDEK-Aurora/1.0' },
        signal: AbortSignal.timeout(4500),
      })
      if (res.ok) {
        const list = await res.json()
        if (Array.isArray(list)) {
          for (const item of list) {
            const sym = String(item.symbol || '').toUpperCase()
            const coin = {
              id: item.id,
              symbol: sym,
              name: item.name || sym,
              image: item.image || null,
              color: colorForSymbol(sym),
              price: Number(item.current_price),
              change24h: Number(item.price_change_percentage_24h ?? 0),
              currencySymbol: CURRENCY_SYMBOLS[currency] || '$',
            }
            coinMetaCache.set(item.id, { symbol: sym, name: coin.name, image: coin.image })
            coinItemCache.set(`${currency}:${item.id}`, { ts: now, coin })
          }
        }
      }
    } catch {}

    // Fallback to Binance / KuCoin for any coins still missing (e.g. if CoinGecko returned 429)
    const stillMissing = missingIds.filter((id) => {
      const entry = coinItemCache.get(`${currency}:${id}`)
      return !entry || now - entry.ts >= 45000
    })
    if (stillMissing.length > 0) {
      await Promise.all(
        stillMissing.map(async (id) => {
          const coin = await fetchFallbackCoin(id, currency)
          if (coin) coinItemCache.set(`${currency}:${id}`, { ts: now, coin })
        }),
      )
    }
  }

  const coins = idsList.map((id) => coinItemCache.get(`${currency}:${id}`)?.coin).filter(Boolean)
  if (coins.length > 0) {
    const payload = { live: true, currency, updatedAt: now, coins }
    cryptoCache.set(cacheKey, { ts: now, data: payload })
    return payload
  }

  return cached?.data || { live: false, currency, updatedAt: now, coins: [] }
}

async function getWeatherState(place = 'New Delhi') {
  const q = String(place || 'New Delhi').trim() || 'New Delhi'
  const key = q.toLowerCase()
  const now = Date.now()
  const cached = weatherCache.get(key)
  if (cached && now - cached.ts < 300000) {
    return cached.data
  }

  try {
    const geoRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=en&format=json`,
      { signal: AbortSignal.timeout(4000) },
    )
    if (!geoRes.ok) throw new Error('geo failed')
    const geo = await geoRes.json()
    const hit = geo?.results?.[0]
    if (!hit) return cached?.data || { ok: false, place: q }

    const wRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${hit.latitude}&longitude=${hit.longitude}&current=temperature_2m,weather_code&timezone=auto`,
      { signal: AbortSignal.timeout(4000) },
    )
    if (!wRes.ok) throw new Error('weather failed')
    const w = await wRes.json()
    const code = Number(w?.current?.weather_code ?? 0)
    const temp = Math.round(Number(w?.current?.temperature_2m ?? 20))
    const condition =
      code === 0
        ? 'Clear skies'
        : code <= 3
          ? 'Partly cloudy'
          : code <= 48
            ? 'Foggy'
            : code <= 67
              ? 'Rainy'
              : code <= 77
                ? 'Snow'
                : 'Stormy'

    const payload = {
      ok: true,
      place: hit.name,
      country: hit.country || '',
      timezone: w.timezone || hit.timezone || 'auto',
      temp,
      condition,
    }
    weatherCache.set(key, { ts: now, data: payload })
    return payload
  } catch {
    return cached?.data || { ok: false, place: q }
  }
}

// Cross-device profile state store
let profileStore = {}
try {
  if (fs.existsSync(PROFILES_FILE)) {
    profileStore = JSON.parse(fs.readFileSync(PROFILES_FILE, 'utf8') || '{}')
  }
} catch {
  profileStore = {}
}
const sseClients = new Map() // profile -> Set<res>
const todoSseClients = new Set()

const DEFAULT_TODOS = {
  version: 1,
  updatedAt: Date.now(),
  lists: [
    { name: 'Inbox', color: '#2fc4a8' },
    { name: 'Stream', color: '#4d7bff' },
  ],
  tasks: [
    { id: 1, title: 'Reply to the sponsor email', list: 'Inbox', bucket: 'today', done: false, createdAt: Date.now() - 40000 },
    { id: 2, title: 'Post the clip to Instagram', list: 'Stream', bucket: 'today', done: false, createdAt: Date.now() - 30000 },
    { id: 3, title: 'Order a new mic arm', list: 'Inbox', bucket: 'upcoming', dueLabel: 'This week', done: false, createdAt: Date.now() - 20000 },
    { id: 4, title: 'Gym at 7:30', list: 'Inbox', bucket: 'today', done: false, createdAt: Date.now() - 10000 },
    { id: 5, title: "Edit Friday's stream highlights", list: 'Stream', bucket: 'today', done: true, createdAt: Date.now() - 50000 },
  ],
}

let todoStore = DEFAULT_TODOS
try {
  if (fs.existsSync(TODOS_FILE)) {
    const parsed = JSON.parse(fs.readFileSync(TODOS_FILE, 'utf8'))
    if (parsed && Array.isArray(parsed.tasks) && Array.isArray(parsed.lists)) {
      todoStore = parsed
    }
  }
} catch {
  todoStore = DEFAULT_TODOS
}

function broadcastTodos(data) {
  const payload = `data: ${JSON.stringify(data)}\n\n`
  for (const client of todoSseClients) {
    try {
      client.write(payload)
    } catch {
      todoSseClients.delete(client)
    }
  }
}

function saveTodosData(patch) {
  todoStore = {
    version: (todoStore.version || 0) + 1,
    updatedAt: Date.now(),
    lists: Array.isArray(patch.lists) ? patch.lists : todoStore.lists,
    tasks: Array.isArray(patch.tasks) ? patch.tasks : todoStore.tasks,
  }
  try {
    fs.writeFileSync(TODOS_FILE, JSON.stringify(todoStore, null, 2))
  } catch {}
  broadcastTodos(todoStore)
  return todoStore
}

function getProfileRecord(profile = 'default') {
  if (!profileStore[profile]) {
    profileStore[profile] = { version: 0, updatedAt: Date.now(), state: null }
  }
  return profileStore[profile]
}

function broadcastProfile(profile, record) {
  const clients = sseClients.get(profile)
  if (!clients) return
  const payload = `data: ${JSON.stringify(record)}\n\n`
  for (const client of clients) {
    try {
      client.write(payload)
    } catch {
      clients.delete(client)
    }
  }
}

function saveProfileState(profile, patch) {
  const current = getProfileRecord(profile)
  const next = {
    version: current.version + 1,
    updatedAt: Date.now(),
    state: { ...(current.state || {}), ...patch },
  }
  profileStore[profile] = next
  try {
    fs.writeFileSync(PROFILES_FILE, JSON.stringify(profileStore, null, 2))
  } catch {}
  broadcastProfile(profile, next)
  return next
}

function parseLrc(lrc) {
  if (!lrc || typeof lrc !== 'string') return []
  const out = []
  for (const rawLine of lrc.split(/\r?\n/)) {
    const match = rawLine.match(/^\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]\s*(.*)$/)
    if (!match) continue
    const min = Number(match[1])
    const sec = Number(match[2])
    const msStr = (match[3] || '0').padEnd(3, '0').slice(0, 3)
    const time = min * 60 + sec + Number(msStr) / 1000
    const text = match[4].trim()
    if (text) out.push({ time, text })
  }
  return out
}

async function fetchMetadata(artist, title, album, duration) {
  const key = `${artist}::${title}`.toLowerCase()
  if (metaCache.has(key)) return metaCache.get(key)

  const result = {
    coverUrl: null,
    syncedLyrics: [],
    lyrics: [],
  }

  // 1. Fetch synced lyrics from lrclib.net
  try {
    const params = new URLSearchParams({
      artist_name: artist || '',
      track_name: title || '',
    })
    if (album) params.set('album_name', album)
    if (duration > 0) params.set('duration', String(Math.round(duration)))

    let lrcData = null
    const res = await fetch(`https://lrclib.net/api/get?${params.toString()}`, {
      headers: { 'User-Agent': 'DOKIDEK-Aurora/1.0' },
      signal: AbortSignal.timeout(4000),
    })
    if (res.ok) {
      lrcData = await res.json()
    } else {
      const searchRes = await fetch(
        `https://lrclib.net/api/search?q=${encodeURIComponent(`${artist} ${title}`.trim())}`,
        { headers: { 'User-Agent': 'DOKIDEK-Aurora/1.0' }, signal: AbortSignal.timeout(4000) },
      )
      if (searchRes.ok) {
        const list = await searchRes.json()
        if (Array.isArray(list) && list.length > 0) {
          lrcData = list.find((item) => item.syncedLyrics) || list[0]
        }
      }
    }

    if (lrcData) {
      if (lrcData.syncedLyrics) {
        result.syncedLyrics = parseLrc(lrcData.syncedLyrics)
        result.lyrics = result.syncedLyrics.map((l) => l.text)
      } else if (lrcData.plainLyrics) {
        result.lyrics = lrcData.plainLyrics
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean)
      }
    }
  } catch {
    // ignore lyrics fetch errors
  }

  // 2. Fetch high-res cover art from iTunes Search API
  try {
    const q = encodeURIComponent(`${artist} ${title}`.trim())
    const itunesRes = await fetch(`https://itunes.apple.com/search?term=${q}&entity=song&limit=1`, {
      signal: AbortSignal.timeout(3500),
    })
    if (itunesRes.ok) {
      const json = await itunesRes.json()
      const art = json?.results?.[0]?.artworkUrl100
      if (art) {
        result.coverUrl = art.replace(/100x100bb\.(jpg|png)/i, '600x600bb.$1')
      }
    }
  } catch {
    // ignore artwork fetch errors
  }

  metaCache.set(key, result)
  return result
}

async function runAudioBridge(args) {
  const { stdout } = await execFileAsync(
    'powershell.exe',
    ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', AUDIO_BRIDGE_SCRIPT, ...args],
    { timeout: 6000, maxBuffer: 2 * 1024 * 1024 },
  )
  return JSON.parse(stdout.trim() || '{}')
}

async function getMixerState() {
  const now = Date.now()
  if (mixerCache.data && now - mixerCache.ts < 600) {
    return mixerCache.data
  }
  try {
    const raw = await runAudioBridge(['-Command', 'status'])
    const payload = { live: true, ...raw }
    mixerCache = { ts: now, data: payload }
    return payload
  } catch {
    return mixerCache.data || { live: false, sessions: [] }
  }
}

async function runBridge(cmd, arg = '') {
  const { stdout } = await execFileAsync(
    'powershell.exe',
    ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', BRIDGE_SCRIPT, '-Command', cmd, '-Arg', arg],
    { timeout: 8000, maxBuffer: 8 * 1024 * 1024 },
  )
  return JSON.parse(stdout.trim() || '{}')
}

async function getSpotifyState() {
  const now = Date.now()
  if (mediaCache.data && now - mediaCache.ts < 1000) {
    return mediaCache.data
  }

  let raw
  try {
    raw = await runBridge('status')
  } catch {
    // Keep last known good state briefly if PowerShell hiccups
    if (mediaCache.data) return mediaCache.data
    return { active: false }
  }

  if (!raw?.active || !raw.title) {
    const empty = { active: false }
    mediaCache = { ts: now, data: empty }
    return empty
  }

  const meta = await fetchMetadata(raw.artist || '', raw.title || '', raw.album || '', raw.duration || 0)
  const payload = {
    active: true,
    app: raw.app || 'Spotify',
    title: raw.title,
    artist: raw.artist || 'Unknown Artist',
    album: raw.album || '',
    playing: Boolean(raw.playing),
    shuffle: Boolean(raw.shuffle),
    repeat: Boolean(raw.repeat),
    position: Number(raw.position || 0),
    duration: Number(raw.duration || 0),
    coverUrl: raw.thumbnail || meta.coverUrl || '/dk/aurora.jpg',
    syncedLyrics: meta.syncedLyrics,
    lyrics: meta.lyrics.length > 0 ? meta.lyrics : ['♪ Instrumental / Lyrics unavailable'],
  }

  mediaCache = { ts: now, data: payload }
  return payload
}

function sendJson(res, status, obj) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'no-store',
  })
  res.end(JSON.stringify(obj))
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    })
    return res.end()
  }

  const parsedUrl = new URL(req.url || '/', `http://localhost:${PORT}`)
  const urlPath = decodeURIComponent(parsedUrl.pathname)
  const profile = parsedUrl.searchParams.get('profile') || 'default'

  if (urlPath === '/api/state' && req.method === 'GET') {
    return sendJson(res, 200, getProfileRecord(profile))
  }

  if (urlPath === '/api/state' && req.method === 'POST') {
    let body = ''
    req.on('data', (chunk) => (body += chunk))
    req.on('end', () => {
      try {
        const parsed = JSON.parse(body || '{}')
        const next = saveProfileState(profile, parsed.state || parsed)
        return sendJson(res, 200, next)
      } catch (err) {
        return sendJson(res, 400, { error: String(err) })
      }
    })
    return
  }

  if (urlPath === '/api/state/stream' && req.method === 'GET') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'Access-Control-Allow-Origin': '*',
    })
    res.write(`data: ${JSON.stringify(getProfileRecord(profile))}\n\n`)
    if (!sseClients.has(profile)) sseClients.set(profile, new Set())
    sseClients.get(profile).add(res)
    const heartbeat = setInterval(() => {
      try {
        res.write(': ping\n\n')
      } catch {}
    }, 15000)
    req.on('close', () => {
      clearInterval(heartbeat)
      sseClients.get(profile)?.delete(res)
    })
    return
  }

  if (urlPath === '/api/todos' && req.method === 'GET') {
    return sendJson(res, 200, todoStore)
  }

  if (urlPath === '/api/todos' && req.method === 'POST') {
    let body = ''
    req.on('data', (chunk) => (body += chunk))
    req.on('end', () => {
      try {
        const parsed = JSON.parse(body || '{}')
        const next = saveTodosData(parsed)
        return sendJson(res, 200, next)
      } catch (err) {
        return sendJson(res, 400, { error: String(err) })
      }
    })
    return
  }

  if (urlPath === '/api/todos/stream' && req.method === 'GET') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'Access-Control-Allow-Origin': '*',
    })
    res.write(`data: ${JSON.stringify(todoStore)}\n\n`)
    todoSseClients.add(res)
    const heartbeat = setInterval(() => {
      try {
        res.write(': ping\n\n')
      } catch {}
    }, 15000)
    req.on('close', () => {
      clearInterval(heartbeat)
      todoSseClients.delete(res)
    })
    return
  }

  if (urlPath === '/api/crypto/search' && req.method === 'GET') {
    const q = parsedUrl.searchParams.get('q') || ''
    const results = await searchCrypto(q)
    return sendJson(res, 200, { results })
  }

  if (urlPath === '/api/crypto' && req.method === 'GET') {
    try {
      const force = parsedUrl.searchParams.get('refresh') === '1'
      const ids = parsedUrl.searchParams.get('ids') || ''
      const vs = parsedUrl.searchParams.get('vs') || 'usd'
      const data = await getCryptoState(ids, vs, force)
      return sendJson(res, 200, data)
    } catch (err) {
      return sendJson(res, 500, { live: false, coins: [], error: String(err) })
    }
  }

  if (urlPath === '/api/news' && req.method === 'GET') {
    try {
      const force = parsedUrl.searchParams.get('refresh') === '1'
      if (!force && newsCache.data && Date.now() - newsCache.ts < 45_000) {
        return sendJson(res, 200, newsCache.data)
      }
      const FEEDS = [
        { name: 'BBC News', category: 'World', url: 'https://feeds.bbci.co.uk/news/world/rss.xml' },
        { name: 'NPR News', category: 'World', url: 'https://feeds.npr.org/1001/rss.xml' },
        { name: 'TechCrunch', category: 'Tech', url: 'https://techcrunch.com/feed/' },
        { name: 'The Verge', category: 'Tech', url: 'https://www.theverge.com/rss/index.xml' },
        { name: 'Ars Technica', category: 'Tech', url: 'https://feeds.arstechnica.com/arstechnica/index' },
        { name: 'BBC Business', category: 'Business', url: 'https://feeds.bbci.co.uk/news/business/rss.xml' },
      ]
      const decodeXml = (s = '') =>
        s
          .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
          .replace(/<[^>]+>/g, ' ')
          .replace(/&amp;/g, '&')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&quot;/g, '"')
          .replace(/&#39;|&apos;/g, "'")
          .replace(/\s+/g, ' ')
          .trim()

      const parseFeed = async (feed) => {
        try {
          const r = await fetch(feed.url, {
            headers: { 'User-Agent': 'KINETIC-News/1.0' },
            signal: AbortSignal.timeout(5000),
          })
          if (!r.ok) return []
          const xml = await r.text()
          const items = []
          const itemMatches = xml.match(/<(?:item|entry)\b[\s\S]*?<\/(?:item|entry)>/gi) || []
          for (const block of itemMatches.slice(0, 10)) {
            const titleM = block.match(/<title[^>]*>([\s\S]*?)<\/title>/i)
            const linkM =
              block.match(/<link[^>]+href=["']([^"']+)["'][^>]*\/?>/i) ||
              block.match(/<link[^>]*>([\s\S]*?)<\/link>/i)
            const descM =
              block.match(/<description[^>]*>([\s\S]*?)<\/description>/i) ||
              block.match(/<summary[^>]*>([\s\S]*?)<\/summary>/i)
            const dateM =
              block.match(/<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i) ||
              block.match(/<updated[^>]*>([\s\S]*?)<\/updated>/i) ||
              block.match(/<published[^>]*>([\s\S]*?)<\/published>/i)
            const title = decodeXml(titleM?.[1] || '')
            const link = decodeXml(linkM?.[1] || '')
            const summary = decodeXml(descM?.[1] || '').slice(0, 220)
            const ts = dateM?.[1] ? Date.parse(decodeXml(dateM[1])) || Date.now() : Date.now()
            if (title && /^https?:\/\//i.test(link)) {
              items.push({
                id: `${feed.name}:${link}`,
                title,
                url: link,
                summary,
                source: feed.name,
                category: feed.category,
                publishedAt: ts,
              })
            }
          }
          return items
        } catch {
          return []
        }
      }

      const results = await Promise.all(FEEDS.map(parseFeed))
      const stories = results
        .flat()
        .sort((a, b) => b.publishedAt - a.publishedAt)
        .slice(0, 60)

      const payload = { stories, updatedAt: Date.now() }
      if (stories.length > 0) {
        newsCache = { ts: Date.now(), data: payload }
      }
      return sendJson(res, 200, payload)
    } catch (err) {
      return sendJson(res, 500, { stories: [], error: String(err) })
    }
  }

  if (urlPath === '/api/news/article' && req.method === 'GET') {
    const targetUrl = parsedUrl.searchParams.get('url') || ''
    if (!/^https?:\/\//i.test(targetUrl)) {
      return sendJson(res, 400, { paragraphs: [], error: 'Invalid URL' })
    }
    try {
      const r = await fetch(targetUrl, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) KINETIC-Reader/1.0' },
        signal: AbortSignal.timeout(6000),
      })
      if (!r.ok) return sendJson(res, 200, { paragraphs: [] })
      const html = (await r.text())
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
      const clean = (s) =>
        s
          .replace(/<[^>]+>/g, ' ')
          .replace(/&amp;/g, '&')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&quot;/g, '"')
          .replace(/&#39;|&apos;|&rsquo;|&lsquo;/g, "'")
          .replace(/&rdquo;|&ldquo;/g, '"')
          .replace(/&nbsp;/g, ' ')
          .replace(/\s+/g, ' ')
          .trim()
      const matches = html.match(/<p\b[^>]*>([\s\S]*?)<\/p>/gi) || []
      const paragraphs = matches
        .map((m) => clean(m))
        .filter((p) => p.length >= 45 && !/cookie|subscribe|sign up|all rights reserved|advertisement/i.test(p))
        .slice(0, 14)
      return sendJson(res, 200, { paragraphs })
    } catch (err) {
      return sendJson(res, 200, { paragraphs: [], error: String(err) })
    }
  }

  if (urlPath === '/api/open-url' && req.method === 'POST') {
    let body = ''
    req.on('data', (chunk) => (body += chunk))
    req.on('end', async () => {
      try {
        const { url } = JSON.parse(body || '{}')
        if (!url || !/^https?:\/\//i.test(url)) {
          return sendJson(res, 400, { ok: false, error: 'Invalid URL' })
        }
        try {
          await execFileAsync('rundll32.exe', ['url.dll,FileProtocolHandler', url], { timeout: 4000 })
        } catch {
          await execFileAsync(
            'powershell.exe',
            ['-NoProfile', '-NonInteractive', '-Command', 'Start-Process $env:TARGET_URL'],
            { timeout: 4000, env: { ...process.env, TARGET_URL: url } },
          )
        }
        return sendJson(res, 200, { ok: true })
      } catch (err) {
        return sendJson(res, 500, { ok: false, error: String(err) })
      }
    })
    return
  }

  if (urlPath === '/api/hackernews' && req.method === 'GET') {
    try {
      if (hnCache.data && Date.now() - hnCache.ts < 300_000) {
        return sendJson(res, 200, hnCache.data)
      }
      const idsRes = await fetch('https://hacker-news.firebaseio.com/v0/topstories.json', {
        signal: AbortSignal.timeout(5000),
      })
      const ids = (await idsRes.json()).slice(0, 5)
      const stories = (
        await Promise.all(
          ids.map(async (id) => {
            try {
              const r = await fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`, {
                signal: AbortSignal.timeout(4000),
              })
              const item = await r.json()
              if (!item?.title) return null
              let host = 'news.ycombinator.com'
              try {
                if (item.url) host = new URL(item.url).hostname.replace(/^www\./, '')
              } catch {}
              return {
                id: item.id,
                score: item.score || 0,
                title: item.title,
                url: item.url || `https://news.ycombinator.com/item?id=${item.id}`,
                source: `${host} · ${item.by || 'hn'}`,
              }
            } catch {
              return null
            }
          }),
        )
      ).filter(Boolean)
      const payload = { stories }
      hnCache = { ts: Date.now(), data: payload }
      return sendJson(res, 200, payload)
    } catch (err) {
      return sendJson(res, 500, { stories: [], error: String(err) })
    }
  }

  if (urlPath === '/api/processes' && req.method === 'GET') {
    try {
      const mode = parsedUrl.searchParams.get('mode') === 'advanced' ? 'advanced' : 'apps'
      const ps =
        mode === 'advanced'
          ? `
        $skip = @('Idle','System','Registry','Memory Compression','smss','csrss','wininit','services','lsass','svchost','dwm','fontdrvhost','conhost','node')
        Get-Process | Where-Object { $skip -notcontains $_.ProcessName -and $_.WorkingSet64 -gt 20MB } |
        Group-Object ProcessName |
        ForEach-Object {
          $mem = [math]::Round((($_.Group | Measure-Object WorkingSet64 -Sum).Sum / 1MB))
          $t = ($_.Group | Where-Object { $_.MainWindowTitle } | Select-Object -First 1 -ExpandProperty MainWindowTitle)
          [PSCustomObject]@{ name = $_.Name; title = $(if ($t) { [string]$t } else { $null }); memoryMb = $mem; count = $_.Count }
        } |
        Sort-Object memoryMb -Descending |
        Select-Object -First 18 |
        ConvertTo-Json -Compress
      `
          : `
        $bg = @('Idle','System','Secure System','Registry','Memory Compression','smss','csrss','wininit','services','lsass','svchost','dwm','fontdrvhost','conhost','node','explorer','powershell','pwsh','cmd','msedgewebview2','NVIDIA Overlay','nvcontainer','NVDisplay.Container','language_server','codex','MsMpEng','NisSrv','SearchIndexer','TextInputHost','ShellExperienceHost','SearchHost','StartMenuExperienceHost','ApplicationFrameHost','SystemSettings','RuntimeBroker','LockApp','Widgets','WidgetService','SecurityHealthService','SecurityHealthSystray','audiodg','spoolsv','dllhost','taskhostw','sihost','ctfmon','WmiPrvSE','lghub_system_tray','lghub_agent','lghub_updater')
        Get-Process | Where-Object {
          $bg -notcontains $_.ProcessName -and
          $_.WorkingSet64 -gt 25MB -and
          (-not $_.Path -or ($_.Path -notlike "$env:WINDIR\\*" -or @('Taskmgr','notepad','mspaint') -contains $_.ProcessName))
        } |
        Group-Object ProcessName |
        ForEach-Object {
          $mem = [math]::Round((($_.Group | Measure-Object WorkingSet64 -Sum).Sum / 1MB))
          $t = ($_.Group | Where-Object { $_.MainWindowTitle } | Select-Object -First 1 -ExpandProperty MainWindowTitle)
          [PSCustomObject]@{ name = $_.Name; title = $(if ($t) { [string]$t } else { $null }); memoryMb = $mem; count = $_.Count }
        } |
        Sort-Object memoryMb -Descending |
        Select-Object -First 12 |
        ConvertTo-Json -Compress
      `
      const { stdout } = await execFileAsync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], {
        timeout: 6000,
      })
      const parsed = JSON.parse(stdout || '[]')
      const processes = Array.isArray(parsed) ? parsed : parsed ? [parsed] : []
      return sendJson(res, 200, { processes, mode })
    } catch (err) {
      return sendJson(res, 500, { processes: [], error: String(err) })
    }
  }

  if (urlPath === '/api/processes/kill' && req.method === 'POST') {
    let body = ''
    req.on('data', (chunk) => (body += chunk))
    req.on('end', async () => {
      try {
        const { name } = JSON.parse(body || '{}')
        if (!name || !/^[a-zA-Z0-9._ -]+$/.test(name)) {
          return sendJson(res, 400, { ok: false, error: 'Invalid process name' })
        }
        const protectedNames = new Set(['idle', 'system', 'csrss', 'wininit', 'services', 'lsass', 'svchost', 'dwm', 'explorer', 'node'])
        if (protectedNames.has(name.toLowerCase())) {
          return sendJson(res, 403, { ok: false, error: 'Protected process' })
        }
        await execFileAsync(
          'powershell.exe',
          ['-NoProfile', '-NonInteractive', '-Command', 'Stop-Process -Name $env:TARGET_PROC -Force -ErrorAction Stop'],
          { timeout: 5000, env: { ...process.env, TARGET_PROC: name } },
        )
        return sendJson(res, 200, { ok: true })
      } catch (err) {
        return sendJson(res, 500, { ok: false, error: String(err) })
      }
    })
    return
  }

  if (urlPath === '/api/clipboard' && req.method === 'GET') {
    try {
      const { stdout } = await execFileAsync(
        'powershell.exe',
        ['-NoProfile', '-NonInteractive', '-Command', 'Get-Clipboard -Raw'],
        { timeout: 3000 },
      )
      return sendJson(res, 200, { text: (stdout || '').replace(/\r?\n$/, '') })
    } catch (err) {
      return sendJson(res, 200, { text: '', error: String(err) })
    }
  }

  if (urlPath === '/api/clipboard' && req.method === 'POST') {
    let body = ''
    req.on('data', (chunk) => (body += chunk))
    req.on('end', async () => {
      try {
        const { text } = JSON.parse(body || '{}')
        await execFileAsync(
          'powershell.exe',
          ['-NoProfile', '-NonInteractive', '-Command', 'Set-Clipboard -Value $env:CLIP_TEXT'],
          { timeout: 3000, env: { ...process.env, CLIP_TEXT: String(text ?? '') } },
        )
        return sendJson(res, 200, { ok: true })
      } catch (err) {
        return sendJson(res, 500, { ok: false, error: String(err) })
      }
    })
    return
  }

  if (urlPath === '/api/clipboard/paste' && req.method === 'POST') {
    let body = ''
    req.on('data', (chunk) => (body += chunk))
    req.on('end', async () => {
      try {
        const { text } = JSON.parse(body || '{}')
        const ps = `
          Set-Clipboard -Value $env:CLIP_TEXT
          Start-Sleep -Milliseconds 60
          Add-Type -AssemblyName System.Windows.Forms
          [System.Windows.Forms.SendKeys]::SendWait('^v')
        `
        await execFileAsync(
          'powershell.exe',
          ['-NoProfile', '-NonInteractive', '-Command', ps],
          { timeout: 4000, env: { ...process.env, CLIP_TEXT: String(text ?? '') } },
        )
        return sendJson(res, 200, { ok: true })
      } catch (err) {
        return sendJson(res, 500, { ok: false, error: String(err) })
      }
    })
    return
  }

  if (urlPath === '/api/picodeck' && req.method === 'GET') {
    const localAppData = process.env.LOCALAPPDATA
    if (!localAppData) return sendJson(res, 200, { available: false })
    const refFile = path.join(localAppData, 'PicoDeckStudio', 'tablet-reference.json')
    try {
      const raw = fs.readFileSync(refFile, 'utf8')
      const data = JSON.parse(raw)
      if (data?.version === 1 && Array.isArray(data.keys) && data.keys.length === 12) {
        return sendJson(res, 200, { available: true, layout: data })
      }
    } catch {}
    return sendJson(res, 200, { available: false })
  }

  if (urlPath === '/api/picodeck/stream' && req.method === 'GET') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'Access-Control-Allow-Origin': '*',
    })
    const localAppData = process.env.LOCALAPPDATA
    const pressFile = localAppData ? path.join(localAppData, 'PicoDeckStudio', 'tablet-press.json') : null
    let lastRaw = ''
    const check = () => {
      if (!pressFile) return
      try {
        const raw = fs.readFileSync(pressFile, 'utf8').trim()
        if (raw && raw !== lastRaw) {
          const skipFirst = lastRaw === ''
          lastRaw = raw
          if (!skipFirst) res.write(`data: ${raw}\n\n`)
        }
      } catch {}
    }
    check()
    const timer = setInterval(check, 60)
    const ping = setInterval(() => {
      try { res.write(': ping\n\n') } catch {}
    }, 15000)
    req.on('close', () => {
      clearInterval(timer)
      clearInterval(ping)
    })
    return
  }

  if (urlPath === '/api/version' && req.method === 'GET') {
    try {
      const st = fs.statSync(path.join(ROOT, 'index.html'))
      return sendJson(res, 200, { buildId: String(st.mtimeMs) })
    } catch {
      return sendJson(res, 200, { buildId: '0' })
    }
  }

  if (urlPath === '/api/mixer' && req.method === 'GET') {
    const data = await getMixerState()
    return sendJson(res, 200, data)
  }

  if (urlPath === '/api/mixer/set' && req.method === 'POST') {
    let body = ''
    req.on('data', (chunk) => (body += chunk))
    req.on('end', async () => {
      try {
        const parsed = JSON.parse(body || '{}')
        const args = ['-Command', 'set', '-Target', String(parsed.target || 'master')]
        if (typeof parsed.volume === 'number') {
          args.push('-Volume', String(Math.round(parsed.volume)))
        }
        if (typeof parsed.muted === 'boolean') {
          args.push('-Mute', parsed.muted ? 'true' : 'false')
        }
        const result = await runAudioBridge(args)
        mixerCache.ts = 0
        return sendJson(res, 200, result)
      } catch (err) {
        return sendJson(res, 500, { ok: false, error: String(err) })
      }
    })
    return
  }

  if (urlPath === '/api/weather' && req.method === 'GET') {
    const place = parsedUrl.searchParams.get('place') || 'New Delhi'
    const data = await getWeatherState(place)
    return sendJson(res, 200, data)
  }

  if (urlPath === '/api/spotify' && req.method === 'GET') {
    try {
      const data = await getSpotifyState()
      return sendJson(res, 200, data)
    } catch (err) {
      return sendJson(res, 500, { active: false, error: String(err) })
    }
  }

  if (urlPath === '/api/spotify/control' && req.method === 'POST') {
    let body = ''
    req.on('data', (chunk) => (body += chunk))
    req.on('end', async () => {
      try {
        const parsed = JSON.parse(body || '{}')
        const action = parsed.action
        const arg =
          action === 'seek'
            ? `seek:${Number(parsed.position || 0)}`
            : action === 'shuffle'
              ? `shuffle:${Boolean(parsed.value)}`
              : action === 'repeat'
                ? `repeat:${Boolean(parsed.value)}`
                : String(action || 'toggle')
        const result = await runBridge('control', arg)
        mediaCache.ts = 0
        return sendJson(res, 200, result)
      } catch (err) {
        return sendJson(res, 500, { ok: false, error: String(err) })
      }
    })
    return
  }

  // Static files from out/
  let filePath = path.join(ROOT, urlPath === '/' ? 'index.html' : urlPath)
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    if (fs.existsSync(filePath + '.html')) filePath += '.html'
    else filePath = path.join(filePath, 'index.html')
  } else if (!fs.existsSync(filePath) && fs.existsSync(filePath + '.html')) {
    filePath += '.html'
  }

  if (!fs.existsSync(filePath)) {
    res.writeHead(404, { 'Content-Type': 'text/plain' })
    return res.end('Not found')
  }

  const ext = path.extname(filePath).toLowerCase()
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Access-Control-Allow-Origin': '*',
    ...(ext === '.html' ? { 'Cache-Control': 'no-cache, no-store, must-revalidate' } : {}),
  })
  fs.createReadStream(filePath).pipe(res)
})

server.listen(PORT, '0.0.0.0', () => {
  console.log(`DOKIDEK Aurora server listening on http://0.0.0.0:${PORT}`)
})
