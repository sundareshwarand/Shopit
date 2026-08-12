import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../../api';

const RETURN_REASONS = [
  'Item does not fit',
  'Wrong item received',
  'Item is defective/damaged',
  'Item looks different than expected',
  'Changed my mind',
  'Found a better price elsewhere',
  'Arrived too late',
  'Other',
];

export default function ReturnFlow() {
  const { orderItemId } = useParams();
  const navigate = useNavigate();
  const [selectedReason, setSelectedReason] = useState('');
  const [additionalText, setAdditionalText] = useState('');
  const [reasonSource, setReasonSource] = useState('selected');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async () => {
    if (!selectedReason && !additionalText.trim()) {
      setError('Please select or enter a return reason');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const reasonText = additionalText.trim()
        ? `${selectedReason}${selectedReason ? ' — ' : ''}${additionalText.trim()}`
        : selectedReason;

      await api.submitReturn({
        order_item_id: parseInt(orderItemId),
        reason_text: reasonText,
        reason_source: reasonSource,
      });

      setSuccess(true);
    } catch (err) {
      setError(err.message || 'Failed to submit return');
    } finally {
      setSubmitting(false);
    }
  };

  // Voice input for reason
  const handleVoiceInput = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError('Voice input requires Chrome or Edge browser');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setAdditionalText(transcript);
      setReasonSource('voice');
    };

    recognition.onerror = (event) => {
      if (event.error === 'not-allowed') {
        setError('Microphone access denied');
      }
    };

    recognition.start();
  };

  if (success) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center animate-fadeIn">
        <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-brand-900/30 border-2 border-brand-500 flex items-center justify-center">
          <svg className="w-10 h-10 text-brand-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">Return Submitted</h2>
        <p className="text-surface-400 mb-6">Your return request has been received and is pending review.</p>
        <button onClick={() => navigate('/orders')} className="btn-primary">
          Back to Orders
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-10 animate-fadeIn">
      <h1 className="text-3xl font-extrabold text-white mb-2">Return Item</h1>
      <p className="text-surface-400 mb-8">Order Item #{orderItemId}</p>

      <div className="glass-card p-6 space-y-6">
        {/* Reason Selection */}
        <div>
          <label className="text-sm font-semibold text-surface-300 mb-3 block">Why are you returning this item?</label>
          <div className="space-y-2">
            {RETURN_REASONS.map((reason) => (
              <label
                key={reason}
                className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all border ${
                  selectedReason === reason
                    ? 'bg-brand-900/20 border-brand-500/30'
                    : 'bg-surface-900/30 border-surface-700/20 hover:border-surface-600/30'
                }`}
              >
                <input
                  type="radio"
                  name="reason"
                  value={reason}
                  checked={selectedReason === reason}
                  onChange={(e) => { setSelectedReason(e.target.value); setReasonSource('selected'); }}
                  className="accent-[var(--color-brand-500)]"
                />
                <span className="text-sm text-surface-200">{reason}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Additional Details */}
        <div>
          <label className="text-sm font-semibold text-surface-300 mb-2 block">Additional details (optional)</label>
          <div className="relative">
            <textarea
              value={additionalText}
              onChange={(e) => { setAdditionalText(e.target.value); if (reasonSource !== 'voice') setReasonSource('typed'); }}
              placeholder="Tell us more about why you're returning this item..."
              rows={3}
              className="input-field resize-none pr-12"
            />
            <button
              type="button"
              onClick={handleVoiceInput}
              className="absolute right-3 top-3 p-2 rounded-lg bg-surface-800 hover:bg-surface-700 text-surface-400 hover:text-brand-400 transition-colors cursor-pointer border-none"
              title="Use voice input"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              </svg>
            </button>
          </div>
          {reasonSource === 'voice' && (
            <p className="text-xs text-brand-400 mt-1 flex items-center gap-1">
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>
              Captured via voice input
            </p>
          )}
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-900/20 border border-red-500/20 text-sm text-red-400">
            {error}
          </div>
        )}

        <button
          onClick={handleSubmit}
          disabled={submitting}
          className="btn-primary w-full py-3"
        >
          {submitting ? (
            <span className="flex items-center gap-2 justify-center">
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Submitting...
            </span>
          ) : (
            'Submit Return Request'
          )}
        </button>
      </div>
    </div>
  );
}
