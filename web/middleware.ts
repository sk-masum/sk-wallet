import { NextResponse, type NextRequest } from 'next/server';

import { updateSession } from '@/lib/auth-utils/middleware';

const PROTECTED_PREFIXES = ['/card', '/dashboard', '/doc', '/credential', '/settings'];

function isProtectedPath(pathname: string) {
  return PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

export async function middleware(request: NextRequest) {
  const { response, user } = await updateSession(request);
  const pathname = request.nextUrl.pathname;

  if (isProtectedPath(pathname) && !user) {
    const url = request.nextUrl.clone();
    url.pathname = '/auth';
    url.searchParams.set('next', pathname);
    return NextResponse.redirect(url);
  }

  if (pathname === '/auth' && user) {
    const nextPath = request.nextUrl.searchParams.get('next');
    const safeNextPath =
      nextPath && nextPath.startsWith('/') && !nextPath.startsWith('//') && nextPath !== '/auth'
        ? nextPath
        : '/';

    const url = request.nextUrl.clone();
    url.pathname = safeNextPath;
    url.search = '';
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|icons).*)'],
};
