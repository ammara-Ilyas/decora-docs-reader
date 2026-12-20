import React, { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { AdMob } from '@capacitor-community/admob';
import { NativePurchases, PURCHASE_TYPE } from '@capgo/native-purchases';
import { PRODUCT_ID, useAds } from '../context/AdsContext';
import { Sparkles, RotateCcw, PlayCircle } from 'lucide-react';

const android = () => Capacitor.getPlatform() === 'android';

export function MonetizationSettings() {
  const [product, setProduct] = useState(null);
  const { owned, setOwned, until, adFree, allowed, privacyRequired, refreshPurchases, initializeAds, watchReward } = useAds();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!android()) return;
    NativePurchases.getProduct({ productIdentifier: PRODUCT_ID, productType: PURCHASE_TYPE.INAPP })
      .then(({ product: item }) => setProduct(item)).catch(() => {});
  }, []);

  async function run(action) {
    setBusy(true);
    setMessage('');
    try { await action(); } catch (error) {
      console.warn('Monetization action failed', error);
      setMessage('Unavailable or cancelled. Please try again later.');
    } finally { setBusy(false); }
  }

  async function purchase() {
    const result = await NativePurchases.purchaseProduct({ productIdentifier: PRODUCT_ID, productType: PURCHASE_TYPE.INAPP, quantity: 1 });
    if (result.productIdentifier === PRODUCT_ID && (result.purchaseState === '1' || result.purchaseState === 'PURCHASED') && result.isAcknowledged) {
      setOwned(true);
      setMessage('Your permanent ad-free purchase is active.');
    } else {
      setMessage('Purchase is pending or could not be confirmed. Restore purchases later.');
    }
  }

  async function reward() {
    const earned = await watchReward();
    if (earned) {
      setMessage('You earned 30 minutes without ads.');
    } else setMessage('The ad was not completed; no reward was granted.');
  }

  const onAndroid = android();
  return (
    <section className="mb-5">
      <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider px-2 mb-2">Ads &amp; purchases</h3>
      <div className="bg-white rounded-3xl border border-teal-900/5 p-4 space-y-3 text-sm shadow-sm">
        <p className="text-slate-600 text-xs">{owned ? 'Permanent ad-free purchase active.' : until > Date.now() ? `Ad-free until ${new Date(until).toLocaleTimeString()}.` : 'Choose an optional ad-free experience.'}</p>
        {!owned && <button className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 font-bold text-white disabled:opacity-50" disabled={busy || !onAndroid || !product} onClick={() => run(purchase)}><Sparkles size={17} />{product ? `Remove ads permanently · ${product.priceString}` : 'Remove ads permanently'}</button>}
        {!owned && <button className="w-full flex items-center justify-center gap-2 rounded-xl border border-teal-100 px-4 py-3 text-primary font-bold disabled:opacity-50" disabled={busy || !onAndroid || adFree || !allowed} onClick={() => run(reward)}><PlayCircle size={17} />Watch an ad for 30 minutes ad-free</button>}
        <button className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-slate-700 font-bold disabled:opacity-50" disabled={busy || !onAndroid} onClick={() => run(async () => { await NativePurchases.restorePurchases(); setMessage(await refreshPurchases() ? 'Purchase restored.' : 'No active purchase found.'); })}><RotateCcw size={16} />Restore purchases</button>
        {!onAndroid && <p className="text-xs text-slate-500">Purchases and rewarded ads are available in the Android app through Google Play.</p>}
        {onAndroid && !owned && !product && <p className="text-xs text-slate-500">The purchase is unavailable until Google Play loads the product. Try again from a Play-installed build.</p>}
        {privacyRequired && <button className="block text-primary font-bold disabled:opacity-50" disabled={busy} onClick={() => run(async () => { await AdMob.showPrivacyOptionsForm(); await initializeAds(); })}>Advertising privacy options</button>}
        {message && <p role="status" className="text-xs text-slate-600">{message}</p>}
      </div>
    </section>
  );
}
