import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/auth/server";
import { generateRoadmap } from "@/server/actions/roadmap";

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { importId } = body as { importId: string };

  if (!importId) {
    return NextResponse.json({ success: false, error: "importId is required" }, { status: 400 });
  }

  const result = await generateRoadmap(importId);

  return NextResponse.json(result, { status: result.success ? 200 : 500 });
}
