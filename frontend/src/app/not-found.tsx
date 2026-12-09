import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Home, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default async function NotFound() {
  const t = await getTranslations("errors");

  return (
    <div className="container mx-auto flex max-w-2xl flex-col items-center justify-center px-4 py-24 text-center">
      <div className="mb-8 flex h-32 w-32 items-center justify-center rounded-full bg-primary/10">
        <span className="text-6xl font-extrabold text-primary">
          {t("notFoundCode")}
        </span>
      </div>
      <h1 className="text-3xl font-bold text-foreground sm:text-4xl">
        {t("notFoundTitle")}
      </h1>
      <p className="mt-4 text-lg text-muted-foreground">
        {t("notFoundDesc")}
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button asChild size="lg">
          <Link href="/">
            <Home className="h-5 w-5" /> {t("backHome")}
          </Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/posts">
            <ArrowLeft className="h-5 w-5" /> {t("exploreWork")}
          </Link>
        </Button>
      </div>
    </div>
  );
}
