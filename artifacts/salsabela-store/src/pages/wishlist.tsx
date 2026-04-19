import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { BookCard } from "@/components/book-card";
import { useGetWishlist, getGetWishlistQueryKey, useRemoveFromWishlist, useAddToCart, getGetCartQueryKey } from "@workspace/api-client-react";
import { useSession } from "@/hooks/use-session";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import { Heart } from "lucide-react";

export default function Wishlist() {
  const { sessionId } = useSession();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: wishlist, isLoading } = useGetWishlist({ sessionId }, { query: { enabled: !!sessionId, queryKey: getGetWishlistQueryKey({ sessionId }) } });

  const removeWishlistMutation = useRemoveFromWishlist({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetWishlistQueryKey({ sessionId }) });
        toast({ title: "Removed from wishlist" });
      },
    },
  });

  const addToCartMutation = useAddToCart({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetCartQueryKey({ sessionId }) });
        toast({ title: "Added to cart" });
      },
    },
  });

  if (isLoading) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-8">
          <h1 className="text-3xl font-serif font-bold mb-8">My Wishlist</h1>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-72 rounded-xl" />)}
          </div>
        </div>
      </Layout>
    );
  }

  if (!wishlist || wishlist.length === 0) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-24 text-center max-w-md">
          <div className="bg-muted/30 rounded-2xl p-12">
            <Heart className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-2xl font-serif font-bold mb-2">Your wishlist is empty</h2>
            <p className="text-muted-foreground mb-6">Save your favorite books to your wishlist for later.</p>
            <Button asChild size="lg" className="rounded-full px-8">
              <Link href="/books">Discover Books</Link>
            </Button>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-serif font-bold">My Wishlist <span className="text-muted-foreground font-normal text-xl">({wishlist.length} books)</span></h1>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          {wishlist.map((item) => (
            <div key={item.id} className="relative group">
              <BookCard book={item.book} />
              <Button
                variant="destructive"
                size="sm"
                className="absolute top-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity rounded-full h-7 w-7 p-0"
                onClick={() => removeWishlistMutation.mutate({ id: item.id })}
                disabled={removeWishlistMutation.isPending}
                title="Remove from wishlist"
              >
                ×
              </Button>
            </div>
          ))}
        </div>
      </div>
    </Layout>
  );
}
