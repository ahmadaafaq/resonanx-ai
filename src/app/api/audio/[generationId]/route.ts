import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/db";
import { getSignedAudioUrl } from "@/lib/r2";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ generationId: string }> },
) {
  const { userId, orgId } = await auth();

  if (!userId || !orgId) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { generationId } = await params;

  const generation = await prisma.generation.findUnique({
    where: { id: generationId, orgId },
  });

  if (!generation) {
    return new Response("Not found", { status: 404 });
  }

  if (!generation.r2ObjectKey) {
    return new Response("Audio is not available yet", { status: 409 });
  }

  const signedUrl = await getSignedAudioUrl(generation.r2ObjectKey);

  // Log for debugging (only in dev)
  if (process.env.NODE_ENV !== "production") {
    console.log(`[Playback] Fetching generated audio from R2 for ${generationId}: ${signedUrl}`);
  }

  const audioResponse = await fetch(signedUrl);

  if (!audioResponse.ok) {
    console.error(`[Playback] Failed to fetch generated audio from R2: ${audioResponse.status} ${audioResponse.statusText}`);
    return new Response("Failed to fetch audio", { status: 502 });
  }

  const contentType =
    audioResponse.headers.get("content-type") || "audio/wav";
  const contentLength = audioResponse.headers.get("content-length");

  const headers: Record<string, string> = {
    "Content-Type": contentType,
    "Cache-Control": "private, max-age=3600",
  };

  if (contentLength) {
    headers["Content-Length"] = contentLength;
  }

  return new Response(audioResponse.body, { headers });
};
