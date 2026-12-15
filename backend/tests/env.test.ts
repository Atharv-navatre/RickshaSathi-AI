import { describe, expect, it } from 'vitest';
import { parseEnv } from '../src/config/env.js';

describe('Environment configuration validation', () => {
  it('uses safe defaults when optional variables are omitted or empty', () => {
    const env = parseEnv({
      PORT: '',
      NODE_ENV: '',
      GROQ_API_KEY: '',
      GROQ_MODEL: '',
    });

    expect(env.PORT).toBe(3000);
    expect(env.NODE_ENV).toBe('development');
    expect(env.GROQ_API_KEY).toBe('');
    expect(env.GROQ_MODEL).toBe('');
  });

  it('accepts valid custom port and environment', () => {
    const env = parseEnv({
      PORT: '4100',
      NODE_ENV: 'production',
    });

    expect(env.PORT).toBe(4100);
    expect(env.NODE_ENV).toBe('production');
  });

  it('rejects out-of-range PORT values', () => {
    expect(() => parseEnv({ PORT: '70000' })).toThrow(
      /Invalid environment configuration/,
    );
    expect(() => parseEnv({ PORT: 'abc' })).toThrow(
      /Invalid environment configuration/,
    );
  });

  it('rejects unsupported NODE_ENV values', () => {
    expect(() => parseEnv({ NODE_ENV: 'staging' })).toThrow(
      /Invalid environment configuration/,
    );
  });
});
