import { useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { toast } from "sonner";

/** Mensagem legível para erros vindos do servidor (inclui erros do zod serializados em JSON). */
function messageOf(e: unknown) {
  const raw = e instanceof Error ? e.message : "";
  if (raw.startsWith("[")) {
    try {
      const issues = JSON.parse(raw) as { message?: string }[];
      if (issues[0]?.message) return issues[0].message;
    } catch {
      /* mensagem não era JSON */
    }
  }
  return raw || "Não foi possível salvar o registro.";
}

/**
 * Executa uma gravação mostrando o loading de página, recarrega os dados da rota
 * e exibe um toast de sucesso (ou de erro). Retorna true quando salvou.
 */
export function useSave() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);

  async function run(fn: () => Promise<unknown>, successMessage: string) {
    setSaving(true);
    try {
      await fn();
      await router.invalidate();
      toast.success(successMessage);
      return true;
    } catch (e) {
      toast.error(messageOf(e));
      return false;
    } finally {
      setSaving(false);
    }
  }

  return { saving, run };
}
