import { useEffect, useState } from 'react';
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';

export function useAppVersion() {
  const [version, setVersion] = useState(null);

  useEffect(() => {
    let active = true;

    if (Capacitor.isNativePlatform()) {
      App.getInfo()
        .then((info) => {
          if (active) setVersion(info.version || null);
        })
        .catch((error) => console.warn('Unable to read app version:', error));
    }

    return () => { active = false; };
  }, []);

  return version;
}
