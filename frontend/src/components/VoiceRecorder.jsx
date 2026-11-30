import { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, AlertCircle, Loader2 } from 'lucide-react';
import api from '../services/api';
import { useLanguage } from '../hooks/useLanguage';

function getSpeechErrorMessage(errorCode) {
  switch (errorCode) {
    case 'not-allowed':
      return 'Microphone permission denied. Please allow microphone access in your browser or type below.';
    case 'no-speech':
      return 'No speech was detected. Please speak closer to the microphone and try again.';
    case 'audio-capture':
      return 'No microphone was found on this device. Please check your mic or type below.';
    case 'network':
    case 'service-not-allowed':
      return 'Browser speech service is blocked. Recording audio automatically...';
    default:
      return `Could not recognise speech (${errorCode || 'unknown'}). Please try again or type below.`;
  }
}

export default function VoiceRecorder({
  onTranscript,
  language = 'unknown',
  disabled = false,
  buttonLabel,
}) {
  const { t } = useLanguage();
  const resolvedLabel = buttonLabel || t('tapToSpeak');
  const [isRecording, setIsRecording] = useState(false);
  const [processingAudio, setProcessingAudio] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [error, setError] = useState('');
  const [useAudioFallback, setUseAudioFallback] = useState(false);

  const recognitionRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const fellBackRef = useRef(false);

  const SpeechRecognition =
    typeof window !== 'undefined' &&
    (window.SpeechRecognition || window.webkitSpeechRecognition);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore cleanup errors
        }
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const startMediaRecorder = async () => {
    setError('');
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('Audio recording is not supported in this browser. Please type your issue below.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (blob.size < 1000) {
          setError('Recording was too short. Please speak clearly for at least 1-2 seconds.');
          return;
        }

        setProcessingAudio(true);
        try {
          const reader = new FileReader();
          reader.onloadend = async () => {
            try {
              const base64 = String(reader.result).split(',')[1];
              const res = await api.post('/ai/speech-to-text', {
                audio: base64,
                languageCode: language || 'unknown',
                mimeType: blob.type || 'audio/webm',
              });
              if (res.data?.transcript) {
                onTranscript?.(res.data.transcript, res.data.languageCode);
              } else {
                setError(
                  res.data?.message ||
                  'Could not transcribe audio. Please try again or type below.'
                );
              }
            } catch {
              setError(
                'Speech-to-text service is unavailable. Please try again or type below.'
              );
            } finally {
              setProcessingAudio(false);
            }
          };
          reader.readAsDataURL(blob);
        } catch {
          setProcessingAudio(false);
          setError('Failed to process recorded audio. Please type below.');
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setIsRecording(true);
    } catch {
      setError('Microphone permission denied or unavailable. Please type your issue below.');
      setIsRecording(false);
    }
  };

  const toggleRecording = () => {
    setError('');
    setInterimText('');

    if (isRecording) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      setIsRecording(false);
      return;
    }

    if (!SpeechRecognition || useAudioFallback || language === 'unknown') {
      startMediaRecorder();
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      const browserLang =
        language && language !== 'unknown'
          ? language
          : navigator.language || 'en-IN';
      recognition.lang = browserLang;
      recognition.continuous = true;
      recognition.interimResults = true;

      recognition.onresult = (event) => {
        let finalTranscript = '';
        let currentInterim = '';

        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const text = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += `${text} `;
          } else {
            currentInterim += text;
          }
        }

        setInterimText(currentInterim);
        if (finalTranscript.trim() && onTranscript) {
          onTranscript(finalTranscript.trim(), browserLang);
          setInterimText('');
        }
      };

      recognition.onerror = (event) => {
        setInterimText('');

        if (event.error === 'network' || event.error === 'service-not-allowed') {
          fellBackRef.current = true;
          recognitionRef.current = null;
          setUseAudioFallback(true);
          startMediaRecorder();
          return;
        }

        setIsRecording(false);
        if (event.error !== 'aborted') {
          setError(getSpeechErrorMessage(event.error));
        }
      };

      recognition.onend = () => {
        setInterimText('');
        if (!fellBackRef.current) {
          setIsRecording(false);
        }
      };

      fellBackRef.current = false;
      recognitionRef.current = recognition;
      recognition.start();
      setIsRecording(true);
    } catch {
      setError('Unable to start voice recording. Please type your complaint.');
      setIsRecording(false);
    }
  };

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={toggleRecording}
        disabled={disabled || processingAudio}
        className={`w-full py-3.5 px-4 rounded-xl border border-border font-semibold flex items-center justify-center gap-2.5 transition-colors cursor-pointer ${isRecording
          ? 'bg-error-light text-red-900'
          : 'bg-primary hover:bg-primary-dark text-text-primary'
          } disabled:opacity-60`}
      >
        {processingAudio ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>{t('transcribingAudio')}</span>
          </>
        ) : isRecording ? (
          <>
            <span className="w-2.5 h-2.5 rounded-full bg-error animate-pulse" />
            <MicOff className="w-5 h-5" />
            <span>{t('stopRecording')}</span>
          </>
        ) : (
          <>
            <Mic className="w-5 h-5" />
            <span>{resolvedLabel}</span>
          </>
        )}
      </button>

      {interimText && (
        <p className="text-xs text-text-secondary italic px-1">
          Listening: &ldquo;{interimText}&rdquo;
        </p>
      )}

      {error && (
        <div className="p-2.5 rounded-lg bg-error-light border border-error text-red-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
