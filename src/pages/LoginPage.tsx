import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { loginAdmin, loginEmployee, loginUnitAdmin } from '@/store/store';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Globe, Shield, ArrowRight, Fingerprint } from 'lucide-react';
import logo from '/images/logo.jpg';

const ADMIN_PHONE = '01838047391';

const LoginPage = () => {
  const [credential, setCredential] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { t, lang, setLang } = useLanguage();

  const handleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      // Resolve current super admin ID (configurable via admin panel)
      let superAdminId = ADMIN_PHONE;
      try {
        const { data: cfg } = await supabase
          .from('admin_config')
          .select('value')
          .eq('key', 'super_admin_id')
          .maybeSingle();
        if (cfg?.value) superAdminId = cfg.value;
      } catch {}

      if (credential === superAdminId) {
        dispatch(loginAdmin());
        navigate('/admin');
        return;
      }

      const { data: unitAdmin } = await supabase
        .from('units')
        .select('*')
        .eq('admin_access_id', credential)
        .maybeSingle();

      if (unitAdmin) {
        dispatch(loginUnitAdmin({ unitId: unitAdmin.id, unitName: unitAdmin.name }));
        navigate('/unit-admin');
        return;
      }

      let { data: employee } = await supabase
        .from('employees')
        .select('*')
        .eq('employee_id', credential)
        .maybeSingle();

      if (!employee) {
        const { data: empByPhone } = await supabase
          .from('employees')
          .select('*')
          .eq('phone', credential)
          .maybeSingle();
        employee = empByPhone;
      }

      if (employee) {
        const { data: dept } = await supabase
          .from('departments')
          .select('*, units:unit_id(*)')
          .eq('id', employee.department_id)
          .maybeSingle();

        const unitData = dept ? (dept as any).units : null;

        dispatch(loginEmployee({
          id: employee.id,
          name: employee.name,
          phone: employee.phone,
          employeeId: employee.employee_id,
          unitId: unitData?.id || '',
          unitName: unitData?.name || '',
          departmentId: dept?.id || '',
          departmentName: dept?.name || '',
          isHrAdmin: employee.is_hr_admin || false,
        }));

        if (employee.is_hr_admin) {
          navigate('/hr-admin');
        } else {
          navigate('/employee');
        }
      } else {
        setError(t.idNotRegistered);
      }
    } catch {
      setError(t.loginError);
    } finally {
      setLoading(false);
    }
  };

  const toggleLang = () => setLang(lang === 'bn' ? 'en' : 'bn');

  return (
    <div
      className="h-[100dvh] w-full flex items-center justify-center px-4 py-3 relative overflow-hidden"
      style={{
        background:
          'linear-gradient(135deg, hsl(215 85% 12%) 0%, hsl(195 80% 22%) 30%, hsl(170 70% 28%) 60%, hsl(145 65% 22%) 100%)',
      }}
    >
      {/* Decorative blobs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className="absolute -top-40 -right-40 w-[420px] h-[420px] rounded-full opacity-40 blur-3xl animate-pulse"
          style={{ background: 'radial-gradient(circle, hsl(160 95% 55%) 0%, transparent 70%)' }}
        />
        <div
          className="absolute -bottom-48 -left-40 w-[480px] h-[480px] rounded-full opacity-35 blur-3xl"
          style={{ background: 'radial-gradient(circle, hsl(195 95% 60%) 0%, transparent 70%)' }}
        />
        <div
          className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[340px] h-[340px] rounded-full opacity-25 blur-3xl"
          style={{ background: 'radial-gradient(circle, hsl(265 85% 65%) 0%, transparent 70%)' }}
        />
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              'linear-gradient(hsl(0 0% 100%) 1px, transparent 1px), linear-gradient(90deg, hsl(0 0% 100%) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
      </div>

      {/* Language toggle */}
      <button
        type="button"
        onClick={toggleLang}
        className="absolute top-3 right-3 z-20 flex items-center gap-1.5 text-white/90 hover:text-white bg-white/10 hover:bg-white/20 active:bg-white/25 backdrop-blur-md border border-white/20 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all"
      >
        <Globe className="w-3.5 h-3.5" />
        {lang === 'bn' ? 'EN' : 'বাং'}
      </button>

      <div className="w-full max-w-[400px] relative z-10 flex flex-col items-center">
        {/* Logo & Branding */}
        <div className="text-center mb-4 animate-fade-in">
          <div className="relative mx-auto w-20 h-20 mb-3">
            <div className="absolute inset-0 rounded-full bg-white/10 scale-110 backdrop-blur-sm animate-pulse" />
            <div className="relative w-20 h-20 rounded-full overflow-hidden border-2 border-white/30 shadow-2xl">
              <img src={logo} alt="MNR Group" className="w-full h-full object-cover" />
            </div>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">{t.appName}</h1>
          <p className="text-white/60 text-[11px] sm:text-xs mt-1 tracking-wide">{t.appSubtitle}</p>
        </div>

        {/* Login Card */}
        <Card className="w-full shadow-2xl border border-white/20 backdrop-blur-2xl bg-white/[0.09] animate-fade-in" style={{ animationDelay: '0.15s' }}>
          <CardContent className="pt-5 pb-5 px-5 space-y-4">
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-white/15 mb-2 backdrop-blur-sm border border-white/20">
                <Fingerprint className="w-5 h-5 text-white" />
              </div>
              <h2 className="text-base font-semibold text-white">{t.login}</h2>
              <p className="text-[11px] text-white/55 mt-0.5">{t.loginHint}</p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-white/80 flex items-center gap-1.5">
                <Shield className="w-3 h-3" />
                {t.employeeIdOrPhone}
              </label>
              <Input
                type="text"
                placeholder={t.enterIdOrPhone}
                value={credential}
                onChange={(e) => setCredential(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
                className="text-sm h-11 bg-white/15 border-white/25 text-white placeholder:text-white/40 focus:border-white/50 focus:bg-white/20 focus-visible:ring-white/30 transition-all"
              />
            </div>

            {error && (
              <div className="flex items-start gap-2 text-xs text-red-200 bg-red-500/15 p-2.5 rounded-lg border border-red-400/30">
                <span className="shrink-0">⚠️</span>
                <span>{error}</span>
              </div>
            )}

            <Button
              onClick={handleLogin}
              disabled={!credential || loading}
              className="w-full h-11 bg-white text-gray-900 hover:bg-white/95 text-sm font-semibold gap-2 shadow-xl rounded-xl transition-all hover:scale-[1.01] active:scale-[0.98]"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-gray-400 border-t-gray-800 rounded-full animate-spin" />
                  {t.verifying}
                </span>
              ) : (
                <>
                  {t.login}
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </Button>

            <div className="flex items-center gap-2 justify-center">
              <div className="h-px flex-1 bg-white/15" />
              <span className="text-[10px] text-white/40 tracking-widest">SECURE LOGIN</span>
              <div className="h-px flex-1 bg-white/15" />
            </div>
          </CardContent>
        </Card>

        <p className="text-center text-[10px] text-white/40 mt-3 tracking-wider">
          © {new Date().getFullYear()} MNR Group. All rights reserved.
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
