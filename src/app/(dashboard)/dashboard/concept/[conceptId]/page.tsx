import { redirect } from "next/navigation";
import { getConceptDetail } from "@/server/actions/recall";
import { ConceptView } from "./concept-view";

export default async function ConceptPage({ params }: { params: Promise<{ conceptId: string }> }) {
  const { conceptId } = await params;
  const data = await getConceptDetail(conceptId);

  if (!data) {
    redirect("/dashboard");
  }

  return <ConceptView concept={data.concept} knowledgeState={data.knowledgeState} />;
}
