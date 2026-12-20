import React, { useEffect, useRef } from 'react';
import { NativeAdFeed, NativeAdTemplate } from '@capacitor-community/admob';
import { useAds } from '../context/AdsContext';
import { useDocuments } from '../context/DocumentContext';

export function NativeAdSlot({ blocked }) {
  const { allowed } = useAds();
  const { hasOpenModal } = useDocuments();
  const element = useRef(null);
  const visible = allowed && !blocked && !hasOpenModal;
  useEffect(() => {
    if (!visible || !element.current) return undefined;
    let disposed = false;
    let feed;
    let observer;
    const slot = element.current;
    NativeAdFeed.create({ feedId: 'home-feed', template: NativeAdTemplate.Medium, isTesting: true, androidScrollSnapshot: true })
      .then(async manager => {
        if (disposed) { await manager.destroy(); return; }
        feed = manager;
        await manager.pause();
        if (disposed) { await manager.destroy(); return; }
        manager.attach('home-sponsored', slot);
        // Keep the native overlay away from the fixed navigation and banner.
        observer = new IntersectionObserver(([entry]) => {
          if (entry.isIntersecting && entry.intersectionRatio >= 1) manager.resume();
          else manager.pause().catch(() => {});
        }, { threshold: 1, rootMargin: '0px 0px -180px 0px' });
        observer.observe(slot);
      }).catch(error => console.warn('Native ad unavailable', error));
    return () => { disposed = true; observer?.disconnect(); if (feed) { feed.detach(slot); feed.destroy().catch(() => {}); } };
  }, [visible]);
  if (!visible) return null;
  return <div ref={element} className="home-native-ad" aria-label="Advertisement" style={{ height: 320, marginTop: 24, marginBottom: 20 }} />;
}
