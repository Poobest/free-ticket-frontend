import { NextRequest, NextResponse } from 'next/server';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const role = request.cookies.get('role')?.value;
  const accessToken = request.cookies.get('accessToken')?.value;
  const adminKey = request.cookies.get('adminKey')?.value;

  // Root → always redirect to /login
  if (pathname === '/') {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // /login or /register → redirect away if already authenticated
  if (pathname === '/login' || pathname === '/register') {
    if (role === 'admin' && adminKey) {
      return NextResponse.redirect(new URL('/admin/concerts', request.url));
    }
    if (role === 'user' && accessToken) {
      return NextResponse.redirect(new URL('/user', request.url));
    }
    return NextResponse.next();
  }

  // /admin/* → require role=admin AND adminKey cookie
  if (pathname.startsWith('/admin')) {
    if (role !== 'admin' || !adminKey) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
    return NextResponse.next();
  }

  // /user/* → require accessToken cookie
  if (pathname.startsWith('/user')) {
    if (!accessToken) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/', '/login', '/register', '/admin/:path*', '/user/:path*'],
};
