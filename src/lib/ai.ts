/**
 * Elisa — Assistente de IA do Sazam Workspace
 *
 * Integração com Groq via Supabase Edge Function.
 * A chave da API (GROQ_API_KEY) fica protegida no backend e nunca
 * é exposta no frontend. O frontend apenas chama a edge function, que
 * verifica o JWT do usuário, aplica rate limiting, e consulta a API
 * do Groq (compatível com OpenAI).
 */

import { supabase } from "@/lib/supabase";

export type AIAction =
  | "chat"
  | "improve"
  | "summarize"
  | "expand"
  | "correct"
  | "translate"
  | "continue"
  | "rewrite"
  | "write"
  | "report"
  | "contract"
  | "proposal"
  | "presentation"
  | "minutes";

export interface AIRequest {
  action: AIAction;
  prompt: string;
  context?: string;
  history?: { role: string; content: string }[];
}

export interface AIResponse {
  content: string;
  model?: string;
  usage?: { used: number; limit: number };
}

export interface AIError {
  message: string;
  code?: string;
  retryable: boolean;
}

export const AI_MODELS = [
  { id: "groq", label: "Groq (IA na nuvem)", provider: "Groq" },
];

const ACTION_LABELS: Record<AIAction, string> = {
  chat: "Conversar",
  improve: "Melhorar texto",
  summarize: "Resumir",
  expand: "Expandir",
  correct: "Corrigir",
  translate: "Traduzir",
  continue: "Continuar texto",
  rewrite: "Reescrever",
  write: "Escrever texto",
  report: "Criar relatório",
  contract: "Criar contrato",
  proposal: "Criar proposta comercial",
  presentation: "Criar apresentação",
  minutes: "Gerar ata de reunião",
};

// Action instructions — also applied server-side as a safety net
const ACTION_INSTRUCTIONS: Record<AIAction, string> = {
  chat: "",
  improve:
    "Melhore o texto a seguir, tornando-o mais claro, coeso e fluído, mantendo o sentido original. Retorne apenas o texto melhorado, sem comentários.",
  summarize:
    "Resuma o texto a seguir de forma concisa, destacando os pontos principais. Retorne o resumo em formato de lista com os pontos-chave.",
  expand:
    "Expanda o texto a seguir, adicionando contexto, detalhes e exemplos relevantes que enriqueçam o conteúdo. Mantenha o tom e o idioma original.",
  correct:
    "Corrija erros ortográficos e gramaticais do texto a seguir em português brasileiro. Retorne apenas o texto corrigido, sem comentários.",
  translate:
    "Traduza o texto a seguir para inglês. Retorne apenas a tradução, sem comentários.",
  continue:
    "Continue escrevendo o texto a seguir de forma natural, mantendo o tom, estilo e idioma. Retorne apenas a continuação.",
  rewrite:
    "Reescreva completamente o texto a seguir com palavras diferentes, mantendo o sentido original e o idioma português brasileiro. Retorne apenas o texto reescrito.",
  write:
    "Escreva um texto sobre o tema solicitado em português brasileiro, de forma clara, bem estruturada e profissional. Use formatação Markdown com títulos, parágrafos e listas quando apropriado.",
  report:
    "Crie um relatório profissional completo em português brasileiro sobre o tema solicitado. Use a seguinte estrutura em Markdown: # Título do Relatório, ## Resumo Executivo, ## Introdução, ## Análise, ## Conclusões, ## Recomendações.",
  contract:
    "Crie um contrato jurídico completo em português brasileiro. Use formatação Markdown com: # CONTRATO, cláusulas numeradas, seções para partes, objeto, obrigações, prazo, valor, rescisão e foro.",
  proposal:
    "Crie uma proposta comercial completa e persuasiva em português brasileiro. Use formatação Markdown com: # Proposta Comercial, ## Sobre a Empresa, ## Solução Proposta, ## Investimento, ## Prazo, ## Condições.",
  presentation:
    "Crie uma apresentação estruturada em português brasileiro. Use formatação Markdown com: # Título, slides numerados como ## Slide 1, seguidos de bullet points.",
  minutes:
    "Gere uma ata de reunião completa em português brasileiro. Use formatação Markdown com: # ATA DE REUNIÃO, ## Data, ## Participantes, ## Pauta, ## Decisões, ## Ações.",
};

/**
 * Maps edge function error codes to friendly Portuguese messages.
 */
