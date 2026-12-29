// Access rules for visitors, who have no login: each browser holds a private token.

/** A chat is open to its owner, and a group session to anyone who has it. */
export function canAccessConversation(
  conversation: { owner_token: string; room_code: string | null },
  token: string,
): boolean {
  return conversation.owner_token === token || conversation.room_code !== null;
}

/** Only the person who made a creation can change or delete it. */
export function canEditCreation(creation: { owner_token: string }, token: string): boolean {
  return creation.owner_token === token;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function isUuid(value: string): boolean {
  return UUID.test(value);
}
