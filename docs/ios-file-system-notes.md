# iOS File System & Document Picker

Notes on how iOS handles file access for apps like Obsidian and this flashcard app.

## Core Concepts

### App Sandbox

Every iOS app has a private **sandbox** - a folder only that app can access:

```
App Container/
├── Documents/          ← App's private documents (persists)
├── Library/            ← App settings, caches
└── tmp/                ← Temporary files
```

This sandbox is **invisible** to other apps and to the document picker by default.

### Document Picker

The **Document Picker** (`UIDocumentPickerViewController`) is iOS's system UI for selecting files. It appears when an app calls:

```javascript
DocumentPicker.getDocumentAsync(...)
```

It shows these locations:
- iCloud Drive
- Third-party providers (Dropbox, Google Drive, etc.)
- "On My iPhone" shared locations

It does **NOT** show an app's private sandbox by default.

### Shared Locations

**"On My iPhone"** in the Files app contains:
- `Downloads/` - shared across all apps
- App-specific folders (only if the app enables file sharing)

## Making App Documents Visible

To expose the app's `Documents/` folder in Files app under "On My iPhone" > "[App Name]":

### Expo/React Native (app.json)

```json
{
  "expo": {
    "ios": {
      "infoPlist": {
        "UIFileSharingEnabled": true,
        "LSSupportsOpeningDocumentsInPlace": true
      }
    }
  }
}
```

### Native iOS (Info.plist)

```xml
<key>UIFileSharingEnabled</key>
<true/>
<key>LSSupportsOpeningDocumentsInPlace</key>
<true/>
```

### What These Keys Do

| Key | Purpose |
|-----|---------|
| `UIFileSharingEnabled` | Makes Documents folder visible in Finder (iTunes File Sharing) and Files app |
| `LSSupportsOpeningDocumentsInPlace` | Allows editing files in place without copying |

## File Access Patterns

### Pattern 1: iCloud Sync (like Obsidian)

1. User picks a folder in iCloud via document picker
2. App reads/writes files directly in that iCloud folder
3. Files sync automatically across devices

**Pros:** Cross-device sync, user controls location
**Cons:** Requires iCloud, slower for large vaults

### Pattern 2: Local with File Sharing

1. Enable file sharing in app config
2. App's Documents appears in "On My iPhone" > "[App Name]"
3. User picks that folder via document picker
4. Files stay on device only

**Pros:** Fast, works offline, no iCloud needed
**Cons:** No sync, files only on one device

### Pattern 3: Hybrid (Recommended)

Support both patterns - let user choose:
- iCloud folder for sync
- Local "On My iPhone" folder for offline/testing

## Simulator Development

### Problem
The iOS simulator doesn't have iCloud signed in by default, so iCloud folders don't appear in the document picker.

### Solutions

1. **Sign into iCloud in Simulator**
   - Settings > Sign in > Apple ID
   - Only needed once, persists across restarts

2. **Use File Sharing (Recommended for Dev)**
   - Enable `UIFileSharingEnabled`
   - Copy test files to simulator's app Documents folder
   - Access via "On My iPhone" > "Flashcards" in picker

3. **Direct File System Access**
   ```bash
   # Get app's Documents path
   xcrun simctl get_app_container booted com.flashcard.app data

   # Open in Finder
   open "$(xcrun simctl get_app_container booted com.flashcard.app data)/Documents"
   ```

## This App's Setup

After enabling file sharing:

1. Test files go in: `[App Container]/Documents/_learning/`
2. Visible in Files app at: "On My iPhone" > "Flashcards"
3. Document picker can select from there
4. Same flow as production (picking from iCloud)

## Files App vs Mac File System Mapping

The iOS Files app displays app folders differently than they exist on disk.

### What You See in Files App

```
On My iPhone
└── Flashcards        ← app display name (not a real folder)
    └── _learning     ← actual folder in Documents/
    └── other-files
```

### What Actually Exists on Mac (Simulator)

```
~/Library/Developer/CoreSimulator/Devices/<DEVICE_UUID>/data/Containers/Data/Application/<APP_UUID>/Documents/
└── _learning         ← same folder, no "Flashcards" wrapper
└── other-files
```

### Key Points

- **"Flashcards" is not a physical folder** - it's the app's display name (from `CFBundleDisplayName` in Info.plist)
- iOS uses the app name to label each app's Documents folder so users know which app owns it
- The actual Documents folder contents map directly: `Documents/_learning` on Mac = `Flashcards/_learning` in Files app
- This is purely a UI presentation - no implicit folder mapping happens

### Finding the Real Path

```bash
# Get the app's Documents folder path on Mac
xcrun simctl get_app_container booted com.flashcard.app data
# Then append /Documents/ to that path
```

## Folder Selection on iOS

