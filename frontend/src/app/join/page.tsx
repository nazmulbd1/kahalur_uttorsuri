"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocale, useTranslations } from "next-intl";
import {
  User,
  MapPin,
  FileText,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  Upload,
  X,
} from "lucide-react";
import { registerApplication } from "@/lib/api/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils/cn";
import { toEnDigits } from "@/lib/utils/format";
import {
  GENDER_OPTIONS,
  MARITAL_STATUS_OPTIONS,
  RELIGION_OPTIONS,
} from "@/lib/constants/profile-options";
import { toast } from "sonner";
import type { Locale } from "@/i18n/config";
import { useAuthStore } from "@/lib/store/auth";

const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

/** আজ থেকে ১৮ বছর আগের তারিখ (yyyy-mm-dd) — এর পরের জন্মতারিখ নির্বাচন করা যাবে না */
function getMaxBirthDate(): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 18);
  return d.toISOString().slice(0, 10);
}

/** জন্মতারিখ অনুযায়ী বয়স ১৮ বছর বা তার বেশি কি না */
function isAtLeast18(value: string): boolean {
  const dob = new Date(value);
  if (Number.isNaN(dob.getTime())) return false;
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const monthDiff = now.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < dob.getDate())) {
    age -= 1;
  }
  return age >= 18;
}

