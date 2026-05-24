import { useState, useRef, useCallback, forwardRef } from 'react';
import { Button } from '@/components/ui/button';
import { Mic, Square } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

interface VoiceRecorderProps {
  onTranscript: (text: string) => void;
}

const VoiceRecorder = forwardRef<HTMLButtonElement, VoiceRecorderProps>(({ onTranscript }, ref) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isSupported, setIsSupported] = useState(true);
  const recognitionRef = useRef<any>(null);
  const { lang } = useLanguage();

  const startRecording = useCallback(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setIsSupported(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = lang === 'bn' ? 'bn-BD' : 'en-US';
    recognition.continuous = true;
    recognition.interimResults = true;

    let finalTranscript = '';

    recognition.onresult = (event: any) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript + ' ';
        } else {
          interim += event.results[i][0].transcript;
        }
      }
      onTranscript(finalTranscript + interim);
    };

    recognition.onerror = () => {
      setIsRecording(false);
    };

    recognition.onend = () => {
      setIsRecording(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsRecording(true);
  }, [lang, onTranscript]);

  const stopRecording = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setIsRecording(false);
  }, []);

  if (!isSupported) return null;

  return (
    <Button
      ref={ref}
      type="button"
      variant={isRecording ? 'destructive' : 'outline'}
      size="sm"
      onClick={isRecording ? stopRecording : startRecording}
      className={`gap-1 ${isRecording ? 'animate-pulse' : ''}`}
    >
      {isRecording ? (
        <>
          <Square className="w-3 h-3" />
          {lang === 'bn' ? 'থামান' : 'Stop'}
        </>
      ) : (
        <>
          <Mic className="w-4 h-4" />
          {lang === 'bn' ? 'ভয়েস' : 'Voice'}
        </>
      )}
    </Button>
  );
});

VoiceRecorder.displayName = 'VoiceRecorder';

export default VoiceRecorder;
