import { createServer } from 'node:http'
import { get } from 'node:https'

const PORT = 48080

const MOCK_TOKEN = 'mock-access-token-easyaiot-2024'
const MOCK_REFRESH_TOKEN = 'mock-refresh-token-easyaiot-2024'

function json(res, data, code = 200) {
  res.writeHead(code, { 'Content-Type': 'application/json;charset=utf-8' })
  res.end(JSON.stringify(data))
}

function ok(res, data) {
  json(res, { code: 0, data, msg: 'success' })
}

function okPage(res, list, total) {
  json(res, { code: 0, data: { list: list || [], total: total != null ? total : (list ? list.length : 0) }, msg: 'success' })
}

const EXACT_ROUTES = [
  {
    path: '/admin-api/system/auth/login',
    method: 'POST',
    handler(req, res) {
      ok(res, {
        userId: 1,
        accessToken: MOCK_TOKEN,
        refreshToken: MOCK_REFRESH_TOKEN,
        expiresTime: Date.now() + 86400000 * 30,
      })
    },
  },
  {
    path: '/admin-api/system/auth/logout',
    method: 'POST',
    handler(req, res) { ok(res, true) },
  },
  {
    path: '/admin-api/system/auth/get-permission-info',
    method: 'GET',
    handler(req, res) {
      ok(res, {
        roles: [],
        permissions: ['*:*:*'],
        menus: [],
        user: { id: 1, avatar: '', nickname: 'Admin' },
      })
    },
  },
  {
    path: '/admin-api/system/auth/refresh-token',
    method: 'POST',
    handler(req, res) {
      ok(res, {
        userId: 1,
        accessToken: MOCK_TOKEN,
        refreshToken: MOCK_REFRESH_TOKEN,
        expiresTime: Date.now() + 86400000 * 30,
      })
    },
  },
  {
    path: '/admin-api/system/tenant/get-by-website',
    method: 'GET',
    handler(req, res) { ok(res, { id: 1, name: 'Admin-IoT' }) },
  },
  {
    path: '/admin-api/system/tenant/get-id-by-name',
    method: 'GET',
    handler(req, res) { ok(res, { id: 1, name: 'Admin-IoT' }) },
  },
  {
    path: '/admin-api/system/notify-message/get-unread-count',
    method: 'GET',
    handler(req, res) { ok(res, 0) },
  },
  {
    path: '/admin-api/video/alert/statistics',
    method: 'GET',
    handler(req, res) {
      ok(res, {
        totalAlerts: 0,
        todayAlerts: 0,
        cameraCount: 0,
        algorithmCount: 0,
        modelCount: 0,
      })
    },
  },
  {
    path: '/admin-api/video/camera/directory/monitor-tree',
    method: 'GET',
    handler(req, res) { ok(res, []) },
  },
  {
    path: '/admin-api/gb28181/device/query/devices',
    method: 'GET',
    handler(req, res) { okPage(res, [], 0) },
  },
  {
    path: '/admin-api/gitee/readme',
    method: 'GET',
    handler(req, res) {
      const options = {
        hostname: 'gitee.com',
        path: '/api/v5/repos/volara/easyaiot/readme',
        headers: { 'User-Agent': 'EasyAIoT/1.0' },
      }
      get(options, (apiRes) => {
        let data = ''
        apiRes.on('data', chunk => data += chunk)
        apiRes.on('end', () => {
          try {
            const parsed = JSON.parse(data)
            if (parsed.content) {
              const decoded = Buffer.from(parsed.content, 'base64').toString('utf-8')
              ok(res, { content: decoded })
            } else {
              ok(res, { content: '# 操作指南\n\n暂无法获取文档内容，请访问 [Gitee 项目页面](https://gitee.com/volara/easyaiot)。' })
            }
          } catch {
            ok(res, { content: '# 操作指南\n\n文档获取失败，请访问 [Gitee 项目页面](https://gitee.com/volara/easyaiot)。' })
          }
        })
      }).on('error', () => {
        ok(res, { content: '# 操作指南\n\n网络请求失败，请检查网络连接后重试。' })
      })
    },
  },
]

const PATTERN_ROUTES = [
  { pattern: /^\/admin-api\/.*\/list-all-simple$/, handler(req, res) { ok(res, []) } },
  { pattern: /^\/admin-api\/.*\/page$/, handler(req, res) { okPage(res, [], 0) } },
  { pattern: /^\/admin-api\/.*\/list$/, handler(req, res) { ok(res, []) } },
  { pattern: /^\/admin-api\/.*\/create$/, method: 'POST',  handler(req, res) { ok(res, { id: Math.floor(Math.random() * 1000) + 100 }) } },
  { pattern: /^\/admin-api\/.*\/update$/, method: 'PUT',   handler(req, res) { ok(res, true) } },
  { pattern: /^\/admin-api\/.*\/delete$/, method: 'DELETE',handler(req, res) { ok(res, true) } },
  { pattern: /^\/admin-api\/.*\/get\b/,   handler(req, res) { ok(res, {}) } },
  { pattern: /^\/admin-api\/.*\/query\b/, handler(req, res) { ok(res, []) } },
  { pattern: /^\/admin-api\/.*\/export/,  handler(req, res) { ok(res, []) } },
]

const server = createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`)
  const pathname = url.pathname

  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization,tenant-id')

  if (req.method === 'OPTIONS') {
    res.writeHead(204)
    res.end()
    return
  }

  for (const route of EXACT_ROUTES) {
    if (pathname === route.path && req.method === route.method) {
      handleBody(req, res, route.handler)
      return
    }
  }

  for (const route of PATTERN_ROUTES) {
    if (route.pattern.test(pathname)) {
      if (route.method && req.method !== route.method) continue
      handleBody(req, res, (req, res) => route.handler(req, res))
      return
    }
  }

  console.log(`[404] ${req.method} ${pathname}`)
  ok(res, null)
})

function handleBody(req, res, handler) {
  let body = ''
  req.on('data', chunk => body += chunk)
  req.on('end', () => {
    try { req.body = body ? JSON.parse(body) : {} } catch { req.body = {} }
    handler(req, res)
  })
}

server.listen(PORT, () => {
  console.log(`[MOCK] API server listening on http://0.0.0.0:${PORT}`)
})
