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
import { Trash2, Upload, Link as LinkIcon, BookPlus, Lock, LogOut, FileText, AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { useAdminAuth } from "@/hooks/use-admin-auth";

type ImageMode = "url" | "file";
type FileMode = "upload" | "link";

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
  const coverFileRef = useRef<HTMLInputElement>(null);
  const pdfFileRef = useRef<HTMLInputElement>(null);
  const { logout } = useAdminAuth();

  const { data: categories } = useListCategories();
  const { data: booksData, refetch } = useListBooks({ limit: 100 });
  const createBook = useCreateBook();
  const deleteBook = useDeleteBook();

  const [imageMode, setImageMode] = useState<ImageMode>("url");
  const [fileMode, setFileMode] = useState<FileMode>("upload");
  const [coverImage, setCoverImage] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [pdfUploadState, setPdfUploadState] = useState<"idle" | "uploading" | "done" | "error">("idle");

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
    fileUrl: "",
    previewPages: "",
    isFeatured: false,
    isBestseller: false,
    isNewArrival: true,
  });

  const update = (k: keyof typeof form, v: any) =>
    setForm((p) => ({ ...p, [k]: v }));

  const handleCoverFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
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

  const handlePdfFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const MAX_PDF_MB = 100;
    if (file.size > MAX_PDF_MB * 1024 * 1024) {
      toast({ title: t("admin.pdfUploadError"), variant: "destructive" });
      return;
    }

    setPdfUploadState("uploading");
    update("fileUrl", "");

    try {
      const urlRes = await fetch("/api/storage/uploads/request-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: file.name,
          size: file.size,
          contentType: file.type || "application/pdf",
        }),
      });
      if (!urlRes.ok) throw new Error("Failed to get upload URL");
      const { uploadURL, objectPath } = await urlRes.json();

      const putRes = await fetch(uploadURL, {
        method: "PUT",
        headers: { "Content-Type": file.type || "application/pdf" },
        body: file,
      });
      if (!putRes.ok) throw new Error("Upload to storage failed");

      update("fileUrl", objectPath);
      setPdfUploadState("done");
      toast({ title: t("admin.pdfUploadSuccess") });
    } catch {
      setPdfUploadState("error");
      toast({ title: t("admin.pdfUploadError"), variant: "destructive" });
      if (pdfFileRef.current) pdfFileRef.current.value = "";
    }
  };

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: getListBooksQueryKey() });
    queryClient.invalidateQueries({ queryKey: getListFeaturedBooksQueryKey() });
    queryClient.invalidateQueries({ queryKey: getListBestsellersQueryKey() });
    queryClient.invalidateQueries({ queryKey: getListNewArrivalsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetStoreStatsQueryKey() });
  };

  const resetForm = () => {
    setForm({
      title: "", author: "", description: "", price: "", originalPrice: "",
      categoryId: "", isbn: "", publisher: "", publishedYear: "", pages: "",
      language: "", fileUrl: "", previewPages: "", isFeatured: false, isBestseller: false, isNewArrival: true,
    });
    setCoverImage("");
    setPdfUploadState("idle");
    if (coverFileRef.current) coverFileRef.current.value = "";
    if (pdfFileRef.current) pdfFileRef.current.value = "";
    setSubmitError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!form.title.trim()) { setSubmitError(t("admin.errorTitle")); return; }
    if (!form.author.trim()) { setSubmitError(t("admin.errorAuthor")); return; }
    if (!form.description.trim()) { setSubmitError(t("admin.errorDesc")); return; }
    if (!form.price || isNaN(parseFloat(form.price))) { setSubmitError(t("admin.errorPrice")); return; }
    if (!form.categoryId) { setSubmitError(t("admin.errorCategory")); return; }
    if (!coverImage) { setSubmitError(t("admin.errorCover")); return; }

    try {
      await createBook.mutateAsync({
        data: {
          title: form.title.trim(),
          author: form.author.trim(),
          description: form.description.trim(),
          price: parseFloat(form.price),
          originalPrice: form.originalPrice ? parseFloat(form.originalPrice) : undefined,
          coverImage,
          categoryId: parseInt(form.categoryId),
          isbn: form.isbn.trim() || undefined,
          publisher: form.publisher.trim() || undefined,
          publishedYear: form.publishedYear ? parseInt(form.publishedYear) : undefined,
          pages: form.pages ? parseInt(form.pages) : undefined,
          language: form.language.trim() || undefined,
          fileUrl: form.fileUrl.trim() || undefined,
          previewPages: form.previewPages ? parseInt(form.previewPages) : undefined,
          stock: 9999,
          isFeatured: form.isFeatured,
          isBestseller: form.isBestseller,
          isNewArrival: form.isNewArrival,
        } as any,
      });
      toast({ title: t("admin.success"), description: t("admin.successDesc") });
      resetForm();
      invalidateAll();
      refetch();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        toast({ title: t("admin.sessionExpired"), variant: "destructive" });
        logout();
        return;
      }
      const serverMsg = (err as any)?.data?.message || (err as any)?.data?.error;
      setSubmitError(serverMsg ? String(serverMsg) : t("admin.errorGeneric"));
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
      if (err instanceof ApiError && err.status === 401) {
        toast({ title: t("admin.sessionExpired"), variant: "destructive" });
        logout();
        return;
      }
      toast({ title: t("admin.error"), variant: "destructive" });
    }
  };

  return (
    <Layout>
      <div className="container mx-auto px-4 py-12 max-w-5xl">
        {/* Header */}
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

        {/* Add Book Form */}
        <Card className="p-6 md:p-8 mb-12">
          <h2 className="text-xl font-serif font-bold mb-6">{t("admin.addNewBook")}</h2>
          <form onSubmit={handleSubmit} className="space-y-6">

            {/* Basic Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="title">{t("admin.bookTitle")} <span className="text-destructive">*</span></Label>
                <Input id="title" value={form.title} onChange={(e) => update("title", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="author">{t("admin.author")} <span className="text-destructive">*</span></Label>
                <Input id="author" value={form.author} onChange={(e) => update("author", e.target.value)} />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">{t("admin.description")} <span className="text-destructive">*</span></Label>
              <Textarea id="description" rows={4} value={form.description} onChange={(e) => update("description", e.target.value)} />
            </div>

            {/* Pricing */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="price">{t("admin.price")} <span className="text-destructive">*</span></Label>
                <Input id="price" type="number" step="0.01" min="0" value={form.price} onChange={(e) => update("price", e.target.value)} placeholder="9.99" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="originalPrice">{t("admin.originalPrice")}</Label>
                <Input id="originalPrice" type="number" step="0.01" min="0" value={form.originalPrice} onChange={(e) => update("originalPrice", e.target.value)} placeholder="14.99" />
              </div>
            </div>

            {/* Category */}
            <div className="space-y-2">
              <Label>{t("admin.category")} <span className="text-destructive">*</span></Label>
              <Select value={form.categoryId} onValueChange={(v) => update("categoryId", v)}>
                <SelectTrigger><SelectValue placeholder={t("admin.selectCategory")} /></SelectTrigger>
                <SelectContent>
                  {categories?.map((c: any) => (
                    <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Cover Image */}
            <div className="space-y-3">
              <Label>{t("admin.coverImage")} <span className="text-destructive">*</span></Label>
              <div className="flex gap-2">
                <Button type="button" variant={imageMode === "url" ? "default" : "outline"} size="sm" onClick={() => setImageMode("url")}>
                  <LinkIcon className="h-4 w-4 me-2" />{t("admin.useUrl")}
                </Button>
                <Button type="button" variant={imageMode === "file" ? "default" : "outline"} size="sm" onClick={() => setImageMode("file")}>
                  <Upload className="h-4 w-4 me-2" />{t("admin.uploadFile")}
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
                <Input ref={coverFileRef} type="file" accept="image/*" onChange={handleCoverFile} />
              )}
              {coverImage && (
                <img src={coverImage} alt="" className="h-40 w-auto rounded-md border object-cover" />
              )}
            </div>

            {/* Book File (PDF) */}
            <div className="space-y-3 p-4 bg-primary/5 border border-primary/20 rounded-lg">
              <Label className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" />
                {t("admin.pdfOrLink")}
              </Label>
              <p className="text-xs text-muted-foreground">{t("admin.pdfUploadHint")}</p>

              {/* Toggle: Upload vs Link */}
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant={fileMode === "upload" ? "default" : "outline"}
                  size="sm"
                  onClick={() => { setFileMode("upload"); update("fileUrl", ""); setPdfUploadState("idle"); if (pdfFileRef.current) pdfFileRef.current.value = ""; }}
                >
                  <Upload className="h-4 w-4 me-2" />
                  {t("admin.uploadFromComputer")}
                </Button>
                <Button
                  type="button"
                  variant={fileMode === "link" ? "default" : "outline"}
                  size="sm"
                  onClick={() => { setFileMode("link"); update("fileUrl", ""); setPdfUploadState("idle"); if (pdfFileRef.current) pdfFileRef.current.value = ""; }}
                >
                  <LinkIcon className="h-4 w-4 me-2" />
                  {t("admin.orPasteLink")}
                </Button>
              </div>

              {fileMode === "upload" ? (
                <div className="space-y-2">
                  <Input
                    ref={pdfFileRef}
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={handlePdfFile}
                    disabled={pdfUploadState === "uploading"}
                  />
                  {pdfUploadState === "uploading" && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {t("admin.pdfUploading")}
                    </div>
                  )}
                  {pdfUploadState === "done" && (
                    <div className="flex items-center gap-2 text-sm text-primary">
                      <CheckCircle2 className="h-4 w-4" />
                      {t("admin.pdfUploaded")}
                    </div>
                  )}
                  {pdfUploadState === "error" && (
                    <div className="flex items-center gap-2 text-sm text-destructive">
                      <AlertCircle className="h-4 w-4" />
                      {t("admin.pdfUploadError")}
                    </div>
                  )}
                </div>
              ) : (
                <Input
                  type="url"
                  placeholder="https://drive.google.com/... أو https://dropbox.com/..."
                  value={form.fileUrl}
                  onChange={(e) => update("fileUrl", e.target.value)}
                  dir="ltr"
                />
              )}
            </div>

            {/* Extra Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="isbn">{t("admin.isbn")}</Label>
                <Input id="isbn" value={form.isbn} onChange={(e) => update("isbn", e.target.value)} dir="ltr" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="publisher">{t("admin.publisher")}</Label>
                <Input id="publisher" value={form.publisher} onChange={(e) => update("publisher", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="publishedYear">{t("admin.publishedYear")}</Label>
                <Input id="publishedYear" type="number" min="1000" max="2099" value={form.publishedYear} onChange={(e) => update("publishedYear", e.target.value)} placeholder="2024" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pages">{t("admin.pages")}</Label>
                <Input id="pages" type="number" min="1" value={form.pages} onChange={(e) => update("pages", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="language">{t("admin.language")}</Label>
                <Input id="language" value={form.language} onChange={(e) => update("language", e.target.value)} placeholder={t("admin.languagePh")} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="previewPages">{t("admin.previewPages")}</Label>
                <Input id="previewPages" type="number" min="0" max="100" value={form.previewPages} onChange={(e) => update("previewPages", e.target.value)} placeholder="0" />
                <p className="text-xs text-muted-foreground">{t("admin.previewPagesHint")}</p>
              </div>
            </div>

            {/* Tags */}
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

            {/* Error Banner */}
            {submitError && (
              <div className="flex items-start gap-3 p-4 bg-destructive/10 border border-destructive/30 rounded-lg">
                <AlertCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
                <p className="text-sm text-destructive">{submitError}</p>
              </div>
            )}

            <div className="flex gap-3">
              <Button type="submit" size="lg" className="flex-1 md:flex-none md:px-12" disabled={createBook.isPending || pdfUploadState === "uploading"}>
                {createBook.isPending ? t("admin.submitting") : t("admin.submit")}
              </Button>
              <Button type="button" variant="outline" size="lg" onClick={resetForm} disabled={createBook.isPending}>
                {t("admin.reset")}
              </Button>
            </div>
          </form>
        </Card>

        {/* Existing Books */}
        <div>
          <h2 className="text-2xl font-serif font-bold mb-4">{t("admin.existingBooks")}</h2>
          {!booksData?.books.length ? (
            <Card className="p-8 text-center text-muted-foreground">{t("admin.noBooks")}</Card>
          ) : (
            <div className="space-y-3">
              {booksData.books.map((book: any) => (
                <Card key={book.id} className="p-4 flex items-center gap-4">
                  <img src={book.coverImage} alt="" className="h-16 w-12 object-cover rounded shadow" />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate">{book.title}</p>
                    <p className="text-sm text-muted-foreground truncate">{book.author}</p>
                    {book.hasDownloadFile && (
                      <p className="text-xs text-primary flex items-center gap-1 mt-0.5">
                        <FileText className="h-3 w-3" />
                        {t("admin.hasFile")}
                      </p>
                    )}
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
