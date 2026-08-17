import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

let genAIClient: GoogleGenAI | null = null;
function getGenAI(): GoogleGenAI | null {
  if (!genAIClient && process.env.GEMINI_API_KEY) {
    try {
      genAIClient = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });
    } catch {
      genAIClient = null;
    }
  }
  return genAIClient;
}

// Intelligent rule-based civic triage engine for Nagpur Municipal Corporation
function computeCivicTriage(title: string, description: string, category: string, addressText: string) {
  const combinedText = `${title} ${description} ${addressText}`.toLowerCase();

  let detectedCategory = category || 'other';
  let severity = 6.5;
  let urgency = 6.0;
  let impact = 6.5;
  let summary = `Reported ${detectedCategory} issue in Nagpur requiring municipal attention.`;
  let reasoning = 'Evaluated based on reported municipal infrastructure impact and citizen locality safety.';

  // Critical hazard keywords
  const isLifeThreatening = /electrocution|sparking|live wire|hanging wire|open manhole|sinkhole|gas leak|building collapse|casualty/i.test(combinedText);
  const isHighTraffic = /metro|law college|sitabuldi|wardha road|gmc|medical square|dharampeth|residency road|zero mile|chhatrapati/i.test(combinedText);
  const isAccidentRisk = /accident|skid|injured|collision|pothole|crater|burst|flooding/i.test(combinedText);

  if (isLifeThreatening) {
    severity = 9.5;
    urgency = 9.8;
    impact = 9.0;
    summary = `Critical emergency safety hazard detected at ${addressText || 'Nagpur'}. Immediate emergency crew intervention dispatched.`;
    reasoning = 'Severe direct hazard to human life or acute structural failure in municipal public space.';
  } else if (/pothole|road|asphalt|divider|tar|crater|highway/i.test(combinedText)) {
    detectedCategory = 'road';
    severity = isAccidentRisk ? 8.8 : 7.2;
    urgency = isHighTraffic ? 9.0 : 7.5;
    impact = isHighTraffic ? 8.5 : 7.0;
    summary = `Arterial road surface damage and pothole hazard near ${addressText || 'Nagpur corridor'}.`;
    reasoning = 'High risk of vehicular skidding and two-wheeler commuter vulnerability.';
  } else if (/water|leak|pipeline|potable|drinking|supply|pressure/i.test(combinedText)) {
    detectedCategory = 'water';
    severity = 8.5;
    urgency = 8.8;
    impact = 8.6;
    summary = `Water distribution network rupture reported at ${addressText || 'Nagpur'}.`;
    reasoning = 'Loss of potable water supply and potential sub-base foundation saturation.';
  } else if (/garbage|waste|dump|trash|filth|debris|smell|sanitation/i.test(combinedText)) {
    detectedCategory = 'garbage';
    severity = 7.5;
    urgency = 7.8;
    impact = 8.0;
    summary = `Solid waste accumulation and public health hazard near ${addressText || 'Nagpur'}.`;
    reasoning = 'Vector breeding risk and pedestrian pathway obstruction in urban ward.';
  } else if (/wire|transformer|power|electric|shock|spark/i.test(combinedText)) {
    detectedCategory = 'electricity';
    severity = 9.2;
    urgency = 9.4;
    impact = 8.8;
    summary = `Electrical infrastructure vulnerability reported at ${addressText || 'Nagpur'}.`;
    reasoning = 'High voltage exposure and fire hazard risk in proximity to pedestrians.';
  } else if (/manhole|drain|sewer|gutter|overflow|choke|drainage/i.test(combinedText)) {
    detectedCategory = 'drainage';
    severity = 9.0;
    urgency = 9.2;
    impact = 8.4;
    summary = `Drainage overflow or open conduit hazard at ${addressText || 'Nagpur'}.`;
    reasoning = 'Fall risk and monsoon overflow hazard threatening road accessibility.';
  } else if (/light|dark|streetlight|illumination|pole/i.test(combinedText)) {
    detectedCategory = 'streetlight';
    severity = 7.0;
    urgency = 7.5;
    impact = 7.8;
    summary = `Streetlight circuit outage causing low nocturnal visibility at ${addressText || 'Nagpur'}.`;
    reasoning = 'Pedestrian safety and nocturnal vehicle navigation vulnerability.';
  } else if (/traffic|jam|congestion|signal|bottleneck|parking/i.test(combinedText)) {
    detectedCategory = 'traffic';
    severity = 7.8;
    urgency = 8.2;
    impact = 8.6;
    summary = `Traffic flow impedance and signal bottleneck at ${addressText || 'Nagpur junction'}.`;
    reasoning = 'Corridor congestion impacting commute times and emergency vehicle movement.';
  }

  const priorityScore = Math.min(100, Math.round((severity * 3.5 + urgency * 3.5 + impact * 3.0) * 10) / 10);

  return {
    ai_category: detectedCategory,
    ai_severity: severity,
    ai_urgency: urgency,
    ai_impact: impact,
    ai_summary: summary,
    ai_reasoning: reasoning,
    priority_score: priorityScore,
  };
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  // API Routes
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // AI Civic Issue Triage Route
  app.post('/api/analyze-issue', async (req, res) => {
    const { title, description, category, address_text } = req.body || {};

    if (!title || !description) {
      return res.status(400).json({ error: 'Title and description are required' });
    }

    const fallbackTriage = computeCivicTriage(title, description, category, address_text);

    const ai = getGenAI();
    if (!ai) {
      return res.json(fallbackTriage);
    }

    try {
      const prompt = `You are the official SmartSetu AI Civic Triage Bot for Nagpur Municipal Corporation (NMC), Maharashtra, India.
Analyze the following citizen civic grievance and output a valid JSON response assessing the severity and urgency.

Grievance Details:
- Title: ${title}
- Description: ${description}
- Stated Category: ${category || 'unspecified'}
- Location: ${address_text || 'Nagpur'}

Respond ONLY with a valid JSON object matching this schema:
{
  "ai_category": "road" | "garbage" | "water" | "electricity" | "traffic" | "streetlight" | "drainage" | "public_safety" | "environment" | "other",
  "ai_severity": number (float from 1.0 to 10.0 representing danger/damage level),
  "ai_urgency": number (float from 1.0 to 10.0 representing speed required to intervene),
  "ai_impact": number (float from 1.0 to 10.0 representing population/commuter scale affected),
  "ai_summary": "A concise 1-2 sentence municipal assessment summary for engineering dispatch",
  "ai_reasoning": "Brief explanation justifying severity and potential hazard to Nagpur citizens"
}`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.7-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.2,
        },
      });

      const text = response.text || '{}';
      const parsed = JSON.parse(text);

      const aiSeverity = Number(parsed.ai_severity) || fallbackTriage.ai_severity;
      const aiUrgency = Number(parsed.ai_urgency) || fallbackTriage.ai_urgency;
      const aiImpact = Number(parsed.ai_impact) || fallbackTriage.ai_impact;
      const priorityScore = Math.min(
        100,
        Math.round((aiSeverity * 3.5 + aiUrgency * 3.5 + aiImpact * 3.0) * 10) / 10
      );

      return res.json({
        ai_category: parsed.ai_category || fallbackTriage.ai_category,
        ai_severity: aiSeverity,
        ai_urgency: aiUrgency,
        ai_impact: aiImpact,
        ai_summary: parsed.ai_summary || fallbackTriage.ai_summary,
        ai_reasoning: parsed.ai_reasoning || fallbackTriage.ai_reasoning,
        priority_score: priorityScore,
      });
    } catch {
      // Return seamless fallback triage if API quota / permissions / network error
      return res.json(fallbackTriage);
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SmartSetu Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
