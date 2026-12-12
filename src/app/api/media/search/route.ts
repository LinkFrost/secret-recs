import { type NextRequest } from "next/server";

import { getCurrentUser } from "~/server/auth/currentUser";
import { searchMedia } from "~/server/media";
import { MediaUnavailableError } from "~/server/media/shared";
import { mediaSearchParamsSchema } from "~/utils/mediaUtils";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();

  if (!user) return Response.json({ results: [] }, { status: 401 });

  const params = mediaSearchParamsSchema.safeParse(
    Object.fromEntries(request.nextUrl.searchParams),
  );

  if (!params.success) return Response.json({ results: [] }, { status: 400 });

  try {
    const results = await searchMedia(params.data.type, params.data.q);

    return Response.json({ results });
  } catch (error) {
    if (!(error instanceof MediaUnavailableError)) console.error(error);

    return Response.json({ results: [] }, { status: 503 });
  }
}
