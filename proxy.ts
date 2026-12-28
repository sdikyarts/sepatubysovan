import { auth } from "@/lib/auth/server";

// Everything is public except the account area (/profil/*), which needs a signed-in user.
// Signed-out visitors are sent to our own /login page.
export default auth.middleware({
  loginUrl: "/login",
  // API routes listed here check the session themselves and answer 401 instead of redirecting.
  publicRoutes: ["/", "/produk", "/cart", "/wishlist", "/login", "/register", "/lupa-password", "/reset-password", "/bantuan", "/syarat", "/api/health", "/api/profile", "/api/uploads", "/api/orders", "/api/wishlist", "/api/cart", "/api/promo", "/api/admin"],
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*[.](?:svg|png|jpg|jpeg|webp|ico)$).*)"],
};
