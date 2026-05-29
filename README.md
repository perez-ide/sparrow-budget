# Sparrow

A budgeting app built with React Native (Expo) — manage budgets, track spending, and stay on top of your finances.

## Live Demo

**Web:** https://sparrow-budget.vercel.app

**Mobile:** Scan the QR code with Expo Go:

```bash
npx expo start
```

## Features

### Budget Management
- Create and manage budget lists with custom names and colours
- Set optional budget ceilings per list
- 12 accent colours for visual organization

### Items & Expenses
- Add items with name, price, and optional quantity
- Check/uncheck items to track completion
- Inline price validation (2 decimal places)

### Sub-Lists
- Nest lists up to 2 levels deep for detailed organisation
- Convert items into sub-lists with one tap
- Spending rolls up recursively across all sub-lists

### Budget Periods & Calendar
- Assign weekly, fortnightly, monthly, or custom periods to lists
- Auto-detect expired periods and mark as ended
- Calendar view with spend dots per day
- See which lists are ending soon

### Dashboard & Insights
- Overview of total budgeted vs. total spent
- Progress bars on every list card
- Ending-soon alerts for lists within 3 days

### Bill Splitting
- Split a list's total among 2–10 people
- Toggle between splitting all items or only checked ones
- Handles uneven splits with remainder breakdown
- Copy summary to clipboard

### Data Export
- Export individual lists or multiple lists as CSV
- Includes item details, sub-lists, and grand totals
- Native share sheet integration

### Undo & Toast
- Delete items or lists with a 4-second undo window
- Toast notifications for destructive actions

### Dark Mode
- Forced dark theme across all platforms
- iOS Safari: full dark mode with status bar support

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React Native 0.81 via Expo SDK 54 |
| Navigation | React Navigation 7 (native stack) |
| State | React Context + useReducer |
| Storage | AsyncStorage (local persistence) |
| Auth | expo-auth-session (Google), expo-apple-authentication |
| Testing | Jest 29 + jest-expo + @testing-library/react-native 13 |
| E2E | Detox 20 |
| Deployment | Vercel (web) |

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) 18+
- [Expo CLI](https://docs.expo.dev/get-started/installation/): `npm install -g expo-cli`

### Install

```bash
git clone https://github.com/perez-ide/sparrow-budget.git
cd sparrow-budget
npm install
```

### Run

```bash
# Start Expo dev server
npx expo start

# Run on specific platform
npx expo start --ios
npx expo start --android
npx expo start --web
```

Open the Expo Go app on your phone and scan the QR code, or press `i` / `a` to open in simulator/emulator.

## Testing

### Unit Tests

```bash
npm test              # Run all tests
npm run test:watch    # Watch mode
npm run test:coverage # With coverage
```

### E2E Tests

E2E requires native builds via `expo prebuild`:

```bash
npx expo prebuild      # Generate native ios/ and android/
npm run e2e:build      # Build Detox test binary
npm run e2e:test       # Run E2E tests
```

## Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── ActionSheet.js       # Bottom action menu
│   ├── DashboardCard.js     # Home screen overview card
│   ├── EditItemSheet.js     # Item editing modal
│   ├── ErrorBoundary.js     # Global error handler
│   ├── ExportSheet.js       # CSV export modal
│   ├── FooterBar.js         # List detail footer with budget summary
│   ├── GestureRoot.js       # Gesture handler wrapper
│   ├── ItemRow.js           # Individual item row
│   ├── ListCard.js          # List card on home screen
│   ├── ListSettingsSheet.js # List settings modal
│   ├── NewListSheet.js      # Create/edit list modal
│   ├── ProgressBar.js       # Reusable progress bar
│   ├── SearchBar.js         # Home screen search
│   ├── Sidebar.js           # Desktop sidebar (unused)
│   ├── SplitCalculatorSheet.js # Bill splitting modal
│   ├── SubListRow.js        # Sub-list row within a list
│   └── Toast.js             # Undo/action toast
├── screens/             # App screens
│   ├── ArchiveScreen.js     # Archived lists history
│   ├── CalendarScreen.js    # Calendar with spend dots
│   ├── HomeScreen.js        # Main dashboard + list feed
│   ├── ListDetailScreen.js  # List detail with items
│   ├── LoginScreen.js       # Auth / guest entry
│   ├── OnboardingScreen.js  # 4-page intro carousel
│   └── SettingsScreen.js    # Global settings + feature toggles
├── context/
│   └── AppContext.js        # Global state (reducer + persistence)
├── theme/
│   ├── colours.js           # Light/dark themes + accent palette
│   ├── spacing.js           # Spacing scale
│   └── typography.js        # Font presets
└── utils/
    ├── calendarUtils.js     # Date helpers
    ├── confirm.js           # Cross-platform confirm dialogs
    ├── exportCsv.js         # CSV generation
    ├── featureUtils.js      # Feature toggle logic
    ├── haptics.js           # Haptic feedback wrappers
    ├── listUtils.js         # Spending calculations
    ├── money.js             # Kobo/naira conversions + formatting
    ├── navigationRef.js     # Global navigation ref
    └── uuid.js              # UUID generator
```

## Data Storage

All data is stored locally on-device via AsyncStorage under the key `@budgetlist:data`. No data is sent to any server. Schema migrations handle upgrades automatically (v1 → v2 → v3).

## Author

**perez-ide** — [GitHub](https://github.com/perez-ide)
