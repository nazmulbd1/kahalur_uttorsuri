"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { MapPin, Phone, Mail, Send, CheckCircle2 } from "lucide-react";
import { FacebookIcon } from "@/components/ui/facebook-icon";
import { getSettings, submitContact } from "@/lib/api/site";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toEnDigits } from "@/lib/utils/format";
import { getLocalized } from "@/lib/utils/localize";
import { toast } from "sonner";
import type { Locale } from "@/i18n/config";

export default function ContactPage() {
  const locale = useLocale() as Locale;
  const t = useTranslations("common.contact");
  const tFooter = useTranslations("common.footer");
  const [submitted, setSubmitted] = React.useState(false);

  const schema = React.useMemo(
    () =>
      z.object({
        name: z.string().min(2, t("validation.nameMin")),
        email: z.string().email(t("validation.emailInvalid")),
        phone: z.string().min(10, t("validation.phoneMin")),
        subject: z.string().min(2, t("validation.subjectMin")),
        message: z.string().min(10, t("validation.messageMin")),
      }),
    [t]
  );

  type FormValues = z.infer<typeof schema>;

  const { data: settingsRes } = useQuery({
    queryKey: ["site-settings"],
    queryFn: getSettings,
  });
  const settings = settingsRes?.data;

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
  });

  const phoneReg = register("phone");

  const onSubmit = async (values: FormValues) => {
    try {
      const res = await submitContact({
        ...values,
        phone: toEnDigits(values.phone),
      });
      toast.success(res.message || t("form.successToast"));
      setSubmitted(true);
      reset();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || t("form.errorToast"));
    }
  };

  const localizedAddress = getLocalized(settings?.address, locale);

  return (
    <div className="container mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-10">
        <Badge variant="muted" className="mb-3">{t("badge")}</Badge>
        <h1 className="text-3xl font-bold sm:text-4xl">{t("title")}</h1>
        <p className="mt-2 text-muted-foreground">
          {t("subtitle")}
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-5">
        {/* Info */}
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardContent className="space-y-5 p-6">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold">{t("addressLabel")}</h3>
                  <p className="text-sm text-muted-foreground">
                    {localizedAddress || tFooter("address")}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-success/10 text-success">
                  <Phone className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold">{t("phoneLabel")}</h3>
                  <p className="text-sm text-muted-foreground">
                    {toEnDigits(settings?.phone ?? "") || tFooter("phone")}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
                  <Mail className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold">{t("emailLabel")}</h3>
                  <p className="text-sm text-muted-foreground">
                    {settings?.email || tFooter("email")}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1877F2]/10 text-[#1877F2]">
                  <FacebookIcon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold">{t("facebookLabel")}</h3>
                  <a
                    href={
                      settings?.facebookGroup ||
                      "https://www.facebook.com/groups/kahaluruttorsuri"
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-primary hover:underline"
                  >
                    {t("facebookGroupLink")}
                  </a>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Map */}
          <Card>
            <CardContent className="overflow-hidden rounded-2xl p-0">
              <iframe
                src={
                  settings?.mapEmbed ||
                  "https://www.google.com/maps?q=Kahalu+Bogra+Bangladesh&output=embed"
                }
                width="100%"
                height="250"
                style={{ border: 0 }}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title={t("mapTitle")}
              />
            </CardContent>
          </Card>
        </div>

        {/* Form */}
        <Card className="lg:col-span-3">
          <CardContent className="p-6 sm:p-8">
            {submitted ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-success/10 text-success">
                  <CheckCircle2 className="h-10 w-10" />
                </div>
                <h2 className="text-2xl font-bold">{t("thankYouTitle")}</h2>
                <p className="mt-2 text-muted-foreground">
                  {t("thankYouDesc")}
                </p>
                <Button
                  className="mt-6"
                  variant="outline"
                  onClick={() => setSubmitted(false)}
                >
                  {t("sendAnother")}
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="name">{t("form.nameLabel")}</Label>
                    <Input
                      id="name"
                      placeholder={t("form.namePlaceholder")}
                      className="mt-1.5"
                      {...register("name")}
                    />
                    {errors.name && (
                      <p className="mt-1 text-xs text-accent">{errors.name.message}</p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="email">{t("form.emailLabel")}</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder={t("form.emailPlaceholder")}
                      className="mt-1.5"
                      {...register("email")}
                    />
                    {errors.email && (
                      <p className="mt-1 text-xs text-accent">{errors.email.message}</p>
                    )}
                  </div>
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="phone">{t("form.phoneLabel")}</Label>
                    <Input
                      id="phone"
                      inputMode="tel"
                      placeholder={t("form.phonePlaceholder")}
                      className="mt-1.5"
                      {...phoneReg}
                      onChange={(e) => {
                        const converted = toEnDigits(e.target.value);
                        e.target.value = converted;
                        phoneReg.onChange(e);
                        setValue("phone", converted, { shouldValidate: true });
                      }}
                    />
                    {errors.phone && (
                      <p className="mt-1 text-xs text-accent">{errors.phone.message}</p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="subject">{t("form.subjectLabel")}</Label>
                    <Input
                      id="subject"
                      placeholder={t("form.subjectPlaceholder")}
                      className="mt-1.5"
                      {...register("subject")}
                    />
                    {errors.subject && (
                      <p className="mt-1 text-xs text-accent">{errors.subject.message}</p>
                    )}
                  </div>
                </div>
                <div>
                  <Label htmlFor="message">{t("form.messageLabel")}</Label>
                  <Textarea
                    id="message"
                    placeholder={t("form.messagePlaceholder")}
                    rows={6}
                    className="mt-1.5"
                    {...register("message")}
                  />
                  {errors.message && (
                    <p className="mt-1 text-xs text-accent">{errors.message.message}</p>
                  )}
                </div>
                <Button type="submit" size="lg" disabled={isSubmitting} className="w-full sm:w-auto">
                  <Send className="h-4 w-4" />
                  {isSubmitting ? t("form.sending") : t("form.submit")}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
