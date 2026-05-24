import { useState, useEffect, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useSupabaseQuery } from '@/hooks/useSupabaseQuery';
import { useLanguage } from '@/contexts/LanguageContext';
import { logout, type RootState } from '@/store/store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import AttachmentViewer from '@/components/AttachmentViewer';
import { exportToExcel, exportToPdf, importComplaintsFromExcel, printComplaint, printComplaints } from '@/utils/exportUtils';
import { toast } from 'sonner';
import NotificationBell from '@/components/NotificationBell';
import ThemeSwitcher from '@/components/ThemeSwitcher';
import {
  Plus, Pencil, Trash2, LogOut, Building2, Users, FolderTree,
  Settings, FileText, LayoutDashboard, Globe, TrendingUp, ChevronRight,
  Calendar, CalendarDays, Printer, Download, FileDown, Upload, Shield
} from 'lucide-react';
import logo from '/images/logo.jpg';

const AdminPanel = () => {
  const { isAdmin } = useSelector((s: RootState) => s.auth);
  const { isOnline } = useSelector((s: RootState) => s.online);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { t, lang, setLang } = useLanguage();

  const { data: units } = useSupabaseQuery('units', () =>
    supabase.from('units').select('*').order('created_at', { ascending: false })
  );
  const { data: departments } = useSupabaseQuery('departments', () =>
    supabase.from('departments').select('*').order('created_at', { ascending: false })
  );
  const { data: employees } = useSupabaseQuery('employees', () =>
    supabase.from('employees').select('*').order('created_at', { ascending: false })
  );
  const { data: formFields } = useSupabaseQuery('form_fields', () =>
    supabase.from('form_fields').select('*').order('created_at', { ascending: true })
  );
  const { data: objections } = useSupabaseQuery('objections', () =>
    supabase.from('objections').select('*').order('submitted_at', { ascending: false })
  );
  const { data: adminConfig } = useSupabaseQuery('admin_config', () =>
    supabase.from('admin_config').select('*')
  );
  const unitHrDeleteEnabled = adminConfig.some((item) => item.key === 'unit_hr_delete_enabled' && item.value === 'true');
  const dailyComplaintLimit = (() => {
    const row = adminConfig.find((item) => item.key === 'daily_complaint_limit');
    const n = row ? parseInt(row.value, 10) : 1;
    return Number.isFinite(n) && n > 0 ? n : 1;
  })();
  const [dailyLimitInput, setDailyLimitInput] = useState<string>('1');
  useEffect(() => { setDailyLimitInput(String(dailyComplaintLimit)); }, [dailyComplaintLimit]);
  const [dupEmpDialog, setDupEmpDialog] = useState<{ existing: any; deptId: string } | null>(null);

  // Unit state
  const [editingUnitId, setEditingUnitId] = useState<string | null>(null);
  const [newUnitName, setNewUnitName] = useState('');
  const [newUnitAdminId, setNewUnitAdminId] = useState('');
  // Dept state
  const [editingDeptId, setEditingDeptId] = useState<string | null>(null);
  const [newDeptName, setNewDeptName] = useState('');
  const [addDeptForUnit, setAddDeptForUnit] = useState<string | null>(null);
  // Employee state
  const [addEmpForDept, setAddEmpForDept] = useState<string | null>(null);
  const [newEmpName, setNewEmpName] = useState('');
  const [newEmpId, setNewEmpId] = useState('');
  const [newEmpPhone, setNewEmpPhone] = useState('');
  const [editingEmpId, setEditingEmpId] = useState<string | null>(null);
  const [newEmpIsHrAdmin, setNewEmpIsHrAdmin] = useState(false);
  // Form field state
  const [newFieldKey, setNewFieldKey] = useState('');
  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [editingFieldId, setEditingFieldId] = useState<string | null>(null);
  const [editFieldLabel, setEditFieldLabel] = useState('');
  const [isSavingUnit, setIsSavingUnit] = useState(false);
  const [isSavingField, setIsSavingField] = useState(false);
  // Unit detail view
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);
  const [selectedDeptId, setSelectedDeptId] = useState<string | null>(null);
  const [unitAdminIdInput, setUnitAdminIdInput] = useState<string>('');
  const [complaintUnitId, setComplaintUnitId] = useState<string | null>(null);

  const generateAccessId = () => {
    // 11-digit numeric ID, easy to type
    let id = '';
    for (let i = 0; i < 11; i++) id += Math.floor(Math.random() * 10).toString();
    return id;
  };
  const [complaintDateFilter, setComplaintDateFilter] = useState('');
  const [complaintMonthFilter, setComplaintMonthFilter] = useState('');
  const [selectedComplaintIds, setSelectedComplaintIds] = useState<string[]>([]);
  const [detailObj, setDetailObj] = useState<any | null>(null);
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);

  const prevCountRef = useRef<number | null>(null);
  const notificationSound = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!isAdmin) navigate('/');
  }, [isAdmin, navigate]);

  // Initialize notification sound
  useEffect(() => {
    notificationSound.current = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbsGczHjqIxN/LdEQqQY3F3cNsOyY/jcTdw2w7Jj+NxN3DbDsmP43E3cNsOyY/jcTdw2w7Jj+NxN3DbDsmP43E3cNsOyY/jcTdw2w7Jj+NxN3DbDsmP43E3cNsOyY/jcTdw2w7Jg==');
  }, []);

  // Watch for new complaints and show notification
  useEffect(() => {
    if (prevCountRef.current !== null && objections.length > prevCountRef.current) {
      const newCount = objections.length - prevCountRef.current;
      const latest = objections[0];
      toast.info(
        lang === 'bn'
          ? `🔔 নতুন ${newCount}টি অভিযোগ এসেছে!`
          : `🔔 ${newCount} new complaint(s) received!`,
        {
          description: latest ? `${latest.department_name} — ${latest.description.substring(0, 50)}...` : '',
          duration: 8000,
        }
      );
      // Play sound
      if (notificationSound.current) {
        notificationSound.current.play().catch(() => {});
      }
    }
    prevCountRef.current = objections.length;
  }, [objections.length, lang]);

  // Realtime subscription for instant notification
  useEffect(() => {
    const channel = supabase
      .channel('admin-new-complaints')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'objections' },
        (payload) => {
          const newObj = payload.new as any;
          toast.info(
            lang === 'bn' ? '🔔 নতুন অভিযোগ!' : '🔔 New Complaint!',
            {
              description: `${newObj.department_name} — ${newObj.description?.substring(0, 60)}`,
              duration: 10000,
            }
          );
          if (notificationSound.current) {
            notificationSound.current.play().catch(() => {});
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [lang]);

  useEffect(() => { setCurrentPage(1); }, [complaintUnitId, complaintDateFilter, complaintMonthFilter, pageSize]);

  // Sync admin id input when unit selection changes
  useEffect(() => {
    setSelectedDeptId(null);
    if (selectedUnitId) {
      const u = units.find(x => x.id === selectedUnitId) as any;
      setUnitAdminIdInput(u?.admin_access_id || '');
    } else {
      setUnitAdminIdInput('');
    }
  }, [selectedUnitId, units]);

  const saveUnitAdminId = async (unitId: string, val: string) => {
    const v = val.trim();
    const { error } = await supabase.from('units').update({ admin_access_id: v || null } as any).eq('id', unitId);
    if (error) toast.error(error.message);
    else toast.success(lang === 'bn' ? 'ইউনিট অফিস এডমিন আইডি আপডেট হয়েছে' : 'Unit Office Admin ID updated');
  };

  if (!isAdmin) return null;

  // CRUD handlers
  const handleAddUnit = async () => {
    const name = newUnitName.trim();
    if (!name) {
      toast.error(lang === 'bn' ? 'ইউনিট / অফিসের নাম লিখুন' : 'Please enter unit / office name');
      return;
    }

    setIsSavingUnit(true);
    try {
      const payload: any = { name };
      if (newUnitAdminId.trim()) payload.admin_access_id = newUnitAdminId.trim();
      if (editingUnitId) {
        const { error } = await supabase.from('units').update(payload).eq('id', editingUnitId);
        if (error) { toast.error(error.message); return; }
        toast.success(lang === 'bn' ? 'ইউনিট আপডেট হয়েছে' : 'Unit updated');
      } else {
        const { error } = await supabase.from('units').insert(payload);
        if (error) { toast.error(error.message); return; }
        toast.success(lang === 'bn' ? 'ইউনিট যোগ হয়েছে' : 'Unit added');
      }
      setNewUnitName('');
      setNewUnitAdminId('');
      setEditingUnitId(null);
    } finally {
      setIsSavingUnit(false);
    }
  };

  const handleDeleteUnit = async (id: string) => {
    if (!confirm(t.deleteUnitConfirm)) return;
    const { error } = await supabase.from('units').delete().eq('id', id);
    if (error) toast.error(error.message);
    else toast.success(lang === 'bn' ? 'ইউনিট মুছে ফেলা হয়েছে' : 'Unit deleted');
  };

  const handleAddDept = async (unitId: string) => {
    const name = newDeptName.trim();
    if (!name) return;
    if (editingDeptId) {
      const { error } = await supabase.from('departments').update({ name }).eq('id', editingDeptId);
      if (error) { toast.error(error.message); return; }
      toast.success(lang === 'bn' ? 'বিভাগ আপডেট হয়েছে' : 'Department updated');
    } else {
      const { error } = await supabase.from('departments').insert({ name, unit_id: unitId });
      if (error) { toast.error(error.message); return; }
      toast.success(lang === 'bn' ? 'বিভাগ যোগ হয়েছে' : 'Department added');
    }
    setNewDeptName('');
    setAddDeptForUnit(null);
    setEditingDeptId(null);
  };

  const handleDeleteDept = async (id: string) => {
    if (!confirm(t.deleteDeptConfirm)) return;
    const { error } = await supabase.from('departments').delete().eq('id', id);
    if (error) toast.error(error.message);
    else toast.success(lang === 'bn' ? 'বিভাগ মুছে ফেলা হয়েছে' : 'Department deleted');
  };

  const performAddEmployee = async (deptId: string) => {
    if (editingEmpId) {
      const { error } = await supabase.from('employees').update({ name: newEmpName.trim(), employee_id: newEmpId.trim(), phone: newEmpPhone.trim(), is_hr_admin: newEmpIsHrAdmin } as any).eq('id', editingEmpId);
      if (error) { toast.error(error.message); return; }
      toast.success(lang === 'bn' ? 'কর্মী আপডেট হয়েছে' : 'Employee updated');
    } else {
      const { error } = await supabase.from('employees').insert({ department_id: deptId, name: newEmpName.trim(), employee_id: newEmpId.trim(), phone: newEmpPhone.trim(), is_hr_admin: newEmpIsHrAdmin } as any);
      if (error) { toast.error(error.message); return; }
      toast.success(lang === 'bn' ? 'কর্মী যোগ হয়েছে' : 'Employee added');
    }
    setNewEmpName(''); setNewEmpId(''); setNewEmpPhone(''); setNewEmpIsHrAdmin(false);
    setAddEmpForDept(null); setEditingEmpId(null);
  };

  const handleAddEmployee = async (deptId: string) => {
    if (!newEmpName.trim() || !newEmpId.trim() || !newEmpPhone.trim()) return;
    if (!editingEmpId) {
      const dup = employees.find(e => e.department_id === deptId && e.employee_id.trim().toLowerCase() === newEmpId.trim().toLowerCase());
      if (dup) {
        setDupEmpDialog({ existing: dup, deptId });
        return;
      }
    }
    await performAddEmployee(deptId);
  };

  const upsertConfig = async (key: string, value: string) => {
    return supabase.from('admin_config').upsert({ key, value }, { onConflict: 'key' });
  };

  const saveDailyLimit = async () => {
    const n = parseInt(dailyLimitInput, 10);
    if (!Number.isFinite(n) || n < 1) { toast.error(lang === 'bn' ? 'সঠিক সংখ্যা দিন' : 'Enter a valid number'); return; }
    const { error } = await upsertConfig('daily_complaint_limit', String(n));
    if (error) toast.error(error.message);
    else toast.success(lang === 'bn' ? 'দৈনিক লিমিট সেভ হয়েছে' : 'Daily limit saved');
  };

  // Super Admin Access ID
  const superAdminId = (adminConfig.find(c => c.key === 'super_admin_id')?.value) || '01838047391';
  const [superAdminInput, setSuperAdminInput] = useState<string>('');
  useEffect(() => { setSuperAdminInput(superAdminId); }, [superAdminId]);
  const saveSuperAdminId = async () => {
    const v = superAdminInput.trim();
    if (!v) { toast.error(lang === 'bn' ? 'ID দিন' : 'Enter an ID'); return; }
    const { error } = await upsertConfig('super_admin_id', v);
    if (error) toast.error(error.message);
    else toast.success(lang === 'bn' ? 'Super Admin ID আপডেট হয়েছে' : 'Super Admin ID updated');
  };

  const handleDeleteEmployee = async (id: string) => {
    if (!confirm(t.deleteEmpConfirm)) return;
    const { error } = await supabase.from('employees').delete().eq('id', id);
    if (error) toast.error(error.message);
  };

  const toggleField = async (id: string, enabled: boolean) => {
    await supabase.from('form_fields').update({ enabled }).eq('id', id);
  };

  const buildFieldKey = (rawKey: string, rawLabel: string) => {
    const providedKey = rawKey.trim().toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
    if (providedKey) return providedKey;

    const fromLabel = rawLabel
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '_')
      .replace(/[^a-z0-9_]/g, '');

    return fromLabel || `field_${Date.now()}`;
  };

  const handleAddField = async () => {
    const label = newFieldLabel.trim();
    if (!label) {
      toast.error(lang === 'bn' ? 'ফিল্ড লেবেল লিখুন' : 'Please enter field label');
      return;
    }

    let fieldKey = buildFieldKey(newFieldKey, label);
    if (formFields.some((field) => field.field_key === fieldKey)) {
      fieldKey = `${fieldKey}_${Date.now().toString().slice(-4)}`;
    }

    setIsSavingField(true);
    try {
      const { error } = await supabase.from('form_fields').insert({ field_key: fieldKey, field_label: label, enabled: true });
      if (error) { toast.error(error.message); return; }
      setNewFieldKey('');
      setNewFieldLabel('');
      toast.success(lang === 'bn' ? 'ফিল্ড যোগ হয়েছে' : 'Field added');
    } finally {
      setIsSavingField(false);
    }
  };

  const handleEditField = async (id: string) => {
    if (!editFieldLabel.trim()) return;
    await supabase.from('form_fields').update({ field_label: editFieldLabel.trim() }).eq('id', id);
    setEditingFieldId(null); setEditFieldLabel('');
  };

  const handleDeleteField = async (id: string) => {
    if (!confirm(t.deleteFieldConfirm)) return;
    await supabase.from('form_fields').delete().eq('id', id);
  };

  const toggleUnitHrDeletePermission = async (enabled: boolean) => {
    const { error } = await upsertConfig('unit_hr_delete_enabled', enabled ? 'true' : 'false');
    if (error) toast.error(error.message);
    else toast.success(lang === 'bn' ? 'পারমিশন আপডেট হয়েছে' : 'Permission updated');
  };

  const formatComplaintDate = (dateStr: string) => {
    const d = new Date(dateStr);
    if (lang === 'en') return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
    const months = ['জানু', 'ফেব্রু', 'মার্চ', 'এপ্রি', 'মে', 'জুন', 'জুলা', 'আগ', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে'];
    const toBangla = (n: number) => n.toString().replace(/[0-9]/g, (digit) => '০১২৩৪৫৬৭৮৯'[parseInt(digit)]);
    return `${toBangla(d.getDate())} ${months[d.getMonth()]} ${toBangla(d.getFullYear())}`;
  };

  const getFilteredComplaintsForUnit = (unitName: string) => objections.filter((obj) => {
    if (obj.unit_name !== unitName) return false;
    const submittedDate = new Date(obj.submitted_at).toISOString();
    if (complaintDateFilter && submittedDate.slice(0, 10) !== complaintDateFilter) return false;
    if (complaintMonthFilter && submittedDate.slice(0, 7) !== complaintMonthFilter) return false;
    return true;
  });

  const deleteComplaints = async (ids: string[]) => {
    if (ids.length === 0) return;
    if (!confirm(lang === 'bn' ? `${ids.length}টি অভিযোগ মুছে ফেলবেন?` : `Delete ${ids.length} complaints?`)) return;
    const { error } = await supabase.from('objections').delete().in('id', ids);
    if (error) toast.error(error.message);
    else {
      toast.success(lang === 'bn' ? 'অভিযোগ মুছে ফেলা হয়েছে' : 'Complaints deleted');
      setSelectedComplaintIds([]);
    }
  };

  const handleComplaintImport = async (file?: File) => {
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
    <div className="min-h-screen bg-gradient-to-br from-background via-primary/5 to-accent/10">
      {/* Header */}
      <header className="gradient-primary sticky top-0 z-50 shadow-lg">
        <div className="container mx-auto px-3 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <img src={logo} alt="MNR Group" className="w-8 h-8 sm:w-10 sm:h-10 rounded-full border-2 border-primary-foreground/30 shrink-0" />
            <div className="min-w-0">
              <h1 className="text-sm sm:text-lg font-bold text-primary-foreground truncate">{t.adminPanel}</h1>
              <p className="hidden sm:block text-xs text-primary-foreground/70 truncate">{t.appName} — {t.appSubtitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <NotificationBell filterField="" filterValue="" />
            <ThemeSwitcher />
            <Button variant="ghost" size="sm" onClick={() => setLang(lang === 'bn' ? 'en' : 'bn')} className="text-primary-foreground hover:bg-primary-foreground/10 text-xs gap-1 px-2">
              <Globe className="w-4 h-4" /><span className="hidden sm:inline">{lang === 'bn' ? 'EN' : 'বাং'}</span>
            </Button>
            <span className={`hidden md:inline text-xs px-2 py-1 rounded-full ${isOnline ? 'bg-green-500/20 text-green-100' : 'bg-yellow-500/20 text-yellow-100'}`}>
              {isOnline ? `🟢 ${t.online}` : `🟡 ${t.offline}`}
            </span>
            <Button variant="ghost" size="icon" onClick={() => { dispatch(logout()); navigate('/'); }} className="text-primary-foreground hover:bg-primary-foreground/10 h-9 w-9">
              <LogOut className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-6">
        <Tabs defaultValue="dashboard" className="space-y-4">
          <TabsList className="grid w-full grid-cols-4 bg-secondary h-auto gap-1 p-1">
            <TabsTrigger value="dashboard" className="flex-col sm:flex-row gap-0.5 sm:gap-1 text-[10px] sm:text-sm py-2 sm:py-1.5"><LayoutDashboard className="w-4 h-4" /> {t.dashboard}</TabsTrigger>
            <TabsTrigger value="hierarchy" className="flex-col sm:flex-row gap-0.5 sm:gap-1 text-[10px] sm:text-sm py-2 sm:py-1.5"><Building2 className="w-4 h-4" /> {t.organization}</TabsTrigger>
            <TabsTrigger value="objections" className="flex-col sm:flex-row gap-0.5 sm:gap-1 text-[10px] sm:text-sm py-2 sm:py-1.5"><FileText className="w-4 h-4" /> {t.objections}</TabsTrigger>
            <TabsTrigger value="settings" className="flex-col sm:flex-row gap-0.5 sm:gap-1 text-[10px] sm:text-sm py-2 sm:py-1.5"><Settings className="w-4 h-4" /> {t.settings}</TabsTrigger>
          </TabsList>

          {/* Dashboard Tab */}
          <TabsContent value="dashboard" className="space-y-6 animate-fade-in">
            {/* Stats Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="shadow-card border-l-4 border-l-primary">
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground">{t.totalUnits}</p>
                      <p className="text-2xl font-bold text-primary">{units.length}</p>
                    </div>
                    <Building2 className="w-8 h-8 text-primary/30" />
                  </div>
                </CardContent>
              </Card>
              <Card className="shadow-card border-l-4 border-l-accent">
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground">{t.totalDepts}</p>
                      <p className="text-2xl font-bold text-accent">{departments.length}</p>
                    </div>
                    <FolderTree className="w-8 h-8 text-accent/30" />
                  </div>
                </CardContent>
              </Card>
              <Card className="shadow-card border-l-4 border-l-success">
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground">{t.totalEmployees}</p>
                      <p className="text-2xl font-bold text-success">{employees.length}</p>
                    </div>
                    <Users className="w-8 h-8 text-success/30" />
                  </div>
                </CardContent>
              </Card>
              <Card className="shadow-card border-l-4 border-l-warning">
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground">{t.totalObjections}</p>
                      <p className="text-2xl font-bold text-warning">{objections.length}</p>
                    </div>
                    <FileText className="w-8 h-8 text-warning/30" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Unit/Office Cards */}
            <div>
              <h2 className="text-base font-semibold text-foreground mb-3 flex items-center gap-2">
                <Building2 className="w-5 h-5 text-primary" /> {lang === 'bn' ? 'ইউনিট / অফিস সমূহ' : 'Units / Offices'}
              </h2>
              {units.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Building2 className="w-12 h-12 mx-auto mb-3 opacity-30" />
                  <p>{t.noUnits}</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {units.map(unit => {
                    const unitDepts = departments.filter(d => d.unit_id === unit.id);
                    const unitEmps = employees.filter(e => unitDepts.some(d => d.id === e.department_id));
                    const unitObjs = objections.filter(o => o.unit_name === unit.name);
                    return (
                      <Card key={unit.id} className="shadow-card hover:shadow-card-hover transition-all duration-200 cursor-pointer group"
                        onClick={() => setSelectedUnitId(selectedUnitId === unit.id ? null : unit.id)}>
                        <CardHeader className="pb-2">
                          <CardTitle className="text-primary text-base flex items-center gap-2">
                            <Building2 className="w-5 h-5" /> {unit.name}
                            <ChevronRight className={`w-4 h-4 ml-auto transition-transform ${selectedUnitId === unit.id ? 'rotate-90' : 'opacity-0 group-hover:opacity-100'}`} />
                          </CardTitle>
                          {(unit as any).admin_access_id && (
                            <span className="text-xs text-muted-foreground">
                              Admin ID: <span className="font-mono bg-muted px-1.5 py-0.5 rounded">{(unit as any).admin_access_id}</span>
                            </span>
                          )}
                        </CardHeader>
                        <CardContent>
                          <div className="grid grid-cols-3 gap-2 mb-2">
                            <div className="text-center p-2 rounded-lg bg-muted/50">
                              <p className="text-lg font-bold text-foreground">{unitDepts.length}</p>
                              <p className="text-xs text-muted-foreground">{t.departments}</p>
                            </div>
                            <div className="text-center p-2 rounded-lg bg-muted/50">
                              <p className="text-lg font-bold text-foreground">{unitEmps.length}</p>
                              <p className="text-xs text-muted-foreground">{t.employees}</p>
                            </div>
                            <div className="text-center p-2 rounded-lg bg-muted/50">
                              <p className="text-lg font-bold text-foreground">{unitObjs.length}</p>
                              <p className="text-xs text-muted-foreground">{t.objections}</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Selected Unit Detail */}
            {selectedUnitId && (() => {
              const unit = units.find(u => u.id === selectedUnitId);
              if (!unit) return null;
              const unitDepts = departments.filter(d => d.unit_id === unit.id);
              const unitEmps = employees.filter(e => unitDepts.some(d => d.id === e.department_id));
              return (
                <Card className="shadow-card animate-fade-in border-2 border-primary/20">
                  <CardHeader>
                    <CardTitle className="text-primary flex items-center gap-2">
                      <Building2 className="w-5 h-5" /> {unit.name} — {lang === 'bn' ? 'বিস্তারিত' : 'Details'}
                    </CardTitle>
                    <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                      {(unit as any).admin_access_id && (
                        <span>Admin Access ID: <strong className="font-mono">{(unit as any).admin_access_id}</strong></span>
                      )}
                      <span>{unitDepts.length} {t.departments} | {unitEmps.length} {t.employees}</span>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {unitDepts.map(dept => {
                      const deptEmps = employees.filter(e => e.department_id === dept.id);
                      return (
                        <div key={dept.id} className="border rounded-lg p-3 bg-secondary/30">
                          <p className="font-medium text-sm flex items-center gap-2 mb-2">
                            <FolderTree className="w-4 h-4 text-accent" /> {dept.name}
                            <span className="text-xs text-muted-foreground ml-auto">{deptEmps.length} {t.employees}</span>
                          </p>
                          {deptEmps.map(emp => (
                            <div key={emp.id} className="text-xs text-muted-foreground py-1 pl-6">
                              👤 {emp.name} ({emp.employee_id}) — {emp.phone}
                              {emp.is_hr_admin && <span className="ml-1 px-1.5 py-0.5 rounded bg-primary/10 text-primary">{t.hrAdminLabel}</span>}
                            </div>
                          ))}
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              );
            })()}

            {/* Recent Objections */}
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="text-primary flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" /> {t.recentObjections}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {objections.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">{t.noObjections}</p>
                ) : (
                  <div className="space-y-2">
                    {objections.slice(0, 5).map(obj => (
                      <div key={obj.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{obj.description}</p>
                          <p className="text-xs text-muted-foreground">{obj.unit_name} — {obj.department_name}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Hierarchy Tab */}
          <TabsContent value="hierarchy" className="space-y-4 animate-fade-in">
            {/* Add Unit Form */}
            <Card className="shadow-card">
              <CardContent className="pt-4">
                <div className="flex flex-wrap gap-2">
                  <Input
                    className="flex-1 min-w-[150px]"
                    placeholder={t.unitName}
                    value={newUnitName}
                    onChange={(e) => setNewUnitName(e.target.value)}
                  />
                  <div className="flex gap-1 flex-1 min-w-[180px]">
                    <Input
                      className="flex-1"
                      placeholder={lang === 'bn' ? 'ইউনিট অফিস এডমিন আইডি (অটো)' : 'Unit Office Admin ID (auto)'}
                      value={newUnitAdminId}
                      onChange={(e) => setNewUnitAdminId(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAddUnit()}
                    />
                    <Button type="button" variant="outline" size="sm" onClick={() => setNewUnitAdminId(generateAccessId())} title={lang === 'bn' ? 'অটো জেনারেট' : 'Auto generate'}>
                      🎲
                    </Button>
                  </div>
                  <Button onClick={handleAddUnit} disabled={isSavingUnit} className="gradient-primary text-primary-foreground shrink-0">
                    <Plus className="w-4 h-4 mr-1" /> {isSavingUnit ? t.loading : editingUnitId ? t.save : t.add}
                  </Button>
                  {editingUnitId && (
                    <Button variant="ghost" onClick={() => { setEditingUnitId(null); setNewUnitName(''); setNewUnitAdminId(''); }}>{t.cancel}</Button>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Unit Cards or Unit Detail */}
            {!selectedUnitId ? (
              <>
                {units.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <Building2 className="w-12 h-12 mx-auto mb-3 opacity-30" />
                    <p>{t.noUnits}</p>
                    <p className="text-sm">{t.addFirstUnit}</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {units.map(unit => {
                      const unitDepts = departments.filter(d => d.unit_id === unit.id);
                      const unitEmps = employees.filter(e => unitDepts.some(d => d.id === e.department_id));
                      const unitObjs = objections.filter(o => o.unit_name === unit.name);
                      
                      const hrAdmins = unitEmps.filter(e => e.is_hr_admin);
                      return (
                        <Card key={unit.id} className="shadow-card hover:shadow-card-hover transition-all duration-300 cursor-pointer group border-2 hover:border-primary/30"
                          onClick={() => setSelectedUnitId(unit.id)}>
                          <CardHeader className="pb-2">
                            <div className="flex items-center justify-between">
                              <CardTitle className="text-primary text-base flex items-center gap-2">
                                <div className="p-2 rounded-lg bg-primary/10">
                                  <Building2 className="w-5 h-5 text-primary" />
                                </div>
                                {unit.name}
                              </CardTitle>
                              <div className="flex items-center gap-1">
                                <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => { e.stopPropagation(); setEditingUnitId(unit.id); setNewUnitName(unit.name); setNewUnitAdminId((unit as any).admin_access_id || ''); }} title={t.edit}>
                                  <Pencil className="w-3 h-3 text-accent" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => { e.stopPropagation(); handleDeleteUnit(unit.id); }} title={t.delete}>
                                  <Trash2 className="w-3 h-3 text-destructive" />
                                </Button>
                                <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                              </div>
                            </div>
                            {(unit as any).admin_access_id && (
                              <span className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                                🔑 Admin ID: <span className="font-mono bg-muted px-1.5 py-0.5 rounded text-foreground">{(unit as any).admin_access_id}</span>
                              </span>
                            )}
                          </CardHeader>
                          <CardContent>
                            <div className="grid grid-cols-3 gap-2 mb-3">
                              <div className="text-center p-2 rounded-lg bg-primary/5 border border-primary/10">
                                <p className="text-lg font-bold text-primary">{unitDepts.length}</p>
                                <p className="text-[10px] text-muted-foreground">{t.departments}</p>
                              </div>
                              <div className="text-center p-2 rounded-lg bg-accent/5 border border-accent/10">
                                <p className="text-lg font-bold text-accent">{unitEmps.length}</p>
                                <p className="text-[10px] text-muted-foreground">{t.employees}</p>
                              </div>
                              <div className="text-center p-2 rounded-lg bg-warning/5 border border-warning/10">
                                <p className="text-lg font-bold text-warning">{unitObjs.length}</p>
                                <p className="text-[10px] text-muted-foreground">{t.objections}</p>
                              </div>
                            </div>
                            <div className="flex items-center justify-end">
                              {hrAdmins.length > 0 && (
                                <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-full">
                                  👤 HR: {hrAdmins.length}
                                </span>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </>
            ) : (
              /* Unit Detail View */
              (() => {
                const unit = units.find(u => u.id === selectedUnitId);
                if (!unit) { setSelectedUnitId(null); return null; }
                const unitDepts = departments.filter(d => d.unit_id === unit.id);
                const unitEmps = employees.filter(e => unitDepts.some(d => d.id === e.department_id));
                const hrAdmins = unitEmps.filter(e => e.is_hr_admin);

                return (
                  <div className="space-y-4 animate-fade-in">
                    {/* Back Button & Header */}
                    <div className="flex items-center gap-3">
                      <Button variant="outline" size="sm" onClick={() => { setSelectedUnitId(null); setSelectedDeptId(null); }} className="gap-1">
                        ← {lang === 'bn' ? 'ফিরে যান' : 'Back'}
                      </Button>
                      <h2 className="text-lg font-bold text-primary flex items-center gap-2">
                        <Building2 className="w-5 h-5" /> {unit.name}
                      </h2>
                    </div>

                    {/* Unit Info Card */}
                    <Card className="shadow-card border-2 border-primary/20">
                      <CardContent className="pt-4">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                          <div className="text-center p-3 rounded-lg bg-primary/5">
                            <p className="text-2xl font-bold text-primary">{unitDepts.length}</p>
                            <p className="text-xs text-muted-foreground">{t.departments}</p>
                          </div>
                          <div className="text-center p-3 rounded-lg bg-accent/5">
                            <p className="text-2xl font-bold text-accent">{unitEmps.length}</p>
                            <p className="text-xs text-muted-foreground">{t.employees}</p>
                          </div>
                          <div className="text-center p-3 rounded-lg bg-success/5">
                            <p className="text-2xl font-bold text-success">{hrAdmins.length}</p>
                            <p className="text-xs text-muted-foreground">HR Admin</p>
                          </div>
                          <div className="text-center p-3 rounded-lg bg-muted">
                            <p className="text-sm font-mono font-bold text-foreground">{(unit as any).admin_access_id || '—'}</p>
                            <p className="text-xs text-muted-foreground">Admin Access ID</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Unit Office Admin ID Management */}
                    <Card className="shadow-card border-2 border-primary/20">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm text-primary flex items-center gap-2">
                          🔑 {lang === 'bn' ? 'ইউনিট অফিস এডমিন' : 'Unit Office Admin'}
                        </CardTitle>
                        <p className="text-xs text-muted-foreground">
                          {lang === 'bn'
                            ? 'এই আইডি দিয়ে ইউনিট অফিস এডমিন লগইন করতে পারবেন।'
                            : 'Use this ID to log in as the Unit Office Admin.'}
                        </p>
                      </CardHeader>
                      <CardContent>
                        <div className="flex flex-wrap gap-2">
                          <Input
                            className="flex-1 min-w-[180px] font-mono"
                            placeholder={lang === 'bn' ? 'এডমিন আইডি' : 'Admin ID'}
                            value={unitAdminIdInput}
                            onChange={(e) => setUnitAdminIdInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && saveUnitAdminId(unit.id, unitAdminIdInput)}
                          />
                          <Button size="sm" variant="outline" onClick={() => setUnitAdminIdInput(generateAccessId())}>
                            🎲 {lang === 'bn' ? 'অটো' : 'Auto'}
                          </Button>
                          <Button size="sm" onClick={() => saveUnitAdminId(unit.id, unitAdminIdInput)} className="gradient-primary text-primary-foreground">
                            {t.save}
                          </Button>
                          {unitAdminIdInput && (
                            <Button size="sm" variant="ghost" onClick={() => { navigator.clipboard.writeText(unitAdminIdInput); toast.success(lang === 'bn' ? 'কপি হয়েছে' : 'Copied'); }}>
                              📋 {lang === 'bn' ? 'কপি' : 'Copy'}
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>

                    {/* Departments & Employees */}
                    <Card className="shadow-card">
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-sm text-primary flex items-center gap-2">
                            <FolderTree className="w-4 h-4" /> {t.departments} & {t.employees}
                          </CardTitle>
                          <Button size="sm" variant="outline" onClick={() => { setAddDeptForUnit(unit.id); setNewDeptName(''); setEditingDeptId(null); }} className="gap-1">
                            <Plus className="w-3 h-3" /> {t.addDept}
                          </Button>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        {addDeptForUnit === unit.id && (
                          <div className="flex gap-2 p-3 bg-muted rounded-lg animate-fade-in">
                            <Input placeholder={t.deptName} value={newDeptName} onChange={(e) => setNewDeptName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAddDept(unit.id)} />
                            <Button size="sm" onClick={() => handleAddDept(unit.id)} className="gradient-primary text-primary-foreground">{editingDeptId ? t.save : t.add}</Button>
                            <Button size="sm" variant="ghost" onClick={() => { setAddDeptForUnit(null); setEditingDeptId(null); }}>{t.cancel}</Button>
                          </div>
                        )}

                        {unitDepts.length === 0 ? (
                          <p className="text-center text-muted-foreground py-4 text-sm">{lang === 'bn' ? 'কোনো বিভাগ নেই' : 'No departments'}</p>
                        ) : !selectedDeptId ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                            {unitDepts.map((dept) => {
                              const deptEmps = employees.filter(e => e.department_id === dept.id);
                              const deptHr = deptEmps.filter(e => e.is_hr_admin).length;
                              return (
                                <Card key={dept.id} onClick={() => setSelectedDeptId(dept.id)}
                                  className="cursor-pointer hover:shadow-card-hover transition-all border-2 hover:border-accent/40 group">
                                  <CardContent className="pt-4">
                                    <div className="flex items-start justify-between mb-2">
                                      <div className="flex items-center gap-2">
                                        <div className="p-2 rounded-lg bg-accent/10">
                                          <FolderTree className="w-4 h-4 text-accent" />
                                        </div>
                                        <span className="font-semibold text-sm text-foreground">{dept.name}</span>
                                      </div>
                                      <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-accent transition-colors" />
                                    </div>
                                    <div className="flex items-center justify-between text-xs">
                                      <span className="text-muted-foreground">👥 {deptEmps.length} {t.employees}</span>
                                      {deptHr > 0 && <span className="text-primary bg-primary/10 px-1.5 py-0.5 rounded">HR: {deptHr}</span>}
                                    </div>
                                    <div className="flex gap-1 mt-2 pt-2 border-t opacity-0 group-hover:opacity-100 transition-opacity">
                                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); setEditingDeptId(dept.id); setNewDeptName(dept.name); setAddDeptForUnit(unit.id); }}>
                                        <Pencil className="w-3 h-3 text-accent" />
                                      </Button>
                                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); handleDeleteDept(dept.id); }}>
                                        <Trash2 className="w-3 h-3 text-destructive" />
                                      </Button>
                                    </div>
                                  </CardContent>
                                </Card>
                              );
                            })}
                          </div>
                        ) : (() => {
                          const dept = unitDepts.find(d => d.id === selectedDeptId);
                          if (!dept) { setSelectedDeptId(null); return null; }
                          const deptEmps = employees.filter(e => e.department_id === dept.id);
                          return (
                            <div className="space-y-3 animate-fade-in">
                              <div className="flex items-center gap-2">
                                <Button variant="outline" size="sm" onClick={() => { setSelectedDeptId(null); setAddEmpForDept(null); }}>
                                  ← {lang === 'bn' ? 'বিভাগ তালিকা' : 'Departments'}
                                </Button>
                                <h3 className="font-bold text-accent flex items-center gap-2">
                                  <FolderTree className="w-4 h-4" /> {dept.name}
                                  <span className="text-xs text-muted-foreground font-normal">({deptEmps.length} {t.employees})</span>
                                </h3>
                                <Button size="sm" className="ml-auto gradient-primary text-primary-foreground" onClick={() => { setAddEmpForDept(dept.id); setNewEmpName(''); setNewEmpId(''); setNewEmpPhone(''); setEditingEmpId(null); setNewEmpIsHrAdmin(false); }}>
                                  <Plus className="w-3 h-3 mr-1" /> {t.addEmployee}
                                </Button>
                              </div>

                              {addEmpForDept === dept.id && (
                                <div className="flex flex-wrap gap-2 p-3 bg-muted rounded-lg animate-fade-in items-center border-2 border-primary/20">
                                  <Input className="flex-1 min-w-[140px]" placeholder={t.employeeName} value={newEmpName} onChange={(e) => setNewEmpName(e.target.value)} />
                                  <Input className="flex-1 min-w-[120px]" placeholder={t.employeeId} value={newEmpId} onChange={(e) => setNewEmpId(e.target.value)} />
                                  <Input className="flex-1 min-w-[140px]" placeholder={t.phone} value={newEmpPhone} onChange={(e) => setNewEmpPhone(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAddEmployee(dept.id)} />
                                  <label className="flex items-center gap-1.5 text-xs cursor-pointer bg-primary/5 px-2 py-1 rounded border border-primary/20">
                                    <input type="checkbox" checked={newEmpIsHrAdmin} onChange={(e) => setNewEmpIsHrAdmin(e.target.checked)} className="rounded" />
                                    {t.hrAdminLabel}
                                  </label>
                                  <Button size="sm" onClick={() => handleAddEmployee(dept.id)} className="gradient-primary text-primary-foreground">{editingEmpId ? t.save : t.add}</Button>
                                  <Button size="sm" variant="ghost" onClick={() => { setAddEmpForDept(null); setEditingEmpId(null); setNewEmpIsHrAdmin(false); }}>{t.cancel}</Button>
                                </div>
                              )}

                              {deptEmps.length === 0 ? (
                                <p className="text-center text-muted-foreground py-6 text-sm">{lang === 'bn' ? 'কোনো কর্মী নেই' : 'No employees'}</p>
                              ) : (
                                <div className="rounded-lg border bg-card divide-y">
                                  {deptEmps.map((emp) => (
                                    <div key={emp.id} className="flex items-center justify-between py-2 px-3 hover:bg-muted/50 transition-colors">
                                      <span className="text-sm flex items-center gap-2 flex-wrap">
                                        <Users className="w-3 h-3 text-muted-foreground" />
                                        <span className="font-medium">{emp.name}</span>
                                        <span className="text-xs font-mono bg-muted px-1.5 py-0.5 rounded">{emp.employee_id}</span>
                                        <span className="text-xs text-muted-foreground">📞 {emp.phone}</span>
                                        {emp.is_hr_admin && <span className="text-xs px-1.5 py-0.5 rounded bg-primary/10 text-primary border border-primary/20 font-medium">{t.hrAdminLabel}</span>}
                                      </span>
                                      <div className="flex gap-1">
                                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => {
                                          setEditingEmpId(emp.id); setNewEmpName(emp.name); setNewEmpId(emp.employee_id); setNewEmpPhone(emp.phone); setNewEmpIsHrAdmin(emp.is_hr_admin || false); setAddEmpForDept(dept.id);
                                        }} title={t.edit}>
                                          <Pencil className="w-3 h-3 text-accent" />
                                        </Button>
                                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleDeleteEmployee(emp.id)} title={t.delete}>
                                          <Trash2 className="w-3 h-3 text-destructive" />
                                        </Button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })()}
                      </CardContent>
                    </Card>

                    {/* HR Admin List */}
                    <Card className="shadow-card">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm text-primary flex items-center gap-2">
                          👤 {lang === 'bn' ? 'HR Admin তালিকা' : 'HR Admin List'}
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        {hrAdmins.length === 0 ? (
                          <p className="text-center text-muted-foreground py-4 text-sm">{lang === 'bn' ? 'কোনো HR Admin নেই' : 'No HR Admins'}</p>
                        ) : (
                          <div className="space-y-2">
                            {hrAdmins.map(emp => {
                              const empDept = departments.find(d => d.id === emp.department_id);
                              return (
                                <div key={emp.id} className="flex items-center justify-between p-3 rounded-lg bg-primary/5 border border-primary/10">
                                  <div>
                                    <p className="text-sm font-medium">{emp.name}</p>
                                    <p className="text-xs text-muted-foreground">
                                      ID: <span className="font-mono">{emp.employee_id}</span> | {empDept?.name || '—'} | 📞 {emp.phone}
                                    </p>
                                  </div>
                                  <div className="flex gap-1">
                                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => {
                                      setEditingEmpId(emp.id); setNewEmpName(emp.name); setNewEmpId(emp.employee_id); setNewEmpPhone(emp.phone); setNewEmpIsHrAdmin(emp.is_hr_admin || false); setAddEmpForDept(emp.department_id);
                                    }}>
                                      <Pencil className="w-3 h-3 text-accent" />
                                    </Button>
                                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={async () => {
                                      const { error } = await supabase.from('employees').update({ is_hr_admin: false } as any).eq('id', emp.id);
                                      if (error) toast.error(error.message);
                                      else toast.success(lang === 'bn' ? 'HR Admin সরানো হয়েছে' : 'HR Admin removed');
                                    }}>
                                      <Trash2 className="w-3 h-3 text-destructive" />
                                    </Button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                );
              })()
            )}
          </TabsContent>

          {/* Objections Tab */}
          <TabsContent value="objections" className="animate-fade-in">
            {complaintUnitId ? (() => {
              const unit = units.find((item) => item.id === complaintUnitId);
              if (!unit) return null;
              const filteredComplaints = getFilteredComplaintsForUnit(unit.name);
              const totalPages = Math.max(1, Math.ceil(filteredComplaints.length / pageSize));
              const safePage = Math.min(currentPage, totalPages);
              const startIdx = (safePage - 1) * pageSize;
              const pageItems = filteredComplaints.slice(startIdx, startIdx + pageSize);
              return (
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <Button variant="outline" size="sm" onClick={() => { setComplaintUnitId(null); setSelectedComplaintIds([]); setComplaintDateFilter(''); setComplaintMonthFilter(''); }}>
                      ← {lang === 'bn' ? 'ফিরে যান' : 'Back'}
                    </Button>
                    <h2 className="text-lg font-bold text-primary flex items-center gap-2"><Building2 className="w-5 h-5" />{unit.name}</h2>
                  </div>
                  <Card className="shadow-card border-primary/10 overflow-hidden">
                    <CardContent className="pt-4 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div className="relative"><Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" /><Input type="date" value={complaintDateFilter} onChange={(e) => setComplaintDateFilter(e.target.value)} className="pl-9" /></div>
                        <div className="relative"><CalendarDays className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" /><Input type="month" value={complaintMonthFilter} onChange={(e) => setComplaintMonthFilter(e.target.value)} className="pl-9" /></div>
                        <Button variant="outline" className="sm:col-span-2" onClick={() => { setComplaintDateFilter(''); setComplaintMonthFilter(''); setSelectedComplaintIds([]); }}>{t.filterReset}</Button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button size="sm" variant="outline" onClick={() => printComplaints(filteredComplaints, `${unit.name} Complaints`, { hideDepartment: true })}><Printer className="w-3 h-3 mr-1" />{lang === 'bn' ? 'সব প্রিন্ট' : 'Print all'}</Button>
                        <Button size="sm" variant="outline" onClick={() => exportToExcel(filteredComplaints, `${unit.name}-complaints`, { hideDepartment: true, hideStatus: true, hidePriority: true })}><Download className="w-3 h-3 mr-1" />Excel</Button>
                        <Button size="sm" variant="outline" onClick={() => exportToPdf(filteredComplaints, `${unit.name}-complaints`, `${unit.name} Complaints`)}><FileDown className="w-3 h-3 mr-1" />PDF</Button>
                        <Button size="sm" variant="outline" asChild><label className="cursor-pointer"><Upload className="w-3 h-3 mr-1" />Import<input type="file" accept=".xlsx,.xls" className="sr-only" onChange={(e) => handleComplaintImport(e.target.files?.[0])} /></label></Button>
                        <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" disabled={selectedComplaintIds.length === 0} onClick={() => deleteComplaints(selectedComplaintIds)}><Trash2 className="w-3 h-3 mr-1" />{lang === 'bn' ? 'সিলেক্ট ডিলিট' : 'Delete selected'}</Button>
                        <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" disabled={filteredComplaints.length === 0} onClick={() => deleteComplaints(filteredComplaints.map((obj) => obj.id))}><Trash2 className="w-3 h-3 mr-1" />{lang === 'bn' ? 'ফিল্টার করা ডিলিট' : 'Delete filtered'}</Button>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <p className="text-xs text-muted-foreground">{t.totalCount}: {filteredComplaints.length} {t.items}</p>
                        <div className="flex items-center gap-2">
                          <label className="text-xs text-muted-foreground">{lang === 'bn' ? 'প্রতি পেজ' : 'Per page'}</label>
                          <select value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))} className="h-8 rounded-md border border-input bg-background px-2 text-xs">
                            {[10, 20, 50, 100].map(n => <option key={n} value={n}>{n}</option>)}
                          </select>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  {filteredComplaints.length === 0 ? <div className="text-center py-12 text-muted-foreground"><FileText className="w-12 h-12 mx-auto mb-3 opacity-30" /><p>{t.noObjections}</p></div> : pageItems.map((obj) => (
                    <Card key={obj.id} className="shadow-card animate-fade-in cursor-pointer hover:shadow-card-hover transition-all border-primary/10 overflow-hidden" onClick={() => setDetailObj(obj)}>
                      <CardContent className="p-4 space-y-3">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2 min-w-0"><Checkbox checked={selectedComplaintIds.includes(obj.id)} onClick={(e) => e.stopPropagation()} onCheckedChange={(checked) => setSelectedComplaintIds((prev) => checked ? [...prev, obj.id] : prev.filter((id) => id !== obj.id))} /><span className="text-xs font-medium text-primary bg-primary/10 rounded-full px-2 py-1">{formatComplaintDate(obj.submitted_at)}</span></div>
                          <div className="flex flex-wrap justify-end gap-2 shrink-0"><Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); printComplaint(obj); }}><Printer className="w-3 h-3 mr-1" />{t.print}</Button><Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); exportToPdf([obj], `complaint-${obj.id}`, 'Complaint'); }}><FileDown className="w-3 h-3 mr-1" />PDF</Button><Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={(e) => { e.stopPropagation(); deleteComplaints([obj.id]); }}><Trash2 className="w-3 h-3 mr-1" />{t.delete}</Button></div>
                        </div>
                        <p className="text-sm leading-6 bg-muted/40 border-l-2 border-primary/30 rounded-md px-3 py-3 whitespace-pre-wrap">{obj.description}</p>
                        <AttachmentViewer attachment={obj.attachment} />
                      </CardContent>
                    </Card>
                  ))}
                  {filteredComplaints.length > 0 && (
                    <div className="flex items-center justify-between gap-2 pt-2">
                      <Button variant="outline" size="sm" disabled={safePage <= 1} onClick={() => setCurrentPage(p => Math.max(1, p - 1))}>
                        ← {lang === 'bn' ? 'পূর্ববর্তী' : 'Previous'}
                      </Button>
                      <span className="text-xs text-muted-foreground">
                        {lang === 'bn' ? `পেজ ${safePage} / ${totalPages}` : `Page ${safePage} of ${totalPages}`}
                      </span>
                      <Button variant="outline" size="sm" disabled={safePage >= totalPages} onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}>
                        {lang === 'bn' ? 'পরবর্তী' : 'Next'} →
                      </Button>
                    </div>
                  )}
                </div>
              );
            })() : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {units.map((unit) => {
                  const count = objections.filter((obj) => obj.unit_name === unit.name).length;
                  return <Card key={unit.id} className="shadow-card hover:shadow-card-hover transition-all duration-300 cursor-pointer group border-2 hover:border-primary/30" onClick={() => setComplaintUnitId(unit.id)}><CardHeader className="pb-2"><CardTitle className="text-primary text-base flex items-center gap-2"><div className="p-2 rounded-lg bg-primary/10"><Building2 className="w-5 h-5 text-primary" /></div>{unit.name}<ChevronRight className="w-4 h-4 ml-auto text-muted-foreground group-hover:text-primary transition-colors" /></CardTitle></CardHeader><CardContent><div className="text-center p-4 rounded-lg bg-warning/5 border border-warning/10"><p className="text-2xl font-bold text-warning">{count}</p><p className="text-xs text-muted-foreground">{t.objections}</p></div></CardContent></Card>;
                })}
              </div>
            )}
            <Dialog open={!!detailObj} onOpenChange={(open) => !open && setDetailObj(null)}>
              <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto"><DialogHeader><DialogTitle>{lang === 'bn' ? 'অভিযোগ বিস্তারিত' : 'Complaint details'}</DialogTitle></DialogHeader>{detailObj && <div className="space-y-3"><p className="text-xs text-muted-foreground">{formatComplaintDate(detailObj.submitted_at)}</p><p className="text-sm border-l-2 border-primary/30 pl-3 whitespace-pre-wrap">{detailObj.description}</p><AttachmentViewer attachment={detailObj.attachment} /><Button variant="outline" onClick={() => printComplaint(detailObj)}><Printer className="w-3 h-3 mr-1" />{t.print}</Button></div>}</DialogContent>
            </Dialog>
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings" className="space-y-4 animate-fade-in">
            {/* Super Admin Access ID */}
            <Card className="shadow-card border-l-4 border-l-primary">
              <CardHeader>
                <CardTitle className="text-primary flex items-center gap-2">
                  <Shield className="w-5 h-5" /> {lang === 'bn' ? 'সুপার অ্যাডমিন অ্যাক্সেস আইডি' : 'Super Admin Access ID'}
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  {lang === 'bn'
                    ? 'এই আইডি দিয়ে সুপার অ্যাডমিন লগইন করতে পারবে। সাবধানে পরিবর্তন করুন।'
                    : 'This ID is used by Super Admin to log in. Change carefully.'}
                </p>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    value={superAdminInput}
                    onChange={(e) => setSuperAdminInput(e.target.value)}
                    className="flex-1 min-w-[180px] font-mono"
                    placeholder="01XXXXXXXXX"
                  />
                  <Button onClick={saveSuperAdminId} className="gradient-primary text-primary-foreground">
                    {t.save}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  {lang === 'bn' ? 'বর্তমান: ' : 'Current: '}
                  <span className="font-mono bg-muted px-1.5 py-0.5 rounded">{superAdminId}</span>
                </p>
              </CardContent>
            </Card>

            {/* Language Setting */}
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="text-primary flex items-center gap-2">
                  <Globe className="w-5 h-5" /> {t.language}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex gap-2">
                  <Button
                    variant={lang === 'bn' ? 'default' : 'outline'}
                    onClick={() => setLang('bn')}
                    className={lang === 'bn' ? 'gradient-primary text-primary-foreground' : ''}
                  >
                    বাংলা
                  </Button>
                  <Button
                    variant={lang === 'en' ? 'default' : 'outline'}
                    onClick={() => setLang('en')}
                    className={lang === 'en' ? 'gradient-primary text-primary-foreground' : ''}
                  >
                    English
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Form Field Control */}
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="text-primary flex items-center gap-2">
                  <Trash2 className="w-5 h-5" /> {lang === 'bn' ? 'ডিলিট পারমিশন' : 'Delete permission'}
                </CardTitle>
                <p className="text-sm text-muted-foreground">{lang === 'bn' ? 'Unit Admin এবং HR Admin অভিযোগ ডিলিট করতে পারবে কিনা নিয়ন্ত্রণ করুন।' : 'Control whether Unit Admin and HR Admin can delete complaints.'}</p>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between gap-3 rounded-lg bg-muted p-3">
                  <div>
                    <p className="text-sm font-medium">{lang === 'bn' ? 'Unit/HR Admin delete option' : 'Unit/HR Admin delete option'}</p>
                    <p className="text-xs text-muted-foreground">{unitHrDeleteEnabled ? (lang === 'bn' ? 'চালু আছে' : 'Enabled') : (lang === 'bn' ? 'বন্ধ আছে' : 'Disabled')}</p>
                  </div>
                  <Switch checked={unitHrDeleteEnabled} onCheckedChange={toggleUnitHrDeletePermission} />
                </div>
              </CardContent>
            </Card>

            {/* Daily Complaint Limit */}
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="text-primary flex items-center gap-2">
                  <FileText className="w-5 h-5" /> {lang === 'bn' ? 'দৈনিক অভিযোগ লিমিট' : 'Daily Complaint Limit'}
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  {lang === 'bn'
                    ? 'প্রতিটি কর্মী দিনে সর্বোচ্চ কতটি অভিযোগ জমা দিতে পারবে তা নির্ধারণ করুন।'
                    : 'Set the maximum number of complaints each employee can submit per day.'}
                </p>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    type="number"
                    min={1}
                    value={dailyLimitInput}
                    onChange={(e) => setDailyLimitInput(e.target.value)}
                    className="w-32"
                  />
                  <Button onClick={saveDailyLimit} className="gradient-primary text-primary-foreground">{t.save}</Button>
                  <span className="text-xs text-muted-foreground">
                    {lang === 'bn' ? `বর্তমানে: ${dailyComplaintLimit}/দিন` : `Current: ${dailyComplaintLimit}/day`}
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="text-primary">{t.formFieldControl}</CardTitle>
                <p className="text-sm text-muted-foreground">{t.formFieldDesc}</p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-2 p-3 bg-muted rounded-lg">
                  <Input className="flex-1 min-w-[120px]" placeholder={t.fieldKey} value={newFieldKey} onChange={(e) => setNewFieldKey(e.target.value)} />
                  <Input className="flex-1 min-w-[150px]" placeholder={t.fieldLabel} value={newFieldLabel} onChange={(e) => setNewFieldLabel(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAddField()} />
                  <Button size="sm" onClick={handleAddField} disabled={isSavingField} className="gradient-primary text-primary-foreground">
                    <Plus className="w-4 h-4 mr-1" /> {isSavingField ? t.loading : t.add}
                  </Button>
                </div>

                <div className="space-y-2">
                  <div className="grid grid-cols-[1fr_auto_auto] gap-2 pb-2 border-b font-medium text-sm text-muted-foreground">
                    <span>{t.fieldName}</span>
                    <span>{t.fieldStatus}</span>
                    <span>{t.action}</span>
                  </div>
                  {formFields.map((field) => (
                    <div key={field.id} className="grid grid-cols-[1fr_auto_auto] gap-2 items-center py-2 px-3 rounded-lg hover:bg-muted/50 transition-colors">
                      {editingFieldId === field.id ? (
                        <div className="flex gap-2">
                          <Input value={editFieldLabel} onChange={(e) => setEditFieldLabel(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleEditField(field.id)} className="h-8" />
                          <Button size="sm" variant="outline" onClick={() => handleEditField(field.id)}>{t.save}</Button>
                          <Button size="sm" variant="ghost" onClick={() => setEditingFieldId(null)}>{t.cancel}</Button>
                        </div>
                      ) : (
                        <span className="text-sm font-medium">
                          {field.field_label}
                          <span className="text-xs text-muted-foreground ml-2">({field.field_key})</span>
                        </span>
                      )}
                      <div className="flex items-center gap-2">
                        <span className={`text-xs ${field.enabled ? 'text-success' : 'text-destructive'}`}>
                          {field.enabled ? t.enabled : t.disabled}
                        </span>
                        <Switch checked={field.enabled} onCheckedChange={(val) => toggleField(field.id, val)} />
                      </div>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setEditingFieldId(field.id); setEditFieldLabel(field.field_label); }}>
                          <Pencil className="w-3 h-3 text-accent" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleDeleteField(field.id)}>
                          <Trash2 className="w-3 h-3 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Duplicate employee confirmation */}
      <AlertDialog open={!!dupEmpDialog} onOpenChange={(open) => !open && setDupEmpDialog(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{lang === 'bn' ? 'ডুপ্লিকেট কর্মী আইডি' : 'Duplicate Employee ID'}</AlertDialogTitle>
            <AlertDialogDescription>
              {lang === 'bn'
                ? `এই বিভাগে "${dupEmpDialog?.existing?.employee_id}" আইডির একজন কর্মী ইতিমধ্যে রয়েছেন (${dupEmpDialog?.existing?.name})। ডুপ্লিকেট যোগ করা যাবে না।`
                : `An employee with ID "${dupEmpDialog?.existing?.employee_id}" already exists in this department (${dupEmpDialog?.existing?.name}). Duplicates are not allowed.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDupEmpDialog(null)}>{t.cancel}</AlertDialogCancel>
            <AlertDialogAction onClick={() => setDupEmpDialog(null)}>{lang === 'bn' ? 'বুঝেছি' : 'OK'}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AdminPanel;
