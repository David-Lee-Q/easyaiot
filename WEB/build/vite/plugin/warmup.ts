import type { Plugin, ViteDevServer } from 'vite'

/**
 * 开发服务器启动后递归预热所有路由页面模块。
 * Vite dev 模式下每个页面首次访问才编译（按需编译），导致菜单切换慢。
 * 通过预编译把首访成本转移到启动阶段，让用户点击菜单时即时呈现。
 *
 * 实现方式：调用 server.transformRequest 编译模块，并从编译产物中解析
 * import 语句递归预热，与浏览器实际请求路径一致。
 */

const WARMUP_ENTRIES = [
  '/src/views/dashboard/monitor/index.vue',
  '/src/views/node/index.vue',
  '/src/views/rulechains/index.vue',
  '/src/views/transform/index.vue',
  '/src/views/base/about/index.vue',
  '/src/views/base/guide/index.vue',
  '/src/views/system/iframe/FrameDynamic.vue',
  // node 页面的懒加载 Tab 组件，预热后切换 Tab 也无需按需编译
  '/src/views/node/components/ClusterDashboard/index.vue',
  '/src/views/node/components/NodeManage/index.vue',
  '/src/views/node/components/AgentEnvBatch/index.vue',
  '/src/views/node/components/StorageEnvBatch/index.vue',
  '/src/views/node/components/MediaEnvBatch/index.vue',
  '/src/views/node/components/MqttEnvBatch/index.vue',
  '/src/views/node/components/FfmpegEnvTab/index.vue',
  '/src/views/node/components/VideoWorkloadInit/index.vue',
  '/src/views/node/components/AiWorkloadInit/index.vue',
  '/src/views/node/components/LlmDeployInit/index.vue',
  '/src/views/node/components/TransformWorkloadInit/index.vue',
]

const IMPORT_RE = /(?:import\(\s*|import\s+|from\s+)(["'])(\/[^"')]+)\1/g

async function warmModule(server: ViteDevServer, url: string, seen: Set<string>) {
  if (seen.has(url))
    return
  seen.add(url)

  let code = ''
  try {
    const result = await server.transformRequest(url)
    code = result?.code ?? ''
  }
  catch {
    // 单个模块编译失败不阻塞整体预热
  }
  if (!code)
    return

  IMPORT_RE.lastIndex = 0
  let match: RegExpExecArray | null
  while ((match = IMPORT_RE.exec(code))) {
    const spec = match[2]
    if (!spec)
      continue
    // 依赖预打包：触发 node_modules 依赖优化，避免浏览器首访时等待
    if (spec.startsWith('/node_modules/.vite/deps/')) {
      try {
        await server.transformRequest(spec)
      }
      catch {
        // 忽略依赖预打包失败
      }
      continue
    }
    // 仅预热业务源码与本地静态资源
    if (spec.startsWith('/src/'))
      await warmModule(server, spec, seen)
  }
}

export function configWarmupPlugin(): Plugin {
  return {
    name: 'warmup-route-chunks',
    apply: 'serve',
    configureServer(server: ViteDevServer) {
      server.httpServer?.once('listening', () => {
        setTimeout(async () => {
          const seen = new Set<string>()
          const start = Date.now()
          try {
            for (const url of WARMUP_ENTRIES)
              await warmModule(server, url, seen)
            console.log(`[warmup] pre-compiled ${seen.size} modules in ${Date.now() - start}ms`)
          }
          catch (e) {
            console.warn(`[warmup] aborted: ${(e as Error).message}`)
          }
        }, 1500)
      })
    },
  }
}
