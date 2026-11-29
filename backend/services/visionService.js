import { CATEGORIES } from '../config/categories.js';

/**
 * Analyse a complaint photograph using a configurable vision-capable AI API
 * (defaults to Groq OpenAI-compatible API with qwen/qwen3.8-27b).
 * Always validates the returned category against the fixed CATEGORIES list.
 */
export async function analyseImage(imageBase64, mimeType = 'image/jpeg') {
  const apiKey = process.env.VISION_API_KEY;
  const apiUrl = (
    process.env.VISION_API_URL || 'https://api.groq.com/openai/v1'
  ).replace(/\/+$/, '');
  const model = process.env.VISION_MODEL || 'qwen/qwen3.8-27b';

  if (!apiKey) {
    return {
      category: 'other_civic_issue',
      description: 'Vision AI service is not configured. Please select a category manually.',
      confidence: 0,
      error: true,
      message: 'Vision AI service is not configured. Please select a category manually.',
    };
  }

  const prompt = `You are a civic issue classifier for an Indian municipal complaint platform called JanSuno.
Analyse the provided photograph and classify the civic problem into EXACTLY ONE of these allowed categories:
${CATEGORIES.join(', ')}

Return ONLY valid JSON with this exact structure:
{
  "category": "one_of_the_allowed_categories",
  "description": "A short 1-sentence description of the visible civic issue.",
  "confidence": 0.85
}

If the image is unclear or does not match any specific category, use "other_civic_issue". Do not invent new categories.`;

  const isGemini = apiUrl.includes('generativelanguage.googleapis.com');

  const endpoint = isGemini
    ? `${apiUrl}/models/${model}:generateContent?key=${apiKey}`
    : `${apiUrl}/chat/completions`;

  const headers = isGemini
    ? { 'Content-Type': 'application/json' }
    : {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      };

  const payload = isGemini
    ? JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              { inlineData: { mimeType, data: imageBase64 } },
            ],
          },
        ],
        generationConfig: { responseMimeType: 'application/json' },
      })
    : JSON.stringify({
        model,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt },
              {
                type: 'image_url',
                image_url: { url: `data:${mimeType};base64,${imageBase64}` },
              },
            ],
          },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.2,
      });

  try {
    let response = await fetch(endpoint, { method: 'POST', headers, body: payload });

    if (response.status === 503) {
      await new Promise((r) => setTimeout(r, 1500));
      response = await fetch(endpoint, { method: 'POST', headers, body: payload });
    }

    if (response.status === 429) {
      return {
        category: 'other_civic_issue',
        description: 'AI rate limit reached. Please select a category manually.',
        confidence: 0,
        error: true,
        message: 'AI service rate limit reached. Please select the category manually.',
      };
    }

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      console.error('Vision AI error:', response.status, errText);
      return {
        category: 'other_civic_issue',
        description: 'Could not analyse image. Please select a category manually.',
        confidence: 0,
        error: true,
        message: 'Vision AI service returned an error. Please select the category manually.',
      };
    }

    const data = await response.json();
    const rawText = isGemini
      ? data?.candidates?.[0]?.content?.parts?.[0]?.text
      : data?.choices?.[0]?.message?.content;

    if (!rawText) {
      return {
        category: 'other_civic_issue',
        description: 'Could not interpret AI response. Please select a category manually.',
        confidence: 0,
        error: true,
        message: 'Could not interpret AI response.',
      };
    }

    const parsed = JSON.parse(rawText);
    const validCategory = CATEGORIES.includes(parsed.category)
      ? parsed.category
      : 'other_civic_issue';

    const confidence =
      typeof parsed.confidence === 'number'
        ? Math.min(1, Math.max(0, parsed.confidence))
        : 0.7;

    return {
      category: validCategory,
      description: parsed.description || 'Civic issue detected in photograph.',
      confidence,
      error: false,
    };
  } catch (err) {
    console.error('Vision AI exception:', err.message);
    return {
      category: 'other_civic_issue',
      description: 'Vision AI service is temporarily unavailable.',
      confidence: 0,
      error: true,
      message: 'Vision AI service is unavailable. Please select a category manually.',
    };
  }
}
