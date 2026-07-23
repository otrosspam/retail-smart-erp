import type { NextRequest } from 'next/server'

const LOCAL_DEVELOPMENT_HOSTNAMES = new Set([
  'localhost',
  '127.0.0.1',
  '::1',
])

function normalizeHostname(hostname: string): string {
  return hostname
    .trim()
    .toLowerCase()
    .replace(/^\[|\]$/g, '')
    .replace(/\.$/, '')
}

function parseConfiguredOrigin(value: string, variableName: string): string {
  try {
    const url = new URL(value)

    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      throw new Error('Unsupported protocol')
    }

    return url.origin
  } catch {
    throw new Error(`${variableName} must be a valid absolute HTTP(S) URL`)
  }
}

/**
 * Resolve a trusted public origin for links and redirects.
 * Request-derived origins are allowed only for loopback hosts in development.
 */
export function getPublicOrigin(
  request: NextRequest,
  configuredUrl: string | undefined,
  variableName: string
): string {
  const configuredValue = configuredUrl?.trim()

  if (configuredValue) {
    return parseConfiguredOrigin(configuredValue, variableName)
  }

  const hostname = normalizeHostname(request.nextUrl.hostname)
  if (
    process.env.NODE_ENV === 'development' &&
    LOCAL_DEVELOPMENT_HOSTNAMES.has(hostname)
  ) {
    return request.nextUrl.origin
  }

  throw new Error(
    `${variableName} is required outside local loopback development`
  )
}
