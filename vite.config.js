import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  // Polling lets the dev server see edits when it runs in Docker on a Windows bind mount.
  server: { port: 5173, watch: { usePolling: !!process.env.CHOKIDAR_USEPOLLING } }
})
