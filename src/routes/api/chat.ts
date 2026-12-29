import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import type { ChatEvent } from "@/lib/greco-types";

const bodySchema = z.object({
  token: z.string().min(16).max(100),
  name: z.string().trim().min(1).max(40),
  conversationId: z.string().uuid(),
  messageId: z.string().uuid(),
  text: z.string().trim().min(1).max(4000),
});

// Streams Greco's reply to the chat screen as one JSON event per line.
export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const parsed = bodySchema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return Response.json({ error: "Invalid request" }, { status: 400 });
        const { runGreco } = await import("@/lib/greco-agent.server");
        const encoder = new TextEncoder();
        const stream = new ReadableStream<Uint8Array>({
          async start(controller) {
            let open = true;
            const emit = (event: ChatEvent) => {
              if (!open) return;
              try {
                controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
              } catch {
                open = false; // The reader left; Greco still finishes and saves the reply.
              }
            };
            try {
              await runGreco({ ...parsed.data, emit });
            } catch (error) {
              console.error("[greco] unexpected failure", error);
              emit({ t: "error", message: "Greco tripped over a snowball. Please try again." });
            }
            if (open) {
              try {
                controller.close();
              } catch {
                /* already closed */
              }
            }
          },
        });
        return new Response(stream, {
          headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" },
        });
      },
    },
  },
});
