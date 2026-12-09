"use client";

import * as React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Save } from "lucide-react";
import { getSettings, getStats } from "@/lib/api/site";
import { updateSettings, updateStats } from "@/lib/api/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toBilingualObject } from "@/lib/utils/localize";
import { toast } from "sonner";
import type { SiteSettings, Stats } from "@/types";

interface BilingualSettingsForm {
  organizationName: { en: string; bn: string };
  tagline: { en: string; bn: string };
  heroTitle: { en: string; bn: string };
  heroSubtitle: { en: string; bn: string };
  description: { en: string; bn: string };
  address: { en: string; bn: string };
  phone: string;
  email: string;
  facebookGroup: string;
  facebookPage: string;
  mapEmbed: string;
}

function normalizeSettings(s: SiteSettings): BilingualSettingsForm {
  return {
    organizationName: toBilingualObject(s.organizationName, "bn"),
    tagline: toBilingualObject(s.tagline, "bn"),
    heroTitle: toBilingualObject(s.heroTitle, "bn"),
    heroSubtitle: toBilingualObject(s.heroSubtitle, "bn"),
    description: toBilingualObject(s.description, "bn"),
    address: toBilingualObject(s.address, "bn"),
    phone: s.phone ?? "",
    email: s.email ?? "",
    facebookGroup: s.facebookGroup ?? "",
    facebookPage: s.facebookPage ?? "",
    mapEmbed: s.mapEmbed ?? "",
  };
}

