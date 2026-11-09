import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// VITE_BASE=./ permite publicar o site em qualquer subpasta (ex.: fuzil.com.br/cadastros/)
// Em desenvolvimento, /api é encaminhado para o backend (ajuste VITE_PROXY se necessário).
export default defineConfig({
  base: process.env.VITE_BASE || '/',
  plugins: [react()],
  server: { proxy: { '/api': process.env.VITE_PROXY || 'http://localhost:8000' } },
});