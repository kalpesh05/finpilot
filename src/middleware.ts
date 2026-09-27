import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const SESSION_COOKIE_NAME = 'aws_manager_session';

// Publicly accessible paths that do not require an active session
const PUBLIC_PATHS = [
  '/',
  '/landing',
  '/login',
  '/register',
  '/security',
  '/terms',
  '/privacy',
  '/api/auth',
  '/api/health',
  '/api/cloudformation',
  '/icon.svg',
  '/favicon.svg',
  '/favicon.ico',
];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // 1. Allow Next.js static assets and image optimization
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/static') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  const sessionCookie = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const isAuthenticated = Boolean(sessionCookie);

  // 2. Check if visiting auth pages (/login, /register) while already logged in
  if (isAuthenticated && (pathname === '/login' || pathname === '/register')) {
    const destination = req.nextUrl.searchParams.get('redirect') || '/';
    return NextResponse.redirect(new URL(destination, req.url));
  }

  // 3. Allow public routes
  const isPublicPath = PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith('/api/auth/'));
  if (isPublicPath) {
    return NextResponse.next();
  }

  // 4. In development/test mode, allow seamless local inspection if requested
  if (process.env.NODE_ENV !== 'production' && !isAuthenticated) {
    // If not in production and visiting internal routes, let them pass if no explicit login is required
    // return NextResponse.next();
  }

  // 5. In production mode (or strict auth mode), redirect unauthenticated users to /login
  if (!isAuthenticated) {
    // API routes return 401 Unauthorized
    if (pathname.startsWith('/api/')) {
      return NextResponse.json(
        { error: 'Authentication required. Please log in.' },
        { status: 401 }
      );
    }

    // Page routes redirect to /login with return destination
    const loginUrl = new URL('/login', req.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
