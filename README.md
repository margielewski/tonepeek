# TonePeek

Audio preview for VS Code. Click an audio file and play it right in the editor, with a live waveform. Even recordings that last for hours start right away.

![TonePeek playing an M4A file in the dark theme](assets/preview-dark.png)

- **Plays what VS Code can't.** M4A, AAC and ALAC next to MP3, WAV, FLAC and OGG.
- **Streams instead of converting.** Playback starts at once and jumps to any position, without temporary copies of long files.
- **Live waveform.** Click or drag to seek. Colors follow your theme.
- **Details at a glance.** Artist, title, codec, sample rate, channels, bitrate and size.
- **Tiny.** Under 30 KB, no telemetry, no bundled binaries.

![TonePeek in the light theme](assets/preview-light.png)

## Formats

| Format              | Desktop, SSH, WSL | Browser (vscode.dev) |
| ------------------- | ----------------- | -------------------- |
| MP3, WAV, FLAC, OGG | Yes               | Yes                  |
| M4A, AAC            | With ffmpeg       | Yes, in Chrome       |
| M4A with ALAC       | With ffmpeg       | Depends on browser   |

VS Code ships without an AAC decoder, so on the desktop these formats need [ffmpeg](https://ffmpeg.org/download.html) on the `PATH`:

- macOS: `brew install ffmpeg`. Without it, TonePeek converts the file with the built-in `afconvert` first, which takes longer for long recordings.
- Windows: `winget install --id Gyan.FFmpeg --exact`
- Linux: install `ffmpeg` with your package manager.

Restart VS Code after installing. In a remote window (SSH, WSL), ffmpeg has to be installed on the remote machine. Track details and the waveform of very large files also need ffmpeg.

## Keyboard

| Key                | Action            |
| ------------------ | ----------------- |
| Space              | Play or pause     |
| Left / Right       | Skip 5 seconds    |
| Shift + Left/Right | Skip 30 seconds   |
| Home / End         | Go to start / end |
| 0 – 9              | Jump to 0% – 90%  |
| M                  | Mute              |

## Choosing another editor

TonePeek opens audio files by default. To use another editor for a file type, right-click a file, choose **Open With…** and then **Configure Default Editor**.

## Development

```bash
pnpm install
pnpm check
```

`pnpm test:integration` plays every format in a real VS Code window and needs ffmpeg. Press F5 in VS Code to launch the extension in a development host.

## License

MIT
