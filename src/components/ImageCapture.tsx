import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Camera, Upload, X, SwitchCamera, Loader2 } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { compressImage, formatBytes } from '@/utils/mediaOptimize';
import { toast } from 'sonner';

interface ImageCaptureProps {
  images: File[];
  onImagesChange: (images: File[]) => void;
  maxImages?: number;
}

const ImageCapture = ({ images, onImagesChange, maxImages = 5 }: ImageCaptureProps) => {
  const { lang } = useLanguage();
  const [showCamera, setShowCamera] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');
  const [optimizing, setOptimizing] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const startCamera = async (facing: 'user' | 'environment') => {
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 } }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch {
      setShowCamera(false);
    }
  };

  const openCamera = async () => {
    setShowCamera(true);
    setTimeout(() => startCamera(facingMode), 300);
  };

  const switchCamera = () => {
    const newMode = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(newMode);
    startCamera(newMode);
  };

  const capturePhoto = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(videoRef.current, 0, 0);
    canvas.toBlob(async (blob) => {
      if (blob) {
        const raw = new File([blob], `photo_${Date.now()}.jpg`, { type: 'image/jpeg' });
        try {
          setOptimizing(true);
          const compressed = await compressImage(raw);
          onImagesChange([...images, compressed]);
        } catch (e: any) {
          toast.error(e?.message || 'Compression failed');
        } finally {
          setOptimizing(false);
        }
      }
      closeCamera();
    }, 'image/jpeg', 0.9);
  };

  const closeCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    setShowCamera(false);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const remaining = maxImages - images.length;
    const newFiles = files.slice(0, remaining);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (newFiles.length === 0) return;
    setOptimizing(true);
    const compressed: File[] = [];
    let savedBytes = 0;
    for (const f of newFiles) {
      try {
        const before = f.size;
        const out = await compressImage(f);
        savedBytes += Math.max(0, before - out.size);
        compressed.push(out);
      } catch (err: any) {
        toast.error(`${f.name}: ${err?.message || 'Skipped'}`);
      }
    }
    setOptimizing(false);
    if (compressed.length > 0) {
      onImagesChange([...images, ...compressed]);
      if (savedBytes > 50 * 1024) {
        toast.success(
          lang === 'bn'
            ? `ছবি অপ্টিমাইজ করা হয়েছে — ${formatBytes(savedBytes)} সাশ্রয়`
            : `Images optimized — saved ${formatBytes(savedBytes)}`
        );
      }
    }
  };

  const removeImage = (index: number) => {
    onImagesChange(images.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium flex items-center gap-2">
        📷 {lang === 'bn' ? 'ছবি সংযুক্ত করুন' : 'Attach Photos'}
        <span className="text-xs text-muted-foreground">({images.length}/{maxImages})</span>
      </label>

      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={openCamera}
          disabled={images.length >= maxImages}
          className="gap-1"
        >
          <Camera className="w-4 h-4" />
          {lang === 'bn' ? 'ক্যামেরা' : 'Camera'}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => fileInputRef.current?.click()}
          disabled={images.length >= maxImages || optimizing}
          className="gap-1"
        >
          {optimizing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
          {optimizing ? (lang === 'bn' ? 'অপ্টিমাইজ...' : 'Optimizing...') : (lang === 'bn' ? 'আপলোড' : 'Upload')}
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={handleFileUpload}
        />
      </div>

      {images.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-2">
          {images.map((img, i) => (
            <div key={i} className="relative w-16 h-16 rounded-lg overflow-hidden border border-input group">
              <img src={URL.createObjectURL(img)} alt="" className="w-full h-full object-cover" />
              <span className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-[9px] text-center py-0.5">
                {formatBytes(img.size)}
              </span>
              <button
                type="button"
                onClick={() => removeImage(i)}
                className="absolute top-0 right-0 bg-destructive text-destructive-foreground rounded-bl-lg p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      <Dialog open={showCamera} onOpenChange={(open) => { if (!open) closeCamera(); }}>
        <DialogContent className="max-w-lg p-0 overflow-hidden">
          <DialogHeader className="p-4 pb-0">
            <DialogTitle>{lang === 'bn' ? 'ছবি তুলুন' : 'Take Photo'}</DialogTitle>
          </DialogHeader>
          <div className="relative bg-black">
            <video ref={videoRef} autoPlay playsInline muted className="w-full aspect-video object-cover" />
          </div>
          <div className="flex justify-center gap-3 p-4">
            <Button variant="outline" size="icon" onClick={switchCamera}>
              <SwitchCamera className="w-5 h-5" />
            </Button>
            <Button onClick={capturePhoto} className="gradient-primary text-primary-foreground px-6">
              <Camera className="w-5 h-5 mr-2" />
              {lang === 'bn' ? 'ছবি তুলুন' : 'Capture'}
            </Button>
            <Button variant="ghost" onClick={closeCamera}>
              {lang === 'bn' ? 'বাতিল' : 'Cancel'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ImageCapture;
