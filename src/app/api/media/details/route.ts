import { type NextRequest } from "next/server";

import { getCurrentUser } from "~/server/auth/currentUser";
import { getMediaDetails } from "~/server/media";
import { MediaUnavailableError } from "~/server/media/shared";
import { mediaDetailsParamsSchema } from "~/utils/mediaUtils";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();

  if (!user) return Response.json({ details: null }, { status: 401 });

  const params = mediaDetailsParamsSchema.safeParse(
    Object.fromEntries(request.nextUrl.searchParams),
  );

  if (!params.success) return Response.json({ details: null }, { status: 400 });

  try {
    const details = await getMediaDetails(params.data.type, params.data.id);

    return Response.json({ details });
  } catch (error) {
    if (!(error instanceof MediaUnavailableError)) console.error(error);

    return Response.json({ details: null }, { status: 503 });
  }
}
