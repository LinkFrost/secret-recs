import { MediaCover } from "~/components/recommendations/MediaCover";
import { MediaTypeBadge } from "~/components/recommendations/MediaTypeBadge";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "~/components/ui/item";
import { type MediaType } from "~/utils/recommendationUtils";

type MediaSummaryProps = {
  title: string;
  type: MediaType;
  imageUrl: string | null;
  releaseYear: number | null;
  creator?: string | null;
};

export const MediaSummary = ({
  title,
  type,
  imageUrl,
  releaseYear,
  creator,
}: MediaSummaryProps) => (
  <Item variant="outline">
    <ItemMedia className="w-12">
      <MediaCover src={imageUrl} title={title} type={type} className="w-12" />
    </ItemMedia>

    <ItemContent>
      <ItemTitle>{title}</ItemTitle>

      <ItemDescription>
        {[releaseYear, creator].filter(Boolean).join(" · ")}
      </ItemDescription>
    </ItemContent>

    <MediaTypeBadge type={type} />
  </Item>
);
