import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  addMessage,
  createConversation,
  deleteConversation,
  deleteCreation,
  getAccessibleConversation,
  getCreation,
  getRoomByCode,
  listConversations,
  listCreations,
  listMessages,
  listRooms,
  updateCreation,
} from "./greco.server";

const token = z.string().min(16).max(100);
const name = z.string().trim().min(1).max(40);

export const listConversationsFn = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ token }).parse(d))
  .handler(async ({ data }) => listConversations(data.token));

export const listRoomsFn = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ token, codes: z.array(z.string().max(12)).max(30) }).parse(d))
  .handler(async ({ data }) => listRooms(data.token, data.codes));

export const createConversationFn = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({ token, title: z.string().max(80), group: z.boolean() }).parse(d),
  )
  .handler(async ({ data }) => createConversation(data.token, data.title, data.group));

export const getRoomFn = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ code: z.string().max(12) }).parse(d))
  .handler(async ({ data }) => getRoomByCode(data.code));

export const deleteConversationFn = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ token, id: z.string() }).parse(d))
  .handler(async ({ data }) => {
    await deleteConversation(data.id, data.token);
    return { ok: true };
  });

export const getMessagesFn = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ token, conversationId: z.string() }).parse(d))
  .handler(async ({ data }) => {
    const conv = await getAccessibleConversation(data.conversationId, data.token);
    if (!conv) return [];
    return listMessages(conv.id);
  });

export const getConversationFn = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ token, id: z.string() }).parse(d))
  .handler(async ({ data }) => {
    const conv = await getAccessibleConversation(data.id, data.token);
    return conv ? { id: conv.id, title: conv.title, roomCode: conv.room_code } : null;
  });

export const postMessageFn = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        token,
        name,
        conversationId: z.string(),
        messageId: z.string().uuid(),
        text: z.string().trim().min(1).max(4000),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const conv = await getAccessibleConversation(data.conversationId, data.token);
    if (!conv) return { ok: false };
    await addMessage({
      id: data.messageId,
      conversationId: conv.id,
      role: "user",
      authorName: data.name,
      content: data.text,
    });
    return { ok: true };
  });

export const listCreationsFn = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ token }).parse(d))
  .handler(async ({ data }) => listCreations(data.token));

export const getCreationFn = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ token, id: z.string() }).parse(d))
  .handler(async ({ data }) => getCreation(data.id, data.token));

export const updateCreationFn = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        token,
        id: z.string(),
        title: z.string().max(200),
        data: z.record(z.string(), z.unknown()),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const updated = await updateCreation(data.id, data.token, data.title, data.data);
    return { ok: updated !== null };
  });

export const deleteCreationFn = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ token, id: z.string() }).parse(d))
  .handler(async ({ data }) => {
    await deleteCreation(data.id, data.token);
    return { ok: true };
  });
