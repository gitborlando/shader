import vitePluginNestedAssets from '@shader/vite-plugin-nested-assets'
import react from '@vitejs/plugin-react'
import { randomUUID } from 'node:crypto'
import { networkInterfaces } from 'node:os'
import path from 'path'
import { defineConfig, type Plugin } from 'vite'
import { previewSnapshotSchema } from './src/studio/preview-snapshot'
import { autoImportConfig } from './auto-import'

const mobilePreview = (): Plugin => ({
  name: 'mobile-preview',
  configureServer(server) {
    const snapshots = new Map<string, string>()
    server.middlewares.use('/__preview', async (req, res) => {
      const url = new URL(req.url ?? '/', 'http://localhost')
      const send = (status: number, body: string) => {
        res.writeHead(status, {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store',
        })
        res.end(body)
      }
      if (req.method === 'GET' && url.pathname === '/info') {
        const ips = Object.values(networkInterfaces()).flatMap((entries) =>
          (entries ?? [])
            .filter(({ internal, family }) => !internal && family === 'IPv4')
            .map(({ address }) => address),
        )
        const isPrivate = (ip: string) =>
          /^(192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(ip)
        ips.sort((a, b) => Number(isPrivate(b)) - Number(isPrivate(a)))
        return send(200, JSON.stringify({ ips: [...new Set(ips)] }))
      }
      if (url.pathname !== '/snapshot') return send(404, '{}')
      if (req.method === 'GET') {
        const snapshot = snapshots.get(url.searchParams.get('id') ?? '')
        return snapshot ? send(200, snapshot) : send(404, '{}')
      }
      if (req.method !== 'POST') return send(405, '{}')
      if (
        req.headers.origin !== 'http://' + req.headers.host &&
        req.headers.origin !== 'https://' + req.headers.host
      )
        return send(403, '{}')
      if (!req.headers['content-type']?.startsWith('application/json'))
        return send(415, '{}')
      const chunks: Buffer[] = []
      let size = 0
      try {
        for await (const chunk of req.iterator({ destroyOnReturn: false })) {
          size += chunk.length
          if (size > 24 * 1024 * 1024) {
            req.resume()
            return send(413, '{}')
          }
          chunks.push(chunk)
        }
        const snapshot = previewSnapshotSchema.safeParse(
          JSON.parse(Buffer.concat(chunks).toString('utf8')),
        )
        if (!snapshot.success) return send(400, '{}')
        const id = randomUUID()
        const oldest = snapshots.keys().next().value
        if (snapshots.size >= 5 && oldest) snapshots.delete(oldest)
        snapshots.set(id, JSON.stringify(snapshot.data))
        send(201, JSON.stringify({ id }))
      } catch {
        send(400, '{}')
      }
    })
  },
})

export default defineConfig(() => {
  return {
    plugins: [
      vitePluginNestedAssets({ base: 'src/view/assets' }),
      autoImportConfig,
      mobilePreview(),
      react({
        babel: {
          plugins: [
            'babel-plugin-transform-typescript-metadata',
            ['@babel/plugin-proposal-decorators', { legacy: true }],
            ['@babel/plugin-proposal-class-properties', { loose: true }],
          ],
        },
      }),
    ],
    resolve: {
      alias: {
        src: path.resolve(__dirname, 'src'),
        types: path.resolve(__dirname, '../../types'),
      },
    },
    build: { commonjsOptions: { transformMixedEsModules: true } },
    server: { host: true, open: true },
  }
})
