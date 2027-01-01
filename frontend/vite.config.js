import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
function versionFilePlugin(version) {
  return {
    name: 'version-file',
    configureServer(server) {
      server.middlewares.use('/version.json', (_req, res) => {
        res.setHeader('Content-Type', 'application/json')
        res.setHeader('Cache-Control', 'no-store')
        res.end(JSON.stringify({ version }))
      })
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify({ version }),
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const backend = env.BACKEND_PROXY_TARGET || 'http://127.0.0.1:5001'
  const buildVersion = Date.now().toString()
  return {
  define: {
    __APP_VERSION__: JSON.stringify(buildVersion),
  },
  plugins: [react(), versionFilePlugin(buildVersion)],
  server: {
    host: '0.0.0.0',
    proxy: {
      '^/api(?:/|$)': {
        target: backend,
        changeOrigin: true,
      },
      '/uploads': {
        target: backend,
        changeOrigin: true,
      },
      '/socket.io': {
        target: backend,
        ws: true,
        changeOrigin: true,
      },
    },
  },
  build: {
    chunkSizeWarningLimit: 100000,
    rollupOptions: {
      output: {
        manualChunks: {}
      }
    }
  }
  }
})

