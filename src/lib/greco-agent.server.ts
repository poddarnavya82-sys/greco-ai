}
  const isRoom = conv.room_code !== null;
  await addMessage({
    id: opts.messageId,
    conversationId: conv.id,
    role: "user",
    authorName: name,
    content: opts.text,
  });
  if (conv.title === "New chat") await renameConversation(conv.id, opts.text.slice(0, 60));

  const [history, creations] = await Promise.all([listMessages(conv.id, 24), listCreations(token)]);
  const contents: GeminiContent[] = history.map((m) => {
    if (m.role === "assistant") {
      const madeText = m.creations
        .map((c) => `\n(Made ${KIND_LABEL[c.kind]} "${c.title}", id: ${c.id})`)
        .join("");
      return { role: "model", parts: [{ text: m.content + madeText }] };
    }
    return {
      role: "user",
      parts: [{ text: isRoom ? `[${m.authorName}] ${m.content}` : m.content }],
    };
  });

  const model = process.env["GEMINI_MODEL"] || GEMINI_MODEL;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`;

  let reply = "";
  const made: CreationSummary[] = [];
  let failure: string | null = null;

  try {
    for (let step = 0; step < 6; step++) {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: instructions(name, creations, isRoom) }] },
          contents,
          tools: [{ functionDeclarations }],
          generationConfig: { temperature: 0.7 },
        }),
      });

      if (!res.ok || !res.body) {
        const bodyText = await res.text().catch(() => "");
        console.error("[greco] Gemini error", res.status, bodyText.slice(0, 300));
        throw new GeminiHttpError(res.status, bodyText);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      const modelParts: GeminiPart[] = [];
      const calls: GeminiFunctionCall[] = [];

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line.startsWith("data:")) continue;
          const payload = line.slice(5).trim();
          if (!payload || payload === "[DONE]") continue;
          let chunk: GeminiChunk;
          try {
            chunk = JSON.parse(payload) as GeminiChunk;
          } catch {
            continue;
          }
          const parts = chunk.candidates?.[0]?.content?.parts ?? [];
          for (const part of parts) {
            if ("text" in part && typeof part.text === "string" && part.text.length > 0) {
              reply += part.text;
              emit({ t: "delta", text: part.text });
              modelParts.push(part);
            } else if ("functionCall" in part && part.functionCall) {
              emit({
                t: "status",
                label: TOOL_STATUS[part.functionCall.name] ?? "Greco is working…",
              });
              calls.push(part.functionCall);
              modelParts.push(part);
            }
          }
        }
      }

      if (calls.length === 0) break;

      contents.push({ role: "model", parts: modelParts });
      const responseParts: GeminiPart[] = [];
      for (const call of calls) {
        const result = await runTool(call.name, call.args, token);
        if (result.creation) {
          const creation = result.creation;
          const at = made.findIndex((m) => m.id === creation.id);
          if (at >= 0) made[at] = creation;
          else made.push(creation);
          emit({ t: "creation", creation });
        }
        responseParts.push({
          functionResponse: { name: call.name, response: result.output },
        });
      }
      contents.push({ role: "user", parts: responseParts });

      if (reply) {
        reply += "\n\n";
        emit({ t: "delta", text: "\n\n" });
      }
    }
  } catch (error) {
    console.error("[greco] chat failed", error);
    failure = friendlyError(error);
  }

  reply = reply.trim();
  if (!reply && made.length > 0) reply = "All done! Your creation is ready to open. 💚";
  if (reply || made.length > 0) {
    const messageId = await addMessage({
      conversationId: conv.id,
      role: "assistant",
      authorName: "Greco",
      content: reply,
      docIds: made.map((m) => m.id),
    });
    if (failure) emit({ t: "error", message: failure });
    emit({ t: "done", messageId });
    return;
  }
  emit({ t: "error", message: failure ?? "Greco had nothing to say. Please try again." });
}