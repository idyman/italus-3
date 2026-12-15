import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { storage } from './firebase';

// Sanitize a filename so Storage paths stay URL-safe.
function sanitize(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9.\-_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export interface UploadOptions {
  folder: string;           // e.g. 'projects', 'hero', 'cv'
  maxSizeBytes?: number;    // reject before upload
  allowedMimePrefix?: string | string[]; // e.g. 'image/' or ['image/', 'video/']
  allowedExtensions?: string[]; // fallback for files whose browser MIME type is empty
  defaultContentType?: string;
}

const EXTENSION_CONTENT_TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  html: 'text/html',
  htm: 'text/html',
  css: 'text/css',
  js: 'text/javascript',
  mjs: 'text/javascript',
  json: 'application/json',
  txt: 'text/plain',
  xml: 'application/xml',
  pdf: 'application/pdf',
  woff: 'font/woff',
  woff2: 'font/woff2',
  mp4: 'video/mp4',
  m4v: 'video/mp4',
  mov: 'video/quicktime',
  webm: 'video/webm',
};

function extensionFor(name: string): string {
  return name.split('.').pop()?.toLowerCase() || '';
}

function inferContentType(file: File, fallback?: string): string | undefined {
  if (file.type) return file.type;
  return EXTENSION_CONTENT_TYPES[extensionFor(file.name)] || fallback;
}

function isAllowedContentType(contentType: string | undefined, prefixes?: string | string[]): boolean {
  if (!prefixes) return true;
  if (!contentType) return false;
  const allowedPrefixes = Array.isArray(prefixes) ? prefixes : [prefixes];
  return allowedPrefixes.some((prefix) => contentType.startsWith(prefix));
}

function isAllowedExtension(fileName: string, extensions?: string[]): boolean {
  if (!extensions?.length) return false;
  const extension = extensionFor(fileName);
  return extensions.map((item) => item.toLowerCase().replace(/^\./, '')).includes(extension);
}

export async function uploadFile(file: File, options: UploadOptions): Promise<string> {
  const { folder, maxSizeBytes, allowedMimePrefix, allowedExtensions, defaultContentType } = options;
  const contentType = inferContentType(file, defaultContentType);

  if (
    allowedMimePrefix &&
    !isAllowedContentType(contentType, allowedMimePrefix) &&
    !isAllowedExtension(file.name, allowedExtensions)
  ) {
    throw new Error(`Unsupported file type: ${contentType || extensionFor(file.name) || 'unknown'}`);
  }
  if (maxSizeBytes && file.size > maxSizeBytes) {
    const mb = (maxSizeBytes / (1024 * 1024)).toFixed(0);
    throw new Error(`File is too large (max ${mb} MB)`);
  }

  const path = `${folder}/${Date.now()}-${sanitize(file.name) || 'file'}`;
  const fileRef = ref(storage, path);
  try {
    await uploadBytes(fileRef, file, { contentType });
    return await getDownloadURL(fileRef);
  } catch (error: any) {
    if (error?.code === 'storage/unauthorized') {
      throw new Error(
        `Firebase Storage denied this upload. Make sure the "${folder}" folder is allowed in Storage rules and that you are signed in as admin.`
      );
    }
    if (error?.code === 'storage/quota-exceeded') {
      throw new Error(
        'Firebase Storage quota is exceeded for this project. Upgrade the Firebase project to the Blaze pay-as-you-go plan or free space in the Storage bucket, then try again. For now, use "Use URL instead" with a public image link.'
      );
    }
    throw error;
  }
}

export async function uploadFileToPath(file: File, path: string, options: Omit<UploadOptions, 'folder'> = {}): Promise<string> {
  const { maxSizeBytes, allowedMimePrefix, allowedExtensions, defaultContentType } = options;
  const contentType = inferContentType(file, defaultContentType);

  if (
    allowedMimePrefix &&
    !isAllowedContentType(contentType, allowedMimePrefix) &&
    !isAllowedExtension(file.name, allowedExtensions)
  ) {
    throw new Error(`Unsupported file type: ${contentType || extensionFor(file.name) || 'unknown'}`);
  }
  if (maxSizeBytes && file.size > maxSizeBytes) {
    const mb = (maxSizeBytes / (1024 * 1024)).toFixed(0);
    throw new Error(`File is too large (max ${mb} MB)`);
  }

  const safePath = path
    .split('/')
    .map((part) => sanitize(part) || 'file')
    .join('/');
  const fileRef = ref(storage, safePath);

  try {
    await uploadBytes(fileRef, file, { contentType });
    return await getDownloadURL(fileRef);
  } catch (error: any) {
    if (error?.code === 'storage/unauthorized') {
      throw new Error(
        `Firebase Storage denied this upload. Make sure the "${safePath.split('/')[0]}" folder is allowed in Storage rules and that you are signed in as admin.`
      );
    }
    if (error?.code === 'storage/quota-exceeded') {
      throw new Error('Firebase Storage quota is exceeded for this project.');
    }
    throw error;
  }
}

// True for download URLs that point at our Firebase Storage bucket.
// External URLs (Imgur, Cloudinary, etc.) return false and are skipped on delete.
function isFirebaseStorageUrl(url: string): boolean {
  return (
    url.includes('firebasestorage.googleapis.com') ||
    url.includes('firebasestorage.app') ||
    url.startsWith('gs://')
  );
}

// Delete a file from Firebase Storage given its download URL.
// No-op for empty strings or non-Firebase URLs. The Storage SDK accepts
// download URLs directly via ref(), so we don't need to parse the path.
export async function deleteFileByUrl(url: string): Promise<void> {
  if (!url || !isFirebaseStorageUrl(url)) return;
  const fileRef = ref(storage, url);
  await deleteObject(fileRef);
}
