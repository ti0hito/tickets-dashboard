import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function GET(request: NextRequest) {
  (await cookies()).set("session", "", { expires: new Date(0) });
  
  // Detect origin dynamically
  const host = request.headers.get("host");
  const protocol = host?.includes("localhost") || host?.includes("127.0.0.1") ? "http" : "https";
  const origin = `${protocol}://${host}`;
  
  return NextResponse.redirect(new URL("/", origin));
}
