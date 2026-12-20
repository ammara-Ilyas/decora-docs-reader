# Android advertising and purchase testing

This build uses Google's sample AdMob application ID and demo ad units. Test impressions do not earn revenue. The native ad uses the plugin's built-in Google test unit. Do not publish this configuration as a revenue-ready build.

## Placements

- An adaptive bottom banner and a native ad appear on Home only. Ads are hidden for document viewing and dialogs. The native ad appears only when its complete slot is visible above navigation.
- An interstitial may show after returning Home from a viewer after three document visits, at most once per five minutes, and only if already loaded. No ad is loaded as a result of a tap and then shown late.
- An already-loaded app-open ad may appear on returning to Home after at least two minutes in the background, subject to the five-minute full-screen cooldown. It is skipped if the app is not ready immediately, a dialog is open, or a document is active.
- The Settings screen offers an optional rewarded ad for 30 minutes without ads. The reward is granted only by the SDK reward callback. Time is stored locally and depends on the device clock.
- Ads are suppressed when the user owns the remove-ads product or has an active reward. If Play purchase status or required consent cannot be checked, ads are suppressed rather than risking ads for a purchaser.

## Test setup

1. Configure a Google-certified Android device with Google Play, a Play account and internet access. Upload an Android build to a Play internal testing track and create an active one-time, non-consumable product `remove_ads`, with a US base price of $1.99. Add license testers in Play Console and install the internal-test build from Play. Prices in the app come from Google Play, including local currency and taxes.
2. Set up and publish the applicable GDPR/other privacy messages in AdMob Privacy & messaging. UMP must report `canRequestAds` before requests are made. Test consent with Google's UMP debug geography and test-device configuration before release.
3. Test all formats, full-screen cooldown, early reward dismissal, reward expiry, purchase, pending payments, restore, refunds, offline behavior, and returning from external file pickers. Check banners and native overlays against navigation, dialogs, keyboard, rotation, accessibility font sizes, and system insets on physical devices.
4. `npm run sync` builds and syncs web assets. Build Android using a JDK supported by the project and an installed Android SDK, e.g. Android Studio's Gradle configuration.

## Before going live

- Replace the sample application ID in `android/app/src/main/AndroidManifest.xml` and the test unit IDs in `src/context/AdsContext.jsx`. Replace `isTesting: true` in banner/interstitial/reward requests and configure a real native unit in `src/components/NativeAdSlot.jsx`. App-open uses a demo unit ID rather than an `isTesting` flag. Keep test IDs/devices for development; never click production ads.
- Complete a hosted, publicly accessible privacy policy, Data safety and ads declarations, target audience/age treatment, UMP messages and regional privacy requirements. Review all current Google Play and AdMob policies and verify actual layouts; code cannot guarantee approval.
- The purchase implementation queries Google Play locally and acknowledges completed non-consumable purchases. For production fraud prevention and reliable refund/revocation handling, implement secure server-side Play Developer API verification and real-time developer notifications. No backend verification is included here.
