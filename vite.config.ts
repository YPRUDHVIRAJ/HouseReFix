import { cpSync } from 'node:fs'
import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { handleAdminLogin, handleAdminLogout, handleAdminSession } from './server/admin-auth.ts'
import { handleAdminBills } from './server/admin-bills.ts'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  for (const [key, value] of Object.entries(loadEnv(mode, process.cwd(), ''))) {
    if (process.env[key] === undefined) process.env[key] = value
  }
  return {
    plugins: [react(), {
      name: 'admin-auth-dev-api',
      configureServer(server) {
        server.middlewares.use('/api/admin/login', handleAdminLogin)
        server.middlewares.use('/api/admin/session', handleAdminSession)
        server.middlewares.use('/api/admin/logout', handleAdminLogout)
        server.middlewares.use('/api/admin/bills', handleAdminBills)
      },
    }, {
      name: 'customer-app-base-path',
      configurePreviewServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url === '/customer') {
            res.writeHead(308, { Location: '/customer/' })
            res.end()
            return
          }
          next()
        })
      },
    }, {
      name: 'admin-billing-page-assets',
      apply: 'build',
      closeBundle() {
        cpSync(
          resolve(process.cwd(), 'admin billing page'),
          resolve(process.cwd(), 'dist', 'admin billing page'),
          { recursive: true },
        )
        cpSync(
          resolve(process.cwd(), 'HouseReFix app', 'dist'),
          resolve(process.cwd(), 'dist', 'customer'),
          { recursive: true },
        )
      },
    }],
  }
})
