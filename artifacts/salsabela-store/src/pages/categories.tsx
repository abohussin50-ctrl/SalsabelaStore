import { Layout } from "@/components/layout";
import { Skeleton } from "@/components/ui/skeleton";
import { useListCategories, getListCategoriesQueryKey } from "@workspace/api-client-react";
import { Link } from "wouter";
import { BookOpen, BookMarked, FlaskConical, Landmark, Heart, Star, Search, Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";

const iconMap: Record<string, React.ElementType> = {
  BookOpen, BookMarked, FlaskConical, Landmark, Heart, Star, Search, Sparkles,
};

const categoryColors = [
  "from-emerald-500/20 to-teal-500/20 border-emerald-200/60",
  "from-blue-500/20 to-sky-500/20 border-blue-200/60",
  "from-purple-500/20 to-violet-500/20 border-purple-200/60",
  "from-amber-500/20 to-orange-500/20 border-amber-200/60",
  "from-rose-500/20 to-pink-500/20 border-rose-200/60",
  "from-indigo-500/20 to-blue-500/20 border-indigo-200/60",
  "from-cyan-500/20 to-teal-500/20 border-cyan-200/60",
  "from-lime-500/20 to-green-500/20 border-lime-200/60",
];

const iconColors = [
  "text-emerald-600", "text-blue-600", "text-purple-600", "text-amber-600",
  "text-rose-600", "text-indigo-600", "text-cyan-600", "text-lime-600",
];

export default function Categories() {
  const { data: categories, isLoading } = useListCategories({ query: { queryKey: getListCategoriesQueryKey() } });
  const { t } = useTranslation();

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-serif font-bold text-foreground mb-3">{t("categories.title")}</h1>
          <p className="text-muted-foreground text-lg max-w-lg mx-auto">{t("categories.subtitle")}</p>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map(i => <Skeleton key={i} className="h-44 rounded-xl" />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {categories?.map((category, idx) => {
              const IconComponent = category.icon && iconMap[category.icon] ? iconMap[category.icon] : BookOpen;
              const colorClass = categoryColors[idx % categoryColors.length];
              const iconColorClass = iconColors[idx % iconColors.length];
              return (
                <Link key={category.id} href={`/books?category=${category.slug}`}>
                  <div className={`bg-gradient-to-br ${colorClass} border rounded-xl p-6 hover:shadow-lg hover:scale-[1.02] transition-all duration-300 cursor-pointer h-full group`}>
                    <div className={`${iconColorClass} mb-4 group-hover:scale-110 transition-transform duration-300`}>
                      <IconComponent className="h-8 w-8" />
                    </div>
                    <h3 className="font-serif font-bold text-xl text-foreground mb-1">{category.name}</h3>
                    {category.description && (
                      <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{category.description}</p>
                    )}
                    <p className={`text-sm font-semibold ${iconColorClass}`}>
                      {t("categories.bookCount", { count: category.bookCount })}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
}
