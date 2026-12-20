import { AndroidInlineInstall } from '@capgo/capacitor-android-inline-install';

const APP_PACKAGE_ID = 'com.apexoratechnologies.docora';
const PLAY_STORE_URL = `https://play.google.com/store/apps/details?id=${APP_PACKAGE_ID}`;

export class AppUpdateService {
  /**
   * Triggers Google Play inline install flow using Capgo Android Inline Install.
   * If update is available on Play Store, Android shows the bottom overlay to download & install.
   */
  static async checkAndStartUpdate() {
    try {
      if (typeof AndroidInlineInstall !== 'undefined' && AndroidInlineInstall.startInlineInstall) {
        const result = await AndroidInlineInstall.startInlineInstall({
          id: APP_PACKAGE_ID,
          overlay: true,
          fallback: true,
        });

        return {
          success: true,
          started: result.started,
          fallbackUsed: !!result.fallbackUsed,
          message: result.started
            ? 'Google Play update flow launched'
            : 'You are on the latest version',
        };
      }
    } catch (err) {
      console.warn('Inline install failed or unavailable:', err);
    }

    // Fallback on web or non-Play environments
    return {
      success: false,
      started: false,
      fallbackUsed: true,
      message: 'Unable to check for updates. Visit Google Play to check manually.',
    };
  }

  /**
   * Direct deep-link to Google Play Store listing
   */
  static openStoreListing() {
    try {
      window.open(PLAY_STORE_URL, '_blank');
    } catch (e) {
      console.error('Failed to open store listing', e);
    }
  }
}
