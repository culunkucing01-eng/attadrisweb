export const MEDIA_STORAGE_UNAVAILABLE =
  "Media storage is not configured. Configure the MEDIA_BUCKET R2 binding to enable this feature.";

export async function fileMatchesDeclaredType(file: File): Promise<boolean> {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const startsWith = (...signature: number[]) =>
    signature.every((byte, index) => bytes[index] === byte);
  const asciiAt = (offset: number, value: string) =>
    value.split("").every((character, index) => bytes[offset + index] === character.charCodeAt(0));

  switch (file.type) {
    case "image/jpeg":
      return startsWith(0xff, 0xd8, 0xff);
    case "image/png":
      return startsWith(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
    case "image/webp":
      return bytes.length >= 12 && asciiAt(0, "RIFF") && asciiAt(8, "WEBP");
    case "application/pdf":
      return asciiAt(0, "%PDF-");
    case "video/mp4":
      return bytes.length >= 12 && asciiAt(4, "ftyp");
    default:
      return false;
  }
}
