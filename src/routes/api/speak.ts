import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const bodySchema = z.object({
  text: z.string().trim().min(1).max(900),
  voice: z.enum(["girl", "boy"]),
});

// Greco's voice for phones and browsers that cannot read aloud themselves.
export const Route = createFileRoute("/api/speak")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const parsed = bodySchema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return Response.json({ error: "Invalid request" }, { status: 400 });
        const { speakWithGemini, VoiceError } = await import("@/lib/greco-voice.server");
        try {
          const wav = await speakWithGemini(parsed.data.text, parsed.data.voice);
          return new Response(new Uint8Array(wav), {
            headers: { "content-type": "audio/wav", "cache-control": "no-store" },
          });
        } catch (error) {
          const status = error instanceof VoiceError && error.status === 429 ? 429 : 502;
          return Response.json({ error: "Greco could not speak" }, { status });
        }
      },
    },
  },
});
