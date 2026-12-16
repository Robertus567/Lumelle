import { texLang } from "../i18n";
/**
 * Kompres foto di browser sebelum dikirim: sisi terpanjang maks `max` px, JPEG kualitas 0.72.
 * Foto ±4 MB dari kamera HP biasanya jadi ±60–120 KB, dan untuk AI cukup 1 "tile" (~258 token).
 */
export async function compressImage(file: File | Blob, max = 768, quality = 0.72): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error(texLang() === "en" ? "The file must be an image." : "Berkas harus berupa gambar.");
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close?.();
  return canvas.toDataURL("image/jpeg", quality);
}
