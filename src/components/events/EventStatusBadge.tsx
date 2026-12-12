import { Badge } from "~/components/ui/badge";
import { eventStatusLabels, type EventStatus } from "~/utils/eventUtils";

type EventStatusBadgeProps = {
  status: EventStatus;
  revealed?: boolean;
};

export const EventStatusBadge = ({
  status,
  revealed = false,
}: EventStatusBadgeProps) => (
  <>
    {status === "open" && (
      <Badge variant="secondary">{eventStatusLabels.open}</Badge>
    )}

    {status === "drawn" && (
      <Badge className="bg-festive text-festive-foreground">
        {eventStatusLabels.drawn}
      </Badge>
    )}

    {status === "completed" && (
      <Badge variant="outline">{eventStatusLabels.completed}</Badge>
    )}

    {revealed && (
      <Badge className="bg-gold text-gold-foreground">Revealed</Badge>
    )}
  </>
);
