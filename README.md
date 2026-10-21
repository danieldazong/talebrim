# TaleBrim Audio App

![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)
![Platform: Mobile](https://img.shields.io/badge/Platform-iOS%20%7C%20Android-green.svg)
![Status: Active Development](https://img.shields.io/badge/Status-Active%20Development-success.svg)

An immersive mobile audio storytelling application engineered to deliver seamless narrative experiences. Built with a focus on high-fidelity audio playback, responsive chapter navigation, and intuitive content discovery across modern mobile devices.

---

## 🔗 Live Demo
- **Demo / Build Link:** [Insert TestFlight / APK / Expo Preview URL]
- **Deployment Platform:** [Expo Application Services (EAS) / Google Play / App Store]

---

## 📌 Project Overview
This repository contains the complete source code, layout systems, and asset configurations for TaleBrim Audio. The application bridges creative episodic storytelling with reliable streaming architecture, providing users with a fluid listening interface and robust progress synchronization.

### Key Highlights
- **Persistent Audio Engine:** Background audio support with lock screen media playback controls and notification actions.
- **Dynamic Story Navigation:** Chapter-based scrubbing, playback speed adjustment, and bookmarking.
- **Adaptive UI Architecture:** Mobile-first layout with smooth transitions, dark mode contrast, and responsive audio cards.
- **State Synchronization:** Reliable local cache management ensuring offline availability and progress recovery.

---

## 🛠 Tech Stack

| Category | Technology |
| :--- | :--- |
| **Framework** | React Native / Expo |
| **Routing / Navigation** | Expo Router |
| **Styling** | NativeWind / Tailwind CSS |
| **Audio & Media** | Expo AV / React Native Track Player |
| **State & Storage** | Zustand / React Context, AsyncStorage |
| **Backend & Services** | Supabase (or RESTful API) |
| **Language** | TypeScript / JavaScript |

---

## 📁 Repository Structure

```text
├── app/                  # Application routing, screens, and layout slots (Expo Router)
├── assets/               # Audio icons, cover art placeholders, and typography
├── components/           # Reusable UI modules (PlayerBar, StoryCard, AudioScrubber)
├── constants/            # Audio configurations, theme palettes, and app settings
├── hooks/                # Custom audio state, device orientation, and player hooks
├── services/             # Audio playback drivers, network API clients, and auth adapters
├── .env.example          # Template for required environment variables (no secret keys)
├── app.json              # Expo application configuration manifest
├── package.json          # Dependency tree and executable script definitions
└── README.md             # Project documentation and developer setup guide
