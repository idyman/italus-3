import { defineConfig, loadEnv } from 'vite'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { createBrandCaseStudy } from './server/brandCaseStudy.mjs'
import { createBrandImage } from './server/brandImage.mjs'

function brandCaseStudyDevApi(serverEnv) {
  return {
    name: 'brand-case-study-dev-api',
    configureServer(server) {
      server.middlewares.use('/api/brand-case-study', (request, response) => {
        if (request.method !== 'POST') {
          response.statusCode = 405
          response.setHeader('Allow', 'POST')
          response.setHeader('Content-Type', 'application/json')
          response.end(JSON.stringify({ error: 'Method not allowed.' }))
          return
        }

        let rawBody = ''
        request.on('data', (chunk) => {
          rawBody += chunk
        })
        request.on('end', async () => {
          try {
            const payload = parseJsonBody(rawBody)
            const idToken = request.headers.authorization?.replace(/^Bearer\s+/i, '')
            const result = await createBrandCaseStudy(payload, serverEnv.OPENAI_API_KEY, idToken, {
              model: serverEnv.OPENAI_MODEL,
              adminEmail: serverEnv.ADMIN_EMAIL,
              firebaseWebApiKey: serverEnv.FIREBASE_WEB_API_KEY,
            })
            response.statusCode = 200
            response.setHeader('Content-Type', 'application/json')
            response.end(JSON.stringify(result))
          } catch (error) {
            response.statusCode = Number(error?.status) || 500
            response.setHeader('Content-Type', 'application/json')
            response.end(JSON.stringify({ error: error instanceof Error ? error.message : 'Generation failed.' }))
          }
        })
      })
    },
  }
}

function brandImageDevApi(serverEnv) {
  return {
    name: 'brand-image-dev-api',
    configureServer(server) {
      server.middlewares.use('/api/brand-image', (request, response) => {
        if (request.method !== 'POST') {
          response.statusCode = 405
          response.setHeader('Allow', 'POST')
          response.setHeader('Content-Type', 'application/json')
          response.end(JSON.stringify({ error: 'Method not allowed.' }))
          return
        }

        let rawBody = ''
        request.on('data', (chunk) => {
          rawBody += chunk
        })
        request.on('end', async () => {
          try {
            const payload = parseJsonBody(rawBody)
            const idToken = request.headers.authorization?.replace(/^Bearer\s+/i, '')
            const result = await createBrandImage(payload, serverEnv.OPENAI_API_KEY, idToken, {
              imageModel: serverEnv.OPENAI_IMAGE_MODEL,
              adminEmail: serverEnv.ADMIN_EMAIL,
              firebaseWebApiKey: serverEnv.FIREBASE_WEB_API_KEY,
            })
            response.statusCode = 200
            response.setHeader('Content-Type', 'application/json')
            response.end(JSON.stringify(result))
          } catch (error) {
            response.statusCode = Number(error?.status) || 500
            response.setHeader('Content-Type', 'application/json')
            response.end(JSON.stringify({ error: error instanceof Error ? error.message : 'Image generation failed.' }))
          }
        })
      })
    },
  }
}

function parseJsonBody(rawBody) {
  try {
    return JSON.parse(rawBody || '{}')
  } catch {
    const error = new Error('Request body must be valid JSON.')
    error.status = 400
    throw error
  }
}

export default defineConfig(({ mode }) => {
  const serverEnv = loadEnv(mode, process.cwd(), '')

  return {
  plugins: [
    // The React and Tailwind plugins are both required for Make, even if
    // Tailwind is not being actively used – do not remove them
    react(),
    tailwindcss(),
    brandCaseStudyDevApi(serverEnv),
    brandImageDevApi(serverEnv),
  ],
  resolve: {
    alias: {
      // Alias @ to the src directory
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    // Optimize chunk splitting for better caching
    rollupOptions: {
      output: {
        manualChunks: {
          // Vendor chunks for better caching
          'react-vendor': ['react', 'react-dom'],
          'motion-vendor': ['motion'],
          'ui-vendor': ['lucide-react', 'sonner'],
          // Split Radix UI components into separate chunk
          'radix-vendor': [
            '@radix-ui/react-dialog',
            '@radix-ui/react-tabs',
            '@radix-ui/react-accordion',
            '@radix-ui/react-dropdown-menu',
          ],
        },
      },
    },
    // Increase chunk size warning limit
    chunkSizeWarningLimit: 1000,
    // Enable minification with terser for better compression
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true, // Remove console.logs in production
        drop_debugger: true,
        pure_funcs: ['console.log', 'console.info', 'console.debug'], // Remove specific console methods
      },
    },
    // Enable CSS code splitting
    cssCodeSplit: true,
    // Target modern browsers for smaller bundle
    target: 'es2020',
    // Optimize assets
    assetsInlineLimit: 4096, // Inline assets < 4kb as base64
  },
  optimizeDeps: {
    // Pre-bundle dependencies for faster dev server start
    include: [
      'react',
      'react-dom',
      'motion',
      'lucide-react',
      'sonner',
    ],
  },
  // Enable HTTP/2 server push hints
  server: {
    warmup: {
      // Pre-transform these files on server start for faster initial load
      clientFiles: [
        './src/app/App.tsx',
        './src/app/components/PortfolioPage.tsx',
      ],
    },
  },
  }
})
