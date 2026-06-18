export interface ImageDimensions {
  width: number;
  height: number;
}

/**
 * Reads the width and height of an image file
 * @param file The image file
 * @returns Promise resolving to ImageDimensions
 */
export async function getImageDimensions(file: File): Promise<ImageDimensions> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
      URL.revokeObjectURL(objectUrl);
    };
    
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to load image to read dimensions.'));
    };
    
    img.src = objectUrl;
  });
}
