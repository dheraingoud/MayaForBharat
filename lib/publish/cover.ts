// Turns a screenshot of the app into the 1200x630 picture shown when its link is shared.
export async function coverFrom(screenshot: string): Promise<Blob> {
  const picture = await createImageBitmap(await (await fetch(screenshot)).blob());
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 630;
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, 1200, 630);
  context.drawImage(picture, 0, 0, picture.width, (picture.width * 630) / 1200, 0, 0, 1200, 630);
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("No picture"))), "image/jpeg", 0.82));
}
