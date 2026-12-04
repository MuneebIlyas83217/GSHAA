import os from 'os';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Serverless platforms (Vercel, AWS Lambda, etc.) only allow writes to the OS temp
// directory. Local development and single-server deployments keep using the repo
// folders so uploaded files survive restarts.
const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);

export const PUBLIC_UPLOAD_DIR = isServerless
  ? path.join(os.tmpdir(), 'gsha-public_uploads')
  : path.resolve(__dirname, '../../public_uploads');

export const PRIVATE_UPLOAD_DIR = isServerless
  ? path.join(os.tmpdir(), 'gsha-private_uploads')
  : path.resolve(__dirname, '../../private_uploads');

export function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}
