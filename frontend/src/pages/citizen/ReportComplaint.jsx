import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Sparkles,
  X,
} from 'lucide-react';
import api from '../../services/api';
import { useLanguage } from '../../hooks/useLanguage';
import VoiceRecorder from '../../components/VoiceRecorder';
import CameraCapture from '../../components/CameraCapture';
import LocationPicker from '../../components/LocationPicker';
import AutoSendListener from '../../components/AutoSendListener';
import {
  CATEGORIES,
  formatDateTime,
  getCategoryLabel,
  getStatusLabel,
} from '../../utils/helpers';

const STEP_KEYS = ['stepDescribe', 'stepPhoto', 'stepLocation', 'stepReview'];
const DEFAULT_DESCRIPTION =
  'There is an issue about garbage accumulation in this area that needs municipal attention.';

export default function ReportComplaint() {
  const { lang, t } = useLanguage();
  const navigate = useNavigate();
  const routeLocation = useLocation();
  const prefill = routeLocation.state?.prefill;
  const [step, setStep] = useState(1);
  const [aiStatus, setAiStatus] = useState(null);

  useEffect(() => {
    let active = true;
    api
      .get('/ai/status')
      .then((res) => {
        if (active) setAiStatus(res.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Step 1: Description & auto-detected language
  const [detectedLanguage, setDetectedLanguage] = useState('en-IN');
  const [description, setDescription] = useState(
    prefill?.description || DEFAULT_DESCRIPTION
  );

  // Step 2: Photo
  const [imagePreview, setImagePreview] = useState('');
  const [imageFile, setImageFile] = useState(null);

  // Step 3: Location
  const [location, setLocation] = useState(null);

  // Step 4: AI Analysis & Category
  const [analysing, setAnalysing] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiResult, setAiResult] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState(
    prefill?.category || 'other_civic_issue'
  );
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Step 5: Success
  const [createdComplaint, setCreatedComplaint] = useState(null);

  const runAiAnalysis = async (previewDataUrl) => {
    const dataUrl = previewDataUrl || imagePreview;
    if (!dataUrl) return;
    setAnalysing(true);
    setAiError('');

    try {
      const [header, base64Data] = dataUrl.split(',');
      const mimeMatch = header?.match(/data:(.*);base64/);
      const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';

      const res = await api.post('/ai/analyse-image', {
        image: base64Data,
        mimeType,
      });

      const data = res.data;
      setAiResult(data);
      if (data.category) {
        setSelectedCategory(data.category);
      }
      if (data.error) {
        setAiError(
          data.message ||
            'AI image analysis is unavailable right now. Please select the category manually.'
        );
      }
    } catch {
      setAiError(
        'Could not reach AI analysis service. Please select the category manually below.'
      );
    } finally {
      setAnalysing(false);
    }
  };

  const goToReviewStep = (previewOverride) => {
    setStep(4);
    const preview = previewOverride || imagePreview;
    if (preview && !aiResult) {
      runAiAnalysis(preview);
    }
  };

  // Auto-advance Step 1 -> Step 2 when voice input completes
  const handleTranscript = (chunk, lang) => {
    if (lang && lang !== 'unknown') {
      setDetectedLanguage(lang);
    }

    const openCameraPattern = /\bopen\s+(the\s+)?camera\b[.!?]*/gi;
    const cleaned = chunk.replace(openCameraPattern, '').trim();
    if (cleaned) {
      setDescription((prev) =>
        prev && prev !== DEFAULT_DESCRIPTION ? `${prev} ${cleaned}` : cleaned
      );
    }

    setStep(2);
  };

  // Auto-advance Step 2 -> Step 3 when photo is captured or uploaded
  const handleCapture = ({ dataUrl, file }) => {
    setImagePreview(dataUrl);
    setImageFile(file);
    setAiResult(null);
    setStep(3);
  };

  const handleRetake = () => {
    setImagePreview('');
    setImageFile(null);
    setAiResult(null);
  };

  // Auto-advance Step 3 -> Step 4 when GPS location is captured
  const handleLocationCapture = (coords) => {
    setLocation(coords);
    goToReviewStep();
  };

  const handleCancel = () => {
    navigate('/citizen/dashboard');
  };

  const handleSubmit = async () => {
    setSubmitError('');
    if (!location) {
      setSubmitError('GPS location is required before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      let uploadedImageUrl = '';
      if (imageFile) {
        const formData = new FormData();
        formData.append('image', imageFile);
        const uploadRes = await api.post('/complaints/upload-image', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        uploadedImageUrl = uploadRes.data.imageUrl;
      }

      const payload = {
        category: selectedCategory,
        originalDescription: description.trim(),
        originalLanguage: detectedLanguage,
        location,
        aiCategory: aiResult?.category || undefined,
        aiDescription: aiResult?.description || undefined,
        aiConfidence: aiResult?.confidence ?? undefined,
        imageUrl: uploadedImageUrl || undefined,
      };

      const res = await api.post('/complaints', payload);
      setCreatedComplaint(res.data.complaint);
      setStep(5);
    } catch (err) {
      setSubmitError(
        err.response?.data?.message || 'Failed to submit complaint. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setStep(1);
    setDescription(DEFAULT_DESCRIPTION);
    setImagePreview('');
    setImageFile(null);
    setLocation(null);
    setAiResult(null);
    setAiError('');
    setSelectedCategory('other_civic_issue');
    setCreatedComplaint(null);
    setSubmitError('');
  };

  if (step === 5 && createdComplaint) {
    return (
      <div className="max-w-xl mx-auto bg-background border border-border rounded-xl p-6 sm:p-8 text-center space-y-5">
        <div className="w-16 h-16 rounded-full bg-success-light border border-border flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-9 h-9 text-green-700" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-text-primary">
            Complaint Submitted!
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            Your report has been routed to the concerned municipal department.
          </p>
        </div>

        <div className="bg-background-secondary border border-border-light rounded-xl p-4 text-left space-y-2 text-sm">
          <div className="flex justify-between gap-2">
            <span className="text-text-secondary">Complaint ID:</span>
            <span className="font-bold text-text-primary">
              {createdComplaint.complaintId}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-text-secondary">Category:</span>
            <span className="font-medium text-text-primary">
              {getCategoryLabel(createdComplaint.category)}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-text-secondary">Assigned Department:</span>
            <span className="font-medium text-text-primary">
              {createdComplaint.departmentId?.name || 'Assigned Department'}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-text-secondary">Submitted:</span>
            <span className="text-text-primary">
              {formatDateTime(createdComplaint.createdAt)}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-text-secondary">Status:</span>
            <span className="font-semibold text-amber-800">
              {getStatusLabel(createdComplaint.status)}
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <Link
            to={`/citizen/complaints/${createdComplaint._id}`}
            className="flex-1 py-2.5 px-4 bg-primary hover:bg-primary-dark text-text-primary font-semibold border border-border rounded-lg"
          >
            View Complaint
          </Link>
          <button
            type="button"
            onClick={resetForm}
            className="flex-1 py-2.5 px-4 bg-background hover:bg-background-secondary text-text-primary font-medium border border-border rounded-lg cursor-pointer"
          >
            Report Another
          </button>
        </div>
        <Link
          to="/citizen/dashboard"
          className="inline-block text-sm text-text-secondary underline"
        >
          Go to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">{t('reportAnIssue')}</h1>
          <p className="text-sm text-text-secondary">
            {t('stepOf', { step, total: STEP_KEYS.length, label: t(STEP_KEYS[step - 1]) })}
          </p>
        </div>

        <button
          type="button"
          onClick={handleCancel}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-background hover:bg-error-light text-text-primary border border-border rounded-lg text-sm font-medium cursor-pointer"
        >
          <X className="w-4 h-4" />
          <span>{t('cancel')}</span>
        </button>
      </div>

      {/* Progress Bar */}
      <div className="grid grid-cols-4 gap-2">
        {STEP_KEYS.map((labelKey, idx) => {
          const num = idx + 1;
          const active = num <= step;
          return (
            <div key={labelKey} className="space-y-1">
              <div
                className={`h-2 rounded-full border border-border ${
                  active ? 'bg-primary' : 'bg-background'
                }`}
              />
              <p
                className={`text-xs text-center ${
                  num === step ? 'font-semibold text-text-primary' : 'text-text-secondary'
                }`}
              >
                {t(labelKey)}
              </p>
            </div>
          );
        })}
      </div>

      {aiStatus && (!aiStatus.visionConfigured || !aiStatus.sarvamConfigured) && (
        <div className="p-3.5 rounded-xl bg-warning-light border border-border text-amber-950 text-sm flex items-start gap-2.5">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">
              AI API keys are not configured (running in manual fallback mode)
            </p>
            <p className="text-xs mt-0.5">
              {!aiStatus.sarvamConfigured && !aiStatus.visionConfigured
                ? 'SARVAM_API_KEY and VISION_API_KEY are missing. '
                : !aiStatus.sarvamConfigured
                ? 'SARVAM_API_KEY is missing. '
                : 'VISION_API_KEY is missing. '}
              You can still report issues using the pre-filled/typed text description and manual category selection.
            </p>
          </div>
        </div>
      )}

      {/* Step Card */}
      <div className="bg-background border border-border rounded-xl p-5 sm:p-6 space-y-5">
        {step === 1 && (
          <>
            <VoiceRecorder language="unknown" onTranscript={handleTranscript} />
            <p className="text-xs text-text-secondary">
              {t('speakHint')}
            </p>

            <div>
              <label
                htmlFor="description"
                className="block text-sm font-medium text-text-primary mb-1.5"
              >
                {t('orTypeDescription')}
              </label>
              <textarea
                id="description"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t('descriptionPlaceholder')}
                className="w-full p-3 bg-background border border-border rounded-lg text-sm text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            {description.trim() && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-5 py-2.5 bg-primary hover:bg-primary-dark text-text-primary font-semibold border border-border rounded-lg text-sm cursor-pointer"
                >
                  {t('continueToCamera')}
                </button>
              </div>
            )}
          </>
        )}

        {step === 2 && (
          <>
            <div>
              <h2 className="text-lg font-semibold text-text-primary">
                Capture or Upload Photo
              </h2>
              <p className="text-xs text-text-secondary mt-0.5">
                Camera opens automatically. Capture a photo to proceed to location.
              </p>
            </div>

            <CameraCapture
              imagePreview={imagePreview}
              onCapture={handleCapture}
              onRetake={handleRetake}
              autoStartCamera={!imagePreview}
            />

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-background border border-border rounded-lg text-sm font-medium text-text-primary cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>

              {imagePreview && (
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="px-5 py-2.5 bg-primary hover:bg-primary-dark text-text-primary font-semibold border border-border rounded-lg text-sm cursor-pointer"
                >
                  Continue to Location
                </button>
              )}
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <div>
              <h2 className="text-lg font-semibold text-text-primary">
                Detecting GPS Location
              </h2>
              <p className="text-xs text-text-secondary mt-0.5">
                Once your location is captured, we will automatically move to review.
              </p>
            </div>

            <LocationPicker
              location={location}
              onLocationCapture={handleLocationCapture}
            />

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-background border border-border rounded-lg text-sm font-medium text-text-primary cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>

              {location && (
                <button
                  type="button"
                  onClick={() => goToReviewStep()}
                  className="px-5 py-2.5 bg-primary hover:bg-primary-dark text-text-primary font-semibold border border-border rounded-lg text-sm cursor-pointer"
                >
                  Continue to Review
                </button>
              )}
            </div>
          </>
        )}

        {step === 4 && (
          <>
            <div>
              <h2 className="text-lg font-semibold text-text-primary">
                Review & Submit
              </h2>
              <p className="text-xs text-text-secondary mt-0.5">
                Verify the category and details, or say &ldquo;Send&rdquo; to submit.
              </p>
            </div>

            {analysing && (
              <div className="p-4 rounded-xl bg-primary-light border border-border flex items-center gap-3">
                <Loader2 className="w-5 h-5 animate-spin text-text-primary shrink-0" />
                <span className="text-sm font-medium text-text-primary">
                  Analysing your complaint photo...
                </span>
              </div>
            )}

            {aiError && (
              <div className="p-3 rounded-lg bg-warning-light border border-border text-amber-950 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{aiError}</span>
              </div>
            )}

            {aiResult && !aiResult.error && (
              <div className="p-3.5 rounded-xl bg-primary-light border border-border space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-text-primary">
                  <Sparkles className="w-4 h-4" />
                  <span>
                    AI Suggested: {getCategoryLabel(aiResult.category)}
                    {typeof aiResult.confidence === 'number'
                      ? ` (${Math.round(aiResult.confidence * 100)}% confidence)`
                      : ''}
                  </span>
                </div>
                {aiResult.description && (
                  <p className="text-xs text-text-secondary">{aiResult.description}</p>
                )}
              </div>
            )}

            {imagePreview && (
              <img
                src={imagePreview}
                alt="Complaint preview"
                className="w-full max-h-56 object-cover rounded-lg border border-border"
              />
            )}

            <div>
              <label
                htmlFor="category"
                className="block text-sm font-medium text-text-primary mb-1.5"
              >
                {t('issueCategoryLabel')}
              </label>
              <select
                id="category"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-3 py-2.5 bg-background border border-border rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {getCategoryLabel(cat.value, lang)}
                  </option>
                ))}
              </select>
            </div>

            <div className="p-3 rounded-lg bg-background-secondary border border-border-light space-y-1.5 text-sm">
              <p className="text-xs font-medium text-text-secondary uppercase">
                Description
              </p>
              <p className="text-text-primary">
                {description.trim() || 'No description provided'}
              </p>
              {location && (
                <p className="text-xs text-text-secondary pt-1">
                  GPS: {location.lat.toFixed(5)}, {location.lng.toFixed(5)}
                </p>
              )}
            </div>

            {submitError && (
              <div className="p-3 rounded-lg bg-error-light border border-error text-red-800 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            <AutoSendListener
              disabled={submitting || analysing}
              onSendCommand={handleSubmit}
            />

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(3)}
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-background border border-border rounded-lg text-sm font-medium text-text-primary cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting || analysing}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-primary hover:bg-primary-dark text-text-primary font-semibold border border-border rounded-lg disabled:opacity-60 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Submitting...</span>
                  </>
                ) : (
                  <span>Submit Complaint</span>
                )}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
