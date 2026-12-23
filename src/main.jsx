import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { Capacitor } from '@capacitor/core';
import App from './App.jsx';
import splashImage from './assets/pdf-reader-splash-animated-base.png';
import splashArrows from './assets/pdf-reader-splash-arrows.png';
import './styles/index.css';

function AndroidLaunchSplash() {
  const [visible, setVisible] = useState(Capacitor.getPlatform() === 'android');

  useEffect(() => {
    if (!visible) return undefined;

    const timeoutId = window.setTimeout(() => setVisible(false), 1600);
    return () => window.clearTimeout(timeoutId);
  }, [visible]);

  if (!visible) return null;

  return (
    <div className="android-launch-splash" aria-hidden="true">
      <div className="android-launch-splash__art">
        <img className="android-launch-splash__image" src={splashImage} alt="" />
        <img className="android-launch-splash__arrows" src={splashArrows} alt="" />
        <span className="android-launch-splash__title">Decora-Docs-Reader</span>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <>
      <App />
      <AndroidLaunchSplash />
    </>
  </React.StrictMode>
);
