import { useEffect, useState } from 'react';

export type DeviceType = 'phone' | 'tablet' | 'pc';

export function detectDeviceType(): DeviceType {
  if (typeof window === 'undefined') return 'pc';
  const width = window.innerWidth;
  const hasTouch =
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    window.matchMedia('(pointer: coarse)').matches;

  const ua = navigator.userAgent.toLowerCase();
  const isMobileUa = /iphone|ipod|android.*mobile|windows phone/.test(ua);
  const isTabletUa = /ipad|android(?!.*mobile)|tablet/.test(ua);

  if (isMobileUa || (hasTouch && width < 640)) {
    return 'phone';
  }
  if (isTabletUa || (hasTouch && width >= 640)) {
    return 'tablet';
  }
  return 'pc';
}

export function useDeviceType(): DeviceType {
  const [device, setDevice] = useState<DeviceType>(() => detectDeviceType());

  useEffect(() => {
    const onResize = () => setDevice(detectDeviceType());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return device;
}
