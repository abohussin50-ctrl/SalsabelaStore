import { Layout } from "@/components/layout";
import { BookCard } from "@/components/book-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  useGetBook, getGetBookQueryKey,
  useGetRelatedBooks, getGetRelatedBooksQueryKey,
  useListReviews, getListReviewsQueryKey,
  useAddToCart, useRemoveFromCart,
  useAddToWishlist, useRemoveFromWishlist,
  useCreateReview,
  useGetCart, getGetCartQueryKey,
  useGetWishlist, getGetWishlistQueryKey,
} from "@workspace/api-client-react";
import { useParams, useLocation } from "wouter";
import { Star, ShoppingCart, Heart, BookOpen, ArrowLeft, Send, Eye, Trash2, Tablet } from "lucide-react";
import { useSession } from "@/hooks/use-session";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useTranslation } from "react-i18next";

function StarRating({ value, onChange, size = "md" }: { value: number; onChange?: (v: number) => void; size?: string }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={cn(
            size === "sm" ? "h-4 w-4" : "h-5 w-5",
            star <= value ? "fill-amber-400 text-amber-400" : "text-muted-foreground",
            onChange && "cursor-pointer hover:fill-amber-400 hover:text-amber-400 transition-colors"
          )}
          onClick={() => onChange?.(star)}
        />
      ))}
    </div>
  );
}

