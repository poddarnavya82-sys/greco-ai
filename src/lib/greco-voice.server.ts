const SPEECH_MODEL = "gemini-3.8-flash-lite-tts";
const LISTEN_MODEL = "gemini-transcribe-1";
const VOICES = { girl: "Leda", boy: "Puck" } as const;

export class VoiceError extends Error {
  constructor(readonly status: number) {
    super(`Gemini voice request failed (${status})`);
  }
}

type GeminiReply = {
  candidates?: { content?: { parts?: { text?: string; inlineData?: { mimeType?: string; data?: string } }[] } }[];
};

async function gemini(model: string, body: unknown): Promise<GeminiReply> {
  const apiKey = process.env["GEMINI_API_KEY"];
  if (!apiKey) throw new VoiceError(500);
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": apiKey }, body: JSON.stringify(body) },
  );
  if (!res.ok) {
    console.error("[greco] Gemini voice error", res.status, (await res.text().catch(() => "")).slice(0, 300));
    throw new VoiceError(res.status);
  }
  return (await res.json()) as GeminiReply;
}

/** Wraps raw 24 kHz mono 16-bit sound in a WAV header so a browser can play it. */
function asWav(pcm: Buffer): Buffer {
  const head = Buffer.alloc(44);
  head.write("RIFF", 0);
  head.writeUInt32LE(36 + pcm.length, 4);
  head.write("WAVEfmt ", 8);
  head.writeUInt32LE(16, 16);
  head.writeUInt16LE(1, 20);
  head.writeUInt16LE(1, 22);
  head.writeUInt32LE(24000, 24);
  head.writeUInt32LE(48000, 28);
  head.writeUInt16LE(2, 32);
  head.writeUInt16LE(16, 34);
  head.write("data", 36);
  head.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([head, pcm]);
}

/** Greco's spoken voice, as a WAV file. */
export async function speakWithGemini(text: string, voice: "girl" | "boy"): Promise<Buffer> {
  const reply = await gemini(SPEECH_MODEL, {
    contents: [{ parts: [{ text }] }],
    generationConfig: {
      responseModalities: ["AUDIO"],
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICES[voice] } } },
    },
  });
  const data = reply.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData?.data;
  if (!data) throw new VoiceError(502);
  const bytes = Buffer.from(data, "base64");
  return bytes.subarray(0, 4).toString("latin1") === "RIFF" ? bytes : asWav(bytes);
}

/** Writes down what was said in a recording. */
export async function transcribeWithGemini(audio: Buffer, mimeType: string): Promise<string> {
  const reply = await gemini(LISTEN_MODEL, {
    contents: [
      {
        parts: [
          { text: "Write down exactly what is said in this recording, in the language it is spoken in. Reply with the spoken words only. If nobody speaks, reply with nothing." },
          { inlineData: { mimeType, data: audio.toString("base64") } },
        ],
      },
    ],
  });
  return (reply.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? "").join("").trim();
}
