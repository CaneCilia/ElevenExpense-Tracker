# Expense Tracker

An offline-first personal finance app for recording income and expenses, managing budgets, and reviewing spending.

> **Launching soon — currently under development.**

## App screenshots

<table align="center" cellpadding="8" cellspacing="0">
  <tr>
    <td><img src="Docs/mardown%20sources/app-image-1.jpeg" width="150" alt="App screenshot 1"></td>
    <td><img src="Docs/mardown%20sources/app-image-2.jpeg" width="150" alt="App screenshot 2"></td>
    <td><img src="Docs/mardown%20sources/app-image-3.jpeg" width="150" alt="App screenshot 3"></td>
  </tr>
  <tr>
    <td><img src="Docs/mardown%20sources/app-image-4.jpeg" width="150" alt="App screenshot 4"></td>
    <td><img src="Docs/mardown%20sources/app-image-5.jpeg" width="150" alt="App screenshot 5"></td>
    <td><img src="Docs/mardown%20sources/app-image-6.jpeg" width="150" alt="App screenshot 6"></td>
  </tr>
</table>

## Run locally with Expo and React Native

Expo provides the development server and tools for this React Native app. You need Node.js (LTS, which includes npm) and, to run Android locally, Android Studio with an Android emulator configured.

1. Open a terminal in the project folder.
2. Install the project dependencies:

```sh
npm install
```

3. Start the Expo development server:

```sh
npx expo start
```

4. To run on Android, start an emulator from Android Studio, then press `a` in the Expo terminal. On a physical Android device, scan the QR code using the app's Expo development build. If you have not installed a development build yet, create and install one with:

```sh
npx expo run:android
```

Then start Expo with `npx expo start` and open the installed app. The iOS simulator requires macOS; it cannot run locally on Windows.
