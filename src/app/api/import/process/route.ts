import { NextRequest, NextResponse } from "next/server";
import { eq, and } from "drizzle-orm";
import { createClient } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { importsTable } from "@/lib/db/schema";
import { processImport } from "@/server/actions/import";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  let importId: string;
  try {
    const body = await request.json();
    importId = body.importId;
  } catch {
    return NextResponse.json({ success: false, error: "Invalid request body" }, { status: 400 });
  }

  if (!importId) {
    return NextResponse.json({ success: false, error: "importId is required" }, { status: 400 });
  }

  const [importRow] = await db
    .select({ id: importsTable.id })
    .from(importsTable)
    .where(and(eq(importsTable.id, importId), eq(importsTable.userId, user.id)));

  if (!importRow) {
    return NextResponse.json({ success: false, error: "Import not found" }, { status: 404 });
  }

  const result = await processImport(importId);

  return NextResponse.json(result, { status: result.success ? 200 : 500 });
}
