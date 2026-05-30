import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env["NEXT_PUBLIC_SUPABASE_URL"]!,
  process.env["NEXT_PUBLIC_SUPABASE_ANON_KEY"]!,
);

export async function uploadFile(
  bucket: string,
  path: string,
  file: File,
): Promise<{ path: string }> {
  const { data, error } = await supabase.storage.from(bucket).upload(path, file, {
    upsert: false,
  });

  if (error) {
    throw new Error(`Failed to upload file to ${bucket}/${path}: ${error.message}`);
  }

  return { path: data.path };
}

export function getFileUrl(bucket: string, path: string): string {
  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}
