import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth as getAdminAuth, DecodedIdToken } from 'firebase-admin/auth';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load Firebase config safely from firebase-applet-config.json
const firebaseConfigPath = path.resolve(__dirname, 'firebase-applet-config.json');
let firebaseProjectId = '';
if (fs.existsSync(firebaseConfigPath)) {
  const rawConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf8'));
  firebaseProjectId = typeof rawConfig.projectId === 'string' ? rawConfig.projectId : '';
}

const adminApp = getApps().length
  ? getApp()
  : initializeApp(firebaseProjectId ? { projectId: firebaseProjectId } : undefined);
const adminAuth = getAdminAuth(adminApp);

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured in server secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface AuthenticatedRequest extends Request {
  firebaseUser?: DecodedIdToken;
}

async function verifyFirebaseToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing or invalid Authorization Bearer token.' });
    return;
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken || idToken.length > 8192) {
    res.status(401).json({ error: 'Malformed Firebase ID token.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    if (decoded.email_verified === false) {
      res.status(403).json({ error: 'Verified email address is required.' });
      return;
    }
    req.firebaseUser = decoded;
    next();
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Token verification failed.';
    res.status(401).json({ error: `Unauthorized: ${msg}` });
  }
}

function isNonEmptyString(val: unknown, maxLen: number): val is string {
  return typeof val === 'string' && val.trim().length > 0 && val.length <= maxLen;
}

