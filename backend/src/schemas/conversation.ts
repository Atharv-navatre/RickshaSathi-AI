import { z } from 'zod';
import { IncidentDraftSchema, SupportedLanguageSchema } from './incident.js';

export const MAX_USER_MESSAGE_LENGTH = 1000;

export const ConversationStatusSchema = z.enum([
  'collecting',
  'needs_clarification',
  'safety_pause',
  'ready_for_review',
]);
export type ConversationStatus = z.infer<typeof ConversationStatusSchema>;

export const SafetyStatusSchema = z.enum([
  'normal',
  'possible_injury',
  'immediate_danger',
]);
export type SafetyStatus = z.infer<typeof SafetyStatusSchema>;

export const CreateConversationRequestSchema = z.object({
  language: SupportedLanguageSchema.default('mr-IN'),
});

export const SessionIdParamSchema = z.object({
  sessionId: z.string().uuid('Invalid sessionId'),
});

export const SendMessageRequestSchema = z.object({
  messageId: z.string().trim().min(1).max(128),
  message: z
    .string()
    .trim()
    .min(1, 'Message cannot be empty')
    .max(
      MAX_USER_MESSAGE_LENGTH,
      `Message must be at most ${MAX_USER_MESSAGE_LENGTH} characters`,
    ),
  language: SupportedLanguageSchema,
});

export const StructuredModelOutputSchema = z.object({
  assistantMessage: z.string().trim().min(1).max(1200),
  incidentDraft: IncidentDraftSchema,
  missingFields: z.array(z.string()).default([]),
  conversationStatus: ConversationStatusSchema,
  safetyStatus: SafetyStatusSchema,
});

export type StructuredModelOutput = z.infer<typeof StructuredModelOutputSchema>;

export const SynthesizeRequestSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, 'Text cannot be empty')
    .max(1200, 'Text must be at most 1200 characters'),
  language: SupportedLanguageSchema,
});
