import Image from "next/image";

/**
 * Listing photo. `focus` shifts the crop so the placeholder gallery shows different framings.
 * Live MLS photos (remote URLs) are shown uncropped ("contain") and unoptimized so the
 * Global MLS watermark always stays visible, including when enlarged (IDX rule 11.19).
 */
export default function PropertyPhoto({ src, alt, focus = "50% 50%", sizes = "(max-width: 700px) 100vw, 400px", priority }: { src: string; alt: string; focus?: string; sizes?: string; priority?: boolean }) {
  const remote = /^https?:\/\//.test(src);
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      unoptimized={remote}
      style={remote ? { objectFit: "contain", background: "#1f2a1c" } : { objectFit: "cover", objectPosition: focus }}
    />
  );
}