function safeJsonTruncate(obj: unknown, maxChars: number): string {
  const raw = JSON.stringify(obj);
  if (!raw) return '{}';
  return raw.length > maxChars ? raw.slice(0, maxChars) + '...[truncated]' : raw;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '512kb' }));

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'driveiq-crm' });
  });

  // Protected AI Routes — every /api/ai/* route verifies Firebase ID token & validates JSON payload
  app.post('/api/ai/copilot', verifyFirebaseToken, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { question, history, contextSummary } = req.body ?? {};
      if (!isNonEmptyString(question, 1200)) {
        res.status(400).json({ error: 'question must be a non-empty string under 1200 characters.' });
        return;
      }
      if (!contextSummary || typeof contextSummary !== 'object' || Array.isArray(contextSummary)) {
        res.status(400).json({ error: 'contextSummary must be a valid JSON object.' });
        return;
      }

      const cleanHistory: Array<{ role: string; content: string }> = [];
      if (Array.isArray(history)) {
        for (const item of history.slice(-10)) {
          if (
            item &&
            typeof item === 'object' &&
            (item.role === 'user' || item.role === 'assistant') &&
            isNonEmptyString(item.content, 1500)
          ) {
            cleanHistory.push({ role: item.role, content: item.content.trim() });
          }
        }
      }

      const ai = getGeminiClient();
      const contextJson = safeJsonTruncate(contextSummary, 60000);
      const historyBlock = cleanHistory.length
        ? `\nRecent conversation:\n${cleanHistory.map((h) => `${h.role.toUpperCase()}: ${h.content}`).join('\n')}\n`
        : '';

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Showroom live CRM snapshot (synthetic prototype data):\n${contextJson}\n${historyBlock}\nUser question: ${question.trim()}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'You are DriveIQ Copilot, an automotive showroom CRM analytics assistant. ' +
            'Answer strictly using the live showroom snapshot provided in the prompt. ' +
            'Format all currency figures in Indian format (e.g., Rs. 13,80,000). ' +
            'Be concise, structured with clear bullet points, and cite specific lead/deal/vehicle numbers from the snapshot. ' +
            'Never invent records that are not in the snapshot.',
        },
      });

      res.json({ reply: response.text ?? 'No response generated.' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'AI copilot request failed.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/ai/quick-fill', verifyFirebaseToken, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { notes, availableModels } = req.body ?? {};
      if (!isNonEmptyString(notes, 3000)) {
        res.status(400).json({ error: 'notes must be a non-empty string under 3000 characters.' });
        return;
      }
      if (!Array.isArray(availableModels) || availableModels.length === 0 || availableModels.length > 20) {
        res.status(400).json({ error: 'availableModels must be a non-empty array of model names.' });
        return;
      }
      const cleanModels = availableModels.filter((m): m is string => isNonEmptyString(m, 120));

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Extract structured lead details from these raw showroom call or WhatsApp notes.\nAvailable vehicle models: ${cleanModels.join(', ')}\n\nNotes:\n${notes.trim()}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              firstName: { type: Type.STRING, description: 'Customer first name, or empty string if unknown' },
              lastName: { type: Type.STRING, description: 'Customer last name, or empty string if unknown' },
              phone: { type: Type.STRING, description: '10-digit Indian phone number without +91 or spaces, or empty string' },
              email: { type: Type.STRING, description: 'Email address if present, or empty string' },
              source: {
                type: Type.STRING,
                description: 'One of: Walk-in, Website, Phone, Referral, Social Media, Auto Expo',
              },
              interestedModel: {
                type: Type.STRING,
                description: 'Closest matching vehicle name from the availableModels list, or empty string',
              },
              budgetRange: {
                type: Type.STRING,
                description: 'One of: Under Rs. 8L, Rs. 8L - 12L, Rs. 12L - 16L, Above Rs. 16L',
              },
              fuelPreference: {
                type: Type.STRING,
                description: 'One of: Petrol, Diesel, CNG, Electric',
              },
              purchaseTimeline: {
                type: Type.STRING,
                description: 'One of: within 30 days, 1-3 months, later',
              },
              exchangeVehicle: { type: Type.BOOLEAN },
              financeNeeded: { type: Type.BOOLEAN },
              notesSummary: { type: Type.STRING, description: 'Clean 1-sentence summary of customer intent' },
            },
            required: [
              'firstName',
              'lastName',
              'phone',
              'email',
              'source',
              'interestedModel',
              'budgetRange',
              'fuelPreference',
              'purchaseTimeline',
              'exchangeVehicle',
              'financeNeeded',
              'notesSummary',
            ],
          },
          systemInstruction:
            'Extract automotive lead fields accurately. Only return values supported by the notes; use empty string for missing text fields.',
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({ extracted: parsed });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'AI Quick-Fill extraction failed.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/ai/sales-coach', verifyFirebaseToken, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { recordType, record, recentActivities, vehicle } = req.body ?? {};
      if (recordType !== 'lead' && recordType !== 'deal') {
        res.status(400).json({ error: 'recordType must be "lead" or "deal".' });
        return;
      }
      if (!record || typeof record !== 'object' || Array.isArray(record)) {
        res.status(400).json({ error: 'record must be a valid object.' });
        return;
      }

      const ai = getGeminiClient();
      const payloadText = safeJsonTruncate({ recordType, record, recentActivities: recentActivities ?? [], vehicle: vehicle ?? null }, 25000);

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Generate an automotive showroom Sales Coach briefing and ready-to-send customer follow-up draft for this ${recordType}:\n${payloadText}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              nextBestAction: { type: Type.STRING, description: 'Specific next step for the executive within 24-48h' },
              winProbabilityNote: { type: Type.STRING, description: 'Assessment of conversion momentum and risk' },
              talkingPoints: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 tailored objection-handling or value points',
              },
              whatsappDraft: { type: Type.STRING, description: 'Concise polite WhatsApp message in Indian showroom tone' },
              emailSubject: { type: Type.STRING, description: 'Clear email subject line' },
              emailDraft: { type: Type.STRING, description: 'Short professional follow-up email body' },
            },
            required: ['nextBestAction', 'winProbabilityNote', 'talkingPoints', 'whatsappDraft', 'emailSubject', 'emailDraft'],
          },
          systemInstruction:
            'You are an experienced automotive showroom sales coach. Format currency in Indian format (Rs. X,XX,XXX). Keep drafts polite, helpful, and ready to send.',
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({ coaching: parsed });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'AI Sales Coach failed.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/ai/reports-insights', verifyFirebaseToken, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { filters, summaryMetrics } = req.body ?? {};
      if (!summaryMetrics || typeof summaryMetrics !== 'object' || Array.isArray(summaryMetrics)) {
        res.status(400).json({ error: 'summaryMetrics must be a valid object.' });
        return;
      }

      const ai = getGeminiClient();
      const metricsJson = safeJsonTruncate({ filters: filters ?? {}, summaryMetrics }, 35000);

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Analyze these filtered showroom CRM analytics and produce management insights:\n${metricsJson}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              executiveSummary: { type: Type.STRING, description: '2-sentence high-level performance summary' },
              keyTrends: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 concrete data-backed trends observed in the metrics',
              },
              bottlenecks: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '2-3 pipeline or inventory bottlenecks',
              },
              recommendations: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 actionable recommendations for the showroom team',
              },
            },
            required: ['executiveSummary', 'keyTrends', 'bottlenecks', 'recommendations'],
          },
          systemInstruction:
            'You are a showroom analytics advisor. Use exact numbers from summaryMetrics and Indian currency format (Rs. X,XX,XXX).',
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({ insights: parsed });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'AI Reports Insights failed.';
      res.status(500).json({ error: message });
    }
  });

  // Vite middleware in dev; static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DriveIQ CRM server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
