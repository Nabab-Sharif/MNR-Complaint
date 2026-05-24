import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { X, Download } from 'lucide-react';

interface AttachmentViewerProps {
  attachment: string | null;
}

const AttachmentViewer = ({ attachment }: AttachmentViewerProps) => {
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  if (!attachment) return null;

  let urls: string[] = [];
  try {
    urls = JSON.parse(attachment);
  } catch {
    urls = [attachment];
  }

  if (!urls.length) return null;

  const images = urls.filter(u => !u.startsWith('[voice]'));
  const voices = urls.filter(u => u.startsWith('[voice]')).map(u => u.replace('[voice]', ''));

  const downloadImage = async (url: string, index: number) => {
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `attachment_${index + 1}.jpg`;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch { /* ignore */ }
  };

  return (
    <div className="space-y-2">
      {images.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {images.map((url, i) => (
            <div key={i} className="relative group">
              <img
                src={url}
                alt={`attachment-${i}`}
                className="w-16 h-16 object-cover rounded-lg border cursor-pointer hover:opacity-80 transition-opacity"
                onClick={() => setLightboxUrl(url)}
              />
              <Button
                variant="ghost"
                size="icon"
                className="absolute -top-1 -right-1 h-5 w-5 bg-background/80 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={(e) => { e.stopPropagation(); downloadImage(url, i); }}
              >
                <Download className="w-3 h-3" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {voices.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {voices.map((url, i) => (
            <audio key={i} controls className="h-8 max-w-[200px]" src={url} />
          ))}
        </div>
      )}

      {lightboxUrl && (
        <div className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center p-4" onClick={() => setLightboxUrl(null)}>
          <div className="absolute top-4 right-4 flex gap-2">
            <Button variant="ghost" size="icon" className="text-white hover:bg-white/20" onClick={(e) => { e.stopPropagation(); downloadImage(lightboxUrl, 0); }}>
              <Download className="w-6 h-6" />
            </Button>
            <Button variant="ghost" size="icon" className="text-white hover:bg-white/20" onClick={() => setLightboxUrl(null)}>
              <X className="w-6 h-6" />
            </Button>
          </div>
          <img src={lightboxUrl} alt="Full view" className="max-w-full max-h-full rounded-lg" onClick={e => e.stopPropagation()} />
        </div>
      )}
    </div>
  );
};

export default AttachmentViewer;
