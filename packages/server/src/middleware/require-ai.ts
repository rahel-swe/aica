import type { RequestHandler } from 'express';
import { AIUnavailableError, workersAIConfig } from '../llm/llm-client';

// Run after authentication, before streaming headers or recording a question.
export const requireAI: RequestHandler = (_req, _res, next) => {
  next(workersAIConfig() ? undefined : new AIUnavailableError());
};
