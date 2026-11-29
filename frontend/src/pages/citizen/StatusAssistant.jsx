import { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mic, MicOff, Send, Volume2, Bot, User, Loader2 } from 'lucide-react';
import api from '../../services/api';
import { useLanguage } from '../../hooks/useLanguage';
import { getCategoryLabel, getStatusColor, getStatusLabel } from '../../utils/helpers';

const INITIAL_MESSAGE = {
  id: 'welcome',
  sender: 'bot',
  text: 'Hello! I am JanSuno. Tap the mic or type in any language to ask "Is my issue resolved?", search your complaints, report a new issue, or share feedback.',
  time: new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  }),
};

export default function StatusAssistant() {
  const { lang, t } = useLanguage();
  const navigate = useNavigate();

  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);

  const endRef = useRef(null);
  const recognitionRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const fellBackRef = useRef(false);

  const SpeechRecognition =
    typeof window !== 'undefined' &&
    (window.SpeechRecognition || window.webkitSpeechRecognition);
  const supportsSpeechSynthesis =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    return () => {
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
      if (supportsSpeechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, [supportsSpeechSynthesis]);

  const speakText = (text) => {
    if (!supportsSpeechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang === 'hi' ? 'hi-IN' : lang === 'mr' ? 'mr-IN' : 'en-IN';
    window.speechSynthesis.speak(utterance);
  };

  const sendMessage = async (textToSend) => {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed || loading) return;

    const now = new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });

    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: 'user', text: trimmed, time: now },
    ]);
    setInput('');
    setLoading(true);

    try {
      const res = await api.post('/ai/status-assistant', { message: trimmed });
      const reply =
        res.data.response || 'I could not retrieve your complaint status right now.';

      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: 'bot',
          text: reply,
          complaints: res.data.complaints || [],
          time: new Date().toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
          }),
        },
      ]);

      if (res.data.action?.type === 'NAVIGATE' && res.data.action.path) {
        const { path, prefill } = res.data.action;
        setTimeout(() => {
          navigate(path, prefill ? { state: { prefill } } : undefined);
        }, 1200);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          sender: 'bot',
          text: 'Sorry, I am having trouble checking your complaints right now. Please try again in a moment.',
          time: new Date().toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
          }),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const startMediaRecorder = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        if (blob.size === 0) return;

        setTranscribing(true);
        const reader = new FileReader();
        reader.onloadend = async () => {
          try {
            const base64 = String(reader.result).split(',')[1];
            const res = await api.post('/ai/speech-to-text', {
              audio: base64,
              languageCode: 'unknown',
              mimeType: blob.type || 'audio/webm',
            });
            if (res.data?.transcript) {
              await sendMessage(res.data.transcript);
            }
          } finally {
            setTranscribing(false);
          }
        };
        reader.readAsDataURL(blob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setRecording(false);
    }
  };

  const toggleVoice = () => {
    if (recording) {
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
      setRecording(false);
      return;
    }

    if (!SpeechRecognition || fellBackRef.current) {
      startMediaRecorder();
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = navigator.language || 'en-IN';
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onresult = (event) => {
        const transcript = event.results[0]?.[0]?.transcript;
        if (transcript) {
          sendMessage(transcript);
        }
      };

      recognition.onerror = (event) => {
        if (event.error === 'network' || event.error === 'service-not-allowed') {
          fellBackRef.current = true;
          recognitionRef.current = null;
          startMediaRecorder();
          return;
        }
        setRecording(false);
      };

      recognition.onend = () => {
        if (!fellBackRef.current) {
          setRecording(false);
        }
      };

      fellBackRef.current = false;
      recognitionRef.current = recognition;
      recognition.start();
      setRecording(true);
    } catch {
      startMediaRecorder();
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage();
  };

  return (
    <div className="max-w-3xl mx-auto flex flex-col h-[calc(100vh-11rem)] sm:h-[calc(100vh-9rem)] bg-background border border-border rounded-xl overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-border bg-background-secondary">
        <h1 className="text-lg font-bold text-text-primary">{t('askJanSunoTitle')}</h1>
        <p className="text-xs text-text-secondary">
          {t('askJanSunoSubtitle')}
        </p>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => {
          const isUser = msg.sender === 'user';
          return (
            <div
              key={msg.id}
              className={`flex items-start gap-2.5 ${
                isUser ? 'flex-row-reverse' : 'flex-row'
              }`}
            >
              <div
                className={`w-8 h-8 rounded-lg border border-border flex items-center justify-center shrink-0 ${
                  isUser ? 'bg-primary-light' : 'bg-background-secondary'
                }`}
              >
                {isUser ? (
                  <User className="w-4 h-4 text-text-primary" />
                ) : (
                  <Bot className="w-4 h-4 text-text-primary" />
                )}
              </div>

              <div
                className={`max-w-[82%] rounded-xl border border-border px-4 py-2.5 text-sm space-y-2 ${
                  isUser ? 'bg-primary-light' : 'bg-background-secondary'
                }`}
              >
                <p className="text-text-primary whitespace-pre-line">{msg.text}</p>

                {Array.isArray(msg.complaints) && msg.complaints.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {msg.complaints.map((c) => (
                      <Link
                        key={c._id}
                        to={`/citizen/complaints/${c._id}`}
                        className="flex items-center justify-between gap-2 p-2 rounded-lg bg-background border border-border-light hover:border-border text-xs"
                      >
                        <div>
                          <span className="font-bold text-text-primary">{c.complaintId}</span>
                          <span className="text-text-secondary ml-2">
                            {getCategoryLabel(c.category, lang)}
                          </span>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded border text-[11px] font-medium ${getStatusColor(
                            c.status
                          )}`}
                        >
                          {getStatusLabel(c.status, lang)}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11px] text-text-secondary">{msg.time}</span>
                  {!isUser && supportsSpeechSynthesis && (
                    <button
                      type="button"
                      onClick={() => speakText(msg.text)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-text-primary hover:underline cursor-pointer"
                      aria-label="Read aloud"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>{t('listen')}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {(loading || transcribing) && (
          <div className="flex items-center gap-2 text-xs text-text-secondary">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>
              {transcribing ? t('transcribingAudio') : t('checkingRecords')}
            </span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        className="p-3 border-t border-border bg-background-secondary flex items-center gap-2"
      >
        <button
          type="button"
          onClick={toggleVoice}
          disabled={loading || transcribing}
          className={`p-2.5 rounded-lg border border-border cursor-pointer ${
            recording
              ? 'bg-error-light text-red-900'
              : 'bg-primary hover:bg-primary-dark text-text-primary'
          } disabled:opacity-50`}
          aria-label={recording ? 'Stop listening' : 'Speak question'}
          title={recording ? t('stopRecording') : t('tapToSpeak')}
        >
          {recording ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            recording ? 'Listening... tap mic to stop' : t('askPlaceholder')
          }
          className="flex-1 px-3.5 py-2.5 bg-background border border-border rounded-lg text-sm text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-primary"
        />

        <button
          type="submit"
          disabled={!input.trim() || loading || transcribing}
          className="p-2.5 bg-primary hover:bg-primary-dark text-text-primary border border-border rounded-lg disabled:opacity-50 cursor-pointer"
          aria-label="Send message"
        >
          <Send className="w-5 h-5" />
        </button>
      </form>
    </div>
  );
}