export default function JoinPage() {
  const router = useRouter();
  const { isAuthenticated, user } = useAuthStore();
  const locale = useLocale() as Locale;
  const t = useTranslations("join");
  const tOptions = useTranslations("common.profileOptions");
  const [step, setStep] = React.useState(1);
  const [avatarPreview, setAvatarPreview] = React.useState<string | null>(null);
  const [avatarFile, setAvatarFile] = React.useState<File | null>(null);

  React.useEffect(() => {
    if (isAuthenticated && user?.status === "approved") {
      router.replace("/profile");
    }
  }, [isAuthenticated, router, user]);

  const schema = React.useMemo(
    () =>
      z
        .object({
          name: z.string().min(2, t("validation.nameMin")),
          fatherName: z.string().min(2, t("validation.fatherMin")),
          phone: z
            .string()
            .transform((val) => toEnDigits(val))
            .refine((val) => /^(\+880|0)1[3-9]\d{8}$/.test(val), {
              message: t("validation.phoneInvalid"),
            }),
          email: z.string().email(t("validation.emailInvalid")),
          dateOfBirth: z
            .string()
            .min(1, t("validation.dobRequired"))
            .refine((val) => !val || isAtLeast18(val), {
              message: t("validation.minAge"),
            }),
          bloodGroup: z.string().min(1, t("validation.bloodRequired")),
          gender: z.string().optional(),
          religion: z.string().optional(),
          maritalStatus: z.string().optional(),
          orgPosition: z.string().optional(),
          profession: z.string().min(2, t("validation.professionMin")),
          presentAddress: z.string().min(5, t("validation.presentMin")),
          permanentAddress: z.string().min(5, t("validation.permanentMin")),
          education: z.string().min(2, t("validation.educationMin")),
          motivation: z.string().min(10, t("validation.motivationMin")),
          password: z.string().min(6, t("validation.passwordMin")),
          confirmPassword: z.string(),
          agree: z.literal(true, {
            message: t("validation.agreeRequired"),
          }),
        })
        .refine((d) => d.password === d.confirmPassword, {
          message: t("validation.passwordMismatch"),
          path: ["confirmPassword"],
        }),
    [t]
  );

  type FormValues = z.infer<typeof schema>;

  const steps = [
    { id: 1, label: t("steps.personal"), icon: User },
    { id: 2, label: t("steps.address"), icon: MapPin },
    { id: 3, label: t("steps.other"), icon: FileText },
  ];

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
    trigger,
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    mode: "onTouched",
  });

  const phoneReg = register("phone");
  const maxDob = getMaxBirthDate();

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAvatarFile(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  const nextStep = async () => {
    const fields =
      step === 1
        ? ["name", "fatherName", "phone", "email", "dateOfBirth", "bloodGroup"]
        : step === 2
        ? ["profession", "presentAddress", "permanentAddress", "education"]
        : ["motivation", "password", "confirmPassword", "agree"];
    const valid = await trigger(fields as any);
    if (valid) setStep((s) => Math.min(s + 1, 3));
  };

  const onSubmit = async (data: FormValues) => {
    try {
      const formData = new FormData();
      Object.entries(data).forEach(([k, v]) => {
        if (k !== "confirmPassword" && k !== "agree" && v !== undefined) {
          formData.append(k, k === "phone" ? toEnDigits(String(v)) : String(v));
        }
      });
      formData.append("preferredLang", locale);
      if (avatarFile) formData.append("avatar", avatarFile);

      const res = await registerApplication(formData);
      if (res.success) {
        toast.success(res.message || t("successToast"));
        const targetEmail = res.data?.email || data.email;
        router.push(`/verify-email?email=${encodeURIComponent(targetEmail)}`);
      } else {
        toast.error(res.message || t("errorToast"));
      }
    } catch (err: any) {
      const error = err?.response?.data;
      toast.error(error?.message || t("errorToast"));
      if (error?.code === "EMAIL_DELIVERY_FAILED" && error?.data?.email) {
        router.push(
          `/verify-email?email=${encodeURIComponent(error.data.email)}&retry=1`
        );
      }
    }
  };

  const Stepper = () => (
    <div className="mb-8 flex items-center justify-center">
      <div className="flex items-center gap-2 sm:gap-4">
        {steps.map((s, i) => (
          <React.Fragment key={s.id}>
            <div className="flex flex-col items-center gap-1.5">
              <div
                className={cn(
                  "flex h-10 w-10 items-center justify-center rounded-full border-2 text-sm font-bold transition-all",
                  step > s.id
                    ? "border-success bg-success text-white"
                    : step === s.id
                    ? "border-primary bg-primary text-white"
                    : "border-border bg-card text-muted-foreground"
                )}
              >
                {step > s.id ? (
                  <CheckCircle2 className="h-5 w-5" />
                ) : (
                  <s.icon className="h-5 w-5" />
                )}
              </div>
              <span
                className={cn(
                  "hidden text-xs font-medium sm:block",
                  step >= s.id ? "text-foreground" : "text-muted-foreground"
                )}
              >
                {s.label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div
                className={cn(
                  "h-0.5 w-8 sm:w-16 transition-colors",
                  step > s.id ? "bg-success" : "bg-border"
                )}
              />
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );

  return (
    <div className="container mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-8 text-center">
        <Badge variant="muted" className="mb-3">{t("badge")}</Badge>
        <h1 className="text-3xl font-bold sm:text-4xl">{t("title")}</h1>
        <p className="mt-2 text-muted-foreground">{t("subtitle")}</p>
      </div>

      <Stepper />

      <Card>
        <CardContent className="p-6 sm:p-8">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Step 1 */}
            {step === 1 && (
              <>
                <div>
                  <Label htmlFor="name">{t("fields.name")}</Label>
                  <Input id="name" className="mt-1.5" {...register("name")} />
                  {errors.name && <p className="mt-1 text-xs text-accent">{errors.name.message}</p>}
                </div>
                <div>
                  <Label htmlFor="fatherName">{t("fields.fatherName")}</Label>
                  <Input id="fatherName" className="mt-1.5" {...register("fatherName")} />
                  {errors.fatherName && <p className="mt-1 text-xs text-accent">{errors.fatherName.message}</p>}
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="phone">{t("fields.phone")}</Label>
                    <Input
                      id="phone"
                      inputMode="tel"
                      placeholder={t("placeholders.phone")}
                      className="mt-1.5"
                      {...phoneReg}
                      onChange={(e) => {
                        const converted = toEnDigits(e.target.value);
                        e.target.value = converted;
                        phoneReg.onChange(e);
                        setValue("phone", converted, { shouldValidate: true });
                      }}
                    />
                    {errors.phone && <p className="mt-1 text-xs text-accent">{errors.phone.message}</p>}
                  </div>
                  <div>
                    <Label htmlFor="email">{t("fields.email")}</Label>
                    <Input id="email" type="email" className="mt-1.5" {...register("email")} />
                    {errors.email && <p className="mt-1 text-xs text-accent">{errors.email.message}</p>}
                  </div>
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="dateOfBirth">{t("fields.dateOfBirth")}</Label>
                    <Input id="dateOfBirth" type="date" max={maxDob} className="mt-1.5" {...register("dateOfBirth")} />
                    {errors.dateOfBirth && <p className="mt-1 text-xs text-accent">{errors.dateOfBirth.message}</p>}
                  </div>
                  <div>
                    <Label htmlFor="bloodGroup">{t("fields.bloodGroup")}</Label>
                    <Select id="bloodGroup" className="mt-1.5" {...register("bloodGroup")}>
                      <option value="">{t("fields.selectBlood")}</option>
                      {bloodGroups.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </Select>
                    {errors.bloodGroup && <p className="mt-1 text-xs text-accent">{errors.bloodGroup.message}</p>}
                  </div>
                </div>
                <div className="grid gap-5 sm:grid-cols-3">
                  <div>
                    <Label htmlFor="gender">{t("fields.gender")}</Label>
                    <Select id="gender" className="mt-1.5" {...register("gender")}>
                      <option value="">{t("fields.select")}</option>
                      {GENDER_OPTIONS.map((g) => (
                        <option key={g} value={g}>{tOptions(`gender.${g}`)}</option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="religion">{t("fields.religion")}</Label>
                    <Select id="religion" className="mt-1.5" {...register("religion")}>
                      <option value="">{t("fields.select")}</option>
                      {RELIGION_OPTIONS.map((r) => (
                        <option key={r} value={r}>{tOptions(`religion.${r}`)}</option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="maritalStatus">{t("fields.maritalStatus")}</Label>
                    <Select id="maritalStatus" className="mt-1.5" {...register("maritalStatus")}>
                      <option value="">{t("fields.select")}</option>
                      {MARITAL_STATUS_OPTIONS.map((m) => (
                        <option key={m} value={m}>{tOptions(`maritalStatus.${m}`)}</option>
                      ))}
                    </Select>
                  </div>
                </div>
              </>
            )}

            {/* Step 2 */}
            {step === 2 && (
              <>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="profession">{t("fields.profession")}</Label>
                    <Input id="profession" className="mt-1.5" {...register("profession")} />
                    {errors.profession && <p className="mt-1 text-xs text-accent">{errors.profession.message}</p>}
                  </div>
                  <div>
                    <Label htmlFor="education">{t("fields.education")}</Label>
                    <Input
                      id="education"
                      placeholder={t("placeholders.education")}
                      className="mt-1.5"
                      {...register("education")}
                    />
                    {errors.education && <p className="mt-1 text-xs text-accent">{errors.education.message}</p>}
                  </div>
                </div>
                <div>
                  <Label htmlFor="orgPosition">{t("fields.orgPosition")}</Label>
                  <Input
                    id="orgPosition"
                    placeholder={t("placeholders.orgPosition")}
                    className="mt-1.5"
                    {...register("orgPosition")}
                  />
                </div>
                <div>
                  <Label htmlFor="presentAddress">{t("fields.presentAddress")}</Label>
                  <Textarea id="presentAddress" rows={2} className="mt-1.5" {...register("presentAddress")} />
                  {errors.presentAddress && <p className="mt-1 text-xs text-accent">{errors.presentAddress.message}</p>}
                </div>
                <div>
                  <Label htmlFor="permanentAddress">{t("fields.permanentAddress")}</Label>
                  <Textarea id="permanentAddress" rows={2} className="mt-1.5" {...register("permanentAddress")} />
                  {errors.permanentAddress && <p className="mt-1 text-xs text-accent">{errors.permanentAddress.message}</p>}
                </div>
              </>
            )}

            {/* Step 3 */}
            {step === 3 && (
              <>
                <div>
                  <Label htmlFor="motivation">{t("fields.motivation")}</Label>
                  <Textarea
                    id="motivation"
                    rows={4}
                    placeholder={t("placeholders.motivation")}
                    className="mt-1.5"
                    {...register("motivation")}
                  />
                  {errors.motivation && <p className="mt-1 text-xs text-accent">{errors.motivation.message}</p>}
                </div>

                {/* Avatar upload */}
                <div>
                  <Label>{t("fields.avatar")}</Label>
                  <div className="mt-1.5 flex items-center gap-4">
                    {avatarPreview ? (
                      <div className="relative h-24 w-24 overflow-hidden rounded-full border-2 border-primary">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={avatarPreview} alt="preview" className="h-full w-full object-cover" />
                        <button
                          type="button"
                          onClick={() => {
                            setAvatarPreview(null);
                            setAvatarFile(null);
                          }}
                          className="absolute right-0 top-0 rounded-full bg-accent p-0.5 text-white"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <label className="flex h-24 w-24 cursor-pointer flex-col items-center justify-center rounded-full border-2 border-dashed border-border text-muted-foreground hover:border-primary hover:text-primary">
                        <Upload className="h-6 w-6" />
                        <span className="mt-1 text-[10px]">{t("fields.upload")}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleAvatarChange}
                        />
                      </label>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {t("fields.avatarHint")}
                    </p>
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="password">{t("fields.password")}</Label>
                    <Input id="password" type="password" className="mt-1.5" {...register("password")} />
                    {errors.password && <p className="mt-1 text-xs text-accent">{errors.password.message}</p>}
                  </div>
                  <div>
                    <Label htmlFor="confirmPassword">{t("fields.confirmPassword")}</Label>
                    <Input id="confirmPassword" type="password" className="mt-1.5" {...register("confirmPassword")} />
                    {errors.confirmPassword && <p className="mt-1 text-xs text-accent">{errors.confirmPassword.message}</p>}
                  </div>
                </div>

                <div className="flex items-start gap-2.5 rounded-xl bg-muted/50 p-4">
                  <Checkbox
                    id="agree"
                    className="mt-0.5"
                    {...register("agree")}
                  />
                  <label htmlFor="agree" className="cursor-pointer text-sm text-muted-foreground">
                    {t("agreePrefix")}{" "}
                    <span className="font-semibold text-foreground">{t("agreeHighlight")}</span>{" "}
                    {t("agreeSuffix")}
                  </label>
                </div>
                {errors.agree && <p className="text-xs text-accent">{errors.agree.message as string}</p>}
              </>
            )}

            {/* Navigation */}
            <div className="flex items-center justify-between pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep((s) => Math.max(s - 1, 1))}
                disabled={step === 1}
              >
                <ChevronLeft className="h-4 w-4" /> {t("prev")}
              </Button>

              {step < 3 ? (
                <Button type="button" onClick={nextStep}>
                  {t("next")} <ChevronRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? t("submitting") : t("submit")}
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
