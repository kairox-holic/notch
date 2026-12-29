# Notch

A Mac-style notch for Windows, built with Electron. It sits at the top of your screen, opens when you move the mouse over it, and shows media controls, a file shelf, clipboard history, tools, a focus timer, and a camera mirror.

## Download

Get the Windows installer from [Releases](https://github.com/kairox-holic/notch/releases/latest):

- `Notch-Setup-1.0.0.exe` installs the app to `%LOCALAPPDATA%\Programs\Notch`.
- It creates desktop and Start menu shortcuts.
- The helper process needs the [.NET 9 Desktop Runtime](https://dotnet.microsoft.com/download/dotnet/9.0) on the PC.

The app starts with Windows only if you turn on **Start with Windows** in Settings > General.

## Features

- **Media**: playback controls, cover art, synced lyrics, and an audio visualizer. It reads Windows media sessions (SMTC).
- **Shelf**: drop files, images, or text on the notch to keep them for later. You can open, reveal, copy, drag out, or compress items.
- **Clipboard**: keeps recent text and images.
- **Tools**: scratchpad, clipboard list, agenda, weather, and live CPU, RAM, and battery stats.
- **Focus timer**: 25, 50, and 5 minute presets with a chime.
- **Camera mirror**: quick look check; video stays on the PC.
- **Screen recording**: saves WebM recordings to Videos > Notch Recordings.
- **Ask AI**: OpenAI, OpenRouter, Groq, Gemini, Ollama, or a custom endpoint.
- **Hand control**: move the cursor and pinch to click with hand gestures from the webcam.
- **Game Mode**: hides the notch when a fullscreen app or game is active.
- **Look**: dark, light, or system theme; accent colors; surface and radius tweaks.

## Run from source

```
npm install
npm run helper
npm start
```

You can also double-click `Start Notch.bat`.

## Build the Windows app

```
npm run build:win
```

This makes:

- `dist/Notch-win32-x64/Notch.exe`: portable app folder.
- `dist/Notch-Setup-1.0.0.exe`: installer.

The build script uses the local Electron copy and NSIS. Set `MAKENSIS` to your `makensis.exe` path if it is not in the default location.

## Shortcut and tray

- Move the mouse over the notch to open it.
- Press `Ctrl+Alt+N` or click the tray icon to open the notch and keep it open.
- Use the tray menu to quit.

## Design

See [design-system.md](design-system.md) for the colors, type, layout, and motion tokens.
