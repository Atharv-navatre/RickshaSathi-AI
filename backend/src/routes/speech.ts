import { Router } from 'express';
import multer from 'multer';
import type { SpeechProvider } from '../providers/speechProvider.js';
import { SynthesizeRequestSchema } from '../schemas/conversation.js';
import { SupportedLanguageSchema } from '../schemas/incident.js';

const MAX_AUDIO_BYTES = 2 * 1024 * 1024; // 2 MB (~20s WebM/Opus)

const ALLOWED_AUDIO_MIME_BASES = new Set([
  'audio/webm',
  'audio/ogg',
  'audio/opus',
  'audio/wav',
  'audio/wave',
  'audio/x-wav',
  'audio/mpeg',
  'audio/mp3',
  'audio/mp4',
  'audio/m4a',
  'audio/aac',
]);

function isAllowedAudioMime(mimeType: string): boolean {
  const base = mimeType.split(';')[0]?.trim().toLowerCase() ?? '';
  return ALLOWED_AUDIO_MIME_BASES.has(base);
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_AUDIO_BYTES,
    files: 1,
  },
});

export function createSpeechRouter(speechProvider: SpeechProvider): Router {
  const router = Router();

  router.post(
    '/api/v1/speech/transcribe',
    upload.single('audio'),
    async (req, res, next) => {
      try {
        const file = req.file;
        if (!file || file.buffer.length === 0) {
          res.status(400).json({
            error: 'Audio recording is missing or empty.',
            code: 'invalid_audio',
          });
          return;
        }

        if (!isAllowedAudioMime(file.mimetype)) {
          res.status(400).json({
            error: `Unsupported audio format: ${file.mimetype}`,
            code: 'unsupported_audio_format',
          });
          return;
        }

        const langParsed = SupportedLanguageSchema.safeParse(req.body?.language);
        if (!langParsed.success) {
          res.status(400).json({
            error: 'Invalid or missing language code (mr-IN, hi-IN, en-IN).',
            code: 'validation_error',
          });
          return;
        }

        const result = await speechProvider.transcribe({
          audioBuffer: file.buffer,
          mimeType: file.mimetype,
          language: langParsed.data,
          filename: file.originalname,
        });

        res.status(200).json(result);
      } catch (err) {
        next(err);
      }
    },
  );

  router.post('/api/v1/speech/synthesize', async (req, res, next) => {
    try {
      const parsed = SynthesizeRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: 'Invalid speech synthesis request.',
          code: 'validation_error',
        });
        return;
      }

      const result = await speechProvider.synthesize(parsed.data);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
