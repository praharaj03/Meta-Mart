"use client";
import Image from "next/image";
import { useState } from "react";
export default function ProductImage({
  src,
  alt,
  priority = false,
  eager = false,
  sizes = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw",
  className = "",
}: {
  src: string;
  alt: string;
  priority?: boolean;
  eager?: boolean;
  sizes?: string;
  className?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string>();
  const imageSrc = !src || failedSrc === src ? "/logo.png" : src;
  let trusted = false;
  try {
    const url = new URL(imageSrc);
    trusted =
      url.protocol === "https:" &&
      [
        "images.pexels.com",
        "images.unsplash.com",
        "cdn.simpleicons.org",
        "res.cloudinary.com",
        "i.dummyjson.com",
      ].includes(url.hostname);
  } catch {
    trusted = imageSrc.startsWith("/") && !imageSrc.startsWith("//");
  }
  return (
    <Image
      src={imageSrc}
      alt={alt}
      width={800}
      height={800}
      sizes={sizes}
      loading={priority || eager ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      onError={() => {
        if (imageSrc !== "/logo.png") setFailedSrc(src);
      }}
      unoptimized={!trusted}
      className={className}
    />
  );
}
