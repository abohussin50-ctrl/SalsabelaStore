import { Link, useLocation } from "wouter";
import { BookOpen, ShoppingCart, Heart, Search, Menu, X, Moon, Sun, Languages, BookPlus, LogOut, Home, BookMarked, LayoutGrid, ClipboardList } from "lucide-react";
import { useSession } from "@/hooks/use-session";
import { useGetCart, getGetCartQueryKey, useGetWishlist, getGetWishlistQueryKey, useListCategories } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState, useEffect } from "react";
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

  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [mobileMenuOpen]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setLocation(`/books?search=${encodeURIComponent(searchQuery)}`);
      setMobileMenuOpen(false);
    }
  };

  const navLinks = [
    { href: "/", label: t("nav.home"), icon: Home },
    { href: "/books", label: t("nav.books"), icon: BookMarked },
    { href: "/categories", label: t("nav.categories"), icon: LayoutGrid },
    { href: "/orders", label: t("nav.orders"), icon: ClipboardList },
    ...(isAuthenticated ? [{ href: "/admin", label: t("nav.admin"), icon: BookPlus, admin: true as const }] : []),
  ];

  const changeLang = (lng: "en" | "ar") => {
    i18n.changeLanguage(lng);
    setMobileMenuOpen(false);
  };

  const footerCategories = (categories || []).slice(0, 4);
  const isRtl = i18n.language?.startsWith("ar");

  return (
    <div className="min-h-screen flex flex-col font-sans bg-background text-foreground">
      <div className="bg-primary text-primary-foreground py-2 px-4 text-center text-sm font-medium">
        {t("banner")}
      </div>

      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between gap-3">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 shrink-0" onClick={() => setMobileMenuOpen(false)}>
            <img src="/favicon.png" alt="Salsabela Store Logo" className="h-7 w-7" />
            <span className="text-xl font-serif font-bold text-foreground tracking-tight hidden sm:block">SalsabelaStore</span>
            <span className="text-lg font-serif font-bold text-foreground tracking-tight sm:hidden">SalsabelaStore</span>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-6">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "text-sm font-medium transition-colors hover:text-primary whitespace-nowrap flex items-center gap-1",
                  location === link.href ? "text-primary" : "text-muted-foreground"
                )}
              >
                {(link as any).admin && <BookPlus className="h-4 w-4" />}
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Desktop search */}
          <div className="hidden lg:flex items-center flex-1 max-w-sm">
            <form onSubmit={handleSearch} className="relative w-full">
              <Search className="absolute start-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder={t("search.placeholder")}
                className="w-full ps-9 bg-muted/50 border-none focus-visible:ring-1"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </form>
          </div>

          {/* Right icons */}
          <div className="flex items-center gap-1">
            {/* Language — desktop only */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label={t("language.switch")} className="hidden md:inline-flex">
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

            {/* Theme toggle — desktop only */}
            <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label={t("theme.toggle")} className="hidden md:inline-flex">
              {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>

            {/* Admin logout — desktop only */}
            {isAuthenticated && (
              <Button variant="ghost" size="icon" onClick={logout} aria-label={t("admin.logout")} className="hidden md:inline-flex">
                <LogOut className="h-5 w-5" />
              </Button>
            )}

            {/* Wishlist */}
            <Button variant="ghost" size="icon" className="relative" aria-label={t("nav.wishlist")} asChild>
              <Link href="/wishlist">
                <Heart className="h-5 w-5" />
                {wishlistItemCount > 0 && (
                  <span className="absolute -top-1 -end-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white">
                    {wishlistItemCount}
                  </span>
                )}
                <span className="sr-only">{t("nav.wishlist")}</span>
              </Link>
            </Button>

            {/* Cart */}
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

            {/* Hamburger — mobile only */}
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
      </header>

      {/* Mobile menu overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Mobile drawer */}
      <div
        className={cn(
          "fixed top-0 z-50 h-full w-[300px] max-w-[85vw] bg-background shadow-2xl transition-transform duration-300 ease-in-out md:hidden flex flex-col",
          isRtl ? "left-0" : "right-0",
          mobileMenuOpen
            ? "translate-x-0"
            : isRtl
            ? "-translate-x-full"
            : "translate-x-full"
        )}
      >
        {/* Drawer header */}
        <div className="flex items-center justify-between px-5 py-4 border-b">
          <div className="flex items-center gap-2">
            <img src="/favicon.png" alt="logo" className="h-6 w-6" />
            <span className="font-serif font-bold text-base">SalsabelaStore</span>
          </div>
          <Button variant="ghost" size="icon" onClick={() => setMobileMenuOpen(false)}>
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Search inside drawer */}
        <div className="px-5 pt-4 pb-2">
          <form onSubmit={handleSearch} className="relative">
            <Search className="absolute start-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder={t("search.placeholder")}
              className="w-full ps-9 bg-muted/50"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </form>
        </div>

        {/* Nav links */}
        <nav className="flex-1 overflow-y-auto px-3 py-2">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const active = location === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium transition-colors mb-1",
                  active
                    ? "bg-primary/10 text-primary"
                    : "text-foreground hover:bg-muted"
                )}
              >
                <Icon className={cn("h-5 w-5 shrink-0", active ? "text-primary" : "text-muted-foreground")} />
                {link.label}
                {link.href === "/wishlist" && wishlistItemCount > 0 && (
                  <span className="ms-auto flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white">{wishlistItemCount}</span>
                )}
                {link.href === "/cart" && cartItemCount > 0 && (
                  <span className="ms-auto flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">{cartItemCount}</span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom section: language, theme, logout */}
        <div className="px-3 py-4 border-t space-y-1">
          {/* Language toggle */}
          <div className="flex items-center justify-between px-3 py-2">
            <div className="flex items-center gap-3 text-sm font-medium text-foreground">
              <Languages className="h-5 w-5 text-muted-foreground" />
              {t("language.switch")}
            </div>
            <div className="flex gap-1">
              <button
                onClick={() => changeLang("en")}
                className={cn(
                  "text-xs px-2.5 py-1 rounded-lg font-medium transition-colors",
                  i18n.language?.startsWith("en")
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:bg-muted/80"
                )}
              >EN</button>
              <button
                onClick={() => changeLang("ar")}
                className={cn(
                  "text-xs px-2.5 py-1 rounded-lg font-medium transition-colors",
                  i18n.language?.startsWith("ar")
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:bg-muted/80"
                )}
              >ع</button>
            </div>
          </div>

          {/* Theme toggle */}
          <button
            onClick={() => { toggleTheme(); }}
            className="flex items-center gap-3 w-full px-3 py-2 rounded-xl text-sm font-medium text-foreground hover:bg-muted transition-colors"
          >
            {theme === "dark"
              ? <Sun className="h-5 w-5 text-muted-foreground" />
              : <Moon className="h-5 w-5 text-muted-foreground" />}
            {theme === "dark" ? t("theme.light") : t("theme.dark")}
          </button>

          {/* Admin logout */}
          {isAuthenticated && (
            <button
              onClick={() => { logout(); setMobileMenuOpen(false); }}
              className="flex items-center gap-3 w-full px-3 py-2 rounded-xl text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors"
            >
              <LogOut className="h-5 w-5" />
              {t("admin.logout")}
            </button>
          )}
        </div>
      </div>

      <main className="flex-1">
        {children}
      </main>

      <footer className="bg-secondary text-secondary-foreground pt-16 pb-8 border-t mt-12">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <img src="/favicon.png" alt="Salsabela Store Logo" className="h-7 w-7" />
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
