import { Layout } from "@/components/layout";
import { BookCard } from "@/components/book-card";
import { useListBooks, useListCategories } from "@workspace/api-client-react";
import { useLocation, useSearch } from "wouter";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, SlidersHorizontal, ChevronLeft, ChevronRight } from "lucide-react";
import { ListBooksSort } from "@workspace/api-client-react";

export default function Books() {
  const [location, setLocation] = useLocation();
  const searchString = useSearch();
  const searchParams = new URLSearchParams(searchString);
  
  const initialCategory = searchParams.get("category") || "";
  const initialSearch = searchParams.get("search") || "";
  const initialSort = (searchParams.get("sort") as ListBooksSort) || ListBooksSort.newest;
  const initialPage = parseInt(searchParams.get("page") || "1", 10);
  
  const [category, setCategory] = useState(initialCategory);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [sort, setSort] = useState<ListBooksSort>(initialSort);
  const [page, setPage] = useState(initialPage);
  
  const limit = 12;

  // Sync state with URL when it changes
  useEffect(() => {
    setCategory(searchParams.get("category") || "");
    setSearchQuery(searchParams.get("search") || "");
    setSort((searchParams.get("sort") as ListBooksSort) || ListBooksSort.newest);
    setPage(parseInt(searchParams.get("page") || "1", 10));
  }, [searchString]);

  const { data: booksData, isLoading } = useListBooks({
    category: category || undefined,
    search: searchQuery || undefined,
    sort,
    page,
    limit,
  });

  const { data: categories } = useListCategories();

  const updateFilters = (newParams: Record<string, string>) => {
    const params = new URLSearchParams(searchString);
    
    Object.entries(newParams).forEach(([key, value]) => {
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    });
    
    // Reset to page 1 if changing filters (but not if explicitly changing page)
    if (!newParams.page) {
      params.set("page", "1");
    }
    
    setLocation(`/books?${params.toString()}`);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateFilters({ search: searchQuery });
  };

  return (
    <Layout>
      <div className="bg-secondary/30 py-8 border-b border-border/40">
        <div className="container mx-auto px-4">
          <h1 className="text-3xl md:text-4xl font-serif font-bold text-foreground mb-4">
            {category 
              ? `${categories?.find(c => c.slug === category)?.name || category} Books`
              : searchQuery 
                ? `Search results for "${searchQuery}"`
                : "All Books"
            }
          </h1>
          <p className="text-muted-foreground">
            {booksData?.total ? `Showing ${booksData.books.length} of ${booksData.total} books` : "Browse our collection"}
          </p>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row gap-8">
          {/* Sidebar Filters */}
          <aside className="w-full md:w-64 shrink-0 space-y-8">
            <div>
              <h3 className="font-bold text-lg font-serif mb-4 flex items-center gap-2">
                <Search className="h-4 w-4" /> Search
              </h3>
              <form onSubmit={handleSearchSubmit} className="flex gap-2">
                <Input 
                  placeholder="Title, author..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full"
                />
                <Button type="submit" size="icon" variant="secondary">
                  <Search className="h-4 w-4" />
                  <span className="sr-only">Search</span>
                </Button>
              </form>
            </div>

            <div>
              <h3 className="font-bold text-lg font-serif mb-4 flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4" /> Categories
              </h3>
              <div className="space-y-2">
                <button
                  onClick={() => updateFilters({ category: "" })}
                  className={`block w-full text-left px-3 py-2 rounded-md text-sm transition-colors ${
                    !category ? "bg-primary text-primary-foreground font-medium" : "hover:bg-secondary text-muted-foreground"
                  }`}
                >
                  All Categories
                </button>
                {categories?.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => updateFilters({ category: cat.slug })}
                    className={`block w-full text-left px-3 py-2 rounded-md text-sm transition-colors flex justify-between items-center ${
                      category === cat.slug ? "bg-primary text-primary-foreground font-medium" : "hover:bg-secondary text-muted-foreground"
                    }`}
                  >
                    <span>{cat.name}</span>
                    <span className={`text-xs ${category === cat.slug ? "text-primary-foreground/80" : "text-muted-foreground/50"}`}>
                      {cat.bookCount}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {/* Main Content */}
          <div className="flex-1">
            <div className="flex justify-between items-center mb-6 pb-4 border-b border-border/40">
              <div className="text-sm text-muted-foreground hidden sm:block">
                {isLoading ? "Loading..." : `${booksData?.total || 0} results`}
              </div>
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <span className="text-sm font-medium whitespace-nowrap">Sort by:</span>
                <Select 
                  value={sort} 
                  onValueChange={(val: ListBooksSort) => updateFilters({ sort: val })}
                >
                  <SelectTrigger className="w-full sm:w-[180px]">
                    <SelectValue placeholder="Sort order" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ListBooksSort.newest}>Newest</SelectItem>
                    <SelectItem value={ListBooksSort.bestseller}>Bestselling</SelectItem>
                    <SelectItem value={ListBooksSort.rating}>Highest Rated</SelectItem>
                    <SelectItem value={ListBooksSort.price_asc}>Price: Low to High</SelectItem>
                    <SelectItem value={ListBooksSort.price_desc}>Price: High to Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {isLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {Array.from({ length: 9 }).map((_, i) => (
                  <div key={i} className="flex flex-col space-y-3">
                    <Skeleton className="aspect-[3/4] rounded-xl" />
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="h-5 w-full" />
                    <Skeleton className="h-4 w-1/2" />
                  </div>
                ))}
              </div>
            ) : booksData?.books.length === 0 ? (
              <div className="text-center py-20 bg-secondary/20 rounded-2xl border border-dashed border-border">
                <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                  <Search className="h-8 w-8 text-muted-foreground" />
                </div>
                <h3 className="text-xl font-serif font-bold mb-2">No books found</h3>
                <p className="text-muted-foreground mb-6">
                  We couldn't find any books matching your criteria.
                </p>
                <Button onClick={() => updateFilters({ category: "", search: "" })}>
                  Clear Filters
                </Button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {booksData?.books.map((book) => (
                    <BookCard key={book.id} book={book} />
                  ))}
                </div>

                {/* Pagination */}
                {booksData && booksData.totalPages > 1 && (
                  <div className="flex justify-center items-center gap-2 mt-12 pt-8 border-t border-border/40">
                    <Button
                      variant="outline"
                      size="icon"
                      disabled={page === 1}
                      onClick={() => updateFilters({ page: (page - 1).toString() })}
                    >
                      <ChevronLeft className="h-4 w-4" />
                      <span className="sr-only">Previous page</span>
                    </Button>
                    
                    <div className="flex gap-1">
                      {Array.from({ length: booksData.totalPages }).map((_, i) => {
                        const p = i + 1;
                        // Simple pagination logic for demo - in prod would need ellipsis for many pages
                        if (p === 1 || p === booksData.totalPages || Math.abs(p - page) <= 1) {
                          return (
                            <Button
                              key={p}
                              variant={page === p ? "default" : "outline"}
                              size="icon"
                              className="w-9 h-9"
                              onClick={() => updateFilters({ page: p.toString() })}
                            >
                              {p}
                            </Button>
                          );
                        }
                        if (Math.abs(p - page) === 2) {
                          return <span key={p} className="px-2 self-end">...</span>;
                        }
                        return null;
                      })}
                    </div>
                    
                    <Button
                      variant="outline"
                      size="icon"
                      disabled={page === booksData.totalPages}
                      onClick={() => updateFilters({ page: (page + 1).toString() })}
                    >
                      <ChevronRight className="h-4 w-4" />
                      <span className="sr-only">Next page</span>
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
