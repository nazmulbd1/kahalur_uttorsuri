"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslations } from "next-intl";
import { User, Upload, X, Save, Key, Settings, AlertTriangle, Trash2 } from "lucide-react";
import { useAuthStore } from "@/lib/store/auth";
import {
  updateProfile,
  updateAvatar,
  changePassword,
  requestDeleteAccount,
} from "@/lib/api/auth";
import { AuthGuard } from "@/components/auth/auth-guard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  GENDER_OPTIONS,
  MARITAL_STATUS_OPTIONS,
  RELIGION_OPTIONS,
} from "@/lib/constants/profile-options";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { toEnDigits } from "@/lib/utils/format";
import { toast } from "sonner";

const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export default function ProfilePage() {
  return (
    <AuthGuard>
      <ProfileContent />
    </AuthGuard>
  );
}

function ProfileContent() {
  const t = useTranslations("auth.profile");
  const tRoles = useTranslations("common.roles");
  const tCommon = useTranslations("common");
  const tOptions = useTranslations("common.profileOptions");
  const router = useRouter();
  const { user, setUser } = useAuthStore();
  const [avatarPreview, setAvatarPreview] = React.useState<string | null>(null);
  const [avatarFile, setAvatarFile] = React.useState<File | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = React.useState(false);
  const [deleteReason, setDeleteReason] = React.useState("");
  const [deletePassword, setDeletePassword] = React.useState("");
  const [deleteConfirmText, setDeleteConfirmText] = React.useState("");
  const [deletingAccount, setDeletingAccount] = React.useState(false);

  const profileSchema = React.useMemo(
    () =>
      z.object({
        name: z.string().min(2, t("validation.nameMin")),
        email: z.string().email(t("validation.emailInvalid")),
        phone: z
          .string()
          .transform((val) => toEnDigits(val))
          .refine((val) => val.length >= 10, t("validation.phoneMin")),
        fatherName: z.string().optional(),
        dateOfBirth: z.string().optional(),
        bloodGroup: z.string().optional(),
        gender: z.string().optional(),
        religion: z.string().optional(),
        maritalStatus: z.string().optional(),
        orgPosition: z.string().optional(),
        profession: z.string().optional(),
        education: z.string().optional(),
        presentAddress: z.string().optional(),
        permanentAddress: z.string().optional(),
        bio: z.string().optional(),
      }),
    [t]
  );

  const passwordSchema = React.useMemo(
    () =>
      z
        .object({
          currentPassword: z.string().min(6, t("validation.currentPassMin")),
          newPassword: z.string().min(6, t("validation.newPassMin")),
          confirmPassword: z.string(),
        })
        .refine((d) => d.newPassword === d.confirmPassword, {
          message: t("validation.passMismatch"),
          path: ["confirmPassword"],
        }),
    [t]
  );

  type ProfileForm = z.infer<typeof profileSchema>;
  type PasswordForm = z.infer<typeof passwordSchema>;

  const roleLabels: Record<string, string> = {
    admin: tRoles("admin"),
    moderator: tRoles("moderator"),
    member: tRoles("member"),
  };

  const {
    register: regProfile,
    handleSubmit: submitProfile,
    setValue: setProfileValue,
    formState: { errors: profileErrors, isSubmitting: profileSubmitting },
  } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name || "",
      email: user?.email || "",
      phone: user?.phone || "",
      fatherName: user?.fatherName || "",
      dateOfBirth: user?.dateOfBirth || "",
      bloodGroup: user?.bloodGroup || "",
      gender: user?.gender || "",
      religion: user?.religion || "",
      maritalStatus: user?.maritalStatus || "",
      orgPosition: user?.orgPosition || "",
      profession: user?.profession || "",
      education: user?.education || "",
      presentAddress: user?.presentAddress || "",
      permanentAddress: user?.permanentAddress || "",
      bio: user?.bio || "",
    },
  });

  const phoneReg = regProfile("phone");

  const {
    register: regPass,
    handleSubmit: submitPass,
    reset: resetPass,
    formState: { errors: passErrors, isSubmitting: passSubmitting },
  } = useForm<PasswordForm>({
    resolver: zodResolver(passwordSchema),
  });

  if (!user) return null;

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAvatarFile(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  const handleAvatarSave = async () => {
    if (!avatarFile) return;
    try {
      const res = await updateAvatar(avatarFile);
      if (res.success && res.data) {
        setUser(res.data);
        toast.success(t("toasts.photoUpdated"));
        setAvatarPreview(null);
        setAvatarFile(null);
      }
    } catch {
      toast.error(t("toasts.photoFailed"));
    }
  };

  const onProfileSubmit = async (data: ProfileForm) => {
    try {
      const res = await updateProfile({
        ...data,
        phone: toEnDigits(data.phone),
      });
      if (res.success && res.data) {
        setUser(res.data);
        toast.success(t("toasts.updated"));
      }
    } catch {
      toast.error(t("toasts.updateFailed"));
    }
  };

  const onPasswordSubmit = async (data: PasswordForm) => {
    try {
      const res = await changePassword(data.currentPassword, data.newPassword);
      if (res.success) {
        toast.success(t("toasts.passwordChanged"));
        resetPass();
      }
    } catch {
      toast.error(t("toasts.passwordFailed"));
    }
  };

  return (
    <div className="container mx-auto max-w-4xl px-4 py-10 sm:px-6">
      {/* Header */}
      <div className="mb-8 flex flex-col items-center gap-4 rounded-2xl border border-border bg-card p-8 sm:flex-row sm:items-start">
        <div className="relative">
          <Avatar
            src={avatarPreview || user.avatar}
            alt={user.name}
            fallback={user.name.charAt(0)}
            className="h-24 w-24 text-2xl"
          />
          <label className="absolute -bottom-1 -right-1 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-primary text-white shadow-lg hover:bg-primary/90">
            <Upload className="h-4 w-4" />
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleAvatarChange}
            />
          </label>
        </div>
        <div className="flex-1 text-center sm:text-left">
          <h1 className="text-2xl font-bold">{user.name}</h1>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <Badge>{roleLabels[user.role]}</Badge>
            <Badge variant="muted">{user.email}</Badge>
          </div>
          {avatarPreview && (
            <div className="mt-3 flex items-center gap-2">
              <Button size="sm" variant="accent" onClick={handleAvatarSave}>
                <Save className="h-3.5 w-3.5" /> {t("savePhoto")}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setAvatarPreview(null);
                  setAvatarFile(null);
                }}
              >
                <X className="h-3.5 w-3.5" /> {tCommon("cancel")}
              </Button>
            </div>
          )}
        </div>
      </div>

      <Tabs defaultValue="profile">
        <TabsList className="mb-6">
          <TabsTrigger value="profile">
            <User className="mr-1.5 h-4 w-4" /> {t("tabProfile")}
          </TabsTrigger>
          <TabsTrigger value="password">
            <Key className="mr-1.5 h-4 w-4" /> {t("tabPassword")}
          </TabsTrigger>
          {user?.role !== "admin" && (
            <TabsTrigger value="settings">
              <Settings className="mr-1.5 h-4 w-4" /> {t("tabSettings")}
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="profile">
          <Card>
            <CardHeader>
              <CardTitle>{t("personalInfo")}</CardTitle>
              <CardDescription>{t("updateInfoDesc")}</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={submitProfile(onProfileSubmit)} className="space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="name">{t("name")}</Label>
                    <Input id="name" className="mt-1.5" {...regProfile("name")} />
                    {profileErrors.name && <p className="mt-1 text-xs text-accent">{profileErrors.name.message}</p>}
                  </div>
                  <div>
                    <Label htmlFor="fatherName">{t("fatherName")}</Label>
                    <Input id="fatherName" className="mt-1.5" {...regProfile("fatherName")} />
                  </div>
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="email">{t("email")}</Label>
                    <Input id="email" type="email" className="mt-1.5" {...regProfile("email")} />
                    {profileErrors.email && <p className="mt-1 text-xs text-accent">{profileErrors.email.message}</p>}
                  </div>
                  <div>
                    <Label htmlFor="phone">{t("phone")}</Label>
                    <Input
                      id="phone"
                      inputMode="tel"
                      className="mt-1.5"
                      {...phoneReg}
                      onChange={(e) => {
                        const converted = toEnDigits(e.target.value);
                        e.target.value = converted;
                        phoneReg.onChange(e);
                        setProfileValue("phone", converted, { shouldValidate: true });
                      }}
                    />
                    {profileErrors.phone && <p className="mt-1 text-xs text-accent">{profileErrors.phone.message}</p>}
                  </div>
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="dateOfBirth">{t("dateOfBirth")}</Label>
                    <Input id="dateOfBirth" type="date" className="mt-1.5" {...regProfile("dateOfBirth")} />
                  </div>
                  <div>
                    <Label htmlFor="bloodGroup">{t("bloodGroup")}</Label>
                    <Select id="bloodGroup" className="mt-1.5" {...regProfile("bloodGroup")}>
                      <option value="">{t("selectPlaceholder")}</option>
                      {bloodGroups.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </Select>
                  </div>
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="gender">{t("gender")}</Label>
                    <Select id="gender" className="mt-1.5" {...regProfile("gender")}>
                      <option value="">{t("selectPlaceholder")}</option>
                      {GENDER_OPTIONS.map((g) => (
                        <option key={g} value={g}>{tOptions(`gender.${g}`)}</option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="religion">{t("religion")}</Label>
                    <Select id="religion" className="mt-1.5" {...regProfile("religion")}>
                      <option value="">{t("selectPlaceholder")}</option>
                      {RELIGION_OPTIONS.map((r) => (
                        <option key={r} value={r}>{tOptions(`religion.${r}`)}</option>
                      ))}
                    </Select>
                  </div>
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="maritalStatus">{t("maritalStatus")}</Label>
                    <Select id="maritalStatus" className="mt-1.5" {...regProfile("maritalStatus")}>
                      <option value="">{t("selectPlaceholder")}</option>
                      {MARITAL_STATUS_OPTIONS.map((m) => (
                        <option key={m} value={m}>{tOptions(`maritalStatus.${m}`)}</option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="orgPosition">{t("orgPosition")}</Label>
                    <Input id="orgPosition" className="mt-1.5" {...regProfile("orgPosition")} />
                  </div>
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="profession">{t("profession")}</Label>
                    <Input id="profession" className="mt-1.5" {...regProfile("profession")} />
                  </div>
                  <div>
                    <Label htmlFor="education">{t("education")}</Label>
                    <Input id="education" className="mt-1.5" {...regProfile("education")} />
                  </div>
                </div>
                <div>
                  <Label htmlFor="presentAddress">{t("presentAddress")}</Label>
                  <Textarea id="presentAddress" rows={2} className="mt-1.5" {...regProfile("presentAddress")} />
                </div>
                <div>
                  <Label htmlFor="permanentAddress">{t("permanentAddress")}</Label>
                  <Textarea id="permanentAddress" rows={2} className="mt-1.5" {...regProfile("permanentAddress")} />
                </div>
                <div>
                  <Label htmlFor="bio">{t("bio")}</Label>
                  <Textarea id="bio" rows={3} className="mt-1.5" {...regProfile("bio")} />
                </div>
                <Button type="submit" disabled={profileSubmitting}>
                  <Save className="h-4 w-4" />
                  {profileSubmitting ? t("saving") : t("saveChanges")}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="password">
          <Card>
            <CardHeader>
              <CardTitle>{t("changePasswordTitle")}</CardTitle>
              <CardDescription>{t("changePasswordDesc")}</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={submitPass(onPasswordSubmit)} className="space-y-5">
                <div>
                  <Label htmlFor="currentPassword">{t("currentPassword")}</Label>
                  <Input id="currentPassword" type="password" className="mt-1.5" {...regPass("currentPassword")} />
                  {passErrors.currentPassword && <p className="mt-1 text-xs text-accent">{passErrors.currentPassword.message}</p>}
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="newPassword">{t("newPassword")}</Label>
                    <Input id="newPassword" type="password" className="mt-1.5" {...regPass("newPassword")} />
                    {passErrors.newPassword && <p className="mt-1 text-xs text-accent">{passErrors.newPassword.message}</p>}
                  </div>
                  <div>
                    <Label htmlFor="confirmPassword">{t("confirmPassword")}</Label>
                    <Input id="confirmPassword" type="password" className="mt-1.5" {...regPass("confirmPassword")} />
                    {passErrors.confirmPassword && <p className="mt-1 text-xs text-accent">{passErrors.confirmPassword.message}</p>}
                  </div>
                </div>
                <Button type="submit" disabled={passSubmitting}>
                  <Key className="h-4 w-4" />
                  {passSubmitting ? t("changingPassword") : t("changePasswordBtn")}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {user?.role !== "admin" && (
          <TabsContent value="settings">
            <Card className="border-2 border-red-500/60 dark:border-red-500/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-red-600 dark:text-red-400">
                  <AlertTriangle className="h-5 w-5" />
                  {t("dangerZone.title")}
                </CardTitle>
                <CardDescription>{t("dangerZone.desc")}</CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => setDeleteModalOpen(true)}
                >
                  <Trash2 className="h-4 w-4" />
                  {t("dangerZone.deleteBtn")}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>

      <Dialog
        open={deleteModalOpen}
        onOpenChange={(open) => {
          setDeleteModalOpen(open);
          if (!open) {
            setDeleteReason("");
            setDeletePassword("");
            setDeleteConfirmText("");
          }
        }}
      >
        <DialogContent>
          <DialogClose />
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600 dark:text-red-400">
              <AlertTriangle className="h-5 w-5" />
              {t("dangerZone.modalTitle")}
            </DialogTitle>
            <DialogDescription>{t("dangerZone.modalWarning")}</DialogDescription>
          </DialogHeader>

          <div className="mt-4 space-y-4">
            <ul className="space-y-1.5 rounded-xl border border-red-500/30 bg-red-500/5 p-3 text-sm text-foreground">
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-red-600 dark:bg-red-400" />
                <span>{t("dangerZone.loseChat")}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-red-600 dark:bg-red-400" />
                <span>{t("dangerZone.loseMembership")}</span>
              </li>
            </ul>

            <div>
              <Label htmlFor="deleteReason">{t("dangerZone.reasonLabel")}</Label>
              <Textarea
                id="deleteReason"
                rows={3}
                className="mt-1.5"
                placeholder={t("dangerZone.reasonPlaceholder")}
                value={deleteReason}
                onChange={(e) => setDeleteReason(e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="deletePassword">{t("dangerZone.passwordLabel")}</Label>
              <Input
                id="deletePassword"
                type="password"
                className="mt-1.5"
                placeholder={t("dangerZone.passwordPlaceholder")}
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="deleteConfirmText">{t("dangerZone.confirmLabel")}</Label>
              <Input
                id="deleteConfirmText"
                className="mt-1.5 font-mono"
                placeholder={t("dangerZone.confirmPlaceholder")}
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter className="mt-6">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteModalOpen(false)}
              disabled={deletingAccount}
            >
              {tCommon("cancel")}
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={
                !deletePassword.trim() ||
                deleteConfirmText.trim() !== "DELETE" ||
                deletingAccount
              }
              onClick={async () => {
                setDeletingAccount(true);
                try {
                  const res = await requestDeleteAccount({
                    password: deletePassword,
                    confirmText: deleteConfirmText.trim(),
                    reason: deleteReason.trim() || undefined,
                  });
                  if (res.success) {
                    setUser(null);
                    if (typeof window !== "undefined") {
                      document.cookie =
                        "auth_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
                    }
                    setDeleteModalOpen(false);
                    router.replace("/account-deletion-requested");
                  } else {
                    toast.error(res.message || t("dangerZone.errorFailed"));
                  }
                } catch (err: any) {
                  toast.error(
                    err?.response?.data?.message || t("dangerZone.errorFailed")
                  );
                } finally {
                  setDeletingAccount(false);
                }
              }}
            >
              {deletingAccount
                ? t("dangerZone.submitting")
                : t("dangerZone.confirmBtn")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
