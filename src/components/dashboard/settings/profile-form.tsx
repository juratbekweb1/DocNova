"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Loader2 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useUzText } from "@/hooks/use-uz-text";

type ProfileValues = { name: string; username: string; bio: string; country: string };

const AVATAR_SIZE = 320;

/** A small square JPEG from the middle of the picture, so any phone photo can be used. */
async function shrinkPicture(file: File): Promise<Blob> {
  const picture = await createImageBitmap(file);
  const side = Math.min(picture.width, picture.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = AVATAR_SIZE;
  canvas
    .getContext("2d")!
    .drawImage(
      picture,
      (picture.width - side) / 2,
      (picture.height - side) / 2,
      side,
      side,
      0,
      0,
      AVATAR_SIZE,
      AVATAR_SIZE
    );
  picture.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error())), "image/jpeg", 0.88)
  );
}

export function ProfileForm({ initial }: { initial: ProfileValues }) {
  const router = useRouter();
  const { data: session, update } = useSession();
  const { toast } = useToast();
  const tx = useUzText();
  const [values, setValues] = React.useState(initial);
  const [error, setError] = React.useState<{ field: "name" | "username"; text: string } | null>(
    null
  );
  const [isSaving, setIsSaving] = React.useState(false);
  const [isUploading, setIsUploading] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const set =
    (field: keyof ProfileValues) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const { value } = event.target;
      setValues((current) => ({ ...current, [field]: value }));
    };

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    const name = values.name.trim();
    const username = values.username.trim();
    setError(null);
    if (name.length < 2) {
      setError({
        field: "name",
        text: tx("Ism kamida 2 ta harf bo‘lsin.", "The name needs at least 2 letters."),
      });
      return;
    }
    if (username.length < 3 && (username || initial.username)) {
      setError({
        field: "username",
        text: tx(
          "Foydalanuvchi nomi kamida 3 ta belgi bo‘lsin.",
          "The username needs at least 3 characters."
        ),
      });
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch("/api/user/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          username: username || undefined,
          bio: values.bio.trim(),
          country: values.country.trim(),
        }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        if (data.error === "Username is already taken") {
          setError({
            field: "username",
            text: tx("Bu nom band. Boshqasini tanlang.", "This username is taken."),
          });
          return;
        }
        throw new Error();
      }

      await update({ name, username });
      router.refresh();
      toast({
        title: tx("Saqlandi", "Saved"),
        description: tx("Profilingiz yangilandi.", "Your profile is updated."),
        variant: "success",
      });
    } catch {
      toast({
        title: tx("Xatolik", "Error"),
        description: tx("Saqlanmadi. Qayta urinib ko‘ring.", "Could not save. Try again."),
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  }

  async function handlePicture(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const body = new FormData();
      body.append("avatar", await shrinkPicture(file), "avatar.jpg");
      const response = await fetch("/api/user/avatar", { method: "POST", body });
      if (!response.ok) throw new Error();
      const { url } = await response.json();
      await update({ avatar: url });
      toast({
        title: tx("Saqlandi", "Saved"),
        description: tx("Rasmingiz yangilandi.", "Your picture is updated."),
        variant: "success",
      });
    } catch {
      toast({
        title: tx("Xatolik", "Error"),
        description: tx(
          "Rasm yuklanmadi. JPG yoki PNG rasm tanlab ko‘ring.",
          "The picture could not be uploaded. Try a JPG or PNG."
        ),
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
      input.value = "";
    }
  }

  const fieldError = (field: "name" | "username") =>
    error?.field === field ? (
      <p role="alert" className="text-error text-sm">
        {error.text}
      </p>
    ) : null;

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-6">
        <Avatar className="h-24 w-24">
          <AvatarImage src={session?.user?.avatar || session?.user?.image || ""} alt="" />
          <AvatarFallback className="bg-primary/10 text-primary text-2xl">
            {(session?.user?.name || initial.name).charAt(0).toUpperCase() || "U"}
          </AvatarFallback>
        </Avatar>
        <div className="space-y-2">
          <h3 className="text-sm font-medium">{tx("Profil rasmi", "Profile picture")}</h3>
          <p className="text-foreground-secondary text-sm">
            {tx("JPG, PNG yoki WEBP rasm.", "A JPG, PNG or WEBP picture.")}
          </p>
          <input
            type="file"
            ref={fileInputRef}
            className="hidden"
            accept="image/jpeg,image/png,image/webp"
            aria-label={tx("Profil rasmi", "Profile picture")}
            onChange={handlePicture}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
          >
            {isUploading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {tx("Rasm yuklash", "Upload picture")}
          </Button>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6" noValidate>
        <div className="space-y-2">
          <Label htmlFor="profile-name">{tx("Ism", "Name")}</Label>
          <Input
            id="profile-name"
            maxLength={100}
            autoComplete="name"
            value={values.name}
            onChange={set("name")}
          />
          {fieldError("name")}
        </div>
        <div className="space-y-2">
          <Label htmlFor="profile-username">{tx("Foydalanuvchi nomi", "Username")}</Label>
          <Input
            id="profile-username"
            maxLength={30}
            autoComplete="username"
            value={values.username}
            onChange={set("username")}
          />
          {fieldError("username")}
        </div>
        <div className="space-y-2">
          <Label htmlFor="profile-bio">{tx("O‘zingiz haqingizda", "About you")}</Label>
          <Textarea
            id="profile-bio"
            maxLength={500}
            className="resize-none"
            value={values.bio}
            onChange={set("bio")}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="profile-country">{tx("Davlat", "Country")}</Label>
          <Input
            id="profile-country"
            maxLength={100}
            autoComplete="country-name"
            placeholder={tx("O‘zbekiston", "Uzbekistan")}
            value={values.country}
            onChange={set("country")}
          />
        </div>
        <Button type="submit" disabled={isSaving}>
          {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {tx("Saqlash", "Save")}
        </Button>
      </form>
    </div>
  );
}
