import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Lo que empieza por /api se lo pasa al servidor de Node (carpeta server/).
export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': 'http://127.0.0.1:4000' } },
});
