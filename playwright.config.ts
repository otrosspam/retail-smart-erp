import { defineConfig, devices } from '@playwright/test'
import dotenv from 'dotenv'

dotenv.config({ path: '.env.local', quiet: true })
dotenv.config({ quiet: true })

function formatUrlHostname(hostname: string): string {
  if (hostname === '0.0.0.0' || hostname === '::') return 'localhost'
  if (hostname.includes(':') && !hostname.startsWith('[')) return `[${hostname}]`
  return hostname
}

function parseBaseOrigin(value: string): string {
  try {
    const url = new URL(value)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      throw new Error('Unsupported protocol')
    }
    return url.origin
  } catch {
    throw new Error('PLAYWRIGHT_BASE_URL must be a valid absolute HTTP(S) URL')
  }
}

const configuredHost = process.env.HOST?.trim() || 'localhost'
const configuredPort = process.env.PORT?.trim() || '3000'
const fallbackBaseUrl = `http://${formatUrlHostname(configuredHost)}:${configuredPort}`
const baseURL = parseBaseOrigin(
  process.env.PLAYWRIGHT_BASE_URL?.trim() || fallbackBaseUrl
)
const baseUrlObject = new URL(baseURL)
const webServerPort = baseUrlObject.port || (baseUrlObject.protocol === 'https:' ? '443' : '80')
const webServerHost = configuredHost

export default defineConfig({
  testDir: './e2e/tests',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: [
    ['html', { open: 'never' }],
    ['list'],
  ],
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },
  projects: [
    {
      name: 'setup',
      testMatch: /global-setup\.ts/,
      teardown: 'teardown',
    },
    {
      name: 'teardown',
      testMatch: /global-teardown\.ts/,
    },
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
      dependencies: ['setup'],
      testIgnore: /workflows\//,
    },
    {
      name: 'workflows',
      testDir: './e2e/tests/workflows',
      testMatch: /\d{2}-.*\.spec\.ts$/,
      use: { ...devices['Desktop Chrome'] },
      timeout: 180_000,
    },
    {
      name: 'ui-workflows',
      testDir: './e2e/tests/ui-workflows',
      testMatch: /\d{2}-.*\.spec\.ts$/,
      use: {
        ...devices['Desktop Chrome'],
        actionTimeout: 20_000,
        navigationTimeout: 45_000,
      },
      timeout: 300_000,
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: baseURL,
    env: {
      HOST: webServerHost,
      PORT: webServerPort,
    },
    reuseExistingServer: true,
    timeout: 120_000,
  },
})