function friendlyError(status: number, body: any): AIError {
  const code = body?.code ?? "";

  switch (code) {
    case "NO_AUTH":
    case "AUTH_EXPIRED":
      return {
        message: "Sua sessão expirou. Faça login novamente para conversar com a Elisa.",
        code,
        retryable: false,
      };

    case "API_KEY_MISSING":
      return {
        message: "A integração com o Groq ainda não foi configurada. Contate o administrador do sistema.",
        code,
        retryable: false,
      };

    case "USER_RATE_LIMIT":
      return {
        message: "Você atingiu o limite de mensagens diárias para a Elisa. Tente novamente amanhã.",
        code,
        retryable: false,
      };

    case "QUOTA_EXCEEDED":
      return {
        message: "A Elisa está recebendo muitas solicitações agora. Tente novamente em alguns minutos.",
        code,
        retryable: true,
      };

    case "GROQ_UNAVAILABLE":
      return {
        message: "Não foi possível conectar ao serviço de IA (Groq). Verifique a conexão e tente novamente.",
        code,
        retryable: true,
      };

    case "GROQ_MODEL_NOT_FOUND":
      return {
        message: "O modelo de IA configurado não está disponível no Groq. Contate o administrador.",
        code,
        retryable: false,
      };

    case "GROQ_TIMEOUT":
      return {
        message: "A Elisa demorou muito para responder. Tente novamente.",
        code,
        retryable: true,
      };

    case "GROQ_ERROR":
    case "GROQ_INVALID_RESPONSE":
    case "GROQ_MAX_TOKENS":
      return {
        message: "Ocorreu um erro ao comunicar com o serviço de IA. Tente novamente.",
        code,
        retryable: true,
      };

    case "EMPTY_RESPONSE":
      return {
        message: "A Elisa não retornou uma resposta. Tente reformular sua mensagem.",
        code,
        retryable: true,
      };

    case "INPUT_TOO_LONG":
      return {
        message: "O texto enviado é muito longo. Reduza o tamanho e tente novamente.",
        code,
        retryable: false,
      };

    case "NO_MESSAGES":
      return {
        message: "Nenhuma mensagem foi enviada. Escreva algo para a Elisa responder.",
        code,
        retryable: false,
      };

    case "INVALID_BODY":
      return {
        message: "Não foi possível processar sua solicitação. Tente novamente.",
        code,
        retryable: false,
      };

    case "INTERNAL_ERROR":
    default:
      if (status >= 500) {
        return {
          message: "A Elisa está temporariamente indisponível. Tente novamente em alguns instantes.",
          code: code || "INTERNAL_ERROR",
          retryable: true,
        };
      }
      return {
        message: body?.error || "Ocorreu um erro inesperado. Tente novamente.",
        code: code || "UNKNOWN",
        retryable: status >= 500,
      };
  }
}

/**
 * Calls the ai-chat edge function with the user's JWT.
 * Returns the response content, model used, and usage info.
 * Throws AIError on any failure — callers should use isAIError() to check.
 */
export async function generateResponse(req: AIRequest): Promise<AIResponse> {
  const { data: sessionData } = await supabase.auth.getSession();
  const accessToken = sessionData.session?.access_token;
  if (!accessToken) {
    throw {
      message: "Sua sessão expirou. Faça login novamente para conversar com a Elisa.",
      code: "AUTH_EXPIRED",
      retryable: false,
    } as AIError;
  }

  // Build messages array from request
  const messages: { role: string; content: string }[] = [];
  if (req.history && req.history.length > 0) {
    for (const m of req.history) {
      if (m.role === "user" || m.role === "assistant") {
        messages.push({ role: m.role, content: m.content });
      }
    }
  }

  if (req.action !== "chat") {
    const contextPrefix = req.context
      ? `Contexto (título do documento): ${req.context}\n\n`
      : "";
    const instruction = ACTION_INSTRUCTIONS[req.action] ?? "";
    messages.push({
      role: "user",
      content: `${instruction}\n\n${contextPrefix}Texto:\n${req.prompt}`,
    });
  } else {
    messages.push({ role: "user", content: req.prompt });
  }

  // Call the edge function
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  const apiUrl = `${supabaseUrl}/functions/v1/ai-chat`;

  let response: Response;
  try {
    response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
        apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
      },
      body: JSON.stringify({
        messages,
        action: req.action,
        context: req.context,
      }),
    });
  } catch {
    throw {
      message: "Não foi possível conectar ao servidor. Verifique sua internet e tente novamente.",
      code: "NETWORK_ERROR",
      retryable: true,
    } as AIError;
  }

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw friendlyError(response.status, errorBody);
  }

  const data = await response.json();
  if (!data.content) {
    throw {
      message: "A Elisa não retornou uma resposta. Tente reformular sua mensagem.",
      code: "EMPTY_RESPONSE",
      retryable: true,
    } as AIError;
  }

  return {
    content: data.content,
    model: data.model,
    usage: data.usage,
  };
}

/**
 * Checks if an error is a friendly AIError (thrown by this module).
 */
export function isAIError(err: unknown): err is AIError {
  return (
    typeof err === "object" &&
    err !== null &&
    "message" in err &&
    "retryable" in err
  );
}

/**
 * Extracts a user-friendly error message from any thrown value.
 */
export function getAIErrorMessage(err: unknown): string {
  if (isAIError(err)) {
    return err.message;
  }
  if (err instanceof Error) {
    return err.message;
  }
  return "Ocorreu um erro ao se comunicar com a Elisa. Tente novamente.";
}

export { ACTION_LABELS };
