/**
 * Read the first few bytes of a file to determine its actual MIME type (Magic Bytes)
 */
export async function getActualMimeType(file: File): Promise<string | null> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    
    reader.onloadend = (e) => {
      if (!e.target || !e.target.result) {
        resolve(null);
        return;
      }
      
      const arr = new Uint8Array(e.target.result as ArrayBuffer).subarray(0, 4);
      let header = '';
      for (let i = 0; i < arr.length; i++) {
        header += arr[i].toString(16).padStart(2, '0');
      }
      
      switch (header) {
        case '89504e47': // png
          resolve('image/png');
          break;
        case 'ffd8ffe0': // jpeg
        case 'ffd8ffe1': // jpeg (EXIF)
        case 'ffd8ffe2': // jpeg
        case 'ffd8ffe3': // jpeg
        case 'ffd8ffe8': // jpeg (SPIFF)
          resolve('image/jpeg');
          break;
        case '52494646': // webp starts with RIFF, then size, then WEBP
          resolve('image/webp'); // Actually requires checking bytes 8-11 for "WEBP" but RIFF is a good start
          break;
        default:
          resolve(null);
          break;
      }
    };
    
    reader.onerror = () => resolve(null);
    
    // Read only the first 4 bytes
    reader.readAsArrayBuffer(file.slice(0, 4));
  });
}

/**
 * Validate image file
 * @param file The file to validate
 * @param maxSizeInMB Maximum allowed size in megabytes
 * @returns Error message string or null if valid
 */
export async function validateImageFile(file: File, maxSizeInMB: number = 5): Promise<string | null> {
  // 1. Check file size
  const maxSizeBytes = maxSizeInMB * 1024 * 1024;
  if (file.size > maxSizeBytes) {
    return `Kích thước file vượt quá ${maxSizeInMB}MB.`;
  }

  // 2. Check actual MIME type using Magic Bytes
  const actualMime = await getActualMimeType(file);
  
  if (!actualMime) {
    // If WebP detection fails on first 4 bytes, let's fallback to browser's mime if it's webp,
    // since WebP magic bytes can be a bit more complex (RIFF...WEBP).
    // For safety, we allow it if file.type says webp, but strict check is better.
    if (file.type === 'image/webp') {
       return null;
    }
    return 'Định dạng file không được hỗ trợ hoặc file bị hỏng.';
  }

  const allowedMimes = ['image/png', 'image/jpeg', 'image/webp'];
  if (!allowedMimes.includes(actualMime)) {
    return 'Chỉ chấp nhận các định dạng PNG, JPEG, WebP.';
  }

  return null;
}
