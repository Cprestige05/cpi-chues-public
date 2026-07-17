/**
 * Compresses an image File using the Canvas API.
 * Non-image files (PDF, etc.) are returned unchanged.
 *
 * @param {File} file       - The file to compress
 * @param {number} maxWidthPx - Max width in pixels (default 1920)
 * @param {number} quality    - JPEG quality 0–1 (default 0.82). Ignored for PNG.
 * @returns {Promise<File>}   - Compressed file (or original if not an image)
 */
const compressImage = async (file, maxWidthPx = 1920, quality = 0.82) => {
  if (!file || !file.type.startsWith('image/')) return file;

  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(url);

      let { width, height } = img;
      if (width > maxWidthPx) {
        height = Math.round((height * maxWidthPx) / width);
        width = maxWidthPx;
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      canvas.getContext('2d').drawImage(img, 0, 0, width, height);

      // Keep PNG as PNG; everything else (JPEG, WebP, etc.) → JPEG
      const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
      const ext = outputType === 'image/png' ? '.png' : '.jpg';
      const newName = file.name.replace(/\.[^.]+$/, ext);

      canvas.toBlob(
        (blob) => {
          if (!blob) { resolve(file); return; }
          resolve(new File([blob], newName, { type: outputType, lastModified: Date.now() }));
        },
        outputType,
        outputType === 'image/png' ? undefined : quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file); // fallback: return original
    };

    img.src = url;
  });
};

export default compressImage;
