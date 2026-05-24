import { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useSupabaseQuery } from '@/hooks/useSupabaseQuery';
import { useLanguage } from '@/contexts/LanguageContext';
import { logout, type RootState } from '@/store/store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { exportToExcel, exportToPdf, printComplaint, printComplaints } from '@/utils/exportUtils';
import NotificationBell from '@/components/NotificationBell';
import ThemeSwitcher from '@/components/ThemeSwitcher';
import AttachmentViewer from '@/components/AttachmentViewer';
import { LogOut, Globe, FileText, Printer, Download, Trash2, FileDown, Calendar, CalendarDays } from 'lucide-react';
import logo from '/images/logo.jpg';

const UnitAdminPage = () => {
  const { isUnitAdmin, unitAdminName } = useSelector((s: RootState) => s.auth);
  const { isOnline } = useSelector((s: RootState) => s.online);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { t, lang, setLang } = useLanguage();

  const [dateFilter, setDateFilter] = useState('');
  const [monthFilter, setMonthFilter] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [detailObj, setDetailObj] = useState<any | null>(null);

  const { data: objections } = useSupabaseQuery('objections', async () => {
    return supabase.from('objections').select('*').eq('unit_name', unitAdminName).order('submitted_at', { ascending: false });
  }, [unitAdminName]);
  const { data: adminConfig } = useSupabaseQuery('admin_config', () =>
    supabase.from('admin_config').select('*').eq('key', 'unit_hr_delete_enabled')
  );
  const canDelete = adminConfig.some((item) => item.value === 'true');

  useEffect(() => {
    if (!isUnitAdmin) navigate('/');
  }, [isUnitAdmin, navigate]);

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    if (lang === 'en') return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
    const months = ['জানু', 'ফেব্রু', 'মার্চ', 'এপ্রি', 'মে', 'জুন', 'জুলা', 'আগ', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে'];
    const toBangla = (n: number) => n.toString().replace(/[0-9]/g, (d) => '০১২৩৪৫৬৭৮৯'[parseInt(d)]);
    return `${toBangla(d.getDate())} ${months[d.getMonth()]} ${toBangla(d.getFullYear())}`;
  };

  const filtered = objections.filter(obj => {
    const submittedDate = new Date(obj.submitted_at).toISOString();
    if (dateFilter && submittedDate.slice(0, 10) !== dateFilter) return false;
    if (monthFilter && submittedDate.slice(0, 7) !== monthFilter) return false;
    return true;
  });

  if (!isUnitAdmin) return null;

  const deleteComplaint = async (id: string) => {
    if (!confirm(t.deleteObjectionConfirm)) return;
    const { error } = await supabase.from('objections').delete().eq('id', id);
    if (error) toast.error(error.message);
    else toast.success(lang === 'bn' ? 'মুছে ফেলা হয়েছে' : 'Deleted');
  };

  const deleteFiltered = async () => {
    if (filtered.length === 0) return;
    if (!confirm(lang === 'bn' ? `${filtered.length}টি অভিযোগ মুছে ফেলবেন?` : `Delete ${filtered.length} complaints?`)) return;
    const { error } = await supabase.from('objections').delete().in('id', filtered.map(o => o.id));
    if (error) toast.error(error.message);
    else toast.success(lang === 'bn' ? 'নির্বাচিত অভিযোগ মুছে ফেলা হয়েছে' : 'Filtered complaints deleted');
  };

  const deleteSelected = async () => {
    if (selectedIds.length === 0) return;
    if (!confirm(lang === 'bn' ? `${selectedIds.length}টি অভিযোগ মুছে ফেলবেন?` : `Delete ${selectedIds.length} complaints?`)) return;
    const { error } = await supabase.from('objections').delete().in('id', selectedIds);
    if (error) toast.error(error.message);
    else { toast.success(lang === 'bn' ? 'নির্বাচিত অভিযোগ মুছে ফেলা হয়েছে' : 'Selected complaints deleted'); setSelectedIds([]); }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="gradient-primary sticky top-0 z-50 shadow-lg">
        <div className="container mx-auto px-3 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <img src={logo} alt="MNR Group" className="w-8 h-8 sm:w-10 sm:h-10 rounded-full border-2 border-primary-foreground/30 shrink-0" />
            <div className="min-w-0">
              <h1 className="text-sm sm:text-lg font-bold text-primary-foreground truncate">{lang === 'bn' ? 'ইউনিট এডমিন' : 'Unit Admin'}</h1>
              <p className="text-xs text-primary-foreground/70 truncate">{unitAdminName}</p>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <NotificationBell filterField="unit_name" filterValue={unitAdminName} />
            <ThemeSwitcher />
            <Button variant="ghost" size="icon" onClick={() => setLang(lang === 'bn' ? 'en' : 'bn')} className="text-primary-foreground hover:bg-primary-foreground/10"><Globe className="w-4 h-4" /></Button>
            <span className={`hidden sm:inline text-xs px-2 py-1 rounded-full ${isOnline ? 'bg-success/20 text-primary-foreground' : 'bg-warning/20 text-primary-foreground'}`}>{isOnline ? t.online : t.offline}</span>
            <Button variant="ghost" size="icon" onClick={() => { dispatch(logout()); navigate('/'); }} className="text-primary-foreground hover:bg-primary-foreground/10"><LogOut className="w-5 h-5" /></Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 space-y-4">
        <Card className="shadow-card border-primary/10 overflow-hidden">
          <CardContent className="pt-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input type="date" value={dateFilter} onChange={e => setDateFilter(e.target.value)} className="pl-9" />
              </div>
              <div className="relative">
                <CalendarDays className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input type="month" value={monthFilter} onChange={e => setMonthFilter(e.target.value)} className="pl-9" />
              </div>
              <Button variant="outline" className="sm:col-span-2" onClick={() => { setDateFilter(''); setMonthFilter(''); setSelectedIds([]); }}>{t.filterReset}</Button>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => printComplaints(filtered, 'Complaints', { minimal: true })}><Printer className="w-3 h-3 mr-1" />{lang === 'bn' ? 'সব প্রিন্ট' : 'Print all'}</Button>
              <Button size="sm" variant="outline" onClick={() => exportToExcel(filtered, `${unitAdminName}-complaints`, { minimal: true })}><Download className="w-3 h-3 mr-1" />Excel</Button>
              <Button size="sm" variant="outline" onClick={() => exportToPdf(filtered, `${unitAdminName}-complaints`, 'Complaints', { minimal: true })}><FileDown className="w-3 h-3 mr-1" />PDF</Button>
              {canDelete && <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" disabled={selectedIds.length === 0} onClick={deleteSelected}><Trash2 className="w-3 h-3 mr-1" />{lang === 'bn' ? 'সিলেক্ট ডিলিট' : 'Delete selected'}</Button>}
              {canDelete && <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={deleteFiltered}><Trash2 className="w-3 h-3 mr-1" />{lang === 'bn' ? 'ফিল্টার করা ডিলিট' : 'Delete filtered'}</Button>}
            </div>
            <p className="text-xs text-muted-foreground">{t.totalCount}: {filtered.length} {t.items}</p>
          </CardContent>
        </Card>

        {filtered.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground"><FileText className="w-12 h-12 mx-auto mb-3 opacity-30" /><p>{t.noObjections}</p></div>
        ) : filtered.map(obj => (
          <Card key={obj.id} className="shadow-card animate-fade-in cursor-pointer hover:shadow-card-hover transition-all border-primary/10 overflow-hidden" onClick={() => setDetailObj(obj)}>
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  {canDelete && <Checkbox checked={selectedIds.includes(obj.id)} onClick={(e) => e.stopPropagation()} onCheckedChange={(checked) => setSelectedIds(prev => checked ? [...prev, obj.id] : prev.filter(id => id !== obj.id))} />}
                  <span className="text-xs font-medium text-primary bg-primary/10 rounded-full px-2 py-1">{formatDate(obj.submitted_at)}</span>
                </div>
                <div className="flex flex-wrap justify-end gap-2 shrink-0">
                  <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); printComplaint(obj, { minimal: true }); }}><Printer className="w-3 h-3 mr-1" />{t.print}</Button>
                  <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); exportToPdf([obj], `complaint-${obj.id}`, 'Complaint', { minimal: true }); }}><FileDown className="w-3 h-3 mr-1" />PDF</Button>
                  {canDelete && <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={(e) => { e.stopPropagation(); deleteComplaint(obj.id); }}><Trash2 className="w-3 h-3 mr-1" />{t.delete}</Button>}
                </div>
              </div>
              <p className="text-sm leading-6 bg-muted/40 border-l-2 border-primary/30 rounded-md px-3 py-3 whitespace-pre-wrap">{obj.description}</p>
              <AttachmentViewer attachment={obj.attachment} />
            </CardContent>
          </Card>
        ))}
        <Dialog open={!!detailObj} onOpenChange={(open) => !open && setDetailObj(null)}>
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
            <DialogHeader><DialogTitle>{lang === 'bn' ? 'অভিযোগ বিস্তারিত' : 'Complaint details'}</DialogTitle></DialogHeader>
            {detailObj && <div className="space-y-3">
              <p className="text-xs text-muted-foreground">{formatDate(detailObj.submitted_at)}</p>
              <p className="text-sm border-l-2 border-primary/30 pl-3 whitespace-pre-wrap">{detailObj.description}</p>
              <AttachmentViewer attachment={detailObj.attachment} />
              <Button variant="outline" onClick={() => printComplaint(detailObj, { minimal: true })}><Printer className="w-3 h-3 mr-1" />{t.print}</Button>
            </div>}
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
};

export default UnitAdminPage;
