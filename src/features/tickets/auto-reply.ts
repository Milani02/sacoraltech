import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Resposta automática enviada ao cliente assim que um ticket é aberto,
 * assinada por uma atendente. Para desligar, mude `enabled` para false
 * (ou ajuste o texto/período para o próximo aviso).
 */
const AUTO_REPLY = {
  enabled: true,
  /** E-mail do perfil (atendente) que assina a mensagem — Tatiane Bigheti. */
  authorEmail: "cr@biodinamica.com.br",
  body: "AVISO RECESSO FIM DE ANO A PARTIR 14/12/26 COM RETORNO EM 04/01/27.",
  /** Deixa de enviar a partir desta data (retorno do recesso). */
  until: new Date("2027-01-04T00:00:00-03:00"),
};

/**
 * Publica a mensagem automática no ticket recém-criado. Usa o client
 * service_role porque a mensagem é de autoria da atendente (o RLS só deixa
 * inserir como o próprio usuário). Nunca falha a abertura do ticket:
 * erros só são registrados no log.
 */
export async function sendAutoReply(ticketId: string): Promise<void> {
  if (!AUTO_REPLY.enabled || Date.now() >= AUTO_REPLY.until.getTime()) return;

  const admin = createAdminClient();
  if (!admin) {
    console.error("sendAutoReply: SUPABASE_SERVICE_ROLE_KEY não configurada.");
    return;
  }

  const { data: author } = await admin
    .from("profiles")
    .select("id")
    .eq("email", AUTO_REPLY.authorEmail)
    .eq("is_active", true)
    .maybeSingle();
  if (!author) {
    console.error("sendAutoReply: atendente não encontrada:", AUTO_REPLY.authorEmail);
    return;
  }

  const { error } = await admin.from("ticket_messages").insert({
    ticket_id: ticketId,
    author_id: author.id,
    body: AUTO_REPLY.body,
    is_internal: false,
  });
  if (error) {
    console.error("sendAutoReply insert failed:", error);
    return;
  }

  // Mensagem pública de staff dispara o gatilho que põe o ticket em
  // "Aguardando cliente"; o aviso automático não conta como atendimento,
  // então o ticket volta para "Novo".
  const { error: statusError } = await admin
    .from("tickets")
    .update({ status: "new" })
    .eq("id", ticketId);
  if (statusError) console.error("sendAutoReply status reset failed:", statusError);
}
