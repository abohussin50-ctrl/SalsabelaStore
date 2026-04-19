import { Layout } from "@/components/layout";
import { useState, useRef } from "react";
import { useTranslation } from "react-i18next";
import {
  useCreateBook,
  useDeleteBook,
  useListBooks,
  useListCategories,
  getListBooksQueryKey,
  getListFeaturedBooksQueryKey,
  getListBestsellersQueryKey,
  getListNewArrivalsQueryKey,
  getGetStoreStatsQueryKey,
  ApiError,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Trash2, Upload, Link as LinkIcon, BookPlus, Lock, LogOut } from "lucide-react";
import { useAdminAuth } from "@/hooks/use-admin-auth";

type ImageMode = "url" | "file";

function AdminLogin() {
  const { t } = useTranslation();
  const { login } = useAdminAuth();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await login(password);
    setSubmitting(false);
    if (!res.ok) {
      if (res.error === "invalid") setError(t("adminAuth.invalid"));
      else if (res.error === "network") setError(t("adminAuth.networkError"));
      else setError(t("adminAuth.serverError"));
    }
  };

  return (
    <Layout>
      <div className="container mx-auto px-4 py-16 max-w-md">
        <Card className="p-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="bg-primary text-primary-foreground p-2 rounded-md">
              <Lock className="h-5 w-5" />
            </div>
            <h1 className="text-2xl font-serif font-bold">{t("adminAuth.title")}</h1>
          </div>
          <p className="text-muted-foreground mb-6 text-sm">{t("adminAuth.subtitle")}</p>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="admin-password">{t("adminAuth.password")}</Label>
              <Input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t("adminAuth.passwordPh")}
                required
              />
            </div>
            {error && (
              <p className="text-sm text-destructive bg-destructive/10 px-3 py-2 rounded-md">{error}</p>
            )}
            <Button type="submit" className="w-full" disabled={submitting || !password}>
              {submitting ? t("adminAuth.loggingIn") : t("adminAuth.login")}
            </Button>
          </form>
        </Card>
      </div>
    </Layout>
  );
}

