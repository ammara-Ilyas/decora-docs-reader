import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { AdMob, BannerAdPosition, BannerAdSize, BannerAdPluginEvents } from '@capacitor-community/admob';
import { useAds, TEST_ADS } from '../context/AdsContext';
import { useDocuments } from '../context/DocumentContext';

export function AdsController() {
  const { pathname } = useLocation();
  const { hasOpenModal } = useDocuments();
  const { allowed, purchaseChecked, owned, initializeAds, showInterstitial, routeRef } = useAds();
  const consentAttempted = useRef(false);
  const previous = useRef(pathname);
  const views = useRef(0);
  const bannerQueue = useRef(Promise.resolve());
  const bannerVisible = useRef(false);
  const home = pathname === '/home';
  routeRef.current = { home, blocked: hasOpenModal };

  useEffect(() => {
    if (home && purchaseChecked && !owned && !consentAttempted.current) {
      consentAttempted.current = true;
      initializeAds().catch(error => console.warn('Ad consent unavailable', error));
    }
  }, [home, purchaseChecked, owned, initializeAds]);

  useEffect(() => {
    if (pathname.startsWith('/viewer/') && !previous.current.startsWith('/viewer/')) views.current += 1;
    if (home && previous.current.startsWith('/viewer/') && views.current >= 3 && !hasOpenModal) {
      views.current = 0;
      showInterstitial();
    }
    previous.current = pathname;
  }, [pathname, home, hasOpenModal, showInterstitial]);

  useEffect(() => {
    let disposed = false;
    let listener;
    AdMob.addListener(BannerAdPluginEvents.SizeChanged, ({ height }) => {
      document.documentElement.style.setProperty('--ad-banner-height', `${height > 0 ? height + 12 : 0}px`);
    }).then(handle => { if (disposed) handle.remove(); else listener = handle; }).catch(() => {});
    return () => { disposed = true; listener?.remove(); document.documentElement.style.setProperty('--ad-banner-height', '0px'); };
  }, []);

  useEffect(() => {
    let current = true;
    const shouldShow = home && allowed && !hasOpenModal;
    bannerQueue.current = bannerQueue.current.catch(() => {}).then(async () => {
      if (!current) return;
      if (shouldShow && !bannerVisible.current) {
        await AdMob.showBanner({ adId: TEST_ADS.banner, adSize: BannerAdSize.ADAPTIVE_BANNER, position: BannerAdPosition.BOTTOM_CENTER, isTesting: true });
        bannerVisible.current = true;
      } else if (!shouldShow && bannerVisible.current) {
        await AdMob.removeBanner();
        bannerVisible.current = false;
        document.documentElement.style.setProperty('--ad-banner-height', '0px');
      }
    }).catch(error => console.warn('Banner unavailable', error));
    return () => { current = false; };
  }, [home, allowed, hasOpenModal]);
  return null;
}
