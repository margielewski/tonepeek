# TonePeek

Audio preview for VS Code: open an audio file and play it right in the editor, with a live waveform. Long files start instantly.

Early development. Planned: spectrogram, A-B loop and raw PCM support, in a package under 100 KB.

## Formats

WAV, MP3, OGG and FLAC play out of the box. M4A and AAC need [ffmpeg](https://ffmpeg.org/download.html) on the `PATH`, because VS Code ships without an AAC decoder:

- macOS: `brew install ffmpeg`. Without it, TonePeek converts the file with the built-in `afconvert` first, which takes longer for long recordings.
- Windows: `winget install --id Gyan.FFmpeg --exact`
- Linux: install `ffmpeg` with your package manager.

Restart VS Code after installing. In a remote window (SSH, WSL), ffmpeg has to be installed on the remote machine.

## Development

```bash
pnpm install
pnpm check
```

Press F5 in VS Code to launch the extension in a development host.

## License

MIT
