import { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';
import { Bell } from 'lucide-react';

interface NotificationBellProps {
  filterField: string;
  filterValue: string;
}

interface Notification {
  id: string;
  description: string;
  time: string;
}

const formatTime = (d?: string) => {
  const date = d ? new Date(d) : new Date();
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const NotificationBell = ({ filterField, filterValue }: NotificationBellProps) => {
  const { lang } = useLanguage();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [open, setOpen] = useState(false);
  const notificationSound = useRef<HTMLAudioElement | null>(null);
  const bellRef = useRef<HTMLDivElement>(null);
  const knownIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    notificationSound.current = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbsGczHjqIxN/LdEQqQY3F3cNsOyY/jcTdw2w7Jj+NxN3DbDsmP43E3cNsOyY/jcTdw2w7Jj+NxN3DbDsmP43E3cNsOyY/jcTdw2w7Jj+NxN3DbDsmP43E3cNsOyY/jcTdw2w7Jg==');
  }, []);

  // Load recent objections on mount so the bell shows existing items
  const loadRecent = useCallback(async () => {
    let q = supabase.from('objections').select('id,description,submitted_at').order('submitted_at', { ascending: false }).limit(20);
    if (filterField && filterValue) q = (q as any).eq(filterField, filterValue);
    const { data } = await q;
    if (data) {
      knownIds.current = new Set(data.map((r: any) => r.id));
      setNotifications(data.map((r: any) => ({ id: r.id, description: r.description?.substring(0, 80) || '', time: formatTime(r.submitted_at) })));
    }
  }, [filterField, filterValue]);

  useEffect(() => { loadRecent(); }, [loadRecent]);

  useEffect(() => {
    const channel = supabase
      .channel(`notification-bell-${filterField}-${filterValue}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'objections' },
        (payload) => {
          const newObj = payload.new as any;
          const shouldNotify = !filterField || !filterValue || newObj[filterField] === filterValue;
          if (shouldNotify && !knownIds.current.has(newObj.id)) {
            knownIds.current.add(newObj.id);
            const notif: Notification = {
              id: newObj.id,
              description: newObj.description?.substring(0, 80) || '',
              time: formatTime(),
            };
            setNotifications(prev => [notif, ...prev.filter(x => x.id !== notif.id)].slice(0, 20));
            if (notificationSound.current) {
              notificationSound.current.play().catch(() => {});
            }
          }
        }
      )
      .subscribe((status) => { if (status === 'SUBSCRIBED') loadRecent(); });

    return () => { supabase.removeChannel(channel); };
  }, [filterField, filterValue, loadRecent]);

  // Close on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const unreadCount = notifications.length;

  return (
    <div className="relative" ref={bellRef}>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => { setOpen(!open); }}
        className="text-primary-foreground hover:bg-primary-foreground/10 relative"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-destructive text-destructive-foreground text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </Button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-72 sm:w-80 max-h-80 overflow-y-auto bg-background border rounded-xl shadow-2xl z-50 animate-fade-in">
          <div className="p-3 border-b flex items-center justify-between">
            <span className="text-sm font-semibold">{lang === 'bn' ? '🔔 নোটিফিকেশন' : '🔔 Notifications'}</span>
            {unreadCount > 0 && (
              <Button variant="ghost" size="sm" className="text-xs h-6" onClick={() => { setNotifications([]); knownIds.current.clear(); }}>
                {lang === 'bn' ? 'সব মুছুন' : 'Clear all'}
              </Button>
            )}
          </div>
          {notifications.length === 0 ? (
            <div className="p-4 text-center text-sm text-muted-foreground">
              {lang === 'bn' ? 'কোনো নতুন নোটিফিকেশন নেই' : 'No new notifications'}
            </div>
          ) : (
            notifications.map(n => (
              <div key={n.id} className="p-3 border-b last:border-0 hover:bg-muted/50 transition-colors">
                <p className="text-xs font-medium text-primary">{lang === 'bn' ? 'নতুন অভিযোগ' : 'New complaint'}</p>
                <p className="text-sm text-foreground line-clamp-2">{n.description}</p>
                <p className="text-[10px] text-muted-foreground mt-1">{n.time}</p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
