import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useSupabaseQuery } from '@/hooks/useSupabaseQuery';
import { useLanguage } from '@/contexts/LanguageContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { FileText, Trash2, Search, Printer, Download, FileDown, Upload } from 'lucide-react';
import AttachmentViewer from '@/components/AttachmentViewer';
import { exportToExcel, exportToPdf, importComplaintsFromExcel, printComplaint, printComplaints } from '@/utils/exportUtils';

interface Props {
  isAdmin?: boolean;
  employeeDbId?: string;
  hideEmployeeInfo?: boolean;
}

const ObjectionList = ({ isAdmin, employeeDbId, hideEmployeeInfo }: Props) => {
  const { t, lang } = useLanguage();
  const { data: objections } = useSupabaseQuery('objections', async () => {
    let query = supabase.from('objections').select('*').order('submitted_at', { ascending: false });
    if (employeeDbId) query = query.eq('employee_db_id', employeeDbId);
    return query;
  }, [employeeDbId]);

  const [searchTerm, setSearchTerm] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState<string>('all');
  const [unitFilter, setUnitFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [detailObj, setDetailObj] = useState<any | null>(null);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 5;

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    if (lang === 'en') return d.toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' });
    const months = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
    const toBangla = (n: number) => n.toString().replace(/[0-9]/g, (d) => '০১২৩৪৫৬৭৮৯'[parseInt(d)]);
    return `${toBangla(d.getDate())} ${months[d.getMonth()]} ${toBangla(d.getFullYear())}`;
  };

  const departments = useMemo(() => Array.from(new Set(objections.map(o => o.department_name))).filter(Boolean), [objections]);
  const units = useMemo(() => Array.from(new Set(objections.map(o => o.unit_name))).filter(Boolean), [objections]);
  const filtered = objections.filter(obj => {
    if (unitFilter !== 'all' && obj.unit_name !== unitFilter) return false;
    if (departmentFilter !== 'all' && obj.department_name !== departmentFilter) return false;
    if (dateFilter && new Date(obj.submitted_at).toISOString().slice(0, 10) !== dateFilter) return false;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      return obj.description.toLowerCase().includes(term) || obj.unit_name.toLowerCase().includes(term) || obj.department_name.toLowerCase().includes(term);
    }
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  useEffect(() => { setPage(1); }, [searchTerm, departmentFilter, unitFilter, dateFilter]);

  const deleteObjection = async (id: string) => {
    if (!confirm(t.deleteObjectionConfirm)) return;
    const { error } = await supabase.from('objections').delete().eq('id', id);
    if (error) toast.error(error.message);
    else toast.success(lang === 'bn' ? 'মুছে ফেলা হয়েছে' : 'Deleted');
  };

  const deleteFiltered = async () => {
    if (!isAdmin || filtered.length === 0) return;
    if (!confirm(lang === 'bn' ? `${filtered.length}টি অভিযোগ মুছে ফেলবেন?` : `Delete ${filtered.length} complaints?`)) return;
    const { error } = await supabase.from('objections').delete().in('id', filtered.map(o => o.id));
    if (error) toast.error(error.message);
    else toast.success(lang === 'bn' ? 'নির্বাচিত অভিযোগ মুছে ফেলা হয়েছে' : 'Filtered complaints deleted');
  };

  const deleteSelected = async () => {
    if (!isAdmin || selectedIds.length === 0) return;
    if (!confirm(lang === 'bn' ? `${selectedIds.length}টি অভিযোগ মুছে ফেলবেন?` : `Delete ${selectedIds.length} complaints?`)) return;
    const { error } = await supabase.from('objections').delete().in('id', selectedIds);
    if (error) toast.error(error.message);
    else { toast.success(lang === 'bn' ? 'নির্বাচিত অভিযোগ মুছে ফেলা হয়েছে' : 'Selected complaints deleted'); setSelectedIds([]); }
  };

  const handleImport = async (file?: File) => {
    if (!file) return;
    try {
      const rows = await importComplaintsFromExcel(file);
      if (rows.length === 0) { toast.error(lang === 'bn' ? 'ইম্পোর্ট করার মতো ডাটা নেই' : 'No importable data found'); return; }
      const { error } = await supabase.from('objections').insert(rows as any);
      if (error) toast.error(error.message);
      else toast.success(lang === 'bn' ? `${rows.length}টি অভিযোগ ইম্পোর্ট হয়েছে` : `${rows.length} complaints imported`);
    } catch (err: any) {
      toast.error(err.message || 'Import failed');
    }
  };

  return (
    <div className="space-y-4">
      <Card className="shadow-card">
        <CardContent className="pt-4 space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder={t.searchObjections} value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-9" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            {!hideEmployeeInfo && (
              <Select value={unitFilter} onValueChange={setUnitFilter}>
                <SelectTrigger><SelectValue placeholder={t.unit} /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{lang === 'bn' ? 'সব ইউনিট / অফিস' : 'All units / offices'}</SelectItem>
                  {units.map(unit => <SelectItem key={unit} value={unit}>{unit}</SelectItem>)}
                </SelectContent>
              </Select>
            )}
            <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
              <SelectTrigger><SelectValue placeholder={t.department} /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{lang === 'bn' ? 'সব বিভাগ' : 'All departments'}</SelectItem>
                {departments.map(dept => <SelectItem key={dept} value={dept}>{dept}</SelectItem>)}
              </SelectContent>
            </Select>
            <Input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
            <Button variant="outline" onClick={() => { setSearchTerm(''); setUnitFilter('all'); setDepartmentFilter('all'); setDateFilter(''); setSelectedIds([]); }}>{t.filterReset}</Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => printComplaints(filtered, 'Complaints', { hideDepartment: hideEmployeeInfo })}><Printer className="w-3 h-3 mr-1" />{lang === 'bn' ? 'সব প্রিন্ট' : 'Print all'}</Button>
            <Button size="sm" variant="outline" onClick={() => exportToExcel(filtered, 'complaints', { hideDepartment: hideEmployeeInfo, hideStatus: true, hidePriority: true })}><Download className="w-3 h-3 mr-1" />Excel</Button>
            <Button size="sm" variant="outline" onClick={() => exportToPdf(filtered, 'complaints', 'Complaints')}><FileDown className="w-3 h-3 mr-1" />PDF</Button>
            {isAdmin && <Button size="sm" variant="outline" asChild><label className="cursor-pointer"><Upload className="w-3 h-3 mr-1" />Import<input type="file" accept=".xlsx,.xls" className="sr-only" onChange={(e) => handleImport(e.target.files?.[0])} /></label></Button>}
            {isAdmin && <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" disabled={selectedIds.length === 0} onClick={deleteSelected}><Trash2 className="w-3 h-3 mr-1" />{lang === 'bn' ? 'সিলেক্ট ডিলিট' : 'Delete selected'}</Button>}
            {isAdmin && <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={deleteFiltered}><Trash2 className="w-3 h-3 mr-1" />{lang === 'bn' ? 'ফিল্টার করা ডিলিট' : 'Delete filtered'}</Button>}
          </div>
          <p className="text-xs text-muted-foreground">{t.totalCount}: {filtered.length} {t.items} {totalPages > 1 && <span className="ml-2">• {lang === 'bn' ? 'পৃষ্ঠা' : 'Page'} {currentPage}/{totalPages}</span>}</p>
        </CardContent>
      </Card>

      {filtered.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground"><FileText className="w-12 h-12 mx-auto mb-3 opacity-30" /><p>{t.noObjections}</p></div>
      ) : (
        <>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {paginated.map((obj) => (
            <Card key={obj.id} className="group relative shadow-card hover:shadow-card-hover transition-all duration-300 animate-fade-in cursor-pointer border border-primary/15 hover:border-primary/40 hover:-translate-y-0.5 overflow-hidden bg-gradient-to-br from-card via-card to-primary/5" onClick={() => setDetailObj(obj)}>
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary via-accent to-primary/60" />
              <CardContent className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex items-start gap-2.5 flex-1">
                    {isAdmin && <Checkbox className="mt-1" checked={selectedIds.includes(obj.id)} onClick={(e) => e.stopPropagation()} onCheckedChange={(checked) => setSelectedIds(prev => checked ? [...prev, obj.id] : prev.filter(id => id !== obj.id))} />}
                    <div className="min-w-0 space-y-1.5">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-primary bg-primary/10 ring-1 ring-primary/20 rounded-full px-2.5 py-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                        {formatDate(obj.submitted_at)}
                      </span>
                      {!hideEmployeeInfo && (
                        <p className="text-xs text-muted-foreground truncate font-medium">{obj.unit_name} • {obj.department_name}</p>
                      )}
                    </div>
                  </div>
                </div>
                <p className="text-sm leading-6 bg-muted/50 border-l-[3px] border-primary/40 rounded-md px-3.5 py-3 whitespace-pre-wrap line-clamp-5">{obj.description}</p>
                <AttachmentViewer attachment={obj.attachment} />
                <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-border/50">
                  <Button size="sm" variant="outline" className="h-8" onClick={(e) => { e.stopPropagation(); printComplaint(obj); }}><Printer className="w-3 h-3 mr-1" />{t.print}</Button>
                  <Button size="sm" variant="outline" className="h-8" onClick={(e) => { e.stopPropagation(); exportToPdf([obj], `complaint-${obj.id}`, 'Complaint'); }}><FileDown className="w-3 h-3 mr-1" />PDF</Button>
                  {isAdmin && <Button size="sm" variant="ghost" className="h-8 text-destructive hover:text-destructive hover:bg-destructive/10" onClick={(e) => { e.stopPropagation(); deleteObjection(obj.id); }}><Trash2 className="w-3 h-3 mr-1" />{t.delete}</Button>}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 pt-2">
            <Button size="sm" variant="outline" disabled={currentPage <= 1} onClick={() => setPage(p => Math.max(1, p - 1))}>{lang === 'bn' ? 'পূর্ববর্তী' : 'Previous'}</Button>
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter(n => n === 1 || n === totalPages || Math.abs(n - currentPage) <= 1)
              .map((n, idx, arr) => (
                <span key={n} className="flex items-center gap-1">
                  {idx > 0 && arr[idx - 1] !== n - 1 && <span className="text-muted-foreground text-xs">…</span>}
                  <Button size="sm" variant={n === currentPage ? 'default' : 'outline'} className="h-8 min-w-8 px-2" onClick={() => setPage(n)}>{n}</Button>
                </span>
              ))}
            <Button size="sm" variant="outline" disabled={currentPage >= totalPages} onClick={() => setPage(p => Math.min(totalPages, p + 1))}>{lang === 'bn' ? 'পরবর্তী' : 'Next'}</Button>
          </div>
        )}
        </>
      )}
      <Dialog open={!!detailObj} onOpenChange={(open) => !open && setDetailObj(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{lang === 'bn' ? 'অভিযোগ বিস্তারিত' : 'Complaint details'}</DialogTitle></DialogHeader>
          {detailObj && <div className="space-y-3">
            <p className="text-xs text-muted-foreground">{formatDate(detailObj.submitted_at)}</p>
            {!hideEmployeeInfo && <p className="text-sm text-muted-foreground">{t.unit}: {detailObj.unit_name} • {t.department}: {detailObj.department_name}</p>}
            <p className="text-sm border-l-2 border-primary/30 pl-3 whitespace-pre-wrap">{detailObj.description}</p>
            <AttachmentViewer attachment={detailObj.attachment} />
            <Button variant="outline" onClick={() => printComplaint(detailObj)}><Printer className="w-3 h-3 mr-1" />{t.print}</Button>
          </div>}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ObjectionList;
