const MAX_IMAGE_WIDTH = 1280;
const WEBP_QUALITY = 0.8;

function canvasToWebp(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error("Browser could not encode the image as WebP."));
        }
      },
      "image/webp",
      WEBP_QUALITY,
    );
  });
}

export async function compressImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) {
    return file;
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("The selected image could not be decoded.");
  }

  try {
    const scale = Math.min(1, MAX_IMAGE_WIDTH / bitmap.width);
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Browser canvas is unavailable for image compression.");
    }
    context.drawImage(bitmap, 0, 0, width, height);

    const blob = await canvasToWebp(canvas);
    const fileName = file.name.replace(/\.[^.]+$/, "") || "image";
    return new File([blob], `${fileName}.webp`, {
      type: "image/webp",
      lastModified: file.lastModified,
    });
  } finally {
    bitmap.close();
  }
}
