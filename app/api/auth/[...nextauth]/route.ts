import { handlers } from "@/auth";

// Única API route de esta fase: el protocolo OAuth de Google la exige.
// Todo lo demás son Server Actions ('use server'), no API routes.
export const { GET, POST } = handlers;
