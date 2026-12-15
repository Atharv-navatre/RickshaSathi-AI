import { Router } from 'express';
import {
  CreateConversationRequestSchema,
  SendMessageRequestSchema,
  SessionIdParamSchema,
} from '../schemas/conversation.js';
import {
  FinalizeReportRequestSchema,
  UpdateDraftRequestSchema,
} from '../schemas/report.js';
import type { ConversationService } from '../services/conversationService.js';
import type { ReportService } from '../services/reportService.js';

export function createConversationRouter(
  conversationService: ConversationService,
  reportService?: ReportService,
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

  router.patch('/api/v1/conversations/:sessionId/draft', (req, res, next) => {
    try {
      if (!reportService) {
        res.status(501).json({ error: 'Report service unavailable.' });
        return;
      }

      const paramParsed = SessionIdParamSchema.safeParse(req.params);
      if (!paramParsed.success) {
        res.status(400).json({
          error: 'Invalid conversation sessionId.',
          code: 'validation_error',
        });
        return;
      }

      const bodyParsed = UpdateDraftRequestSchema.safeParse(req.body);
      if (!bodyParsed.success) {
        res.status(400).json({
          error:
            bodyParsed.error.issues[0]?.message ?? 'Invalid draft update payload.',
          code: 'validation_error',
        });
        return;
      }

      const result = reportService.updateDraft({
        sessionId: paramParsed.data.sessionId,
        expectedRevision: bodyParsed.data.expectedRevision,
        draft: bodyParsed.data.draft,
        language: bodyParsed.data.language,
      });

      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post(
    '/api/v1/conversations/:sessionId/finalize',
    (req, res, next) => {
      try {
        if (!reportService) {
          res.status(501).json({ error: 'Report service unavailable.' });
          return;
        }

        const paramParsed = SessionIdParamSchema.safeParse(req.params);
        if (!paramParsed.success) {
          res.status(400).json({
            error: 'Invalid conversation sessionId.',
            code: 'validation_error',
          });
          return;
        }

        const bodyParsed = FinalizeReportRequestSchema.safeParse(req.body);
        if (!bodyParsed.success) {
          res.status(400).json({
            error:
              'Explicit confirmation is required before finalizing the report.',
            code: 'confirmation_required',
          });
          return;
        }

        const report = reportService.finalizeReport({
          sessionId: paramParsed.data.sessionId,
          expectedRevision: bodyParsed.data.expectedRevision,
          language: bodyParsed.data.language,
        });

        res.status(200).json(report);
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
