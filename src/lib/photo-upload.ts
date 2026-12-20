// Leave room below the Vercel function request limit. Larger files go directly to S3.
export const SERVER_UPLOAD_LIMIT = 4 * 1024 * 1024;
export const PHOTO_LIMIT = 5 * 1024 * 1024;
