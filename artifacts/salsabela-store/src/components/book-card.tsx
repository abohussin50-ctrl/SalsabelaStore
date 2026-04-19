import { Link } from "wouter";
import { Book } from "@workspace/api-client-react";
import { Heart, ShoppingCart, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useSession } from "@/hooks/use-session";
import { useAddToCart, useAddToWishlist, useGetCart, getGetCartQueryKey, useGetWishlist, getGetWishlistQueryKey } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";

interface BookCardProps {
  book: Book;
  className?: string;
}

export function BookCard({ book, className }: BookCardProps) {
  const { sessionId } = useSession();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: wishlist } = useGetWishlist(
    { sessionId },
    { query: { enabled: !!sessionId, queryKey: getGetWishlistQueryKey({ sessionId }) } }
  );

  const isWishlisted = wishlist?.some(item => item.bookId === book.id);

  const addToCartMutation = useAddToCart({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetCartQueryKey({ sessionId }) });
        toast({
          title: "Added to cart",
          description: `${book.title} has been added to your cart.`,
        });
      },
    },
  });

  const addToWishlistMutation = useAddToWishlist({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetWishlistQueryKey({ sessionId }) });
        toast({
          title: "Added to wishlist",
          description: `${book.title} has been saved to your wishlist.`,
        });
      },
    },
  });

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addToCartMutation.mutate({ data: { sessionId, bookId: book.id, quantity: 1 } });
  };

  const handleAddToWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isWishlisted) {
      addToWishlistMutation.mutate({ data: { sessionId, bookId: book.id } });
    }
  };

  return (
    <div className={cn("group flex flex-col bg-card rounded-xl border border-border/50 overflow-hidden hover:shadow-lg transition-all duration-300", className)}>
      <Link href={`/books/${book.id}`} className="relative aspect-[3/4] overflow-hidden bg-muted block">
        {book.coverImage ? (
          <img 
            src={book.coverImage} 
            alt={book.title} 
            className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground">
            No cover
          </div>
        )}
        
        <div className="absolute top-2 left-2 flex flex-col gap-1">
          {book.isNewArrival && <Badge variant="secondary" className="bg-white/90 text-primary hover:bg-white backdrop-blur-sm border-none shadow-sm font-semibold">New</Badge>}
          {book.isBestseller && <Badge variant="secondary" className="bg-amber-100/90 text-amber-800 hover:bg-amber-100 backdrop-blur-sm border-none shadow-sm font-semibold">Bestseller</Badge>}
        </div>

        <Button
          variant="secondary"
          size="icon"
          className={cn(
            "absolute top-2 right-2 h-8 w-8 rounded-full bg-white/90 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity shadow-sm hover:bg-white",
            isWishlisted && "opacity-100 text-destructive"
          )}
          onClick={handleAddToWishlist}
          disabled={addToWishlistMutation.isPending || isWishlisted}
        >
          <Heart className={cn("h-4 w-4", isWishlisted && "fill-current")} />
          <span className="sr-only">Add to wishlist</span>
        </Button>
      </Link>

      <div className="flex flex-col flex-1 p-4">
        <div className="mb-1 text-xs text-muted-foreground uppercase tracking-wider font-semibold">
          {book.categoryName}
        </div>
        
        <Link href={`/books/${book.id}`} className="block flex-1">
          <h3 className="font-serif font-bold text-lg leading-tight line-clamp-2 mb-1 group-hover:text-primary transition-colors">
            {book.title}
          </h3>
          <p className="text-sm text-muted-foreground line-clamp-1 mb-2">
            {book.author}
          </p>
        </Link>
        
        <div className="flex items-center gap-1 mb-3">
          <Star className="h-3.5 w-3.5 fill-primary text-primary" />
          <span className="text-sm font-medium">{book.rating.toFixed(1)}</span>
          <span className="text-xs text-muted-foreground">({book.reviewCount})</span>
        </div>

        <div className="flex items-center justify-between mt-auto pt-4 border-t border-border/50">
          <div className="flex flex-col">
            <span className="font-bold text-lg leading-none">${book.price.toFixed(2)}</span>
            {book.originalPrice && (
              <span className="text-xs text-muted-foreground line-through decoration-destructive/50">
                ${book.originalPrice.toFixed(2)}
              </span>
            )}
          </div>
          
          <Button 
            size="sm" 
            onClick={handleAddToCart}
            disabled={addToCartMutation.isPending || book.stock === 0}
            className="rounded-full px-4"
          >
            <ShoppingCart className="h-4 w-4 mr-2" />
            {book.stock === 0 ? 'Out of Stock' : 'Add'}
          </Button>
        </div>
      </div>
    </div>
  );
}
