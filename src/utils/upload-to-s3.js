const MIME_EXTENSION_MAP = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/svg+xml': 'svg',
  'application/pdf': 'pdf',
};

/**
 * Extracts a lowercase file extension from a File/Blob name or MIME type.
 *
 * @param {File|Blob} file
 * @param {string} [fallback='']
 * @returns {string}
 */
export function getFileExtension(file, fallback = '') {
  const name = file?.name || '';
  const fromName = name.includes('.') ? name.split('.').pop()?.trim().toLowerCase() : '';
  if (fromName) return fromName;

  if (file?.type) {
    if (MIME_EXTENSION_MAP[file.type]) return MIME_EXTENSION_MAP[file.type];
    const fromMime = file.type.split('/')[1]?.trim().toLowerCase();
    if (fromMime) return fromMime;
  }

  return fallback;
}

/**
 * Uploads a File or Blob directly to S3 via a presigned PUT URL.
 * Always validates the HTTP response status so failed uploads fail loudly.
 *
 * @param {object} params
 * @param {File|Blob} params.file - File or Blob to upload.
 * @param {function} params.getUploadUrl - Async callback receiving `{ contentType, extension }` and returning `{ key, uploadUrl, publicUrl }`.
 * @param {string} [params.defaultContentType='application/octet-stream'] - Fallback MIME type if `file.type` is empty.
 * @param {string} [params.defaultExtension=''] - Fallback extension if none can be derived.
 * @returns {Promise<{ key?: string, uploadUrl: string, publicUrl?: string|null }>}
 */
export async function uploadFileToS3({
  file,
  getUploadUrl,
  defaultContentType = 'application/octet-stream',
  defaultExtension = '',
}) {
  const contentType = file?.type || defaultContentType;
  const extension = getFileExtension(file, defaultExtension);

  const result = await getUploadUrl({ contentType, extension });
  if (!result?.uploadUrl) {
    throw new Error('Failed to obtain upload URL');
  }

  const res = await fetch(result.uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': contentType },
    body: file,
  });

  if (!res.ok) {
    throw new Error(`Upload failed (${res.status})`);
  }

  return result;
}
