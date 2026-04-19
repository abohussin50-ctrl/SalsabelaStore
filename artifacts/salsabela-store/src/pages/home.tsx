import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { BookCard } from "@/components/book-card";
import { Link } from "wouter";
import { ArrowRight, BookOpen, Star, TrendingUp, ShieldCheck } from "lucide-react";
import { 
  useListFeaturedBooks, 
  useListNewArrivals, 
  useListBestsellers,
  useGetStoreStats,
  useListCategories
} from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export default function Home() {
  const { data: featuredBooks, isLoading: isFeaturedLoading } = useListFeaturedBooks();
  const { data: newArrivals, isLoading: isNewLoading } = useListNewArrivals();
  const { data: bestsellers, isLoading: isBestsellersLoading } = useListBestsellers();
  const { data: stats } = useGetStoreStats();
  const { data: categories } = useListCategories();

  return (
    <Layout>
      {/* Hero Section */}
      <section className="relative bg-secondary/30 overflow-hidden">
        <div className="container mx-auto px-4 py-16 md:py-24 lg:py-32">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="max-w-2xl space-y-6">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-serif font-bold text-foreground leading-tight">
                Discover your next <span className="text-primary italic">great read</span>
              </h1>
              <p className="text-lg text-muted-foreground md:text-xl leading-relaxed">
                Explore our carefully curated collection of fiction, non-fiction, and academic books. Find the stories that speak to you.
              </p>
              <div className="flex flex-wrap gap-4 pt-4">
                <Button size="lg" asChild className="text-base px-8 rounded-full">
                  <Link href="/books">Shop Now</Link>
                </Button>
                <Button size="lg" variant="outline" asChild className="text-base px-8 rounded-full bg-transparent">
                  <Link href="/categories">Browse Categories</Link>
                </Button>
              </div>
              
              {stats && (
                <div className="flex items-center gap-6 pt-8 border-t border-border/60 mt-8">
                  <div>
                    <p className="text-2xl font-bold text-foreground">{stats.totalBooks.toLocaleString()}+</p>
                    <p className="text-sm text-muted-foreground">Books Available</p>
                  </div>
                  <div className="w-px h-10 bg-border/60"></div>
                  <div>
                    <p className="text-2xl font-bold text-foreground">{stats.totalCategories}</p>
                    <p className="text-sm text-muted-foreground">Categories</p>
                  </div>
                  <div className="w-px h-10 bg-border/60"></div>
                  <div>
                    <p className="flex items-center gap-1 text-2xl font-bold text-foreground">
                      {stats.averageRating.toFixed(1)} <Star className="h-5 w-5 fill-primary text-primary" />
                    </p>
                    <p className="text-sm text-muted-foreground">Average Rating</p>
                  </div>
                </div>
              )}
            </div>
            
            <div className="relative lg:h-[500px] flex items-center justify-center">
              <div className="absolute inset-0 bg-primary/5 rounded-full blur-3xl"></div>
              {/* Hero Image placeholder - in a real app this would be a nice composition of books */}
              <div className="relative w-full max-w-md aspect-square rounded-2xl bg-gradient-to-tr from-primary/20 to-secondary overflow-hidden shadow-2xl flex items-center justify-center border border-white/20">
                <div className="grid grid-cols-2 gap-4 p-8 transform rotate-6 scale-110">
                  {featuredBooks?.slice(0, 4).map((book, i) => (
                    <img 
                      key={book.id} 
                      src={book.coverImage} 
                      alt={book.title} 
                      className={cn("rounded-lg shadow-lg object-cover aspect-[3/4]", i % 2 === 0 ? "translate-y-8" : "-translate-y-8")} 
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-12 bg-background border-b border-border/40">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="flex flex-col items-center text-center space-y-3 p-6 rounded-2xl bg-secondary/20">
              <div className="bg-primary/10 p-4 rounded-full text-primary">
                <BookOpen className="h-6 w-6" />
              </div>
              <h3 className="font-bold text-lg font-serif">Curated Collection</h3>
              <p className="text-muted-foreground text-sm">Every book is hand-picked by our literary experts for quality and relevance.</p>
            </div>
            <div className="flex flex-col items-center text-center space-y-3 p-6 rounded-2xl bg-secondary/20">
              <div className="bg-primary/10 p-4 rounded-full text-primary">
                <TrendingUp className="h-6 w-6" />
              </div>
              <h3 className="font-bold text-lg font-serif">Trending Titles</h3>
              <p className="text-muted-foreground text-sm">Stay up to date with the most talked-about books and latest releases.</p>
            </div>
            <div className="flex flex-col items-center text-center space-y-3 p-6 rounded-2xl bg-secondary/20">
              <div className="bg-primary/10 p-4 rounded-full text-primary">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <h3 className="font-bold text-lg font-serif">Secure Shopping</h3>
              <p className="text-muted-foreground text-sm">Safe checkout and guaranteed authentic copies delivered to your door.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Books */}
      <section className="py-16 md:py-24">
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-end mb-10">
            <div>
              <h2 className="text-3xl md:text-4xl font-serif font-bold text-foreground mb-2">Featured Selections</h2>
              <p className="text-muted-foreground">Handpicked titles we think you'll love</p>
            </div>
            <Button variant="ghost" asChild className="hidden md:flex text-primary hover:text-primary hover:bg-primary/10">
              <Link href="/books?sort=featured">
                View all <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {isFeaturedLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex flex-col space-y-3">
                  <Skeleton className="aspect-[3/4] rounded-xl" />
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-5 w-full" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              ))
            ) : (
              featuredBooks?.slice(0, 4).map(book => (
                <BookCard key={book.id} book={book} />
              ))
            )}
          </div>
          <div className="mt-8 text-center md:hidden">
            <Button variant="outline" asChild className="w-full">
              <Link href="/books?sort=featured">View all featured</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* New Arrivals & Bestsellers - Split layout */}
      <section className="py-16 bg-secondary/20">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
            {/* New Arrivals */}
            <div>
              <div className="flex justify-between items-end mb-8">
                <h2 className="text-2xl md:text-3xl font-serif font-bold text-foreground">New Arrivals</h2>
                <Link href="/books?sort=newest" className="text-sm font-medium text-primary hover:underline">See all</Link>
              </div>
              <div className="space-y-4">
                {isNewLoading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="flex gap-4 p-4 bg-background rounded-xl">
                      <Skeleton className="w-20 aspect-[3/4] rounded-md shrink-0" />
                      <div className="flex-1 space-y-2 py-2">
                        <Skeleton className="h-5 w-full" />
                        <Skeleton className="h-4 w-1/2" />
                        <Skeleton className="h-4 w-1/4 mt-4" />
                      </div>
                    </div>
                  ))
                ) : (
                  newArrivals?.slice(0, 3).map(book => (
                    <Link key={book.id} href={`/books/${book.id}`} className="flex gap-4 p-4 bg-background rounded-xl border border-border/50 hover:border-primary/30 hover:shadow-md transition-all group">
                      <div className="w-20 aspect-[3/4] rounded-md overflow-hidden bg-muted shrink-0">
                        {book.coverImage && <img src={book.coverImage} alt={book.title} className="w-full h-full object-cover" />}
                      </div>
                      <div className="flex flex-col py-1">
                        <h3 className="font-bold font-serif line-clamp-1 group-hover:text-primary transition-colors">{book.title}</h3>
                        <p className="text-sm text-muted-foreground mb-2">{book.author}</p>
                        <div className="mt-auto flex items-center justify-between">
                          <span className="font-bold">${book.price.toFixed(2)}</span>
                          <div className="flex items-center text-xs font-medium text-primary">
                            Details <ArrowRight className="ml-1 h-3 w-3" />
                          </div>
                        </div>
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </div>

            {/* Bestsellers */}
            <div>
              <div className="flex justify-between items-end mb-8">
                <h2 className="text-2xl md:text-3xl font-serif font-bold text-foreground">Bestsellers</h2>
                <Link href="/books?sort=bestseller" className="text-sm font-medium text-primary hover:underline">See all</Link>
              </div>
              <div className="space-y-4">
                {isBestsellersLoading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="flex gap-4 p-4 bg-background rounded-xl">
                      <Skeleton className="w-20 aspect-[3/4] rounded-md shrink-0" />
                      <div className="flex-1 space-y-2 py-2">
                        <Skeleton className="h-5 w-full" />
                        <Skeleton className="h-4 w-1/2" />
                        <Skeleton className="h-4 w-1/4 mt-4" />
                      </div>
                    </div>
                  ))
                ) : (
                  bestsellers?.slice(0, 3).map((book, i) => (
                    <Link key={book.id} href={`/books/${book.id}`} className="flex gap-4 p-4 bg-background rounded-xl border border-border/50 hover:border-primary/30 hover:shadow-md transition-all group relative">
                      <div className="absolute -left-3 -top-3 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm border-[3px] border-background z-10 shadow-sm">
                        {i + 1}
                      </div>
                      <div className="w-20 aspect-[3/4] rounded-md overflow-hidden bg-muted shrink-0">
                        {book.coverImage && <img src={book.coverImage} alt={book.title} className="w-full h-full object-cover" />}
                      </div>
                      <div className="flex flex-col py-1">
                        <h3 className="font-bold font-serif line-clamp-1 group-hover:text-primary transition-colors">{book.title}</h3>
                        <p className="text-sm text-muted-foreground mb-2">{book.author}</p>
                        <div className="mt-auto flex items-center justify-between">
                          <span className="font-bold">${book.price.toFixed(2)}</span>
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Star className="h-3 w-3 fill-primary text-primary" /> {book.rating.toFixed(1)}
                          </div>
                        </div>
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories preview */}
      <section className="py-16 md:py-24">
        <div className="container mx-auto px-4">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl md:text-4xl font-serif font-bold text-foreground mb-4">Browse by Category</h2>
            <p className="text-muted-foreground">Find books tailored to your specific interests from our wide range of categories.</p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {categories?.slice(0, 8).map(category => (
              <Link 
                key={category.id} 
                href={`/books?category=${category.slug}`}
                className="flex flex-col items-center justify-center p-6 text-center bg-card rounded-2xl border border-border/50 hover:border-primary/50 hover:bg-primary/5 transition-all group"
              >
                <div className="w-12 h-12 rounded-full bg-secondary text-primary flex items-center justify-center mb-4 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                  <BookOpen className="h-6 w-6" />
                </div>
                <h3 className="font-bold font-serif mb-1">{category.name}</h3>
                <p className="text-xs text-muted-foreground">{category.bookCount} Books</p>
              </Link>
            ))}
          </div>
          
          <div className="mt-10 text-center">
            <Button variant="outline" size="lg" asChild className="rounded-full px-8">
              <Link href="/categories">View All Categories</Link>
            </Button>
          </div>
        </div>
      </section>
    </Layout>
  );
}
