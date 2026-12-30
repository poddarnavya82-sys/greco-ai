import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Json } from "@/integrations/supabase/types";
import { canAccessConversation, canEditCreation, isUuid } from "./greco-access";
import {
  isKind,
  type ChatMessage,
  type Conversation,
  type Creation,
  type CreationSummary,
  type Kind,
} from "./greco-types";

type ConvRow = { id: string; title: string; room_code: string | null; updated_at: string };

function toConversation(row: ConvRow): Conversation {
  return { id: row.id, title: row.title, roomCode: row.room_code, updatedAt: row.updated_at };
}

function toSummary(row: { id: string; kind: string; title: string; updated_at: string }): CreationSummary {
  return {
    id: row.id,
    kind: isKind(row.kind) ? row.kind : "notes",
    title: row.title,
    updatedAt: row.updated_at,
  };
}

function roomCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(bytes, (b) => alphabet[b % alphabet.length] ?? "A").join("");
}

export async function listConversations(token: string): Promise<Conversation[]> {
  const { data, error } = await supabaseAdmin
    .from("conversations")
    .select("id,title,room_code,updated_at")
    .eq("owner_token", token)
    .is("room_code", null)
    .order("updated_at", { ascending: false })
    .limit(100);
  if (error) throw new Error(error.message);
  return data.map(toConversation);
}

export async function listRooms(token: string, codes: string[]): Promise<Conversation[]> {
  const own = await supabaseAdmin
    .from("conversations")
    .select("id,title,room_code,updated_at")
    .eq("owner_token", token)
    .not("room_code", "is", null)
    .order("updated_at", { ascending: false })
    .limit(50);
  if (own.error) throw new Error(own.error.message);
  const rows: ConvRow[] = [...own.data];
  if (codes.length > 0) {
    const joined = await supabaseAdmin
      .from("conversations")
      .select("id,title,room_code,updated_at")
      .in("room_code", codes.slice(0, 30));
    if (joined.error) throw new Error(joined.error.message);
    for (const row of joined.data) if (!rows.some((r) => r.id === row.id)) rows.push(row);
  }
  return rows.map(toConversation);
}

export async function createConversation(
  token: string,
  title: string,
  group: boolean,
): Promise<Conversation> {
  const { data, error } = await supabaseAdmin
    .from("conversations")
    .insert({
      owner_token: token,
      title: title.trim() || (group ? "Group session" : "New chat"),
      room_code: group ? roomCode() : null,
    })
    .select("id,title,room_code,updated_at")
    .single();
  if (error) throw new Error(error.message);
  return toConversation(data);
}

export async function getRoomByCode(code: string): Promise<Conversation | null> {
  const { data, error } = await supabaseAdmin
    .from("conversations")
    .select("id,title,room_code,updated_at")
    .eq("room_code", code.trim().toUpperCase())
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? toConversation(data) : null;
}

/** Returns the conversation only when this visitor may read and write in it. */
export async function getAccessibleConversation(id: string, token: string) {
  if (!isUuid(id)) return null;
  const { data, error } = await supabaseAdmin
    .from("conversations")
    .select("id,title,room_code,owner_token")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data || !canAccessConversation(data, token)) return null;
  return data;
}

export async function deleteConversation(id: string, token: string): Promise<void> {
  if (!isUuid(id)) return;
  const { error } = await supabaseAdmin
    .from("conversations")
    .delete()
    .eq("id", id)
    .eq("owner_token", token);
  if (error) throw new Error(error.message);
}

export async function listMessages(conversationId: string, limit = 200): Promise<ChatMessage[]> {
  const { data, error } = await supabaseAdmin
    .from("messages")
    .select("id,role,author_name,content,doc_ids,created_at")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  const rows = data.reverse();
  const ids = [...new Set(rows.flatMap((r) => r.doc_ids))];
  const summaries = new Map<string, CreationSummary>();
  if (ids.length > 0) {
    const docs = await supabaseAdmin
      .from("creations")
      .select("id,kind,title,updated_at")
      .in("id", ids);
    if (docs.error) throw new Error(docs.error.message);
    for (const d of docs.data) summaries.set(d.id, toSummary(d));
  }
  return rows.map((r) => ({
    id: r.id,
    role: r.role === "assistant" ? "assistant" : "user",
    authorName: r.author_name,
    content: r.content,
    creations: r.doc_ids.flatMap((id) => {
      const s = summaries.get(id);
      return s ? [s] : [];
    }),
    createdAt: r.created_at,
  }));
}

export async function addMessage(input: {
  id?: string;
  conversationId: string;
  role: "user" | "assistant";
  authorName: string;
  content: string;
  docIds?: string[];
}): Promise<string> {
  const { data, error } = await supabaseAdmin
    .from("messages")
    .insert({
      ...(input.id ? { id: input.id } : {}),
      conversation_id: input.conversationId,
      role: input.role,
      author_name: input.authorName,
      content: input.content,
      doc_ids: input.docIds ?? [],
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  await supabaseAdmin
    .from("conversations")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", input.conversationId);
  return data.id;
}

export async function renameConversation(id: string, title: string): Promise<void> {
  await supabaseAdmin.from("conversations").update({ title }).eq("id", id);
}

export async function listCreations(token: string): Promise<CreationSummary[]> {
  const { data, error } = await supabaseAdmin
    .from("creations")
    .select("id,kind,title,updated_at")
    .eq("owner_token", token)
    .order("updated_at", { ascending: false })
    .limit(200);
  if (error) throw new Error(error.message);
  return data.map(toSummary);
}

export async function getCreation(id: string, token: string): Promise<Creation | null> {
  if (!isUuid(id)) return null;
  const { data, error } = await supabaseAdmin
    .from("creations")
    .select("id,kind,title,data,updated_at,owner_token")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  return { ...toSummary(data), data: data.data, editable: canEditCreation(data, token) };
}

/** Creates a creation, or replaces the visitor's own existing one when replaceId is theirs. */
export async function saveCreation(input: {
  token: string;
  kind: Kind;
  title: string;
  data: unknown;
  replaceId?: string | null;
}): Promise<CreationSummary> {
  const title = input.title.trim() || "Untitled";
  if (input.replaceId) {
    const existing = await getCreation(input.replaceId, input.token);
    if (existing?.editable && existing.kind === input.kind) {
      const updated = await updateCreation(existing.id, input.token, title, input.data);
      if (updated) return updated;
    }
  }
  const { data, error } = await supabaseAdmin
    .from("creations")
    .insert({ owner_token: input.token, kind: input.kind, title, data: input.data as { [key: string]: Json } })
    .select("id,kind,title,updated_at")
    .single();
  if (error) throw new Error(error.message);
  return toSummary(data);
}

export async function updateCreation(
  id: string,
  token: string,
  title: string,
  data: unknown,
): Promise<CreationSummary | null> {
  if (!isUuid(id)) return null;
  const res = await supabaseAdmin
    .from("creations")
    .update({ title: title.trim() || "Untitled", data: data as { [key: string]: Json }, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("owner_token", token)
    .select("id,kind,title,updated_at")
    .maybeSingle();
  if (res.error) throw new Error(res.error.message);
  return res.data ? toSummary(res.data) : null;
}

export async function deleteCreation(id: string, token: string): Promise<void> {
  if (!isUuid(id)) return;
  const { error } = await supabaseAdmin.from("creations").delete().eq("id", id).eq("owner_token", token);
  if (error) throw new Error(error.message);
}
