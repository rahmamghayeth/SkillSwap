import { useState } from "react";

function initialsFor(user) {
  return `${user?.firstName?.[0] || ""}${user?.lastName?.[0] || ""}`.toUpperCase() || "?";
}

function isProfileImage(value) {
  return /^https:\/\//i.test(value || "") || /^data:image\/(?:png|jpeg|webp);base64,[a-z0-9+/]+={0,2}$/i.test(value || "");
}

export default function Avatar({ user, size = "md" }) {
  const [failedImageUrl, setFailedImageUrl] = useState("");
  const sizeClasses = {
    sm: "h-9 w-9 text-sm",
    md: "h-12 w-12 text-base",
    lg: "h-20 w-20 text-2xl"
  };
  const imageUrl = user?.profilePicture;
  const hasImage = isProfileImage(imageUrl) && failedImageUrl !== imageUrl;

  return hasImage ? (
    <img src={imageUrl} alt="" onError={() => setFailedImageUrl(imageUrl)} className={`${sizeClasses[size] || sizeClasses.md} shrink-0 rounded-full object-cover`} />
  ) : (
    <span className={`${sizeClasses[size] || sizeClasses.md} flex shrink-0 items-center justify-center rounded-full bg-brand-tint font-bold text-ink`} aria-hidden="true">{initialsFor(user)}</span>
  );
}
