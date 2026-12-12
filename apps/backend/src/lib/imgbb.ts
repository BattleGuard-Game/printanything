/**
 * ImgBB Upload Service
 * Handles image uploads to ImgBB API for file storage
 */

const IMGBB_API_URL = 'https://api.imgbb.com/1/upload';

export interface ImgBBResponse {
  success: boolean;
  data?: {
    id: string;
    title: string;
    url: string;
    page: string;
    delete: string;
    thumbnail: string;
    medium: string;
    small: string;
    magnification: string;
    original: string;
  };
  error?: string;
}

export interface UploadOptions {
  image: string;  // Base64 encoded image (without data URL prefix)
  mimeType: string;
  name?: string;
  expiration?: number;  // Expiration in seconds (max 15 days)
}

/**
 * Upload an image to ImgBB using base64
 * @param apiKey - ImgBB API key
 * @param options - Upload options
 * @returns Image URL or error
 */
export async function uploadToImgBB(
  apiKey: string | undefined,
  options: UploadOptions
): Promise<{ url: string; deleteUrl: string } | { error: string }> {
  if (!apiKey) {
    return { error: 'ImgBB API key not configured' };
  }

  // Build the URL with the API key
  const url = new URL(IMGBB_API_URL);
  url.searchParams.set('key', apiKey);

  if (options.expiration) {
    url.searchParams.set('expiration', options.expiration.toString());
  }

  // Build multipart form data manually
  const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substring(2);
  const payload: string[] = [];

  // Add the image field
  payload.push(`--${boundary}`);
  payload.push(`Content-Disposition: form-data; name="image"; filename="${options.name || 'upload.jpg'}"`);
  payload.push(`Content-Type: ${options.mimeType}`);
  payload.push('');
  payload.push(options.image);

  // End boundary
  payload.push(`--${boundary}--`);

  const body = payload.join('\r\n');

  try {
    const response = await fetch(url.toString(), {
      method: 'POST',
      headers: {
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
      },
      body: body as any, // Workers accepts string as body
    });

    if (!response.ok) {
      const text = await response.text();
      return { error: `ImgBB upload failed: ${response.status} ${text}` };
    }

    const result: ImgBBResponse = await response.json();

    if (!result.success || !result.data) {
      return { error: result.error || 'ImgBB upload returned unsuccessful response' };
    }

    return {
      url: result.data.url,
      deleteUrl: result.data.delete,
    };
  } catch (error) {
    console.error('ImgBB upload error:', error);
    return { error: `ImgBB upload failed: ${error instanceof Error ? error.message : 'Unknown error'}` };
  }
}

/**
 * Validate image MIME type
 * @param mimeType - MIME type to validate
 * @returns True if valid image type
 */
export function isValidImage(mimeType: string): boolean {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
  return allowedTypes.includes(mimeType);
}

/**
 * Maximum file size in bytes (10MB)
 */
export const MAX_FILE_SIZE = 10 * 1024 * 1024;

/**
 * Encodes a Uint8Array to base64
 */
export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunk = 8192;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.slice(i, i + chunk));
  }
  return btoa(binary);
}