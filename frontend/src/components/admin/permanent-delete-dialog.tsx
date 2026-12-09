"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { AlertTriangle, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import type { User } from "@/types";

interface PermanentDeleteDialogProps {
  member: User | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  loading?: boolean;
  onConfirm: (id: string, deleteMessages: boolean) => void;
}

export function PermanentDeleteDialog({
  member,
  open,
  onOpenChange,
  loading = false,
  onConfirm,
}: PermanentDeleteDialogProps) {
  const t = useTranslations("admin.members");
  const tCommon = useTranslations("common");
  const [typedName, setTypedName] = React.useState("");
  const [deleteMessages, setDeleteMessages] = React.useState(false);

  React.useEffect(() => {
    if (!open) {
      setTypedName("");
      setDeleteMessages(false);
    }
  }, [open, member?._id]);

  if (!member) return null;

  const isMatched = typedName.trim() === member.name.trim();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogClose />
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-red-600 dark:text-red-400">
            <AlertTriangle className="h-5 w-5" />
            {t("permanentModalTitle")}
          </DialogTitle>
        </DialogHeader>

        <div className="mt-4 space-y-4">
          <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300">
            {t("permanentWarning")}
          </div>

          <div>
            <Label htmlFor="confirmMemberName">
              {t("typeNameLabel", { name: member.name })}
            </Label>
            <Input
              id="confirmMemberName"
              className="mt-1.5"
              placeholder={t("typeNamePlaceholder")}
              value={typedName}
              onChange={(e) => setTypedName(e.target.value)}
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 text-sm">
            <Checkbox
              checked={deleteMessages}
              onChange={(e) => setDeleteMessages(e.target.checked)}
            />
            <span>{t("deleteMessagesLabel")}</span>
          </label>
        </div>

        <DialogFooter className="mt-6">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={loading}
          >
            {tCommon("cancel")}
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={!isMatched || loading}
            onClick={() => onConfirm(member._id, deleteMessages)}
          >
            <Trash2 className="h-4 w-4" />
            {loading ? tCommon("deleting") : t("confirmPermanentBtn")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
