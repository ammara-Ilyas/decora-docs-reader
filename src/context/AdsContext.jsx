import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { AdMob, AdmobConsentStatus, RewardAdPluginEvents, InterstitialAdPluginEvents, AppOpenAdPluginEvents } from '@capacitor-community/admob';
import { NativePurchases, PURCHASE_TYPE } from '@capgo/native-purchases';

export const PRODUCT_ID = 'remove_ads';
export const TEST_ADS = {
  banner: 'ca-app-pub-3940256099942544/6300978111',
  interstitial: 'ca-app-pub-3940256099942544/1033173712',
  rewarded: 'ca-app-pub-3940256099942544/5224354917',
  appOpen: 'ca-app-pub-3940256099942544/9257395921',
};
const REWARD_KEY = 'ad_free_until';
const AdsContext = createContext(null);
const nativeAndroid = Capacitor.getPlatform() === 'android';

export function AdsProvider({ children }) {
  const [owned, setOwned] = useState(false);
  const [purchaseChecked, setPurchaseChecked] = useState(false);
  const [ready, setReady] = useState(false);
  const [until, setUntil] = useState(() => Number(localStorage.getItem(REWARD_KEY)) || 0);
  const [clock, setClock] = useState(Date.now());
  const [privacyRequired, setPrivacyRequired] = useState(false);
  const fullscreen = useRef(false);
  const interstitialReady = useRef(false);
  const appOpenReady = useRef(false);
  const lastFullscreen = useRef(Date.now());
  const backgroundAt = useRef(0);
  const allowedRef = useRef(false);
  const routeRef = useRef({ home: false, blocked: true });

  const refreshPurchases = useCallback(async () => {
    const { purchases } = await NativePurchases.getPurchases({ productType: PURCHASE_TYPE.INAPP });
    let found = false;
    for (const p of purchases) {
      if (p.productIdentifier !== PRODUCT_ID || (p.purchaseState !== '1' && p.purchaseState !== 'PURCHASED')) continue;
      if (!p.isAcknowledged) {
        if (!p.purchaseToken) throw new Error('Purchased item is missing its token');
        await NativePurchases.acknowledgePurchase({ purchaseToken: p.purchaseToken });
      }
      found = true;
    }
    setOwned(found);
    setPurchaseChecked(true);
    return found;
  }, []);

  useEffect(() => {
    if (nativeAndroid) refreshPurchases().catch(error => console.warn('Purchase check failed; ads remain disabled', error));
  }, [refreshPurchases]);
  useEffect(() => {
    if (until <= Date.now()) return undefined;
    const timer = setTimeout(() => setClock(Date.now()), Math.max(0, until - Date.now()) + 100);
    return () => clearTimeout(timer);
  }, [until, clock]);
  const adFree = owned || until > clock;
  const allowed = nativeAndroid && purchaseChecked && ready && !adFree;
  allowedRef.current = allowed;

  const initializeAds = useCallback(async () => {
    if (!nativeAndroid || !purchaseChecked || owned) return;
    let info = await AdMob.requestConsentInfo();
    if (info.isConsentFormAvailable && info.status === AdmobConsentStatus.REQUIRED) info = await AdMob.showConsentForm();
    setPrivacyRequired(info.privacyOptionsRequirementStatus === 'REQUIRED');
    if (!info.canRequestAds) { setReady(false); return; }
    await AdMob.initialize();
    setReady(true);
  }, [purchaseChecked, owned]);

  const grantReward = useCallback(() => {
    const end = Date.now() + 30 * 60 * 1000;
    localStorage.setItem(REWARD_KEY, String(end));
    setClock(Date.now());
    setUntil(end);
  }, []);

  const watchReward = useCallback(async () => {
    if (!allowedRef.current || fullscreen.current) throw new Error('Ads are not available');
    fullscreen.current = true;
    try {
      await AdMob.prepareRewardVideoAd({ adId: TEST_ADS.rewarded, isTesting: true });
      if (!allowedRef.current) throw new Error('Ads are no longer available');
      let earned = false;
      const listener = await AdMob.addListener(RewardAdPluginEvents.Rewarded, () => { if (!earned) { earned = true; grantReward(); } });
      let finish;
      const dismissed = new Promise(resolve => { finish = resolve; });
      const closeListener = await AdMob.addListener(RewardAdPluginEvents.Dismissed, finish);
      const failureListener = await AdMob.addListener(RewardAdPluginEvents.FailedToShow, finish);
      try {
        await AdMob.showRewardVideoAd().catch(() => finish());
        await dismissed;
        return earned;
      } finally { await Promise.all([listener.remove(), closeListener.remove(), failureListener.remove()]); }
    } finally { fullscreen.current = false; lastFullscreen.current = Date.now(); }
  }, [grantReward]);

  // Load ahead; never wait for an ad during a navigation or foreground transition.
  useEffect(() => {
    if (!allowed) return undefined;
    let cancelled = false;
    AdMob.prepareInterstitial({ adId: TEST_ADS.interstitial, isTesting: true }).then(() => { if (!cancelled) interstitialReady.current = true; }).catch(() => {});
    AdMob.loadAppOpen({ adId: TEST_ADS.appOpen }).then(() => { if (!cancelled) appOpenReady.current = true; }).catch(() => {});
    return () => { cancelled = true; interstitialReady.current = false; appOpenReady.current = false; };
  }, [allowed]);

  useEffect(() => {
    if (!nativeAndroid) return undefined;
    let disposed = false;
    let handle;
    App.addListener('appStateChange', async ({ isActive }) => {
      if (!isActive) { backgroundAt.current = Date.now(); return; }
      if (!backgroundAt.current) return;
      const resumedAt = Date.now();
      const elapsed = Date.now() - backgroundAt.current;
      backgroundAt.current = 0;
      try { if (await refreshPurchases()) return; } catch { setPurchaseChecked(false); return; }
      if (Date.now() - resumedAt > 1000 || elapsed < 120000 || !routeRef.current.home || routeRef.current.blocked || !allowedRef.current || fullscreen.current || !appOpenReady.current || Date.now() - lastFullscreen.current < 300000) return;
      fullscreen.current = true;
      appOpenReady.current = false;
      try {
        const { value } = await AdMob.isAppOpenLoaded({ adId: TEST_ADS.appOpen });
        if (value && Date.now() - resumedAt < 1000 && allowedRef.current && routeRef.current.home && !routeRef.current.blocked) {
          await AdMob.showAppOpen({ adId: TEST_ADS.appOpen });
        } else {
          fullscreen.current = false;
          if (allowedRef.current) AdMob.loadAppOpen({ adId: TEST_ADS.appOpen }).then(() => { appOpenReady.current = true; }).catch(() => {});
        }
      } catch { fullscreen.current = false; }
    }).then(h => { if (disposed) h.remove(); else handle = h; });
    return () => { disposed = true; handle?.remove(); };
  }, [refreshPurchases]);

  useEffect(() => {
    if (!nativeAndroid) return undefined;
    let disposed = false;
    const handles = [];
    const onFinish = () => {
      fullscreen.current = false;
      lastFullscreen.current = Date.now();
      if (!allowedRef.current) return;
      AdMob.prepareInterstitial({ adId: TEST_ADS.interstitial, isTesting: true }).then(() => { interstitialReady.current = true; }).catch(() => {});
      AdMob.loadAppOpen({ adId: TEST_ADS.appOpen }).then(() => { appOpenReady.current = true; }).catch(() => {});
    };
    [InterstitialAdPluginEvents.Dismissed, InterstitialAdPluginEvents.FailedToShow, AppOpenAdPluginEvents.Closed, AppOpenAdPluginEvents.FailedToShow].forEach(event => {
      AdMob.addListener(event, onFinish).then(h => { if (disposed) h.remove(); else handles.push(h); });
    });
    return () => { disposed = true; handles.forEach(h => h.remove()); };
  }, []);

  const showInterstitial = useCallback(async () => {
    if (!allowedRef.current || fullscreen.current || !interstitialReady.current || Date.now() - lastFullscreen.current < 300000) return;
    fullscreen.current = true;
    interstitialReady.current = false;
    try { await AdMob.showInterstitial({ adId: TEST_ADS.interstitial }); } catch { fullscreen.current = false; }
  }, []);

  return <AdsContext.Provider value={{ owned, setOwned, refreshPurchases, purchaseChecked, ready, allowed, adFree, until, privacyRequired, initializeAds, watchReward, showInterstitial, routeRef }}>{children}</AdsContext.Provider>;
}

export const useAds = () => useContext(AdsContext);
