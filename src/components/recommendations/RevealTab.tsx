import { RevealView } from "~/components/recommendations/RevealView";
import { listRevealedRecommendations } from "~/server/recommendations/queries";

type RevealTabProps = {
  event: { id: string; recommendersRevealedAt: Date | null };
};

export const RevealTab = async ({ event }: RevealTabProps) => {
  const items = await listRevealedRecommendations(event);

  return <RevealView eventId={event.id} items={items} />;
};
