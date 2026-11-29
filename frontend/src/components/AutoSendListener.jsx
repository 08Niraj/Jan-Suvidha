import { useState, useEffect, useRef } from 'react';
import { Mic, Loader2 } from 'lucide-react';
import api from '../services/api';
import { useLanguage } from '../hooks/useLanguage';

const SEND_COMMAND_REGEX =
  /\b(send|submit|bhejo|bhej|bhejiye|pathva|pathwa|moklo|anuppu|pampu|kaluhisi|pathao)\b|भेजो|भेज|पाठवा|મોકલો|அனுப்பு|పంపు|ಕಳುಹಿಸಿ|পাঠাও|ਭੇਜੋ|അയക്കുക/i;

export default function AutoSendListener({ onSendCommand, disabled = false }) {
  const { t } = useLanguage();
  const [statusText, setStatusText] = useState(t('voiceSubmitListening'));
  const [checking, setChecking] = useState(false);

  const cancelledRef = useRef(false);
  const triggeredRef = useRef(false);
  const onSendRef = useRef(onSendCommand);
  onSendRef.current = onSendCommand;

  useEffect(() => {
    if (disabled) return undefined;

    cancelledRef.current = false;
    triggeredRef.current = false;

    let recognition = null;
    let stream = null;
    let audioCtx = null;
    let rafId = null;
    let recorder = null;
    let usingFallback = false;

    const triggerIfSend = (text) => {
      if (!text || triggeredRef.current || cancelledRef.current) return false;
      if (SEND_COMMAND_REGEX.test(text)) {
        triggeredRef.current = true;
        setStatusText('Voice command recognised! Submitting complaint...');
        onSendRef.current?.();
        return true;
      }
      return false;
    };

    const startAudioFallback = async () => {
      if (usingFallback || cancelledRef.current || triggeredRef.current) return;
      usingFallback = true;

      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
        setStatusText('Voice submit not supported in this browser. Tap Submit Complaint below.');
        return;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (cancelledRef.current) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        audioCtx = new AudioContextClass();
        if (audioCtx.state === 'suspended') {
          await audioCtx.resume();
        }
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 1024;
        source.connect(analyser);
        const timeData = new Uint8Array(analyser.fftSize);

        const recordOneUtterance = () => {
          if (cancelledRef.current || triggeredRef.current) return;

          setStatusText(
            'Listening automatically — say "Send", "Bhejo", or "Pathva" to submit'
          );

          const chunks = [];
          recorder = new MediaRecorder(stream);
          recorder.ondataavailable = (e) => {
            if (e.data.size > 0) chunks.push(e.data);
          };

          recorder.onstop = async () => {
            if (cancelledRef.current || triggeredRef.current) return;
            const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
            if (blob.size < 1000) {
              recordOneUtterance();
              return;
            }

            setChecking(true);
            setStatusText('Checking voice command...');
            try {
              const base64 = await new Promise((resolve) => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(String(reader.result).split(',')[1]);
                reader.readAsDataURL(blob);
              });

              const res = await api.post('/ai/speech-to-text', {
                audio: base64,
                languageCode: 'unknown',
                mimeType: blob.type || 'audio/webm',
              });

              const matched = triggerIfSend(res.data?.transcript || '');
              if (!matched && !cancelledRef.current) {
                recordOneUtterance();
              }
            } catch {
              if (!cancelledRef.current) {
                recordOneUtterance();
              }
            } finally {
              setChecking(false);
            }
          };

          let spoke = false;
          let speechStartedAt = 0;
          let lastLoudAt = Date.now();
          const startedAt = Date.now();

          recorder.start();

          const monitor = () => {
            if (cancelledRef.current || triggeredRef.current) return;
            analyser.getByteTimeDomainData(timeData);

            let sumSq = 0;
            for (let i = 0; i < timeData.length; i += 1) {
              const normalized = (timeData[i] - 128) / 128;
              sumSq += normalized * normalized;
            }
            const rms = Math.sqrt(sumSq / timeData.length);

            const now = Date.now();
            if (rms > 0.015) {
              if (!spoke) {
                spoke = true;
                speechStartedAt = now;
                setStatusText('Hearing you... release pause to submit');
              }
              lastLoudAt = now;
            }

            const silenceAfterSpeech = spoke && now - lastLoudAt > 1100;
            const maxSpeechDuration = spoke && now - speechStartedAt > 4500;
            const idleTimeout = !spoke && now - startedAt > 7000;

            if (silenceAfterSpeech || maxSpeechDuration) {
              if (recorder.state !== 'inactive') recorder.stop();
              return;
            }

            if (idleTimeout) {
              chunks.length = 0;
              if (recorder.state !== 'inactive') recorder.stop();
              return;
            }

            rafId = requestAnimationFrame(monitor);
          };

          rafId = requestAnimationFrame(monitor);
        };

        recordOneUtterance();
      } catch {
        setStatusText('Microphone permission denied. Tap Submit Complaint below.');
      }
    };

    const SpeechRecognition =
      typeof window !== 'undefined' &&
      (window.SpeechRecognition || window.webkitSpeechRecognition);

    if (!SpeechRecognition) {
      startAudioFallback();
    } else {
      try {
        recognition = new SpeechRecognition();
        recognition.lang = navigator.language || 'en-IN';
        recognition.continuous = true;
        recognition.interimResults = true;

        recognition.onresult = (event) => {
          for (let i = event.resultIndex; i < event.results.length; i += 1) {
            const text = event.results[i][0].transcript;
            if (triggerIfSend(text)) {
              try {
                recognition.stop();
              } catch {
                // ignore
              }
              break;
            }
          }
        };

        recognition.onerror = (event) => {
          if (event.error === 'network' || event.error === 'service-not-allowed') {
            try {
              recognition.stop();
            } catch {
              // ignore
            }
            startAudioFallback();
          }
        };

        recognition.onend = () => {
          if (!usingFallback && !cancelledRef.current && !triggeredRef.current) {
            try {
              recognition.start();
            } catch {
              // ignore
            }
          }
        };

        recognition.start();
      } catch {
        startAudioFallback();
      }
    }

    return () => {
      cancelledRef.current = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (recognition) {
        try {
          recognition.stop();
        } catch {
          // ignore
        }
      }
      if (recorder && recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          // ignore
        }
      }
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
      if (audioCtx && audioCtx.state !== 'closed') {
        audioCtx.close().catch(() => {});
      }
    };
  }, [disabled]);

  return (
    <div className="p-3.5 rounded-xl bg-primary-light border border-border flex items-center gap-3">
      <div className="w-9 h-9 rounded-lg bg-background border border-border flex items-center justify-center shrink-0">
        {checking ? (
          <Loader2 className="w-4 h-4 animate-spin text-text-primary" />
        ) : (
          <Mic className="w-4 h-4 text-error animate-pulse" />
        )}
      </div>
      <div>
        <h3 className="text-sm font-semibold text-text-primary">
          {t('voiceSubmitActive')}
        </h3>
        <p className="text-xs text-text-secondary">{statusText}</p>
      </div>
    </div>
  );
}
