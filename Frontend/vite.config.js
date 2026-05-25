import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  // Default dev proxy should point to the backend's default Spring Boot port 8081.
  // Can be overridden with VITE_API_PROXY_TARGET when running (e.g. CI or different env).
  const apiTarget = env.VITE_API_PROXY_TARGET || 'http://127.0.0.1:8081'

  return {
  // PostCSS will handle Tailwind via postcss.config.js
  plugins: [react()],
    server: {
      proxy: {
        '/api': {
          target: apiTarget,
          changeOrigin: true,
          rewrite: (path) => path,
          secure: false,
          ws: true,
        },
        '/uploads': {
          target: apiTarget,
          changeOrigin: true,
          rewrite: (path) => path,
          secure: false,
        },
      },
    },
  }
})
