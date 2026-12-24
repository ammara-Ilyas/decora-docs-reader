import { CapgoInAppReview } from '@capgo/capacitor-in-app-review';

const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.apexoratechnologies.decora';
const MARKET_URL = 'market://details?id=com.apexoratechnologies.decora';

export class AppReviewService {
  /**
   * Prompts user for in-app review using Google Play In-App Review API.
   * Gracefully falls back to browser/store link when running on web or unsupported devices.
   */
  static async requestAppReview() {
    try {
      if (typeof CapgoInAppReview !== 'undefined' && CapgoInAppReview.requestReview) {
        await CapgoInAppReview.requestReview();
        return { success: true, method: 'in-app' };
      }
    } catch (err) {
      console.warn('In-app review request failed or unavailable, falling back:', err);
    }

    // Fallback: If native review quota reached or on web, open Play Store link
    try {
      if (window.open) {
        window.open(PLAY_STORE_URL, '_blank');
        return { success: true, method: 'browser-fallback' };
      }
    } catch (openErr) {
      console.error('Could not open store link', openErr);
    }

    return { success: false };
  }
}
