import { useState, useEffect, useCallback } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/contexts/LanguageContext';
import { logout, type RootState } from '@/store/store';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import VoiceRecorder from '@/components/VoiceRecorder';
import VoiceMessageRecorder from '@/components/VoiceMessageRecorder';
import ImageCapture from '@/components/ImageCapture';
import { toast } from 'sonner';
import { LogOut, Send, MessageSquareText, ShieldCheck, CheckCircle2 } from 'lucide-react';
import logo from '/images/logo.jpg';

const EmployeePage = () => {
  const { isEmployee, employeeDbId, employeeId, unitName, departmentName } = useSelector((s: RootState) => s.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { t, lang } = useLanguage();

  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [images, setImages] = useState<File[]>([]);
  const [voiceFile, setVoiceFile] = useState<File | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    if (!isEmployee) navigate('/');
  }, [isEmployee, navigate]);

  const handleVoiceTranscript = useCallback((text: string) => {
    setDescription(prev => (text.length > 0 ? text : prev));
  }, []);

  if (!isEmployee) return null;

  const uploadFile = async (file: File, path: string) => {
    const { data, error } = await supabase.storage.from('attachments').upload(path, file);
    if (error) throw error;
    const { data: urlData } = supabase.storage.from('attachments').getPublicUrl(data.path);
    return urlData.publicUrl;
  };

  const hasContent = description.trim().length > 0 || images.length > 0 || !!voiceFile;

  const handleSubmit = async () => {
    if (!hasContent) return;
    setSubmitting(true);
    try {
      // Fetch daily complaint limit
      const { data: cfg } = await supabase.from('admin_config').select('value').eq('key', 'daily_complaint_limit').maybeSingle();
      const limit = cfg?.value ? Math.max(1, parseInt(cfg.value, 10) || 1) : 1;

      // Count today's submissions for this employee
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);
      const { count, error: countErr } = await supabase
        .from('objections')
        .select('id', { count: 'exact', head: true })
        .eq('employee_db_id', employeeDbId!)
        .gte('submitted_at', startOfDay.toISOString());
      if (countErr) {
        toast.error(countErr.message);
        setSubmitting(false);
        return;
      }
      if ((count || 0) >= limit) {
        toast.error(
          lang === 'bn'
            ? `আপনি আজ ইতিমধ্যে ${limit}টি অভিযোগ জমা দিয়েছেন। আগামীকাল আবার চেষ্টা করুন।`
            : `You have already submitted ${limit} complaint(s) today. Please try again tomorrow.`
        );
        setSubmitting(false);
        return;
      }

      const attachmentUrls: string[] = [];
      for (const img of images) {
        const url = await uploadFile(img, `complaints/${Date.now()}_${img.name}`);
        attachmentUrls.push(url);
      }
      if (voiceFile) {
        const url = await uploadFile(voiceFile, `voice/${Date.now()}_${voiceFile.name}`);
        attachmentUrls.push(`[voice]${url}`);
      }
      const { error } = await supabase.from('objections').insert({
        employee_db_id: employeeDbId!,
        employee_id: employeeId,
        employee_name: '',
        unit_name: unitName,
        department_name: departmentName,
        description: description.trim(),
        priority: 'মাঝারি',
        attachment: attachmentUrls.length > 0 ? JSON.stringify(attachmentUrls) : null,
      });
      if (error) {
        toast.error(error.message);
        setSubmitting(false);
      } else {
        toast.success(t.objectionSuccess);
        setDescription('');
        setImages([]);
        setVoiceFile(null);
        setShowSuccess(true);
        // Auto logout after success display
        setTimeout(() => {
          dispatch(logout());
          navigate('/');
        }, 5000);
      }
    } catch (err: any) {
      toast.error(err.message || 'Upload failed');
      setSubmitting(false);
    }
  };

  if (showSuccess) {
    return (
      <div className="min-h-[100dvh] bg-gradient-to-br from-primary/10 via-background to-success/10 flex items-center justify-center p-4">
        <Card className="w-full max-w-md shadow-card-hover animate-fade-in border-2 border-success/30 overflow-hidden">
          <CardContent className="p-8 flex flex-col items-center text-center space-y-4">
            <div className="w-20 h-20 rounded-full bg-success/15 flex items-center justify-center ring-4 ring-success/20">
              <CheckCircle2 className="w-12 h-12 text-success" strokeWidth={2.5} />
            </div>
            <div className="space-y-1">
              <h2 className="text-xl font-bold text-success">{t.objectionSuccess}</h2>
            </div>
            <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
              <div className="h-full bg-success" style={{ animation: 'shrink 5s linear forwards' }} />
            </div>
            <style>{`@keyframes shrink { from { width: 100%; } to { width: 0%; } }`}</style>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] relative overflow-hidden bg-gradient-to-br from-primary/15 via-background to-accent/15 flex flex-col lg:items-center lg:justify-center lg:p-6">
      {/* Decorative background blobs (desktop) */}
      <div className="hidden lg:block absolute top-[-10%] left-[-5%] w-[480px] h-[480px] rounded-full bg-primary/20 blur-3xl pointer-events-none" />
      <div className="hidden lg:block absolute bottom-[-15%] right-[-10%] w-[560px] h-[560px] rounded-full bg-accent/20 blur-3xl pointer-events-none" />
      <div className="hidden lg:block absolute top-1/3 right-1/4 w-[300px] h-[300px] rounded-full bg-success/10 blur-3xl pointer-events-none" />

      <Card className="relative w-full lg:max-w-5xl shadow-card-hover animate-fade-in border-0 lg:border-2 lg:border-primary/20 rounded-none lg:rounded-2xl overflow-hidden flex flex-col flex-1 lg:flex-none min-h-[100dvh] lg:min-h-0 lg:grid lg:grid-cols-[340px_1fr] backdrop-blur-sm">
        {/* Sidebar (desktop) / Header (mobile) */}
        <div className="gradient-primary relative px-4 py-4 lg:px-6 lg:py-8 text-primary-foreground shrink-0 overflow-hidden lg:flex lg:flex-col lg:justify-between">
          <div className="absolute inset-0 opacity-15 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at 20% 0%, white 0%, transparent 50%), radial-gradient(circle at 80% 100%, white 0%, transparent 50%)' }} />

          {/* Mobile header row */}
          <div className="relative flex items-center justify-between gap-3 lg:hidden">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative shrink-0">
                <img src={logo} alt="MNR Group" className="w-11 h-11 rounded-full border-2 border-primary-foreground/40 object-cover shadow-md" />
                <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-success border-2 border-primary flex items-center justify-center">
                  <ShieldCheck className="w-2.5 h-2.5 text-primary-foreground" />
                </div>
              </div>
              <div className="min-w-0">
                <h1 className="text-base font-bold truncate leading-tight">{t.submitObjection}</h1>
                <p className="text-[11px] text-primary-foreground/80 truncate flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" />
                  {lang === 'bn' ? 'গোপনীয় ও সুরক্ষিত' : 'Confidential & Secure'}
                </p>
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={() => { dispatch(logout()); navigate('/'); }} className="text-primary-foreground hover:bg-primary-foreground/15 shrink-0 h-9 w-9 rounded-full">
              <LogOut className="w-4 h-4" />
            </Button>
          </div>

          {/* Desktop sidebar content */}
          <div className="hidden lg:flex lg:flex-col lg:gap-6 relative">
            <div className="flex items-center gap-3">
              <div className="relative shrink-0">
                <img src={logo} alt="MNR Group" className="w-14 h-14 rounded-full border-2 border-primary-foreground/40 object-cover shadow-lg" />
                <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-success border-2 border-primary flex items-center justify-center">
                  <ShieldCheck className="w-3 h-3 text-primary-foreground" />
                </div>
              </div>
              <div>
                <h2 className="text-lg font-bold leading-tight">MNR Group</h2>
                <p className="text-xs text-primary-foreground/80">{lang === 'bn' ? 'অভিযোগ ব্যবস্থাপনা' : 'Objection System'}</p>
              </div>
            </div>

            <div className="space-y-1">
              <h1 className="text-2xl font-bold leading-tight">{t.submitObjection}</h1>
              <p className="text-sm text-primary-foreground/85 leading-relaxed">
                {lang === 'bn'
                  ? 'আপনার মতামত আমাদের কাছে গুরুত্বপূর্ণ। নিরাপদে এবং গোপনীয়ভাবে আপনার অভিযোগ জানান।'
                  : 'Your feedback matters. Submit your concerns safely and confidentially.'}
              </p>
            </div>

            <div className="space-y-2 pt-2">
              <div className="flex items-start gap-2.5 p-2.5 rounded-lg bg-primary-foreground/10 backdrop-blur-sm border border-primary-foreground/15">
                <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-semibold">{lang === 'bn' ? 'গোপনীয় ও সুরক্ষিত' : 'Confidential & Secure'}</p>
                  <p className="text-[11px] text-primary-foreground/75">{lang === 'bn' ? 'আপনার পরিচয় গোপন রাখা হবে' : 'Your identity stays private'}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 p-2.5 rounded-lg bg-primary-foreground/10 backdrop-blur-sm border border-primary-foreground/15">
                <MessageSquareText className="w-4 h-4 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-semibold">{lang === 'bn' ? 'ভয়েস ও ছবি যুক্ত করুন' : 'Voice & images supported'}</p>
                  <p className="text-[11px] text-primary-foreground/75">{lang === 'bn' ? 'প্রমাণসহ অভিযোগ করুন' : 'Attach evidence easily'}</p>
                </div>
              </div>
            </div>

            <Button variant="ghost" onClick={() => { dispatch(logout()); navigate('/'); }} className="mt-auto justify-start text-primary-foreground hover:bg-primary-foreground/15 rounded-lg">
              <LogOut className="w-4 h-4 mr-2" />
              {lang === 'bn' ? 'লগ আউট' : 'Logout'}
            </Button>
          </div>
        </div>

        {/* Form panel */}
        <CardContent className="p-4 lg:p-8 space-y-3 lg:space-y-5 flex-1 min-h-0 flex flex-col overflow-hidden lg:overflow-y-auto bg-gradient-to-b from-card to-card/80">
          <div className="hidden lg:block">
            <h3 className="text-xl font-bold text-foreground">{lang === 'bn' ? 'অভিযোগ লিখুন' : 'Write your complaint'}</h3>
            <p className="text-sm text-muted-foreground">{lang === 'bn' ? 'নিচের ফর্মটি পূরণ করে জমা দিন' : 'Fill out the form below to submit'}</p>
          </div>

          <div className="space-y-2 flex-1 min-h-0 flex flex-col lg:flex-none">
            <div className="flex items-center justify-between gap-3">
              <label className="text-xs lg:text-sm font-semibold text-foreground flex items-center gap-1.5 uppercase tracking-wide">
                <MessageSquareText className="w-3.5 h-3.5 lg:w-4 lg:h-4 text-primary" />
                {t.objectionDescription}
              </label>
              
            </div>
            <Textarea
              placeholder={t.descriptionPlaceholder}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="resize-none flex-1 min-h-[140px] lg:min-h-[200px] text-sm lg:text-base rounded-lg lg:rounded-xl border-2 border-primary/40 focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:border-primary bg-card shadow-sm"
            />
            <p className="text-[10px] lg:text-xs text-muted-foreground text-right">{description.length} {lang === 'bn' ? 'অক্ষর' : 'characters'}</p>
          </div>

          <div className="lg:grid lg:grid-cols-2 lg:gap-4 space-y-3 lg:space-y-0">
            <VoiceMessageRecorder audioFile={voiceFile} onAudioChange={setVoiceFile} />
            <ImageCapture images={images} onImagesChange={setImages} />
          </div>

          <Button
            onClick={handleSubmit}
            disabled={!hasContent || submitting}
            className="w-full gradient-primary text-primary-foreground shrink-0 shadow-md hover:shadow-lg transition-all hover:scale-[1.01] font-semibold lg:h-12 lg:text-base lg:rounded-xl"
            size="lg"
          >
            <Send className="w-4 h-4 mr-2" />
            {submitting ? t.submitting : t.submit}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default EmployeePage;
