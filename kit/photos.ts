// Shrinks a photo in the browser and uploads it to MAYA storage.
const LONGEST_SIDE = 1200;

export type PhotoTarget = { appId: string; endpoint: string; key: string };

async function shrink(file: File): Promise<Blob> {
  const picture = await createImageBitmap(file);
  const scale = Math.min(1, LONGEST_SIDE / Math.max(picture.width, picture.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(picture, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not read this photo"))), "image/jpeg", 0.8));
}

export async function uploadPhoto(file: File, target?: PhotoTarget): Promise<string> {
  const photo = await shrink(file);
  if (!target) return URL.createObjectURL(photo);
  const response = await fetch(`${target.endpoint}/photo?app=${encodeURIComponent(target.appId)}`, {
    method: "POST",
    headers: { authorization: `Bearer ${target.key}`, "content-type": "image/jpeg" },
    body: photo,
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error ?? "Could not upload the photo");
  return body.url;
}