export default function BookDetail() {
  const params = useParams<{ id: string }>();
  const id = parseInt(params.id || "0");
  const [, setLocation] = useLocation();
  const { sessionId } = useSession();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [reviewerName, setReviewerName] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);
  const { t, i18n } = useTranslation();

  const { data: book, isLoading } = useGetBook(id, { query: { enabled: !!id, queryKey: getGetBookQueryKey(id) } });
  const { data: related } = useGetRelatedBooks(id, { query: { enabled: !!id, queryKey: getGetRelatedBooksQueryKey(id) } });
  const { data: reviews } = useListReviews({ bookId: id }, { query: { enabled: !!id, queryKey: getListReviewsQueryKey({ bookId: id }) } });
  const { data: cart } = useGetCart({ sessionId }, { query: { enabled: !!sessionId, queryKey: getGetCartQueryKey({ sessionId }) } });
  const { data: wishlist } = useGetWishlist({ sessionId }, { query: { enabled: !!sessionId, queryKey: getGetWishlistQueryKey({ sessionId }) } });

  const cartItem = cart?.items.find(i => i.bookId === id);
  const isInCart = !!cartItem;
  const wishlistItem = wishlist?.find(item => item.bookId === id);
  const isWishlisted = !!wishlistItem;

  const addToCartMutation = useAddToCart({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetCartQueryKey({ sessionId }) });
        toast({ title: t("bookDetail.addedToCart"), description: t("bookDetail.addedToCartDesc", { title: book?.title || "" }) });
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

  const createReviewMutation = useCreateReview({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListReviewsQueryKey({ bookId: id }) });
        queryClient.invalidateQueries({ queryKey: getGetBookQueryKey(id) });
        toast({ title: t("bookDetail.reviewSubmitted"), description: t("bookDetail.reviewSubmittedDesc") });
        setReviewerName("");
        setReviewRating(5);
        setReviewComment("");
      },
    },
  });

  const handleCartToggle = () => {
    if (isInCart && cartItem) {
      removeFromCartMutation.mutate({ id: cartItem.id });
    } else {
      addToCartMutation.mutate({ data: { sessionId, bookId: id, quantity: 1 } });
    }
  };

  const handleWishlistToggle = () => {
    if (isWishlisted && wishlistItem) {
      removeFromWishlistMutation.mutate({ id: wishlistItem.id });
    } else {
      addToWishlistMutation.mutate({ data: { sessionId, bookId: id } });
    }
  };

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewerName.trim()) return;
    createReviewMutation.mutate({ data: { bookId: id, reviewerName: reviewerName.trim(), rating: reviewRating, comment: reviewComment.trim() || undefined } });
  };

  const locale = i18n.language?.startsWith("ar") ? "ar" : "en-US";
  const cartPending = addToCartMutation.isPending || removeFromCartMutation.isPending;
  const wishlistPending = addToWishlistMutation.isPending || removeFromWishlistMutation.isPending;

  if (isLoading) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
            <Skeleton className="aspect-[3/4] rounded-xl" />
            <div className="space-y-4">
              <Skeleton className="h-10 w-3/4" />
              <Skeleton className="h-6 w-1/2" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-12 w-32" />
              <Skeleton className="h-12 w-full" />
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  if (!book) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-24 text-center">
          <BookOpen className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-2xl font-serif font-bold mb-2">{t("bookDetail.notFound")}</h2>
          <p className="text-muted-foreground mb-6">{t("bookDetail.notFoundDesc")}</p>
          <Button onClick={() => setLocation("/books")}>{t("bookDetail.browseAll")}</Button>
        </div>
      </Layout>
    );
  }

  const discount = book.originalPrice ? Math.round((1 - book.price / book.originalPrice) * 100) : 0;
  const hasPreview = !!(book.previewPages && book.previewPages > 0 && book.hasDownloadFile);

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8">
        <Button variant="ghost" size="sm" onClick={() => setLocation("/books")} className="mb-6 text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4 me-2" />
          {t("bookDetail.backToBooks")}
        </Button>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mb-16">
          {/* Cover */}
          <div className="flex flex-col items-center gap-4">
            <div className="relative w-full max-w-sm aspect-[3/4] rounded-xl overflow-hidden shadow-2xl">
              <img src={book.coverImage} alt={book.title} className="w-full h-full object-cover" />
              {discount > 0 && (
                <div className="absolute top-4 start-4">
                  <Badge className="bg-destructive text-white text-sm font-bold px-3">-{discount}%</Badge>
                </div>
              )}
            </div>
            {hasPreview && (
              <Button
                variant="outline"
                size="lg"
                className="w-full max-w-sm rounded-full gap-2 border-primary/40 text-primary hover:bg-primary/5"
                onClick={() => setPreviewOpen(true)}
              >
                <Eye className="h-5 w-5" />
                {t("bookDetail.preview")}
                <span className="text-xs text-muted-foreground">({t("bookDetail.previewPagesCount", { count: book.previewPages })})</span>
              </Button>
            )}
          </div>

          {/* Info */}
          <div className="flex flex-col">
            {/* Digital badge + category */}
            <div className="flex flex-wrap items-center gap-2 mb-3">
              {book.categoryName && (
                <Badge variant="outline" className="text-primary border-primary/30 font-semibold">
                  {book.categoryName}
                </Badge>
              )}
              <Badge variant="secondary" className="bg-teal-50 text-teal-700 border border-teal-200 gap-1">
                <Tablet className="h-3 w-3" />
                {t("bookDetail.digitalBook")}
              </Badge>
            </div>

            <h1 className="text-3xl md:text-4xl font-serif font-bold text-foreground leading-tight mb-2">
              {book.title}
            </h1>
            <p className="text-lg text-muted-foreground mb-4">
              {t("bookDetail.by")} <span className="font-semibold text-foreground">{book.author}</span>
            </p>

            <div className="flex items-center gap-3 mb-5">
              <StarRating value={Math.round(book.rating)} size="sm" />
              <span className="font-semibold">{book.rating.toFixed(1)}</span>
              <span className="text-muted-foreground text-sm">{t("bookDetail.reviewsCount", { count: book.reviewCount })}</span>
            </div>

            <div className="flex items-baseline gap-3 mb-6">
              <span className="text-3xl font-bold text-foreground">${book.price.toFixed(2)}</span>
              {book.originalPrice && (
                <span className="text-lg text-muted-foreground line-through">${book.originalPrice.toFixed(2)}</span>
              )}
            </div>

            <p className="text-muted-foreground leading-relaxed mb-6">{book.description}</p>

            {/* Metadata — no stock row */}
            <div className="grid grid-cols-2 gap-3 text-sm mb-6 p-4 bg-muted/40 rounded-lg">
              {book.publisher && <div><span className="font-semibold text-foreground">{t("bookDetail.publisher")}:</span> <span className="text-muted-foreground">{book.publisher}</span></div>}
              {book.publishedYear && <div><span className="font-semibold text-foreground">{t("bookDetail.year")}:</span> <span className="text-muted-foreground">{book.publishedYear}</span></div>}
              {book.pages && <div><span className="font-semibold text-foreground">{t("bookDetail.pages")}:</span> <span className="text-muted-foreground">{book.pages}</span></div>}
              {book.language && <div><span className="font-semibold text-foreground">{t("bookDetail.language")}:</span> <span className="text-muted-foreground">{book.language}</span></div>}
              {book.isbn && <div><span className="font-semibold text-foreground">{t("bookDetail.isbn")}:</span> <span className="text-muted-foreground" dir="ltr">{book.isbn}</span></div>}
              {book.hasDownloadFile && (
                <div className="col-span-2">
                  <span className="font-semibold text-foreground">{t("bookDetail.format")}:</span>{" "}
                  <span className="text-primary font-medium">PDF</span>
                  {" · "}
                  <span className="text-muted-foreground text-xs">{t("bookDetail.downloadAfterPurchase")}</span>
                </div>
              )}
            </div>

            {/* Action buttons */}
            <div className="flex gap-3">
              <Button
                size="lg"
                variant={isInCart ? "outline" : "default"}
                className={cn(
                  "flex-1 rounded-full text-base font-semibold transition-all",
                  isInCart && "border-destructive text-destructive hover:bg-destructive hover:text-white"
                )}
                onClick={handleCartToggle}
                disabled={cartPending}
              >
                {isInCart
                  ? <><Trash2 className="h-5 w-5 me-2" />{t("bookDetail.removeFromCart")}</>
                  : <><ShoppingCart className="h-5 w-5 me-2" />{t("bookDetail.addToCart")}</>
                }
              </Button>
              <Button
                size="lg"
                variant="outline"
                className={cn("rounded-full px-4 transition-all", isWishlisted && "border-destructive text-destructive hover:bg-destructive/10")}
                onClick={handleWishlistToggle}
                disabled={wishlistPending}
                title={isWishlisted ? t("bookDetail.removeFromWishlist") : t("bookDetail.addToWishlist")}
              >
                <Heart className={cn("h-5 w-5", isWishlisted && "fill-current")} />
              </Button>
            </div>

            <div className="flex flex-wrap gap-2 mt-4">
              {book.isBestseller && <Badge variant="secondary" className="bg-amber-100 text-amber-800">{t("bookDetail.bestsellerTag")}</Badge>}
              {book.isNewArrival && <Badge variant="secondary" className="bg-primary/10 text-primary">{t("bookDetail.newArrivalTag")}</Badge>}
              {book.isFeatured && <Badge variant="secondary" className="bg-purple-100 text-purple-800">{t("bookDetail.featuredTag")}</Badge>}
            </div>
          </div>
        </div>

        {/* Preview Dialog */}
        <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
          <DialogContent className="max-w-4xl w-full h-[90vh] flex flex-col p-0 gap-0">
            <DialogHeader className="px-6 py-4 border-b shrink-0">
              <DialogTitle className="font-serif text-lg">
                {t("bookDetail.previewTitle", { title: book.title })}
              </DialogTitle>
              <p className="text-sm text-muted-foreground">
                {t("bookDetail.previewBanner", { count: book.previewPages })}
              </p>
            </DialogHeader>
            <div className="flex-1 overflow-hidden">
              <iframe
                src={`/api/books/${id}/preview`}
                className="w-full h-full border-0"
                title={book.title}
              />
            </div>
          </DialogContent>
        </Dialog>

        <Separator className="my-12" />

        {/* Reviews */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 mb-16">
          <div className="lg:col-span-2">
            <h2 className="text-2xl font-serif font-bold mb-6">{t("bookDetail.readerReviews")}</h2>
            {reviews && reviews.length > 0 ? (
              <div className="space-y-4">
                {reviews.map((review) => (
                  <div key={review.id} className="p-5 bg-card border rounded-xl shadow-sm">
                    <div className="flex items-start justify-between mb-2 gap-3">
                      <div>
                        <p className="font-semibold text-foreground">{review.reviewerName}</p>
                        <p className="text-xs text-muted-foreground">{new Date(review.createdAt).toLocaleDateString(locale)}</p>
                      </div>
                      <StarRating value={review.rating} size="sm" />
                    </div>
                    {review.comment && <p className="text-muted-foreground text-sm leading-relaxed mt-2">{review.comment}</p>}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 bg-muted/30 rounded-xl">
                <Star className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground">{t("bookDetail.noReviewsYet")}</p>
              </div>
            )}
          </div>

          <div>
            <h2 className="text-2xl font-serif font-bold mb-6">{t("bookDetail.writeReview")}</h2>
            <form onSubmit={handleSubmitReview} className="space-y-4 p-5 bg-card border rounded-xl shadow-sm">
              <div>
                <Label htmlFor="reviewer-name">{t("bookDetail.yourName")}</Label>
                <Input id="reviewer-name" value={reviewerName} onChange={(e) => setReviewerName(e.target.value)} placeholder={t("bookDetail.yourNamePlaceholder")} className="mt-1.5" required />
              </div>
              <div>
                <Label>{t("bookDetail.rating")}</Label>
                <div className="mt-1.5">
                  <StarRating value={reviewRating} onChange={setReviewRating} />
                </div>
              </div>
              <div>
                <Label htmlFor="review-comment">{t("bookDetail.commentLabel")}</Label>
                <Textarea id="review-comment" value={reviewComment} onChange={(e) => setReviewComment(e.target.value)} placeholder={t("bookDetail.commentPlaceholder")} className="mt-1.5 resize-none" rows={4} />
              </div>
              <Button type="submit" className="w-full" disabled={createReviewMutation.isPending || !reviewerName.trim()}>
                <Send className="h-4 w-4 me-2" />
                {t("bookDetail.submitReview")}
              </Button>
            </form>
          </div>
        </div>

        {related && related.length > 0 && (
          <>
            <Separator className="my-8" />
            <div className="mb-12">
              <h2 className="text-2xl font-serif font-bold mb-6">{t("bookDetail.youMightAlsoLike")}</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                {related.map(b => (
                  <BookCard key={b.id} book={b} />
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
