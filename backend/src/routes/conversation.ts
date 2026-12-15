import { Router } from 'express';
import {
  CreateConversationRequestSchema,
  SendMessageRequestSchema,
  SessionIdParamSchema,
} from '../schemas/conversation.js';
import type { ConversationService } from '../services/conversationService.js';

export function createConversationRouter(
  conversationService: ConversationService,
): Router {
  const router = Router();

  router.post('/api/v1/conversations', (req, res, next) => {
    try {
      const parsed = CreateConversationRequestSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        res.status(400).json({
          error: 'Invalid conversation creation request.',
          code: 'validation_error',
        });
        return;
      }

      const result = conversationService.createConversation(parsed.data.language);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post(
    '/api/v1/conversations/:sessionId/messages',
    async (req, res, next) => {
      try {
        const paramParsed = SessionIdParamSchema.safeParse(req.params);
        if (!paramParsed.success) {
          res.status(400).json({
            error: 'Invalid conversation sessionId.',
            code: 'validation_error',
          });
          return;
        }

        const bodyParsed = SendMessageRequestSchema.safeParse(req.body);
        if (!bodyParsed.success) {
          res.status(400).json({
            error:
              bodyParsed.error.issues[0]?.message ??
              'Invalid message payload.',
            code: 'validation_error',
          });
          return;
        }

        const result = await conversationService.processMessage({
          sessionId: paramParsed.data.sessionId,
          messageId: bodyParsed.data.messageId,
          message: bodyParsed.data.message,
          language: bodyParsed.data.language,
        });

        res.status(200).json(result);
      } catch (err) {
        next(err);
      }
    },
  );

  router.delete('/api/v1/conversations/:sessionId', (req, res, next) => {
    try {
      const paramParsed = SessionIdParamSchema.safeParse(req.params);
      if (!paramParsed.success) {
        res.status(400).json({
          error: 'Invalid conversation sessionId.',
          code: 'validation_error',
        });
        return;
      }

      const deleted = conversationService.deleteConversation(
        paramParsed.data.sessionId,
      );
      if (!deleted) {
        res.status(404).json({
          error: 'Conversation session not found.',
          code: 'session_not_found',
        });
        return;
      }

      res.status(200).json({ deleted: true });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
