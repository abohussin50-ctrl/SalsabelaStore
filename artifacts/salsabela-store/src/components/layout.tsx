import { Link, useLocation } from "wouter";
import { BookOpen, ShoppingCart, Heart, Search, Menu, X, Moon, Sun, Languages, BookPlus, LogOut } from "lucide-react";
import { useSession } from "@/hooks/use-session";
import { useGetCart, getGetCartQueryKey, useGetWishlist, getGetWishlistQueryKey, useListCategories } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";
import { useTheme } from "@/components/theme-provider";
import { useAdminAuth } from "@/hooks/use-admin-auth";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const { sessionId } = useSession();
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { t, i18n } = useTranslation();
  const { theme, toggleTheme } = useTheme();
  const { isAuthenticated, logout } = useAdminAuth();

  const { data: cart } = useGetCart(
    { sessionId },
    { query: { enabled: !!sessionId, queryKey: getGetCartQueryKey({ sessionId }) } }
  );

  const { data: wishlist } = useGetWishlist(
    { sessionId },
    { query: { enabled: !!sessionId, queryKey: getGetWishlistQueryKey({ sessionId }) } }
  );

  const { data: categories } = useListCategories();

  const cartItemCount = cart?.itemCount || 0;
  const wishlistItemCount = wishlist?.length || 0;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setLocation(`/books?search=${encodeURIComponent(searchQuery)}`);
      setMobileMenuOpen(false);
    }
  };

  const navLinks = [
    { href: "/", label: t("nav.home") },
    { href: "/books", label: t("nav.books") },
    { href: "/categories", label: t("nav.categories") },
    ...(isAuthenticated ? [{ href: "/admin", label: t("nav.admin"), admin: true as const }] : []),
  ];

  const changeLang = (lng: "en" | "ar") => i18n.changeLanguage(lng);

  // Show top 4 categories in footer (real data, no hardcoded English)
  const footerCategories = (categories || []).slice(0, 4);

  return (
    <div className="min-h-screen flex flex-col font-sans bg-background text-foreground">
      <div className="bg-primary text-primary-foreground py-2 px-4 text-center text-sm font-medium">
        {t("banner")}
      </div>

      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6 min-w-0">
            <Link href="/" className="flex items-center gap-2 shrink-0">
              <div className="bg-primary text-primary-foreground p-1.5 rounded-md">
                <BookOpen className="h-5 w-5" />
              </div>
              <span className="text-xl font-serif font-bold text-foreground tracking-tight">SalsabelaStore</span>
            </Link>

            <nav className="hidden md:flex items-center gap-6">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "text-sm font-medium transition-colors hover:text-primary whitespace-nowrap",
                    location === link.href ? "text-primary" : "text-muted-foreground"
                  )}
                >
                  {(link as any).admin && <BookPlus className="inline h-4 w-4 me-1" />}
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="hidden lg:flex items-center flex-1 max-w-sm">
            <form onSubmit={handleSearch} className="relative w-full">
              <Search className="absolute start-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder={t("search.placeholder")}
                className="w-full ps-9 bg-muted/50 border-none focus-visible:ring-1"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label={t("search.button")}
              />
            </form>
          </div>

          <div className="flex items-center gap-1">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label={t("language.switch")}>
                  <Languages className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => changeLang("en")} className={cn(i18n.language?.startsWith("en") && "font-bold")}>
                  English
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => changeLang("ar")} className={cn(i18n.language?.startsWith("ar") && "font-bold")}>
                  العربية
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label={t("theme.toggle")}>
              {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>

            <Button variant="ghost" size="sm" className="hidden md:inline-flex" asChild>
              <Link href="/orders">{t("nav.orders")}</Link>
            </Button>

            {isAuthenticated && (
              <Button variant="ghost" size="icon" onClick={logout} aria-label={t("admin.logout")} title={t("admin.logout")}>
                <LogOut className="h-5 w-5" />
              </Button>
            )}

            <Button variant="ghost" size="icon" className="relative" aria-label={t("nav.wishlist")} asChild>
              <Link href="/wishlist">
                <Heart className="h-5 w-5" />
                {wishlistItemCount > 0 && (
                  <span className="absolute -top-1 -end-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                    {wishlistItemCount}
                  </span>
                )}
                <span className="sr-only">{t("nav.wishlist")}</span>
              </Link>
            </Button>

            <Button variant="ghost" size="icon" className="relative" aria-label={t("nav.cart")} asChild>
              <Link href="/cart">
                <ShoppingCart className="h-5 w-5" />
                {cartItemCount > 0 && (
                  <span className="absolute -top-1 -end-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                    {cartItemCount}
                  </span>
                )}
                <span className="sr-only">{t("nav.cart")}</span>
              </Link>
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t p-4 space-y-4 bg-background">
            <form onSubmit={handleSearch} className="relative w-full">
              <Search className="absolute start-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder={t("search.placeholder")}
                className="w-full ps-9"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </form>
            <nav className="flex flex-col space-y-3">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "text-sm font-medium transition-colors",
                    location === link.href ? "text-primary" : "text-muted-foreground"
                  )}
                >
                  {link.label}
                </Link>
              ))}
              <Link
                href="/orders"
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  "text-sm font-medium transition-colors",
                  location === "/orders" ? "text-primary" : "text-muted-foreground"
                )}
              >
                {t("nav.orderHistory")}
              </Link>
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1">
        {children}
      </main>

      <footer className="bg-secondary text-secondary-foreground pt-16 pb-8 border-t mt-12">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="bg-primary text-primary-foreground p-1.5 rounded-md inline-flex">
                  <BookOpen className="h-5 w-5" />
                </div>
                <span className="text-xl font-serif font-bold tracking-tight">SalsabelaStore</span>
              </div>
              <p className="text-muted-foreground text-sm max-w-xs">
                {t("footer.tagline")}
              </p>
            </div>

            <div>
              <h3 className="font-bold text-foreground mb-4 font-serif">{t("footer.quickLinks")}</h3>
              <ul className="space-y-2">
                <li><Link href="/" className="text-sm text-muted-foreground hover:text-primary transition-colors">{t("nav.home")}</Link></li>
                <li><Link href="/books" className="text-sm text-muted-foreground hover:text-primary transition-colors">{t("footer.allBooks")}</Link></li>
                <li><Link href="/categories" className="text-sm text-muted-foreground hover:text-primary transition-colors">{t("footer.categories")}</Link></li>
                <li><Link href="/orders" className="text-sm text-muted-foreground hover:text-primary transition-colors">{t("footer.trackOrder")}</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="font-bold text-foreground mb-4 font-serif">{t("footer.categories")}</h3>
              <ul className="space-y-2">
                {footerCategories.length === 0 ? (
                  <li className="text-sm text-muted-foreground">—</li>
                ) : (
                  footerCategories.map((cat: any) => (
                    <li key={cat.id}>
                      <Link
                        href={`/books?category=${cat.slug}`}
                        className="text-sm text-muted-foreground hover:text-primary transition-colors"
                      >
                        {cat.name}
                      </Link>
                    </li>
                  ))
                )}
              </ul>
            </div>

            <div>
              <h3 className="font-bold text-foreground mb-4 font-serif">{t("footer.stayUpdated")}</h3>
              <p className="text-sm text-muted-foreground mb-4">{t("footer.newsletter")}</p>
              <form className="flex gap-2" onSubmit={(e) => e.preventDefault()}>
                <Input type="email" placeholder={t("footer.emailPlaceholder")} className="bg-background" />
                <Button type="submit">{t("footer.subscribe")}</Button>
              </form>
            </div>
          </div>

          <div className="pt-8 border-t border-border/50 flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">
              © {new Date().getFullYear()} SalsabelaStore. {t("footer.rights")}
            </p>
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <a href="#" className="hover:text-primary transition-colors">{t("footer.privacy")}</a>
              <a href="#" className="hover:text-primary transition-colors">{t("footer.terms")}</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
