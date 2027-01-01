const KEY = "greco.rooms";

/** Codes of the group sessions this browser has joined. */
export function joinedRooms(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(saved) ? saved.filter((c): c is string => typeof c === "string") : [];
  } catch {
    return [];
  }
}

export function rememberRoom(code: string) {
  const codes = [code, ...joinedRooms().filter((c) => c !== code)].slice(0, 30);
  localStorage.setItem(KEY, JSON.stringify(codes));
}
