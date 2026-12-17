import { createClient } from "@supabase/supabase-js";

const supabaseUrl =
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_SUPABASE_URL) ||
  process.env.VITE_SUPABASE_URL ||
  "";

const supabaseAnonKey =
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_SUPABASE_ANON_KEY) ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  "";

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    "Supabase URL ou Anon Key não configuradas nas variáveis de ambiente. Verifique o arquivo .env",
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export const NOT_SAVED_MESSAGE =
  "Não foi salvo: sua sessão expirou ou não tem permissão. Entre de novo no painel e repita.";

/**
 * Confere que a gravação mudou alguma linha. Sem permissão (sessão expirada, sem 2FA, logado
 * que não é admin) o banco não dá erro em update/delete: só não altera nada.
 * Use com `.select("id")` no fim da consulta.
 */
export async function ensureWritten(
  query: PromiseLike<{ data: unknown[] | null; error: { message: string; code?: string } | null }>,
): Promise<void> {
  const { data, error } = await query;
  // 42501 = barrado pelas regras de acesso (RLS) ou sem permissão na tabela
  if (error) throw new Error(error.code === "42501" ? NOT_SAVED_MESSAGE : error.message);
  if (!data || data.length === 0) throw new Error(NOT_SAVED_MESSAGE);
}
