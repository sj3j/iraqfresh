import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_ASPECT_RATIOS = new Set(['16:9', '4:3', '1:1', '3:4']);

// Dedicated v1beta client for Nano Banana 3 layered SVG generation
const imageBetaAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    timeout: 300_000,
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/layered-svg', async (req, res) => {
    try {
      const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
      const rawRatio =
        typeof req.body?.aspectRatio === 'string' ? req.body.aspectRatio.trim() : '16:9';
      const aspectRatio = ALLOWED_ASPECT_RATIOS.has(rawRatio) ? rawRatio : '16:9';

      if (!prompt || prompt.length > 1200) {
        return res.status(400).json({
          error: 'يرجى إدخال وصف صالح للتصميم (بين 1 و 1200 حرف).',
        });
      }

      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({
          error:
            'مفتاح Gemini API المدفوع غير مُعدّ حالياً. يمكنك إعداده من قائمة Settings > Secrets لتوليد طبقات جديدة، أو استخدام القوالب الجاهزة للتعديل والتصدير مباشرة.',
        });
      }

      const fullPrompt = `Create a clean, editable layered SVG promotional graphic for an Egyptian fresh juice and cafe brand called "عراق فريش" (IRAQ FRESH). Organize visual elements into distinct named <g> layers (background, frame, illustration, typography) with editable <text> elements. User brief: ${prompt}`;

      const interaction = await imageBetaAi.interactions.create({
        model: 'gemini-nano-banana-3',
        input: fullPrompt,
        generation_config: {
          image_config: { task: 'svg_layering' },
          thinking_level: 'medium',
        },
        response_format: {
          type: 'image',
          aspect_ratio: aspectRatio,
        },
        store: false,
      });

      let svgContent = '';
      let previewDataUrl: string | undefined;

      for (const step of interaction.steps ?? []) {
        if (step.type === 'model_output') {
          for (const block of step.content ?? []) {
            if (block.type === 'image' && block.data) {
              if (block.mime_type === 'image/svg+xml') {
                svgContent = Buffer.from(block.data, 'base64').toString('utf-8');
              } else if (!previewDataUrl) {
                const mime = block.mime_type || 'image/png';
                previewDataUrl = `data:${mime};base64,${block.data}`;
              }
            }
          }
        }
      }

      if (!svgContent) {
        return res.status(502).json({
          error: 'لم يقم النموذج بإرجاع ملف طبقات SVG. يرجى المحاولة بوصف أكثر وضوحاً.',
        });
      }

      return res.json({ svg: svgContent, previewDataUrl });
    } catch (err: unknown) {
      const errObj = err as { status?: number; message?: string };
      const status = typeof errObj?.status === 'number' ? errObj.status : 500;
      const detail = errObj?.message || 'Unknown error';

      if (status === 401 || status === 403 || detail.includes('API_KEY_INVALID') || detail.includes('PERMISSION_DENIED')) {
        return res.status(status).json({
          error:
            'يتطلب نموذج Nano Banana 3 مفتاح Gemini API مدفوعاً ومفعّلاً من Settings > Secrets.',
        });
      }

      if (status === 429 || detail.includes('RESOURCE_EXHAUSTED')) {
        return res.status(429).json({
          error:
            'تم تجاوز حد الاستخدام أو يتطلب النموذج مفتاح API مرتبطاً بحساب فوترة في Settings > Secrets.',
        });
      }

      return res.status(500).json({
        error: `تعذر توليد تصميم الطبقات: ${detail}`,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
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
    console.log(`IRAQ FRESH server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
