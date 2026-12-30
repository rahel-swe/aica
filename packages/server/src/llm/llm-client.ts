import OpenAI from 'openai';

type Credentials = {
  CLOUDFLARE_ACCOUNT_ID?: string;
  CLOUDFLARE_API_TOKEN?: string;
};

export function workersAIConfig(env: Credentials = process.env) {
  const accountId = env.CLOUDFLARE_ACCOUNT_ID?.trim();
  const apiToken = env.CLOUDFLARE_API_TOKEN?.trim();
  return accountId && apiToken ? { accountId, apiToken } : null;
}

export class AIUnavailableError extends Error {
  constructor() {
    super('AI is not enabled on this server.');
  }
}

let client: OpenAI | undefined;

export function getAIClient() {
  const config = workersAIConfig();
  if (!config) throw new AIUnavailableError();
  return (client ??= new OpenAI({
    apiKey: config.apiToken,
    baseURL: `https://api.cloudflare.com/client/v4/accounts/${config.accountId}/ai/v1`,
    timeout: 60000,
    maxRetries: 0,
  }));
}

export const LLM_MODEL =
  process.env.CLOUDFLARE_AI_MODEL?.trim() ||
  '@cf/meta/llama-3.3-70b-instruct-fp8-fast';

export type LLMMessage = { role: 'user' | 'assistant'; content: string };

export async function createTextCompletion(
  prompt: string,
  options: { maxTokens?: number; model?: string } = {}
) {
  const response = await getAIClient().chat.completions.create({
    model: options.model || LLM_MODEL,
    messages: [{ role: 'user', content: prompt }],
    max_tokens: options.maxTokens ?? 4096,
  });
  const choice = response.choices[0];
  if (choice?.finish_reason === 'length')
    throw new Error('AI response exceeded its output limit.');
  const content = choice?.message?.content;
  if (!content?.trim()) throw new Error('AI returned an empty response.');
  return content;
}
