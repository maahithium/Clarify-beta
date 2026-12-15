import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { localAdvicePlugin } from './server/advice.mjs'

export default defineConfig(({ mode }) => ({
  plugins: [react(), localAdvicePlugin(loadEnv(mode, '.', 'GEMINI_'))],
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
}))
