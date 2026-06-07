import { redirect } from "next/navigation";
import { createClient } from "@/lib/auth/server";
import { getSubjectsForChat } from "@/server/actions/chat";
import { ChatClient } from "./chat-client";

export default async function ChatPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const subjects = await getSubjectsForChat();

  return <ChatClient subjects={subjects} />;
}
