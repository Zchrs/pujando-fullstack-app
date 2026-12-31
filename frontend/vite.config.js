import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const backend = env.BACKEND_PROXY_TARGET || 'http://127.0.0.1:5001'
  return {
  plugins: [react()],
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

