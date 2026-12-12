import { Badge } from "~/components/ui/badge";
import {
  eventStatuses,
  eventStatusLabels,
  type EventStatus,
} from "~/utils/eventUtils";
import { cn } from "~/utils/tailwindUtils";

export const PhaseStepper = ({ status }: { status: EventStatus }) => {
  const currentIndex = eventStatuses.indexOf(status);

  return (
    <ol className="flex flex-wrap items-center gap-2">
      {eventStatuses.map((step, index) => (
        <li key={step} className="flex items-center gap-2">
          <Badge
            variant={index === currentIndex ? "default" : "outline"}
            className={cn(index > currentIndex && "text-muted-foreground")}
          >
            {eventStatusLabels[step]}
          </Badge>

          {index < eventStatuses.length - 1 && (
            <span aria-hidden className="text-muted-foreground">
              →
            </span>
          )}
        </li>
      ))}
    </ol>
  );
};
