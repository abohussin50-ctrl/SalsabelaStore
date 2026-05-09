import { Link } from "wouter";
import { Book } from "@workspace/api-client-react";
import { Heart, ShoppingCart, Star, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useSession } from "@/hooks/use-session";
import {
  useAddToCart, useRemoveFromCart,
  useAddToWishlist, useRemoveFromWishlist,
  useGetCart, getGetCartQueryKey,
  useGetWishlist, getGetWishlistQueryKey,
} from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

interface BookCardProps {
  book: Book;
  className?: string;
}

export function BookCard({ book, className }: BookCardProps) {
  const { sessionId } = useSession();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  const { data: cart } = useGetCart(
    { sessionId },
    { query: { enabled: !!sessionId, queryKey: getGetCartQueryKey({ sessionId }) } }
  );

  const { data: wishlist } = useGetWishlist(
    { sessionId },
    { query: { enabled: !!sessionId, queryKey: getGetWishlistQueryKey({ sessionId }) } }
  );

  const cartItem = cart?.items.find(i => i.bookId === book.id);
  const isInCart = !!cartItem;
  const wishlistItem = wishlist?.find(item => item.bookId === book.id);
  const isWishlisted = !!wishlistItem;

  const addToCartMutation = useAddToCart({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetCartQueryKey({ sessionId }) });
        toast({ title: t("bookDetail.addedToCart"), description: `${book.title}` });
      },
    },
  });

  const removeFromCartMutation = useRemoveFromCart({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetCartQueryKey({ sessionId }) });
        toast({ title: t("cart.removed") });
      },
    },
  });

  const addToWishlistMutation = useAddToWishlist({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetWishlistQueryKey({ sessionId }) });
        toast({ title: t("bookDetail.savedToWishlist") });
      },
    },
  });

  const removeFromWishlistMutation = useRemoveFromWishlist({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetWishlistQueryKey({ sessionId }) });
        toast({ title: t("bookDetail.removedFromWishlist") });
      },
    },
  });

  const handleCartToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isInCart && cartItem) {
      removeFromCartMutation.mutate({ id: cartItem.id });
    } else {
      addToCartMutation.mutate({ data: { sessionId, bookId: book.id, quantity: 1 } });
    }
  };

  const handleWishlistToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isWishlisted && wishlistItem) {
      removeFromWishlistMutation.mutate({ id: wishlistItem.id });
    } else {
      addToWishlistMutation.mutate({ data: { sessionId, bookId: book.id } });
    }
  };

  const cartPending = addToCartMutation.isPending || removeFromCartMutation.isPending;
  const wishlistPending = addToWishlistMutation.isPending || removeFromWishlistMutation.isPending;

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
          onClick={handleWishlistToggle}
          disabled={wishlistPending}
          title={isWishlisted ? t("bookDetail.removeFromWishlist") : t("bookDetail.addToWishlist")}
        >
          <Heart className={cn("h-4 w-4", isWishlisted && "fill-current")} />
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
            variant={isInCart ? "outline" : "default"}
            onClick={handleCartToggle}
            disabled={cartPending}
            className={cn(
              "rounded-full px-4 transition-all",
              isInCart && "border-destructive text-destructive hover:bg-destructive hover:text-white"
            )}
          >
            {isInCart
              ? <><Trash2 className="h-4 w-4 mr-1" />{t("books.removeFromCart")}</>
              : <><ShoppingCart className="h-4 w-4 mr-1" />{t("books.addToCart")}</>
            }
          </Button>
        </div>
      </div>
    </div>
  );
}