function AdminPanel() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { logout } = useAdminAuth();

  const { data: categories } = useListCategories();
  const { data: booksData, refetch } = useListBooks({ limit: 100 });
  const createBook = useCreateBook();
  const deleteBook = useDeleteBook();

  const [imageMode, setImageMode] = useState<ImageMode>("url");
  const [coverImage, setCoverImage] = useState("");
  const [form, setForm] = useState({
    title: "",
    author: "",
    description: "",
    price: "",
    originalPrice: "",
    categoryId: "",
    isbn: "",
    publisher: "",
    publishedYear: "",
    pages: "",
    language: "",
    stock: "10",
    isFeatured: false,
    isBestseller: false,
    isNewArrival: true,
  });

  const update = (k: keyof typeof form, v: any) =>
    setForm((p) => ({ ...p, [k]: v }));

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast({
        title: t("admin.fileTooLarge"),
        description: t("admin.fileTooLargeDesc"),
        variant: "destructive",
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setCoverImage(reader.result as string);
    reader.readAsDataURL(file);
  };

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: getListBooksQueryKey() });
    queryClient.invalidateQueries({ queryKey: getListFeaturedBooksQueryKey() });
    queryClient.invalidateQueries({ queryKey: getListBestsellersQueryKey() });
    queryClient.invalidateQueries({ queryKey: getListNewArrivalsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetStoreStatsQueryKey() });
  };

  const handleAuthError = (err: unknown) => {
    if (err instanceof ApiError && err.status === 401) {
      toast({ title: t("admin.sessionExpired"), variant: "destructive" });
      logout();
      return true;
    }
    return false;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title || !form.author || !form.description || !form.price || !form.categoryId || !coverImage) {
      toast({
        title: t("admin.error"),
        description: t("admin.fillAll"),
        variant: "destructive",
      });
      return;
    }
    try {
      await createBook.mutateAsync({
        data: {
          title: form.title,
          author: form.author,
          description: form.description,
          price: parseFloat(form.price),
          originalPrice: form.originalPrice ? parseFloat(form.originalPrice) : undefined,
          coverImage,
          categoryId: parseInt(form.categoryId),
          isbn: form.isbn || undefined,
          publisher: form.publisher || undefined,
          publishedYear: form.publishedYear ? parseInt(form.publishedYear) : undefined,
          pages: form.pages ? parseInt(form.pages) : undefined,
          language: form.language || undefined,
          stock: parseInt(form.stock) || 0,
          isFeatured: form.isFeatured,
          isBestseller: form.isBestseller,
          isNewArrival: form.isNewArrival,
        } as any,
      });
      toast({ title: t("admin.success") });
      setForm({
        title: "", author: "", description: "", price: "", originalPrice: "",
        categoryId: "", isbn: "", publisher: "", publishedYear: "", pages: "",
        language: "", stock: "10", isFeatured: false, isBestseller: false, isNewArrival: true,
      });
      setCoverImage("");
      if (fileInputRef.current) fileInputRef.current.value = "";
      invalidateAll();
      refetch();
    } catch (err) {
      if (handleAuthError(err)) return;
      toast({ title: t("admin.error"), variant: "destructive" });
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm(t("admin.confirmDelete"))) return;
    try {
      await deleteBook.mutateAsync({ id });
      toast({ title: t("admin.deleteSuccess") });
      invalidateAll();
      refetch();
    } catch (err) {
      if (handleAuthError(err)) return;
      toast({ title: t("admin.error"), variant: "destructive" });
    }
  };

  return (
    <Layout>
      <div className="container mx-auto px-4 py-12 max-w-5xl">
        <div className="mb-8 flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="bg-primary text-primary-foreground p-2 rounded-md">
                <BookPlus className="h-5 w-5" />
              </div>
              <h1 className="text-3xl md:text-4xl font-serif font-bold">{t("admin.title")}</h1>
            </div>
            <p className="text-muted-foreground">{t("admin.subtitle")}</p>
          </div>
          <Button variant="outline" size="sm" onClick={logout}>
            <LogOut className="h-4 w-4 me-2" />
            {t("admin.logout")}
          </Button>
        </div>

        <Card className="p-6 md:p-8 mb-12">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="title">{t("admin.bookTitle")} *</Label>
                <Input id="title" value={form.title} onChange={(e) => update("title", e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="author">{t("admin.author")} *</Label>
                <Input id="author" value={form.author} onChange={(e) => update("author", e.target.value)} required />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">{t("admin.description")} *</Label>
              <Textarea id="description" rows={4} value={form.description} onChange={(e) => update("description", e.target.value)} required />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="price">{t("admin.price")} *</Label>
                <Input id="price" type="number" step="0.01" min="0" value={form.price} onChange={(e) => update("price", e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="originalPrice">{t("admin.originalPrice")}</Label>
                <Input id="originalPrice" type="number" step="0.01" min="0" value={form.originalPrice} onChange={(e) => update("originalPrice", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="stock">{t("admin.stock")}</Label>
                <Input id="stock" type="number" min="0" value={form.stock} onChange={(e) => update("stock", e.target.value)} />
              </div>
            </div>

            <div className="space-y-2">
              <Label>{t("admin.category")} *</Label>
              <Select value={form.categoryId} onValueChange={(v) => update("categoryId", v)}>
                <SelectTrigger><SelectValue placeholder={t("admin.selectCategory")} /></SelectTrigger>
                <SelectContent>
                  {categories?.map((c: any) => (
                    <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-3">
              <Label>{t("admin.coverImage")} *</Label>
              <div className="flex gap-2">
                <Button type="button" variant={imageMode === "url" ? "default" : "outline"} size="sm" onClick={() => setImageMode("url")}>
                  <LinkIcon className="h-4 w-4 me-2" />
                  {t("admin.useUrl")}
                </Button>
                <Button type="button" variant={imageMode === "file" ? "default" : "outline"} size="sm" onClick={() => setImageMode("file")}>
                  <Upload className="h-4 w-4 me-2" />
                  {t("admin.uploadFile")}
                </Button>
              </div>
              {imageMode === "url" ? (
                <Input
                  type="url"
                  placeholder="https://..."
                  value={coverImage.startsWith("data:") ? "" : coverImage}
                  onChange={(e) => setCoverImage(e.target.value)}
                />
              ) : (
                <Input ref={fileInputRef} type="file" accept="image/*" onChange={handleFile} />
              )}
              {coverImage && (
                <div className="mt-3">
                  <img src={coverImage} alt="" className="h-40 w-auto rounded-md border object-cover" />
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="isbn">{t("admin.isbn")}</Label>
                <Input id="isbn" value={form.isbn} onChange={(e) => update("isbn", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="publisher">{t("admin.publisher")}</Label>
                <Input id="publisher" value={form.publisher} onChange={(e) => update("publisher", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="publishedYear">{t("admin.publishedYear")}</Label>
                <Input id="publishedYear" type="number" value={form.publishedYear} onChange={(e) => update("publishedYear", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pages">{t("admin.pages")}</Label>
                <Input id="pages" type="number" value={form.pages} onChange={(e) => update("pages", e.target.value)} />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="language">{t("admin.language")}</Label>
                <Input id="language" value={form.language} onChange={(e) => update("language", e.target.value)} placeholder={t("admin.languagePh")} />
              </div>
            </div>

            <div className="flex flex-wrap gap-6 pt-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox checked={form.isFeatured} onCheckedChange={(v) => update("isFeatured", !!v)} />
                <span className="text-sm">{t("admin.featured")}</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox checked={form.isBestseller} onCheckedChange={(v) => update("isBestseller", !!v)} />
                <span className="text-sm">{t("admin.bestseller")}</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox checked={form.isNewArrival} onCheckedChange={(v) => update("isNewArrival", !!v)} />
                <span className="text-sm">{t("admin.newArrival")}</span>
              </label>
            </div>

            <Button type="submit" size="lg" className="w-full md:w-auto" disabled={createBook.isPending}>
              {createBook.isPending ? t("admin.submitting") : t("admin.submit")}
            </Button>
          </form>
        </Card>

        <div>
          <h2 className="text-2xl font-serif font-bold mb-4">{t("admin.existingBooks")}</h2>
          {!booksData?.books.length ? (
            <Card className="p-8 text-center text-muted-foreground">{t("admin.noBooks")}</Card>
          ) : (
            <div className="space-y-3">
              {booksData.books.map((book: any) => (
                <Card key={book.id} className="p-4 flex items-center gap-4">
                  <img src={book.coverImage} alt="" className="h-16 w-12 object-cover rounded" />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate">{book.title}</p>
                    <p className="text-sm text-muted-foreground truncate">{book.author}</p>
                  </div>
                  <p className="font-mono text-sm">${book.price.toFixed(2)}</p>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDelete(book.id)}
                    disabled={deleteBook.isPending}
                    aria-label={t("admin.deleteBook")}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}

export default function Admin() {
  const { isAuthenticated } = useAdminAuth();
  return isAuthenticated ? <AdminPanel /> : <AdminLogin />;
}
