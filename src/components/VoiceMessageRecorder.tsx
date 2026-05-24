import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Mic, Square, Play, Pause, Trash2 } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { pickAudioMime, formatBytes, VOICE_BITRATE, VOICE_MAX_DURATION_SEC } from '@/utils/mediaOptimize';
import { toast } from 'sonner';

interface VoiceMessageRecorderProps {
  audioFile: File | null;
  onAudioChange: (file: File | null) => void;
}

const VoiceMessageRecorder = ({ audioFile, onAudioChange }: VoiceMessageRecorderProps) => {
  const { lang } = useLanguage();
  const [isRecording, setIsRecording] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const mimeRef = useRef<string>('audio/webm');

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, sampleRate: 16000, channelCount: 1 } as MediaTrackConstraints,
      });
      const mimeType = pickAudioMime();
      mimeRef.current = mimeType;
      const mediaRecorder = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: VOICE_BITRATE });
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];
      setDuration(0);

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const ext = mimeType.includes('mp4') ? 'm4a' : mimeType.includes('ogg') ? 'ogg' : 'webm';
        const file = new File([blob], `voice_${Date.now()}.${ext}`, { type: mimeType });
        onAudioChange(file);
        stream.getTracks().forEach(t => t.stop());
        if (timerRef.current) clearInterval(timerRef.current);
      };

      mediaRecorder.start();
      setIsRecording(true);
      timerRef.current = setInterval(() => {
        setDuration(d => {
          const next = d + 1;
          if (next >= VOICE_MAX_DURATION_SEC) {
            // auto-stop at limit
            if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
              mediaRecorderRef.current.stop();
            }
            setIsRecording(false);
            if (timerRef.current) clearInterval(timerRef.current);
            toast.info(
              lang === 'bn'
                ? `সর্বোচ্চ ${VOICE_MAX_DURATION_SEC} সেকেন্ড — রেকর্ডিং বন্ধ হয়েছে`
                : `Max ${VOICE_MAX_DURATION_SEC}s reached — recording stopped`
            );
          }
          return next;
        });
      }, 1000);
    } catch {
      toast.error(lang === 'bn' ? 'মাইক্রোফোন উপলব্ধ নয়' : 'Microphone unavailable');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    if (timerRef.current) clearInterval(timerRef.current);
  };

  const playAudio = () => {
    if (!audioFile) return;
    const url = URL.createObjectURL(audioFile);
    const audio = new Audio(url);
    audioRef.current = audio;
    audio.onended = () => setIsPlaying(false);
    audio.play();
    setIsPlaying(true);
  };

  const stopPlaying = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setIsPlaying(false);
  };

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium flex items-center gap-2">
        🎙️ {lang === 'bn' ? 'ভয়েস মেসেজ' : 'Voice Message'}
      </label>

      {!audioFile ? (
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant={isRecording ? 'destructive' : 'outline'}
            size="sm"
            onClick={isRecording ? stopRecording : startRecording}
            className={`gap-1 ${isRecording ? 'animate-pulse' : ''}`}
          >
            {isRecording ? (
              <>
                <Square className="w-3 h-3" />
                {formatTime(duration)} — {lang === 'bn' ? 'থামান' : 'Stop'}
              </>
            ) : (
              <>
                <Mic className="w-4 h-4" />
                {lang === 'bn' ? 'রেকর্ড করুন' : 'Record'}
              </>
            )}
          </Button>
        </div>
      ) : (
        <div className="flex items-center gap-2 p-2 rounded-lg bg-muted border border-input">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={isPlaying ? stopPlaying : playAudio}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </Button>
          <span className="text-sm text-muted-foreground flex-1 truncate">
            🎙️ {lang === 'bn' ? 'ভয়েস মেসেজ' : 'Voice message'} · {formatBytes(audioFile.size)}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-destructive"
            onClick={() => { onAudioChange(null); stopPlaying(); }}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      )}
    </div>
  );
};

export default VoiceMessageRecorder;
