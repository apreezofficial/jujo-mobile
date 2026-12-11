# Jujo Mobile

Bare React Native CLI app with TypeScript and native iOS/Android projects. No Expo.

## Development

Use Node 22.11+ and npm. Run `npm ci`, then `npm start`.

- Android: install JDK 17 and the Android SDK required by `android/build.gradle`, configure `ANDROID_HOME`, start an emulator, then run `npm run android`.
- iOS: install Xcode and CocoaPods, run `cd ios && pod install && cd ..`, then `npm run ios`. This project uses CocoaPods for native library compatibility; do not run the template's SwiftPM migration command.
- Checks: `npm run lint`, `npm run typecheck`, `npm test -- --runInBand`.

## Installed foundations

- Notifee for local notifications and Android notification channels (`src/services/notifications.ts`).
- Community Geolocation for foreground location (`src/services/location.ts`).
- React Native Permissions for runtime permissions and opening Settings (`src/services/permissions.ts`).
- AsyncStorage for non-sensitive local preferences. Do not use it for credentials.
- NetInfo for network connectivity, and Safe Area Context for device insets.

Permissions are requested only when the corresponding service is called, never on startup. Android approximate location is accepted. Background location is not enabled. iOS location wording is provisional and should be refined when the product requirements are defined.

Remote push delivery still requires a provider, Firebase/APNs credentials, signing capabilities, token registration and backend integration. Notifee handles local display; remote push is not configured. Camera, microphone, photos, maps, navigation and authentication can be added when the app requirements are known.

Native identifiers currently use the generated `com.jujomobile` / `org.reactjs.native.example.JujoMobile` defaults. Set final identifiers, signing teams and production icons before release.

## Authentication UI

The initial login, sign-up, password recovery, reset-code, new-password and phone verification screens follow the supplied design references. Shared controls live in `src/components`, brand tokens in `src/theme`, and the authentication flow in `src/features/auth`.

This stage provides UI, local validation and screen navigation only. A valid sign-in, Google sign-in preview, password reset completion or workspace setup opens Home; this is local preview routing and does not authenticate a user, create an account or change a password. Resend and legal actions show an integration notice until the API, OAuth client IDs and legal URLs are supplied. The phone field defaults to Nigeria (+234) and supports a searchable country selector. International and national inputs are validated using libphonenumber-js and normalized to E.164, matching the web app’s phone boundary.

## Android preview APK

With JDK 17 and `ANDROID_HOME` configured, run `npm run apk:preview`. The standalone phone build is written to `android/app/build/outputs/apk/release/app-release.apk` and includes the JavaScript bundle; Metro is not required. It includes ARM64 and ARMv7 native libraries.

This preview uses the template's debug signing key and is for testing. Configure a private release signing key before Play Store distribution. AsyncStorage's KSP version is pinned for compatibility with the project's Kotlin compiler.

## Plan selection preview

The registration preview continues from a complete six-digit code to the Free, Starter, Growth and Pro cards. Monthly card copy and styling follow the supplied screenshots. Annual guide prices come from the web app's `PLAN_CARDS`; billing periods change the displayed total and suffix. Selection or Skip for now opens the business onboarding preview, with no subscription activation or charge. Live catalogue, verified account creation and checkout remain API integration work.

## Business onboarding UI

The supplied business identity, brand/catalogue, product editor, audience and CAC registration screens use shared setup cards, progress, fixed navigation and sheets. Picked logo/product images stay local, with a 5 MB file limit. Draft entries remain in memory while moving between setup steps. CAC submission is a preview notice and does not submit or verify a business. Socials still awaits its design. Registration help and final review are included, with local-draft guidance saving, edit links and a setup progress preview. The audience Continue action leaves socials pending and offers a clearly labeled registration preview.

For emulator-only development, use `npm start` and an Android debug build. Exported preview APKs are refreshed only when requested.

Registration help validates names, activity, address, state/LGA, contact details and authorisation. Its Save action keeps an in-memory draft and opens review; it does not submit to CAC or Jujo. Complete setup previews the supplied progress overlay and then opens the Home dashboard preview.

## Home and audience artwork

The Home dashboard includes getting-started progress, overview metrics, schedule and event previews, recent posts, bottom navigation, navigation drawer and business switcher. These sections use preview data until their screens and APIs are supplied. Audience and goal selections show separate transparent PNG illustrations in the audience preview. The original sprite sheet and reproducible image prompt are in `src/assets/illustration-sheet.png` and [`docs/audience-goal-illustration-prompt.md`](docs/audience-goal-illustration-prompt.md).

## Inbox and Jujo Create previews

The mobile workspace includes the supplied Inbox conversation list, local sample chat, contact details and add-contact sheet, plus the post catalogue, create-post form, summary/progress states and Instagram/X preview sheet. Image selection in the composer stays local. Conversation replies, contact import, social publishing and campaign data are preview interactions only; there are no live social account calls.

The Create workspace also includes Media Library, Post Catalogue, Products & Services, media filters and local upload selection, bulk post selection, and post detail/performance previews. Catalogue metrics and posts use sample data; publishing and analytics are not connected.

Location data is adapted from [Nigeria Administrative Divisions Dataset by Open Admin Data](https://github.com/open-admin-data/nigeria-administrative-divisions), licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The mobile adaptation retains English state and LGA names only, grouped by state. The official CAC handoff opens https://icrp.cac.gov.ng/ without passing form data.
