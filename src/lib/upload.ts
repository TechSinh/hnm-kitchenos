// src/lib/upload.ts

import { supabase } from './supabase';

const ALLOWED_BUCKETS = new Set<string>([
  'qa_evidences',
  'supplier-docs',
  'documents_repository',
  'files',
  'documents',
]);

const MAX_FILE_SIZE = 50 * 1024 * 1024;
const SIGNED_URL_TTL = 60 * 60; // 1 giờ

function sanitizeSegment(value: string): string {
  return (
    value
      .normalize('NFKD')
      .replace(/[^\w.-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .toLowerCase() || 'general'
  );
}

export type UploadResult = {
  path: string;
  signedUrl: string;
};

export async function uploadFileToSupabase(
  file: File,
  bucket: string,
  subFolder = 'general'
): Promise<UploadResult> {
  if (!ALLOWED_BUCKETS.has(bucket)) {
    throw new Error(`Bucket không hợp lệ: ${bucket}`);
  }

  if (!file || file.size === 0) {
    throw new Error('File rỗng không thể tải lên.');
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error('Dung lượng file vượt quá 50MB.');
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('Bạn cần đăng nhập để thực hiện tải file.');
  }

  const fileExtension =
    file.name
      .split('.')
      .pop()
      ?.toLowerCase()
      .replace(/[^a-z0-9]/g, '') || 'bin';

  const safeFileName = `${Date.now()}_${crypto.randomUUID()}.${fileExtension}`;
  const safeSubFolder = sanitizeSegment(subFolder);
  const filePath = `${user.id}/${safeSubFolder}/${safeFileName}`;

  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false, // ❗ Không dùng true vì chưa tạo policy UPDATE
      contentType: file.type || 'application/octet-stream',
    });

  if (error) {
    throw new Error(`Tải file thất bại: ${error.message}`);
  }

  const { data: signed, error: signError } = await supabase.storage
    .from(bucket)
    .createSignedUrl(data.path, SIGNED_URL_TTL);

  if (signError) {
    throw new Error(`Tạo URL xem file thất bại: ${signError.message}`);
  }

  return {
    path: data.path,
    signedUrl: signed.signedUrl,
  };
}

export async function createSignedFileUrl(
  bucket: string,
  path: string,
  expiresIn = SIGNED_URL_TTL
): Promise<string> {
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, expiresIn);

  if (error) {
    throw new Error(`Không thể tạo URL file: ${error.message}`);
  }

  return data.signedUrl;
}