import { z } from 'zod';
import { IncidentDraftSchema, SupportedLanguageSchema } from './incident.js';

export const REPORT_SCHEMA_VERSION = '1.0.0';

export const REPORT_DISCLAIMERS: Record<'mr-IN' | 'hi-IN' | 'en-IN', string> = {
  'mr-IN':
    'हा अहवाल वापरकर्त्याने दिलेल्या आणि पुष्टी केलेल्या माहितीवर आधारित प्राथमिक सारांश आहे. हा अधिकृत विमा दावा, पोलीस अहवाल, कायदेशीर मूल्यांकन किंवा विमा संरक्षणाची हमी नाही.',
  'hi-IN':
    'यह रिपोर्ट उपयोगकर्ता द्वारा दी गई और पुष्टि की गई जानकारी पर आधारित प्रारंभिक सारांश है। यह कोई आधिकारिक बीमा दावा, पुलिस रिपोर्ट, कानूनी मूल्यांकन या बीमा कवरेज की गारंटी नहीं है।',
  'en-IN':
    'This report is a preliminary summary based on information provided and confirmed by the user. It is not an official insurance claim, police report, legal assessment or guarantee of insurance coverage.',
};

export const UpdateDraftRequestSchema = z.object({
  expectedRevision: z.number().int().min(1),
  draft: IncidentDraftSchema,
  language: SupportedLanguageSchema.optional(),
});

export const FinalizeReportRequestSchema = z.object({
  expectedRevision: z.number().int().min(1),
  confirmed: z.literal(true),
  language: SupportedLanguageSchema,
});

export const FinalizedIncidentReportSchema = z.object({
  schemaVersion: z.string(),
  reportId: z.string().uuid(),
  referenceNumber: z.string().regex(/^RSA-\d{8}-[A-F0-9]{8}$/),
  createdAt: z.string(),
  language: SupportedLanguageSchema,
  draftRevision: z.number().int().min(1),
  isRevised: z.boolean(),
  previousReferenceNumber: z.string().nullable(),
  incidentDetails: IncidentDraftSchema,
  confirmation: z.object({
    confirmed: z.literal(true),
    confirmedAt: z.string(),
    statement: z.string(),
  }),
  disclaimer: z.string(),
});

export type FinalizedIncidentReport = z.infer<
  typeof FinalizedIncidentReportSchema
>;
