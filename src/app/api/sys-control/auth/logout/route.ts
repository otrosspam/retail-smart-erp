import { NextRequest, NextResponse } from 'next/server'
import { destroyAdminSession, validateAdminSession } from '@/lib/admin'
import { logError } from '@/lib/ai/error-logger'
import { getPublicOrigin } from '@/lib/public-origin'

export async function POST(request: NextRequest) {
  let appUrl: string

  try {
    appUrl = getPublicOrigin(
      request,
      process.env.NEXTAUTH_URL,
      'NEXTAUTH_URL'
    )
  } catch (error) {
    logError('api/sys-control/auth/logout', error)
    return NextResponse.json(
      { error: 'Public application URL is not configured' },
      { status: 500 }
    )
  }

  try {
    const session = await validateAdminSession()

    if (session) {
      await destroyAdminSession()
    }

    // Redirect to login page after logout
    return NextResponse.redirect(new URL('/sys-control/login', appUrl))
  } catch (error) {
    logError('api/sys-control/auth/logout', error)
    // Even on error, redirect to login
    return NextResponse.redirect(new URL('/sys-control/login', appUrl))
  }
}
