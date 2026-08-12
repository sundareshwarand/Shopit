import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { api } from '../api';

export default function VoiceAssistant() {
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [showPanel, setShowPanel] = useState(false);
  const [response, setResponse] = useState('');
  const recognitionRef = useRef(null);
  const navigate = useNavigate();
  const { user, role } = useAuth();
  const { addItem } = useCart();

  // Check if Web Speech API is available
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const isSupported = !!SpeechRecognition;

  useEffect(() => {
    if (!isSupported) return;

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (event) => {
      let finalTranscript = '';
      let interimTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          finalTranscript += result[0].transcript;
        } else {
          interimTranscript += result[0].transcript;
        }
      }

      setTranscript(finalTranscript || interimTranscript);

      if (finalTranscript) {
        handleIntent(finalTranscript);
      }
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognition.onerror = (event) => {
      console.error('Speech recognition error:', event.error);
      setListening(false);
      if (event.error === 'not-allowed') {
        setResponse('Microphone access denied. Please allow microphone access.');
      }
    };

    recognitionRef.current = recognition;

    return () => {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch (e) { /* ignore */ }
      }
    };
  }, [isSupported]);

  const toggleListening = () => {
    if (!isSupported) {
      setShowPanel(true);
      setResponse('Voice commands require Chrome or Edge browser.');
      return;
    }

    if (!user) {
      setShowPanel(true);
      setResponse('Please log in to use voice commands.');
      return;
    }

    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
    } else {
      setTranscript('');
      setResponse('');
      setShowPanel(true);
      try {
        recognitionRef.current?.start();
        setListening(true);
      } catch (e) {
        setResponse('Could not start voice recognition. Please try again.');
      }
    }
  };

  const handleIntent = async (text) => {
    try {
      const result = await api.parseVoiceIntent(text, role || 'customer');

      // Speak the response
      speak(result.response_text);
      setResponse(result.response_text);

      // Execute the intent
      executeIntent(result);
    } catch (err) {
      const msg = 'Sorry, I couldn\'t process that. Please try again.';
      setResponse(msg);
      speak(msg);
    }
  };

  const speak = (text) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1;
      utterance.pitch = 1;
      window.speechSynthesis.speak(utterance);
    }
  };

  const executeIntent = (intent) => {
    const routes = {
      customer: {
        home: '/',
        orders: '/orders',
        cart: '/cart',
        dashboard: '/dashboard',
        checkout: '/checkout',
      },
      retailer: {
        home: '/retailer',
        returns: '/retailer/returns',
        orders: '/retailer/orders',
        products: '/retailer/products',
        risk: '/retailer/risk',
      },
    };

    switch (intent.intent) {
      case 'navigate':
        const routeMap = routes[role] || routes.customer;
        const path = routeMap[intent.entity];
        if (path) navigate(path);
        break;

      case 'search':
        if (intent.entity) {
          navigate(`/?search=${encodeURIComponent(intent.entity)}`);
        }
        break;

      case 'checkout':
        navigate('/checkout');
        break;

      case 'check_score':
        navigate('/dashboard');
        break;

      case 'track_order':
        navigate('/orders');
        break;

      case 'show_risk_list':
        navigate('/retailer/risk');
        break;

      default:
        break;
    }

    // Auto-hide panel after 3 seconds
    setTimeout(() => setShowPanel(false), 3000);
  };

  return (
    <>
      {/* Floating mic button */}
      <button
        id="voice-assistant-button"
        onClick={toggleListening}
        className={`voice-btn ${listening ? 'listening' : ''}`}
        aria-label="Voice assistant"
      >
        {listening ? (
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 10a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
          </svg>
        ) : (
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
          </svg>
        )}
      </button>

      {/* Transcript panel */}
      {showPanel && (
        <div
          className="fixed bottom-24 right-6 w-80 glass-card p-4 z-50 animate-slideUp"
          style={{ boxShadow: '0 20px 60px rgba(0,0,0,0.5)' }}
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              {listening && (
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              )}
              <span className="text-sm font-semibold text-surface-200">
                {listening ? 'Listening...' : 'Voice Assistant'}
              </span>
            </div>
            <button
              onClick={() => { setShowPanel(false); if (listening) recognitionRef.current?.stop(); }}
              className="text-surface-500 hover:text-white transition-colors bg-transparent border-none cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>

          {transcript && (
            <div className="mb-3 p-3 rounded-xl bg-surface-900/50 border border-surface-700/30">
              <p className="text-xs text-surface-500 mb-1">You said:</p>
              <p className="text-sm text-surface-200">"{transcript}"</p>
            </div>
          )}

          {response && (
            <div className="p-3 rounded-xl bg-brand-900/20 border border-brand-500/20">
              <p className="text-sm text-brand-300">{response}</p>
            </div>
          )}

          {!transcript && !response && (
            <p className="text-xs text-surface-500">
              Try saying: "{role === 'retailer' ? 'Show high risk customers' : 'Show me shoes'}"
            </p>
          )}
        </div>
      )}
    </>
  );
}
