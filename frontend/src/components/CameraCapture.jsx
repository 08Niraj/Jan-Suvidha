import { useState, useEffect, useRef, useCallback } from 'react';
import { Camera, RotateCcw, Upload, AlertCircle } from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';
import VoiceRecorder from './VoiceRecorder';

export default function CameraCapture({
  imagePreview,
  onCapture,
  onRetake,
  autoStartCamera = false,
}) {
  const { t } = useLanguage();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [error, setError] = useState('');

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      stopStream();
    };
  }, [stopStream]);

  const startCamera = useCallback(async () => {
    setError('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError('Camera is not supported on this device. Please upload a photo instead.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch {
      setError(
        'Camera permission was denied or camera is unavailable. Please allow camera access or upload a photo.'
      );
      setCameraActive(false);
    }
  }, []);

  useEffect(() => {
    if (cameraActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [cameraActive]);

  useEffect(() => {
    if (autoStartCamera && !imagePreview && !cameraActive) {
      startCamera();
    }
  }, [autoStartCamera, imagePreview, cameraActive, startCamera]);

  const capturePhoto = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    canvas.toBlob(
      (blob) => {
        stopStream();
        if (blob) {
          const file = new File([blob], `complaint-${Date.now()}.jpg`, {
            type: 'image/jpeg',
          });
          onCapture({ dataUrl, file });
        }
      },
      'image/jpeg',
      0.85
    );
  }, [onCapture, stopStream]);

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please select a JPEG, PNG, or WebP image.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be smaller than 5 MB.');
      return;
    }

    setError('');
    const reader = new FileReader();
    reader.onload = () => {
      stopStream();
      onCapture({ dataUrl: reader.result, file });
    };
    reader.readAsDataURL(file);
  };

  const handleVoiceCommand = (transcript) => {
    const lower = transcript.toLowerCase();
    if (
      /\b(take\s+(the\s+)?photo|capture(\s+image)?|click(\s+photo)?|photo)\b/i.test(
        lower
      )
    ) {
      if (streamRef.current) {
        capturePhoto();
      } else {
        startCamera();
      }
    } else if (/\bopen\s+(the\s+)?camera\b/i.test(lower)) {
      startCamera();
    }
  };

  if (imagePreview) {
    return (
      <div className="space-y-3">
        <img
          src={imagePreview}
          alt="Captured civic issue"
          className="w-full max-h-80 object-cover rounded-xl border border-border"
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onRetake}
            className="py-2.5 px-4 bg-background-secondary hover:bg-primary-light text-text-primary font-medium border border-border rounded-lg flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{t('retakePhoto')}</span>
          </button>
          <label className="py-2.5 px-4 bg-background hover:bg-primary-light text-text-primary font-medium border border-border rounded-lg flex items-center justify-center gap-2 cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>{t('uploadAnother')}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {error && (
        <div className="p-3 rounded-lg bg-error-light border border-error text-red-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {cameraActive ? (
        <div className="space-y-3">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full max-h-80 object-cover rounded-xl border border-border bg-black"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={capturePhoto}
              className="py-3 px-4 bg-primary hover:bg-primary-dark text-text-primary font-semibold border border-border rounded-xl flex items-center justify-center gap-2 cursor-pointer"
            >
              <Camera className="w-5 h-5" />
              <span>{t('capturePhoto')}</span>
            </button>
            <label className="py-3 px-4 bg-background-secondary hover:bg-primary-light text-text-primary font-medium border border-border rounded-xl flex items-center justify-center gap-2 cursor-pointer">
              <Upload className="w-5 h-5" />
              <span>{t('uploadPhoto')}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>
          <VoiceRecorder
            language="unknown"
            buttonLabel="Voice Command: Say 'Take Photo'"
            onTranscript={handleVoiceCommand}
          />
          <button
            type="button"
            onClick={stopStream}
            className="w-full py-2 px-4 bg-background border border-border-light rounded-lg text-xs font-medium text-text-secondary hover:text-text-primary cursor-pointer"
          >
            Turn Off Camera
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={startCamera}
              className="py-4 px-4 bg-primary hover:bg-primary-dark text-text-primary font-semibold border border-border rounded-xl flex items-center justify-center gap-2 cursor-pointer"
            >
              <Camera className="w-5 h-5" />
              <span>{t('openCamera')}</span>
            </button>

            <label className="py-4 px-4 bg-background-secondary hover:bg-primary-light text-text-primary font-medium border border-border rounded-xl flex items-center justify-center gap-2 cursor-pointer">
              <Upload className="w-5 h-5" />
              <span>{t('uploadPhoto')}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>
          <VoiceRecorder
            language="unknown"
            buttonLabel="Voice Command: Say 'Open Camera'"
            onTranscript={handleVoiceCommand}
          />
        </div>
      )}

      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
