import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/db";
import { getSignedAudioUrl } from "@/lib/r2";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ voiceId: string }> },
) {
  const { userId, orgId } = await auth();

  if (!userId || !orgId) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { voiceId } = await params;

  const voice = await prisma.voice.findUnique({
    where: { id: voiceId },
    select: {
      variant: true,
      orgId: true,
      r2ObjectKey: true,
    },
  });

  if (!voice) {
    return new Response("Not found", { status: 404 });
  }

  if (voice.variant === "CUSTOM" && voice.orgId !== orgId) {
    return new Response("Not found", { status: 404 });
  }

  if (!voice.r2ObjectKey) {
    return new Response("Voice audio is not available yet", { status: 409 });
  }

  const signedUrl = await getSignedAudioUrl(voice.r2ObjectKey);

  // Log for debugging (only in dev)
  if (process.env.NODE_ENV !== "production") {
    console.log(`[Playback] Fetching audio from R2 for voice ${voiceId}: ${signedUrl}`);
  }

  const audioResponse = await fetch(signedUrl);

  if (!audioResponse.ok) {
    console.error(`[Playback] Failed to fetch voice audio from R2: ${audioResponse.status} ${audioResponse.statusText}`);
    return new Response("Failed to fetch voice audio", { status: 502 });
  }

  const contentType =
    audioResponse.headers.get("content-type") || "audio/wav";
  const contentLength = audioResponse.headers.get("content-length");

  const headers: Record<string, string> = {
    "Content-Type": contentType,
    "Cache-Control":
      voice.variant === "SYSTEM"
        ? "public, max-age=86400"
        : "private, max-age=3600",
  };

  if (contentLength) {
    headers["Content-Length"] = contentLength;
  }

  return new Response(audioResponse.body, { headers });
};