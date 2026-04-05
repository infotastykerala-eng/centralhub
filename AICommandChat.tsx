'use client';

import { useState, useRef, useEffect } from 'react';
import { AICommandService, CommandResult } from '@/lib/services/aiCommandService';
import { MultilingualService } from '@/lib/services/multilingualService';
import { UserContextService } from '@/lib/services/userContextService';
import { TTSService } from '@/lib/services/ttsService';
import { EmotionDetectionService, EmotionType } from '@/lib/services/emotionDetectionService';
import { supabase } from '@/lib/supabase';

interface Message {
  id: string;
  type: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  action?: any;
  needsConfirmation?: boolean;
  data?: any;
  emotion?: EmotionType;
}

interface ConfirmationState {
  message: string;
  action: any;
  onConfirm: () => void;
  onCancel: () => void;
}

interface AICommandChatProps {
  isMobileFullScreen?: boolean;
  onMobileClose?: () => void;
}

export default function AICommandChat({ isMobileFullScreen = false, onMobileClose }: AICommandChatProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [preferredName, setPreferredName] = useState('Tinu chetta');
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [confirmation, setConfirmation] = useState<ConfirmationState | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [recognitionSupported, setRecognitionSupported] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const lastSpokenMessageIdRef = useRef<string | null>(null);

  useEffect(() => {
    const loadUserContext = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const context = await UserContextService.getOrCreateContext(user.id);
        const name = context?.preferred_name || 'Tinu chetta';
        setPreferredName(name);

        setMessages([{
          id: '1',
          type: 'system',
          content: `Hey ${name}! Kuttanzz here. Ready to help with inventory, pricing, orders - whatever you need.\n\nTry:\n"low stock kanikkanam"\n"price കൂട്ടുക"\n"best sellers"\n\nMalayalam & English work! 🎤`,
          timestamp: new Date(),
        }]);
      } else {
        setMessages([{
          id: '1',
          type: 'system',
          content: 'Hey! Kuttanzz here. Ready to help with inventory, pricing, orders - whatever you need.\n\nTry:\n"low stock kanikkanam"\n"price കൂട്ടുക"\n"best sellers"\n\nMalayalam & English work! 🎤',
          timestamp: new Date(),
        }]);
      }
    };

    loadUserContext();
  }, []);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  useEffect(() => {
    const lastMessage = messages[messages.length - 1];

    if (lastMessage &&
        lastMessage.type === 'assistant' &&
        lastMessage.id !== lastSpokenMessageIdRef.current) {

      lastSpokenMessageIdRef.current = lastMessage.id;

      if (TTSService.isCriticalMessage(lastMessage.content, lastMessage.data)) {
        setTimeout(() => {
          handleSpeak(lastMessage.id, lastMessage.content, lastMessage.emotion, lastMessage.data);
        }, 300);
      }
    }
  }, [messages]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      TTSService.initialize();

      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        setRecognitionSupported(true);
        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.continuous = false;
        recognitionRef.current.interimResults = false;
        recognitionRef.current.lang = 'ml-IN';

        recognitionRef.current.onstart = () => {
          TTSService.stop();
          setIsSpeaking(false);
          setSpeakingMessageId(null);
        };

        recognitionRef.current.onresult = (event: any) => {
          const transcript = event.results[0][0].transcript;
          setInput(transcript);
          setIsListening(false);
        };

        recognitionRef.current.onerror = (event: any) => {
          console.error('Speech recognition error:', event.error);
          setIsListening(false);
          if (event.error === 'no-speech') {
            addMessage('system', 'No speech detected. Please try again.');
          }
        };

        recognitionRef.current.onend = () => {
          setIsListening(false);
        };
      }
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      TTSService.stop();
    };
  }, []);

  const startVoiceInput = () => {
    if (recognitionRef.current && !isListening) {
      setIsListening(true);
      try {
        recognitionRef.current.start();
      } catch (error) {
        console.error('Error starting speech recognition:', error);
        setIsListening(false);
      }
    }
  };

  const stopVoiceInput = () => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
  };

  const handleSpeak = async (messageId: string, text: string, emotion?: EmotionType, data?: any) => {
    try {
      setIsSpeaking(true);
      setSpeakingMessageId(messageId);

      await TTSService.speak(text, emotion, data);

      setIsSpeaking(false);
      setSpeakingMessageId(null);
    } catch (error) {
      console.error('Failed to speak:', error);
      setIsSpeaking(false);
      setSpeakingMessageId(null);
    }
  };

  const handleStopSpeaking = () => {
    TTSService.stop();
    setIsSpeaking(false);
    setSpeakingMessageId(null);
  };

  const addMessage = (type: 'user' | 'assistant' | 'system', content: string, action?: any, data?: any) => {
    const emotion = type === 'assistant' ? TTSService.getEmotion(content, data) : undefined;

    const newMessage: Message = {
      id: Date.now().toString(),
      type,
      content,
      timestamp: new Date(),
      action,
      data,
      emotion,
    };
    setMessages((prev) => [...prev, newMessage]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isProcessing) return;

    const userInput = input.trim();
    setInput('');
    addMessage('user', userInput);
    setIsProcessing(true);

    try {
      const result = await AICommandService.processCommand(userInput, preferredName);

      if (result.needsConfirmation) {
        const actionToExecute = result.action;
        if (!actionToExecute) {
          addMessage('assistant', 'No action to execute.');
          return;
        }

        setConfirmation({
          message: result.confirmationMessage || 'Are you sure you want to proceed?',
          action: actionToExecute,
          onConfirm: async () => {
            setConfirmation(null);
            setIsProcessing(true);
            try {
              const execResult = await AICommandService.executeAction(actionToExecute, preferredName);
              addMessage('assistant', execResult.message);
            } catch (error: any) {
              addMessage('assistant', error.message || 'Failed to execute that action.');
            } finally {
              setIsProcessing(false);
            }
          },
          onCancel: () => {
            setConfirmation(null);
            addMessage('assistant', `Alright ${preferredName}, cancelled that.`);
            setIsProcessing(false);
          },
        });
      } else {
        addMessage('assistant', result.message, result.action, result.data);
      }
    } catch (error: any) {
      addMessage('assistant', error.message || 'Failed to process that command.');
    } finally {
      if (!confirmation) {
        setIsProcessing(false);
      }
    }
  };

  const isChatOpen = isOpen || isMobileFullScreen;
  const handleClose = () => {
    if (isMobileFullScreen && onMobileClose) {
      onMobileClose();
    } else {
      setIsOpen(false);
    }
  };

  return (
    <>
      {!isOpen && !isMobileFullScreen && (
        <button
          onClick={() => setIsOpen(true)}
          className="hidden md:flex fixed bottom-6 right-6 w-14 h-14 bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-lg items-center justify-center transition-all hover:scale-110 z-50 overflow-hidden"
        >
          <img src="/image.png" alt="Kuttanzz" className="w-full h-full object-cover" />
        </button>
      )}

      {isChatOpen && (
        <div className={`
          fixed bg-white flex flex-col z-50 border border-gray-200
          ${isMobileFullScreen
            ? 'inset-0 md:bottom-6 md:right-6 md:left-auto md:top-auto md:w-96 md:h-[600px] md:rounded-lg md:shadow-2xl'
            : 'bottom-6 right-6 w-96 h-[600px] rounded-lg shadow-2xl'
          }
        `}>
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img src="/image.png" alt="Kuttanzz" className="w-10 h-10 rounded-full object-cover" />
              <div>
                <h3 className="font-semibold">Kuttanzz</h3>
                <p className="text-xs text-blue-100">മലയാളം + English 🎤</p>
              </div>
            </div>
            <button
              onClick={handleClose}
              className="text-white hover:bg-blue-800 rounded px-2 py-1 transition-colors"
            >
              ✕
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((message) => (
              <div key={message.id}>
                <div
                  className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'} gap-2`}
                >
                  {message.type !== 'user' && (
                    <img src="/image.png" alt="Kuttanzz" className="w-8 h-8 rounded-full object-cover flex-shrink-0" />
                  )}
                  <div className="flex flex-col gap-2">
                    <div
                      className={`max-w-[80%] rounded-lg p-3 ${
                        message.type === 'user'
                          ? 'bg-blue-600 text-white'
                          : message.type === 'system'
                          ? 'bg-gray-100 text-gray-700 border border-gray-200'
                          : 'bg-gray-200 text-gray-900'
                      }`}
                    >
                      {message.emotion && message.type === 'assistant' && (
                        <div className="flex items-center gap-1 mb-2">
                          <span className="text-base">
                            {EmotionDetectionService.getEmotionIndicator(message.emotion).emoji}
                          </span>
                          <span className={`text-xs font-medium ${EmotionDetectionService.getEmotionIndicator(message.emotion).color}`}>
                            {EmotionDetectionService.getEmotionIndicator(message.emotion).label}
                          </span>
                        </div>
                      )}
                      <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                      <p className="text-xs opacity-70 mt-1">
                        {message.timestamp.toLocaleTimeString()}
                      </p>
                    </div>

                    {/* Speak button for assistant messages */}
                    {message.type === 'assistant' && (
                      <button
                        onClick={() => {
                          if (isSpeaking && speakingMessageId === message.id) {
                            handleStopSpeaking();
                          } else {
                            handleSpeak(message.id, message.content, message.emotion, message.data);
                          }
                        }}
                        className={`self-start px-3 py-1.5 text-xs rounded-lg transition-all font-medium ${
                          isSpeaking && speakingMessageId === message.id
                            ? 'bg-red-500 text-white hover:bg-red-600 animate-pulse'
                            : 'bg-blue-500 text-white hover:bg-blue-600'
                        }`}
                        title={isSpeaking && speakingMessageId === message.id ? 'Stop speaking' : 'Speak this message'}
                      >
                        {isSpeaking && speakingMessageId === message.id ? '⏹️ Stop' : '🔊 Speak'}
                      </button>
                    )}
                  </div>
                </div>

                {/* Display inventory data as cards */}
                {message.data && Array.isArray(message.data) && message.data.length > 0 && message.data[0].product_name && (
                  <div className="mt-3 ml-10 space-y-2">
                    {message.data.map((item: any, idx: number) => (
                      <div
                        key={idx}
                        className={`flex items-center gap-3 p-3 rounded-lg border ${
                          item.status === 'out'
                            ? 'bg-red-50 border-red-200'
                            : 'bg-orange-50 border-orange-200'
                        }`}
                      >
                        {item.image_url && (
                          <img
                            src={item.image_url}
                            alt={item.product_name}
                            className="w-12 h-12 object-cover rounded"
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-gray-900 text-sm truncate">
                            {item.product_name}
                          </p>
                          <p className="text-xs text-gray-600">
                            Stock: {item.stock_quantity} units
                            {item.threshold && ` (threshold: ${item.threshold})`}
                          </p>
                        </div>
                        <span
                          className={`px-2 py-1 rounded text-xs font-semibold whitespace-nowrap ${
                            item.status === 'out'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-orange-100 text-orange-700'
                          }`}
                        >
                          {item.status === 'out' ? 'OUT' : 'LOW'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {isProcessing && !confirmation && (
              <div className="flex justify-start gap-2">
                <img src="/image.png" alt="Kuttanzz" className="w-8 h-8 rounded-full object-cover flex-shrink-0" />
                <div className="bg-gray-200 text-gray-900 rounded-lg p-3">
                  <p className="text-sm text-gray-600 mb-2">One sec...</p>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-gray-600 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-gray-600 rounded-full animate-bounce delay-100"></div>
                    <div className="w-2 h-2 bg-gray-600 rounded-full animate-bounce delay-200"></div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <form onSubmit={handleSubmit} className="p-4 border-t border-gray-200 bg-white">
            <div className="flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  if (e.target.value.length > 0 && isSpeaking) {
                    handleStopSpeaking();
                  }
                }}
                placeholder="മലയാളം / English..."
                disabled={isProcessing}
                className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 text-base"
              />
              {recognitionSupported && (
                <button
                  type="button"
                  onClick={isListening ? stopVoiceInput : startVoiceInput}
                  disabled={isProcessing}
                  className={`px-4 py-3 rounded-lg transition-all font-medium ${
                    isListening
                      ? 'bg-red-600 text-white hover:bg-red-700 animate-pulse'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                  title={isListening ? 'Stop recording' : 'Start voice input'}
                >
                  {isListening ? '⏹️' : '🎤'}
                </button>
              )}
              <button
                type="submit"
                disabled={isProcessing || !input.trim()}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
              >
                Send
              </button>
            </div>
          </form>
        </div>
      )}

      {confirmation && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Confirm Action</h3>
            <p className="text-gray-700 mb-6">{confirmation.message}</p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={confirmation.onCancel}
                className="px-5 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
              >
                Cancel
              </button>
              <button
                onClick={confirmation.onConfirm}
                className="px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
