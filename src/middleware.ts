import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const SESSION_COOKIE_NAME = 'aws_manager_session';

// Publicly accessible paths that do not require an active session
const PUBLIC_PATHS = [
  '/',
  '/landing',
  '/founding',
  '/login',
  '/register',
  '/security',
  '/terms',
  '/privacy',
  '/architecture',
  '/reports',
  '/api/auth',
  '/api/health',
  '/api/cloudformation',
  '/api/topology',
  '/api/reports',
  '/api/reports/feedback',
  '/api/branding',
  '/api/telemetry/track',
  '/api/platform-config',
  '/icon.svg',
  '/favicon.svg',
  '/favicon.ico',
];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const hostname = req.headers.get('host') || '';

  // 1. Allow Next.js static assets and image optimization
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/static') ||
    /\.(svg|png|jpg|jpeg|gif|webp|ico|css|js|map|woff|woff2|ttf|yaml|yml|txt|xml)$/i.test(pathname)
  ) {
    return NextResponse.next();
  }

  // 2. Identify if request is arriving through an Admin Subdomain or Vercel URL
  // Matches: admin.yourdomain.com, finpilot-admin.vercel.app, admin-finpilot.vercel.app, ops.yourdomain.com
  const isAdminDomain =
    hostname.startsWith('admin.') ||
    hostname.startsWith('ops.') ||
    hostname.includes('-admin.') ||
    hostname.includes('admin-') ||
    hostname.startsWith('admin-');

  const sessionCookie = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const isAuthenticated = /^[0-9a-f]{24}:[0-9a-f]{32}:[0-9a-f]+$/i.test(sessionCookie || '');

  // 3. Subdomain-based routing: On admin subdomain, rewrite root '/' directly to '/admin'
  if (isAdminDomain && pathname === '/') {
    if (!isAuthenticated && process.env.NODE_ENV === 'production') {
      const loginUrl = new URL('/login', req.url);
      loginUrl.searchParams.set('redirect', '/admin');
      return NextResponse.redirect(loginUrl);
    }
    const url = req.nextUrl.clone();
    url.pathname = '/admin';
    return NextResponse.rewrite(url);
  }

  // 4. Check if visiting auth pages (/login, /register) while already logged in
  if (isAuthenticated && (pathname === '/login' || pathname === '/register')) {
    const destination = req.nextUrl.searchParams.get('redirect') || (isAdminDomain ? '/admin' : '/');
    return NextResponse.redirect(new URL(destination, req.url));
  }

  // 5. Allow public routes
  const isPublicPath = PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith('/api/auth/'));
  if (isPublicPath && !isAdminDomain) {
    return NextResponse.next();
  }

  // 6. In production mode (or strict auth mode), redirect unauthenticated users to /login
  if (!isAuthenticated && process.env.NODE_ENV === 'production') {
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
