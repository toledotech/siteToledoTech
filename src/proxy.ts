import { NextResponse, type NextRequest } from "next/server";

import { resolveRoute } from "@/lib/routing";

export function proxy(request: NextRequest) {
  const decision = resolveRoute(request.nextUrl.pathname);
  const url = request.nextUrl.clone();
  url.pathname = decision.pathname;

  if (decision.type === "rewrite") {
    return NextResponse.rewrite(url);
  }

  return NextResponse.redirect(url, decision.permanent ? 308 : 307);
}

export const config = {
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
