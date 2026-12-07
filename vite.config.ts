import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/** Long-lived caching for static images so the browser never revalidates them on every view. */
function immutableImageCache(): Plugin {
  const attach = (middlewares: { use: (fn: (req: { url?: string }, res: { setHeader: (k: string, v: string) => void }, next: () => void) => void) => void }) => {
    middlewares.use((req, res, next) => {
      if (req.url && /^\/(brand|logos)\/|^\/logo\.webp/.test(req.url)) {
        res.setHeader('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
      }
      next();
    });
  };
  return {
    name: 'immutable-image-cache',
    configureServer(server) {
      attach(server.middlewares);
    },
    configurePreviewServer(server) {
      attach(server.middlewares);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), immutableImageCache()],
});
