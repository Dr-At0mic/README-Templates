import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages can't send headers, so the web version carries the desktop app's content policy in the page.
const webPolicy = () => ({
  name: 'web-policy',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      injectTo: 'head-prepend',
      attrs: {
        'http-equiv': 'Content-Security-Policy',
        content:
          "default-src 'self'; connect-src 'self' https://api.github.com; img-src 'self' data: blob: https:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; object-src 'none'; frame-src 'none'; base-uri 'self'; form-action 'none'",
      },
    },
  ],
});

// No backend: the browser talks to api.github.com directly (it serves CORS headers),
// so the user's token never passes through anything we host.
export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === 'web' ? [webPolicy()] : [])],
  // Relative, because GitHub Pages serves the web version from a sub-path.
  base: mode === 'web' ? './' : '/',
  // Keep Rust compile output visible during `tauri dev`.
  clearScreen: false,
  server: {
    port: 5173,
    // The desktop shell loads this exact URL (src-tauri/tauri.conf.json devUrl), so never drift to another port.
    strictPort: true,
    // Cargo writes thousands of files under src-tauri/target while compiling; watching them crashes Vite on Windows.
    watch: { ignored: ['**/src-tauri/**'] },
  },
}));
