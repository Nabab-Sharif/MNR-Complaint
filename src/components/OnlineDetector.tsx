import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { setOnline } from '@/store/store';

const OnlineDetector = () => {
  const dispatch = useDispatch();

  useEffect(() => {
    const handleOnline = () => dispatch(setOnline(true));
    const handleOffline = () => dispatch(setOnline(false));
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [dispatch]);

  return null;
};

export default OnlineDetector;