### The Problem

`expo-document-picker` only supports **file** selection, not folder selection. The workaround of "pick any file, use its parent folder" is confusing UX.

### Solution: react-native-document-picker

The `react-native-document-picker` package has `pickDirectory()` which uses iOS 14+'s native folder picker (`UTType.folder`).

```bash
npm install react-native-document-picker
cd ios && pod install
```

```typescript
import { pickDirectory } from 'react-native-document-picker';

const result = await pickDirectory();
if (result) {
  const folderPath = result.uri;
  // Use folderPath to scan for files
}
```

**Note:** This is a native module - requires rebuild (`npx expo run:ios`), not just Metro reload.

## Common Issues & Fixes

### 1. crypto.getRandomValues() not supported

**Error:** `crypto.getRandomValues() not supported`

**Cause:** The `uuid` package uses Web Crypto API which React Native doesn't have.

**Fix:** Install the polyfill and import it at app entry:

```bash
npm install react-native-get-random-values --legacy-peer-deps
```

```typescript
// app/_layout.tsx - MUST be first import
import 'react-native-get-random-values';

import { Stack } from 'expo-router';
// ... rest of imports
```

### 2. expo-file-system deprecated methods

**Error:** `Method readDirectoryAsync imported from "expo-file-system" is deprecated`

**Cause:** Expo SDK 54 deprecated the old file system API.

**Fix:** Use the legacy import:

```typescript
// Change this:
import * as FileSystem from 'expo-file-system';

// To this:
import * as FileSystem from 'expo-file-system/legacy';
```

### 3. Native module not found after npm install

**Error:** `TurboModuleRegistry.getEnforcing(...): 'RNDocumentPicker' could not be found`

**Cause:** Native modules need to be linked and rebuilt.

**Fix:**
```bash
cd ios && pod install
npx expo run:ios  # Full rebuild, not just `expo start`
```

## App Container Path Behavior

The simulator's app container path includes a UUID that can change:

```
.../Application/<APP_UUID>/Documents/
```

### When Path Stays the Same
- Code-only changes (JS/TS)
- Hot reload / fast refresh
- Incremental builds

### When Path Changes
- App reinstall (native config changes like Info.plist)
- Running `npx expo prebuild --clean`
- Simulator erase

### Reliable Way to Find Current Path

```bash
# Always gets correct path regardless of UUID
open "$(xcrun simctl get_app_container booted com.flashcard.app data)/Documents"
```

## Features Built

### Swipe to Delete (Deck Cards)

Uses `react-native-gesture-handler`'s `Swipeable` component:

```typescript
import { Swipeable } from 'react-native-gesture-handler';

<Swipeable
  renderRightActions={renderDeleteButton}
  overshootRight={false}
>
  <YourCard />
</Swipeable>
```

Key points:
- `renderRightActions` - renders what appears when swiping left
- Use `Animated.interpolate` for smooth scaling animations
- Call `swipeableRef.current?.close()` after delete action

### File Sharing Config

Added to `app.json`:
```json
{
  "expo": {
    "ios": {
      "infoPlist": {
        "UIFileSharingEnabled": true,
        "LSSupportsOpeningDocumentsInPlace": true
      }
    }
  }
}
```

And directly to `ios/Flashcards/Info.plist` (for existing native projects):
```xml
<key>UIFileSharingEnabled</key>
<true/>
<key>LSSupportsOpeningDocumentsInPlace</key>
<true/>
```

## Development Workflow

### Metro Bundler Logs

Logs appear in the terminal running Metro. To see them:

1. Run `npx expo start` (or `npx expo run:ios` which starts Metro after build)
2. Watch terminal for `LOG`, `WARN`, `ERROR` output
3. Or press `j` to open Chrome debugger (console tab)

### When to Rebuild vs Hot Reload

| Change Type | Action |
|-------------|--------|
| TypeScript/JavaScript code | Hot reload (automatic) |
| New npm package (JS only) | Metro restart (`r` in terminal) |
| New native module | Full rebuild (`npx expo run:ios`) |
| Info.plist changes | Full rebuild |
| app.json native config | Full rebuild |

## References

- [Apple: File System Basics](https://developer.apple.com/library/archive/documentation/FileManagement/Conceptual/FileSystemProgrammingGuide/FileSystemOverview/FileSystemOverview.html)
- [Expo Document Picker](https://docs.expo.dev/versions/latest/sdk/document-picker/)
- [UIFileSharingEnabled](https://developer.apple.com/documentation/bundleresources/information_property_list/uifilesharingenabled)
- [react-native-document-picker](https://github.com/rnmods/react-native-document-picker)
- [Expo File System (Legacy)](https://docs.expo.dev/versions/v54.0.0/sdk/filesystem/)
