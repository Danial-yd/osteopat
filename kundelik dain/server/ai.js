import { chunkDocument, retrieve } from './rag.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const KB_PATH = path.join(__dirname, 'exercises_kb.md');

// Use a free API - Hugging Face Inference API is a good candidate for free models.
// The user suggested "extract api yourself", I'll use a placeholder or common free endpoint if I can find one.
// Alternatively, I can use a simple prompt-based approach if there was an existing LLM service.
// Let's use Hugging Face for now, it has a free tier.

function getApiKey() {
  const keys = [
    process.env.OPENROUTER_API_KEY,
    process.env.HF_API_TOKEN,
    process.env.PAI_KEY,
    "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"
  ];

  for (const key of keys) {
    if (key && typeof key === 'string') {
      const trimmed = key.trim();
      if (trimmed && 
          trimmed !== "your_key_here" && 
          trimmed !== "undefined" && 
          trimmed !== "null" &&
          (trimmed.startsWith("sk-or-") || trimmed.startsWith("hf_") || trimmed.length > 30)) {
        return trimmed;
      }
    }
  }
  return "";
}

const API_KEY = getApiKey();

/**
 * AI Assistant logic using OpenRouter and Kimi 3.1 Pro.
 */
export async function askAI(query, history = [], isDoctor = false, familyContext = {}) {
  const chunks = chunkDocument(KB_PATH);
  const relevantChunks = retrieve(query, chunks);
  
  // Directly inject raw relevant chunks into the context for Kimi 3.1 Pro to process.
  // This avoids intermediate summarization hallucinations.
  const relevantContext = relevantChunks.length > 0 
    ? relevantChunks.join('\n\n---\n\n')
    : "No specific exercises found in the local database for this exact query.";

  const messages = history.map(h => {
    let role = (h.from === 'ai' || h.from === 'doctor_ai') ? 'assistant' : 'user';
    const m = { role, content: h.body };
    if (h.reasoning_details) m.reasoning_details = h.reasoning_details;
    return m;
  });

  const systemPrompt = isDoctor 
    ? `You are a professional AI Assistant for an Osteopath (Doctor).
Your goal: Help the doctor manage patients, suggest exercises, and draft tasks for parents.

CURRENT CONTEXT:
- Child: ${familyContext.child} (Age: ${familyContext.age})
- Current Time: ${familyContext.now}

KNOWLEDGE BASE (Authentic Osteopathic Exercises - KZ/RU):
${relevantContext}

INSTRUCTIONS:
1. Use the provided KNOWLEDGE BASE to suggest exercises. The database is in Kazakh and Russian.
2. If the user asks in English, translate the exercise details correctly.
3. Be specific, professional, and medically accurate.
4. If the doctor asks to "assign", "send", "give", or "confirm" an exercise to the parent/child, you MUST include the ACTION block at the VERY END of your message.
5. If you suggested an exercise in a previous message and the doctor says "Send it" or "Assign it", you MUST repeat the details inside the ACTION block at the end.
6. Use HH:MM format for times (e.g., "10:00, 20:00"). Do not hallucinate invalid times.
7. Format your response with bold text and headers for the human reader, then add the ACTION block.

ACTION FORMAT:
ACTION: ASSIGN_EXERCISE(title: "Title", body: "Description", times: "HH:MM, HH:MM", minutes: number, zone: "Area", note: "Instruction")
  (Alternative JSON format: ACTION: ASSIGN_EXERCISE({"title": "...", "body": "...", "times": ["10:00", "20:00"], ...}))
- ACTION: ADD_FAMILY(child: "Name", age: number)

Answer as an expert colleague.`
    : `You are a helpful AI Assistant for Parents, an expert in pediatric osteopathy.
Your goal: Explain exercises to parents, their benefits, and how to perform them safely at home.

CURRENT CONTEXT:
- Child: ${familyContext.child} (Age: ${familyContext.age})
- Current Time: ${familyContext.now}

KNOWLEDGE BASE (Authentic Osteopathic Exercises - KZ/RU):
${relevantContext}

INSTRUCTIONS:
1. Use the KNOWLEDGE BASE to provide detailed instructions. The database is in Kazakh and Russian.
2. Focus on technique, benefits for the child (${familyContext.child}), and safety.
3. Be kind, supportive, and informative.
4. Make the response visually appealing with bold text and clear headers (Markdown).`;

  messages.unshift({ role: "system", content: systemPrompt });

  // Add the current query
  messages.push({ role: "user", content: query });

  const res = await callLLM(messages, false); // Disabled reasoning for much faster response
  return res;
}

export async function summarize(data, lang = 'kk') {
  const prompt = lang === 'ru'
    ? `Суммируй состояние и прогресс ребенка на основе следующих отчетов (reports). 
Напиши краткий, но информативный вывод для остеопата и родителей.
Отчеты:
${JSON.stringify(data)}

Итог:`
    : `Келесі есептер негізінде баланың жағдайы мен прогресіне қысқаша шолу (summary) жаса.
Остеопат пен ата-анаға арналған маңызды қорытынды жаз.
Есептер:
${JSON.stringify(data)}

Қорытынды:`;

  const res = await callLLM([{ role: "user", content: prompt }], false);
  return res.content;
}

async function callLLM(messages, useReasoning = false) {
  try {
    if (!API_KEY) {
      throw new Error("No API key configured (OPENROUTER_API_KEY, HF_API_TOKEN, or PAI_KEY missing and no fallback available)");
    }
    
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "moonshotai/kimi-k3.1-pro",
        messages: messages,
        reasoning: { enabled: useReasoning }
      })
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.error?.message || `HTTP ${response.status}`);
    }

    const data = await response.json();
    const message = data.choices[0].message;
    
    return {
      content: message.content,
      reasoning_details: message.reasoning_details || null
    };
  } catch (error) {
    console.error("OpenRouter Error:", error);
    // Simple fallback if everything fails
    return { 
      content: `AI Agent Error: ${error.message}. (Сұранысты кейінірек қайталаңыз / Попробуйте позже)`,
      reasoning_details: null
    };
  }
}
