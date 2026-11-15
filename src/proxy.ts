import { clerkMiddleware } from "@clerk/nextjs/server";
// Session context only. Every private server resource checks access itself.
export default clerkMiddleware();
export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|avif|png|gif|svg|ttf|woff2?|ico|csv|pdf|zip|webmanifest)).*)",
    "/api/(.*)",
  ],
};
