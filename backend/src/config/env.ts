import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Always resolves to <repo>/backend/.env regardless of whether the process
 * was launched from the repository root or from the backend workspace.
 */
export const BACKEND_ROOT = path.resolve(__dirname, '../..');
export const BACKEND_ENV_PATH = path.join(BACKEND_ROOT, '.env');

const envSchema = z.object({
  PORT: z.coerce
    .number()
    .int()
    .min(1, 'PORT must be >= 1')
    .max(65535, 'PORT must be <= 65535')
    .default(3000),
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  DEMO_ACCESS_CODE: z.string().optional().default(''),
  STT_PROVIDER: z.enum(['groq', 'sarvam']).default('groq'),
  TTS_PROVIDER: z.enum(['edge', 'sarvam']).default('edge'),
  GROQ_API_KEY: z.string().optional().default(''),
  GROQ_MODEL: z.string().optional().default(''),
  GROQ_STT_MODEL: z.string().optional().default('whisper-large-v3'),
  EDGE_TTS_VOICE_MR: z.string().optional().default('mr-IN-AarohiNeural'),
  EDGE_TTS_VOICE_HI: z.string().optional().default('hi-IN-SwaraNeural'),
  EDGE_TTS_VOICE_EN: z.string().optional().default('en-IN-NeerjaNeural'),
  EDGE_TTS_RATE: z.string().optional().default('+0%'),
  EDGE_TTS_PYTHON: z.string().optional().default(''),
  SARVAM_API_KEY: z.string().optional().default(''),
  SARVAM_STT_MODEL: z.string().optional().default('saaras:v4'),
  SARVAM_TTS_MODEL: z.string().optional().default('bulbul:v4-flash'),
  SARVAM_TTS_SPEAKER_MR: z.string().optional().default('meera_mr_news'),
  SARVAM_TTS_SPEAKER_HI: z.string().optional().default('kavya_hi_conversational'),
  SARVAM_TTS_SPEAKER_EN: z.string().optional().default('simran_en_customer'),
});

export type AppEnv = z.infer<typeof envSchema>;

/**
 * Validates raw environment variables against the application schema.
 * Throws a descriptive error without echoing secret values if validation fails.
 */
export function parseEnv(rawEnv: Record<string, string | undefined>): AppEnv {
  const normalized: Record<string, string | undefined> = { ...rawEnv };
  for (const key of [
    'PORT',
    'NODE_ENV',
    'STT_PROVIDER',
    'TTS_PROVIDER',
    'GROQ_STT_MODEL',
    'EDGE_TTS_VOICE_MR',
    'EDGE_TTS_VOICE_HI',
    'EDGE_TTS_VOICE_EN',
    'EDGE_TTS_RATE',
    'SARVAM_STT_MODEL',
    'SARVAM_TTS_MODEL',
    'SARVAM_TTS_SPEAKER_MR',
    'SARVAM_TTS_SPEAKER_HI',
    'SARVAM_TTS_SPEAKER_EN',
  ]) {
    if (normalized[key] === '') {
      delete normalized[key];
    }
  }

  const parsed = envSchema.safeParse(normalized);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${issues}`);
  }

  return parsed.data;
}

/**
 * Loads backend/.env (if present) and returns validated environment configuration.
 */
export function loadEnv(): AppEnv {
  dotenv.config({ path: BACKEND_ENV_PATH });
  return parseEnv(process.env);
}
