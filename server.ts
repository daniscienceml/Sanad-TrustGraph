import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_ID = (process.env.SANAD_MODEL || '').trim() || 'gemini-helium';

const isProduction = process.env.NODE_ENV === 'production';

function getAssistantClient(): GoogleGenAI | null {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const requestSchema = z.object({
  mode: z.enum(['ask', 'check_claim', 'extract_facts']),
  language: z.enum(['en', 'ur', 'zh']),
  systemInstruction: z.string().min(10).max(6000),
  payload: z.string().min(1).max(18000),
  responseSchema: z.record(z.string(), z.unknown()),
});

const askOutputSchema = z.object({
  answerText: z.string(),
  claims: z.array(
    z.object({
      text: z.string(),
      factIds: z.array(z.string()),
      sourceIds: z.array(z.string()),
      status: z.enum(['verified', 'alumni_reported', 'needs_review', 'disputed']),
    }),
  ),
  unsupportedParts: z.array(z.string()),
  followUpQuestions: z.array(z.string()),
  confidenceNote: z.string(),
  canVerify: z.boolean(),
});

const claimOutputSchema = z.object({
  verdict: z.enum(['supported', 'contradicted', 'cannot_verify']),
  riskScore: z.number().min(0).max(100),
  summary: z.string(),
  redFlagReasons: z.array(
    z.object({
      id: z.string(),
      explanation: z.string(),
    }),
  ),
  officialSummary: z.string(),
  citedFactIds: z.array(z.string()),
  citedSourceIds: z.array(z.string()),
  nextSteps: z.array(z.string()),
});

const extractOutputSchema = z.object({
  candidateFacts: z.array(
    z.object({
      entity: z.string(),
      relation: z.string(),
      value: z.string(),
      supportingQuote: z.string(),
    }),
  ),
  summary: z.string(),
});

function validateOutputByMode(mode: 'ask' | 'check_claim' | 'extract_facts', data: unknown) {
  if (mode === 'ask') return askOutputSchema.safeParse(data);
  if (mode === 'check_claim') return claimOutputSchema.safeParse(data);
  return extractOutputSchema.safeParse(data);
}

function parseJsonSafely(raw: string): { ok: true; data: unknown } | { ok: false } {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false };
  try {
    return { ok: true, data: JSON.parse(trimmed) };
  } catch {
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return { ok: true, data: JSON.parse(trimmed.slice(start, end + 1)) };
      } catch {
        return { ok: false };
      }
    }
    return { ok: false };
  }
}

async function runAssistantCall(
  client: GoogleGenAI,
  systemInstruction: string,
  payload: string,
  responseSchema: Record<string, unknown>,
): Promise<string> {
  const interaction = await client.interactions.create({
    model: MODEL_ID,
    system_instruction: systemInstruction,
    input: payload,
    generation_config: { thinking_level: 'low' },
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: responseSchema,
    },
  });
  return interaction.output_text || '';
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '128kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      assistantConfigured: Boolean((process.env.GEMINI_API_KEY || '').trim()),
    });
  });

  app.post('/api/assistant', async (req: Request, res: Response) => {
    const parsed = requestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'INVALID_REQUEST',
        message: 'The request could not be validated.',
      });
      return;
    }

    const client = getAssistantClient();
    if (!client) {
      res.status(503).json({
        error: 'ASSISTANT_UNAVAILABLE',
        message: 'Live assistant is currently unavailable. Showing retrieved records only.',
      });
      return;
    }

    const { mode, systemInstruction, payload, responseSchema } = parsed.data;

    let attempts = 0;
    let lastRaw = '';
    while (attempts < 2) {
      attempts += 1;
      try {
        const promptInput =
          attempts === 1
            ? payload
            : `${payload}\n\nYour previous reply did not match the required JSON schema. Return strictly valid JSON matching the schema with no extra prose.`;
        lastRaw = await runAssistantCall(client, systemInstruction, promptInput, responseSchema);
        const jsonParsed = parseJsonSafely(lastRaw);
        if (!jsonParsed.ok) continue;

        const validated = validateOutputByMode(mode, jsonParsed.data);
        if (validated.success) {
          res.json({ ok: true, data: validated.data });
          return;
        }
      } catch (err: unknown) {
        const status =
          typeof err === 'object' && err !== null && 'status' in err
            ? Number((err as { status?: number }).status)
            : 0;
        if (status === 429) {
          res.status(429).json({
            error: 'RATE_LIMITED',
            message: 'The assistant is busy right now. Showing retrieved records only.',
          });
          return;
        }
        if (status === 400 || status === 401 || status === 403) {
          res.status(503).json({
            error: 'ASSISTANT_UNAVAILABLE',
            message: 'Live assistant is currently unavailable. Showing retrieved records only.',
          });
          return;
        }
        if (attempts >= 2) {
          res.status(502).json({
            error: 'ASSISTANT_ERROR',
            message: 'Could not reach the assistant service. Showing retrieved records only.',
          });
          return;
        }
      }
    }

    res.status(502).json({
      error: 'MALFORMED_RESPONSE',
      message: 'Received an unexpected reply format. Showing retrieved records only.',
      debugLength: lastRaw.length,
    });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: false,
        hmr: false,
        watch: null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sanad server listening on port ${PORT}`);
  });
}

startServer().catch(() => {
  console.error('Sanad server failed to start.');
  process.exit(1);
});