export default function SettingsPage() {
  const t = useTranslations("admin.settings");
  const tCommon = useTranslations("common");
  const queryClient = useQueryClient();
  const [form, setForm] = React.useState<BilingualSettingsForm | null>(null);
  const [statsForm, setStatsForm] = React.useState<Stats | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["site-settings"],
    queryFn: getSettings,
  });

  const { data: statsData, isLoading: statsLoading } = useQuery({
    queryKey: ["site-stats"],
    queryFn: getStats,
  });

  React.useEffect(() => {
    if (data?.data) setForm(normalizeSettings(data.data));
  }, [data]);

  React.useEffect(() => {
    if (statsData?.data) setStatsForm(statsData.data);
  }, [statsData]);

  const updateMut = useMutation({
    mutationFn: async () => {
      if (form) await updateSettings(form);
      if (statsForm) await updateStats(statsForm);
    },
    onSuccess: () => {
      toast.success(t("savedToast"));
      queryClient.invalidateQueries({ queryKey: ["site-settings"] });
      queryClient.invalidateQueries({ queryKey: ["site-stats"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
    },
    onError: () => {
      toast.error(t("saveErrorToast"));
    },
  });

  if (isLoading || statsLoading || !form || !statsForm) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  type LocalizedSettingKey =
    | "organizationName"
    | "tagline"
    | "heroTitle"
    | "heroSubtitle"
    | "description"
    | "address";

  const updateLoc = (
    field: LocalizedSettingKey,
    lang: "en" | "bn",
    value: string
  ) =>
    setForm((prev) =>
      prev
        ? {
            ...prev,
            [field]: { ...prev[field], [lang]: value },
          }
        : prev
    );

  const updatePlain = (
    field: "phone" | "email" | "facebookGroup" | "facebookPage" | "mapEmbed",
    value: string
  ) => setForm((prev) => (prev ? { ...prev, [field]: value } : prev));

  const updateStat = (field: keyof Stats, value: string) =>
    setStatsForm((prev) =>
      prev ? { ...prev, [field]: Math.max(0, Number(value) || 0) } : prev
    );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateMut.mutate();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Organization Info */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t("orgInfoTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field
            label={t("orgNameEn")}
            value={form.organizationName.en}
            onChange={(v) => updateLoc("organizationName", "en", v)}
          />
          <Field
            label={t("orgNameBn")}
            value={form.organizationName.bn}
            onChange={(v) => updateLoc("organizationName", "bn", v)}
          />
          <Field
            label={t("taglineEn")}
            value={form.tagline.en}
            onChange={(v) => updateLoc("tagline", "en", v)}
          />
          <Field
            label={t("taglineBn")}
            value={form.tagline.bn}
            onChange={(v) => updateLoc("tagline", "bn", v)}
          />
          <div>
            <Label htmlFor="desc-en">{t("descEn")}</Label>
            <Textarea
              id="desc-en"
              rows={3}
              className="mt-1.5"
              value={form.description.en}
              onChange={(e) => updateLoc("description", "en", e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="desc-bn">{t("descBn")}</Label>
            <Textarea
              id="desc-bn"
              rows={3}
              className="mt-1.5"
              value={form.description.bn}
              onChange={(e) => updateLoc("description", "bn", e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Hero */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t("heroTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field
            label={t("heroTitleEn")}
            value={form.heroTitle.en}
            onChange={(v) => updateLoc("heroTitle", "en", v)}
          />
          <Field
            label={t("heroTitleBn")}
            value={form.heroTitle.bn}
            onChange={(v) => updateLoc("heroTitle", "bn", v)}
          />
          <div>
            <Label htmlFor="heroSubEn">{t("heroSubEn")}</Label>
            <Textarea
              id="heroSubEn"
              rows={2}
              className="mt-1.5"
              value={form.heroSubtitle.en}
              onChange={(e) => updateLoc("heroSubtitle", "en", e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="heroSubBn">{t("heroSubBn")}</Label>
            <Textarea
              id="heroSubBn"
              rows={2}
              className="mt-1.5"
              value={form.heroSubtitle.bn}
              onChange={(e) => updateLoc("heroSubtitle", "bn", e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t("statsTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Label htmlFor="stat-posts">{t("statPosts")}</Label>
            <Input
              id="stat-posts"
              type="number"
              className="mt-1.5"
              value={statsForm.totalPosts}
              onChange={(e) => updateStat("totalPosts", e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="stat-members">{t("statMembers")}</Label>
            <Input
              id="stat-members"
              type="number"
              className="mt-1.5"
              value={statsForm.totalMembers}
              onChange={(e) => updateStat("totalMembers", e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="stat-beneficiaries">{t("statBeneficiaries")}</Label>
            <Input
              id="stat-beneficiaries"
              type="number"
              className="mt-1.5"
              value={statsForm.totalBeneficiaries}
              onChange={(e) => updateStat("totalBeneficiaries", e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="stat-years">{t("statYears")}</Label>
            <Input
              id="stat-years"
              type="number"
              className="mt-1.5"
              value={statsForm.years}
              onChange={(e) => updateStat("years", e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Contact */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t("contactTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field
            label={t("phone")}
            value={form.phone}
            onChange={(v) => updatePlain("phone", v)}
          />
          <Field
            label={t("email")}
            value={form.email}
            onChange={(v) => updatePlain("email", v)}
          />
          <div>
            <Label htmlFor="addr-en">{t("addressEn")}</Label>
            <Textarea
              id="addr-en"
              rows={2}
              className="mt-1.5"
              value={form.address.en}
              onChange={(e) => updateLoc("address", "en", e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="addr-bn">{t("addressBn")}</Label>
            <Textarea
              id="addr-bn"
              rows={2}
              className="mt-1.5"
              value={form.address.bn}
              onChange={(e) => updateLoc("address", "bn", e.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="map">{t("mapEmbed")}</Label>
            <Input
              id="map"
              className="mt-1.5"
              value={form.mapEmbed}
              onChange={(e) => updatePlain("mapEmbed", e.target.value)}
              placeholder="https://www.google.com/maps?q=Kahalu+Bogra&output=embed"
            />
          </div>
        </CardContent>
      </Card>

      {/* Social */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t("socialTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field
            label={t("facebookGroup")}
            value={form.facebookGroup}
            onChange={(v) => updatePlain("facebookGroup", v)}
          />
          <Field
            label={t("facebookPage")}
            value={form.facebookPage}
            onChange={(v) => updatePlain("facebookPage", v)}
          />
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" disabled={updateMut.isPending}>
          <Save className="mr-2 h-4 w-4" />
          {updateMut.isPending ? tCommon("saving") : tCommon("save")}
        </Button>
      </div>
    </form>
  );
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <Label>{label}</Label>
      <Input className="mt-1.5" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
