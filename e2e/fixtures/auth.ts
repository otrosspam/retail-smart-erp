import dotenv from 'dotenv'
import {
  test as base,
  expect,
  type Page,
  type BrowserContext,
} from '@playwright/test'

dotenv.config({ path: '.env.local' })

function requireE2EVariable(name: string): string {
  const value = process.env[name]?.trim()

  if (!value) {
    throw new Error(`${name} is required to run the E2E tests`)
  }

  return value
}

export const TEST_TENANT = {
  slug: process.env.E2E_TENANT_SLUG || 'test-company',
  name: process.env.E2E_TENANT_NAME || 'Test Company',
  businessType: process.env.E2E_BUSINESS_TYPE || 'retail',
}

export const TEST_USER = {
  email: requireE2EVariable('E2E_USER_EMAIL'),
  password: requireE2EVariable('E2E_USER_PASSWORD'),
}

export const TEST_USER_2 = {
  email: process.env.E2E_USER_2_EMAIL || 'second-test@example.invalid',
  password:
    process.env.E2E_USER_2_PASSWORD || 'local-test-user-not-configured',
}

export const test = base.extend<{
  authenticatedPage: Page
  authenticatedContext: BrowserContext
}>({
  authenticatedPage: async ({ browser }, promovide) => {
    const context = await browser.newContext()
    const page = await context.newPage()

    await loginAsTestUser(page)
    await promovide(page)
    await context.close()
  },

  authenticatedContext: async ({ browser }, promovide) => {
    const context = await browser.newContext()
    const page = await context.newPage()

    await loginAsTestUser(page)
    await page.close()
    await promovide(context)
    await context.close()
  },
})

export { expect }

export async function loginAsTestUser(
  page: Page,
  user = TEST_USER,
): Promise<void> {
  await page.goto(`/c/${TEST_TENANT.slug}/login`)

  await page.waitForSelector('input[type="email"]', {
    timeout: 15_000,
  })

  await page.fill('input[type="email"]', user.email)
  await page.fill('input[type="password"]', user.password)
  await page.click('button[type="submit"]')

  await page.waitForURL(`**/c/${TEST_TENANT.slug}/dashboard`, {
    timeout: 30_000,
  })
}

export async function loginViaApi(
  page: Page,
  user = TEST_USER,
): Promise<void> {
  const csrfResponse = await page.request.get('/api/auth/csrf')
  const { csrfToken } = await csrfResponse.json()

  await page.request.post('/api/auth/callback/credentials', {
    form: {
      email: user.email,
      password: user.password,
      tenantSlug: TEST_TENANT.slug,
      csrfToken,
      callbackUrl: `/c/${TEST_TENANT.slug}/dashboard`,
    },
  })

  await page.goto(`/c/${TEST_TENANT.slug}/dashboard`)
  await page.waitForURL(`**/c/${TEST_TENANT.slug}/dashboard`, {
    timeout: 30_000,
  })
}

export function tenantUrl(path: string): string {
  return `/c/${TEST_TENANT.slug}${path}`
}