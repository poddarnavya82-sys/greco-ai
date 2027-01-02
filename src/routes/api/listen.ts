import { createFileRoute } from "@tanstack/react-router";

const MAX_BYTES = 4_000_000;

// Turns a short microphone recording into text, for browsers that cannot listen themselves.
export const Route = createFileRoute("/api/listen")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const mimeType = (request.headers.get("content-type") ?? "").split(";")[0]?.trim() ?? "";
        if (!mimeType.startsWith("audio/")) return Response.json({ error: "Invalid request" }, { status: 400 });
        const audio = Buffer.from(await request.arrayBuffer());
        if (audio.length < 1000 || audio.length > MAX_BYTES)
          return Response.json({ error: "Invalid recording" }, { status: 400 });
        const { transcribeWithGemini, VoiceError } = await import("@/lib/greco-voice.server");
        try {
          return Response.json({ text: await transcribeWithGemini(audio, mimeType) });
        } catch (error) {
          const status = error instanceof VoiceError && error.status === 429 ? 429 : 502;
          return Response.json({ error: "Greco could not listen" }, { status });
        }
      },
    },
  },
});
