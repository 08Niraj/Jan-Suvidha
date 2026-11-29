/**
 * Sarvam AI service for Indian-language speech-to-text, text-to-speech, and translation.
 */

const SARVAM_BASE_URL = 'https://api.sarvam.ai';

function missingKeyResponse(message = 'Sarvam AI service is not configured.') {
  return { error: true, message };
}

export async function speechToText(
  audioBase64,
  languageCode = 'unknown',
  mimeType = 'audio/webm'
) {
  const apiKey = process.env.SARVAM_API_KEY;
  if (!apiKey) {
    return missingKeyResponse('Sarvam STT service is not configured.');
  }

  try {
    const cleanMime = mimeType.split(';')[0] || 'audio/webm';
    const ext = cleanMime.split('/')[1] || 'webm';
    const audioBuffer = Buffer.from(audioBase64, 'base64');
    const audioBlob = new Blob([audioBuffer], { type: cleanMime });

    const formData = new FormData();
    formData.append('file', audioBlob, `recording.${ext}`);
    formData.append('model', process.env.SARVAM_STT_MODEL || 'saaras:v3');
    formData.append('language_code', languageCode || 'unknown');

    const response = await fetch(`${SARVAM_BASE_URL}/speech-to-text`, {
      method: 'POST',
      headers: {
        'api-subscription-key': apiKey,
      },
      body: formData,
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      console.error('Sarvam STT error:', response.status, errText);
      return {
        error: true,
        message: 'Speech-to-text service failed. Please use text input.',
      };
    }

    const data = await response.json();
    return {
      transcript: data.transcript || '',
      languageCode: data.language_code || languageCode,
      error: false,
    };
  } catch (err) {
    console.error('Sarvam STT exception:', err.message);
    return {
      error: true,
      message: 'Speech-to-text service is unavailable.',
    };
  }
}

export async function textToSpeech(text, languageCode = 'hi-IN') {
  const apiKey = process.env.SARVAM_API_KEY;
  if (!apiKey) {
    return missingKeyResponse('Sarvam TTS service is not configured.');
  }

  try {
    const response = await fetch(`${SARVAM_BASE_URL}/text-to-speech`, {
      method: 'POST',
      headers: {
        'api-subscription-key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        inputs: [text],
        target_language_code: languageCode,
        model: process.env.SARVAM_TTS_MODEL || 'bulbul:v1',
        speaker: 'meera',
      }),
    });

    if (!response.ok) {
      return {
        error: true,
        message: 'Text-to-speech service failed.',
      };
    }

    const data = await response.json();
    return {
      audioBase64: data.audios?.[0] || '',
      error: false,
    };
  } catch {
    return {
      error: true,
      message: 'Text-to-speech service is unavailable.',
    };
  }
}

export async function translate(text, sourceLang = 'hi-IN', targetLang = 'en-IN') {
  const apiKey = process.env.SARVAM_API_KEY;
  if (!apiKey) {
    return missingKeyResponse('Sarvam translation service is not configured.');
  }

  try {
    const response = await fetch(`${SARVAM_BASE_URL}/translate`, {
      method: 'POST',
      headers: {
        'api-subscription-key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        input: text,
        source_language_code: sourceLang,
        target_language_code: targetLang,
        model: 'mayura:v1',
      }),
    });

    if (!response.ok) {
      return {
        error: true,
        message: 'Translation service failed.',
      };
    }

    const data = await response.json();
    return {
      translatedText: data.translated_text || text,
      error: false,
    };
  } catch {
    return {
      error: true,
      message: 'Translation service is unavailable.',
    };
  }
}
