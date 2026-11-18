import { MetadataRoute } from "next";
import { STORE_URL } from "@/lib/store";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/admin",
        "/checkout",
        "/cart",
        "/orders",
        "/receipt/",
        "/wishlist",
        "/login",
        "/register",
        "/sso-callback",
        "/newsletter/",
      ],
    },
    sitemap: `${STORE_URL}/sitemap.xml`,
  };
}
