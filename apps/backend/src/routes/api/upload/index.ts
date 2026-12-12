import { Hono } from 'hono';
import type { AppEnv } from '../../../types';
import { uploadToImgBB, isValidImage, MAX_FILE_SIZE, arrayBufferToBase64 } from '../../../lib/imgbb';

const uploadRoutes = new Hono<AppEnv>();

// Allowed image types
const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];

/**
 * Helper to read request body as ArrayBuffer
 */
async function getRawBody(c: any): Promise<ArrayBuffer> {
  const body = c.req.raw?.body;
  if (!body) {
    throw new Error('No request body');
  }
  
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) chunks.push(value);
  }
  
  const totalSize = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const result = new Uint8Array(totalSize);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }
  
  return result.buffer;
}

/**
 * Parse multipart form data to extract file
 */
function parseMultipart(body: ArrayBuffer, contentType: string): {
  base64: string;
  mimeType: string;
  filename: string;
} | null {
  try {
    const contentTypeHeader = contentType.toLowerCase();
    const boundaryMatch = contentTypeHeader.match(/boundary=(.+)/);
    if (!boundaryMatch) return null;
    
    const boundary = boundaryMatch[1];
    
    // Convert ArrayBuffer to Uint8Array for operations
    const bodyBytes = new Uint8Array(body);
    const decoder = new TextDecoder();
    
    // Read first part as text to get headers
    const headerBytes = bodyBytes.slice(0, 1024);
    const headerText = decoder.decode(headerBytes);
    
    // Find filename in headers
    const filenameMatch = headerText.match(/filename="([^"]+)"/i);
    if (!filenameMatch) return null;
    
    const filename = filenameMatch[1];
    
    // Find Content-Type for the file
    let mimeType = 'application/octet-stream';
    const typeMatch = headerText.match(/Content-Type:\s*([^\r\n]+)/i);
    if (typeMatch) {
      mimeType = typeMatch[1].trim();
    }
    
    // Find where headers end (\r\n\r\n)
    const headerEndTextIndex = headerText.indexOf('\r\n\r\n');
    const contentStart = headerEndTextIndex === 0 ? 4 : headerEndTextIndex + 4;
    
    // Find boundary position in binary
    const boundaryMarker = `\r\n--${boundary}`;
    const boundaryBytes = new TextEncoder().encode(boundaryMarker);
    let contentEnd = bodyBytes.length;
    
    // Look for the closing boundary
    outerLoop: for (let i = 0; i < bodyBytes.length - boundaryBytes.length; i++) {
      for (let j = 0; j < boundaryBytes.length; j++) {
        if (bodyBytes[i + j] !== boundaryBytes[j]) {
          break;
        }
        if (j === boundaryBytes.length - 1) {
          contentEnd = i;
          break outerLoop;
        }
      }
    }
    
    // Extract the file content
    const content = bodyBytes.slice(contentStart, contentEnd);
    
    // Convert to base64
    const base64 = arrayBufferToBase64(content.buffer);
    
    return {
      base64,
      mimeType,
      filename,
    };
  } catch (error) {
    console.error('Multipart parse error:', error);
    return null;
  }
}

/**
 * POST /api/upload/image
 * Upload an image file to ImgBB and return the URL
 * 
 * Expects multipart/form-data with a file field named 'file'
 */
uploadRoutes.post('/image', async (c) => {
  const env = c.env;
  const imgbbKey = env?.IMGBB_API_KEY;

  // Get content type and raw body
  const contentType = c.req.header('content-type') || '';
  
  if (!contentType.includes('multipart/form-data')) {
    return c.json({
      success: false,
      error: {
        code: 'INVALID_CONTENT_TYPE',
        message: 'Content-Type must be multipart/form-data',
      },
    }, 400);
  }

  let rawBody: ArrayBuffer;
  try {
    rawBody = await getRawBody(c);
  } catch (error) {
    return c.json({
      success: false,
      error: {
        code: 'INVALID_BODY',
        message: 'Failed to read request body',
      },
    }, 400);
  }

  // Check file size
  if (rawBody.byteLength > MAX_FILE_SIZE) {
    return c.json({
      success: false,
      error: {
        code: 'FILE_TOO_LARGE',
        message: `File too large: ${rawBody.byteLength} bytes. Maximum: ${MAX_FILE_SIZE} bytes`,
      },
    }, 400);
  }

  // Parse multipart form data
  const parsed = parseMultipart(rawBody, contentType);
  if (!parsed) {
    return c.json({
      success: false,
      error: {
        code: 'PARSE_ERROR',
        message: 'Failed to parse multipart form data or no file found',
      },
    }, 400);
  }

  // Validate file type
  if (!isValidImage(parsed.mimeType)) {
    return c.json({
      success: false,
      error: {
        code: 'INVALID_FILE_TYPE',
        message: `Invalid file type: ${parsed.mimeType}. Allowed: ${ALLOWED_TYPES.join(', ')}`,
      },
    }, 400);
  }

  // Upload to ImgBB
  const result = await uploadToImgBB(
    imgbbKey,
    {
      image: parsed.base64,
      mimeType: parsed.mimeType,
      name: parsed.filename,
    }
  );

  if ('error' in result) {
    return c.json({
      success: false,
      error: {
        code: 'UPLOAD_FAILED',
        message: result.error,
      },
    }, 500);
  }

  return c.json({
    success: true,
    data: {
      url: result.url,
      deleteUrl: result.deleteUrl,
      filename: parsed.filename,
      size: rawBody.byteLength,
      type: parsed.mimeType,
    },
  });
});

/**
 * POST /api/upload
 * Generic file upload (accepts any image)
 */
uploadRoutes.post('/', async (c) => {
  // Redirect to image upload
  return c.json({
    success: true,
    message: 'Use POST to /image for image uploads',
  });
});

export default uploadRoutes;