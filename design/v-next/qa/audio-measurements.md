# Optional audio measurement

Checked 2026-11-30T22:34:31.915Z against http://127.0.0.1:4187. Chrome 158.0.8127.88; ffmpeg version 9.0.2 Copyright (c) 2000-2026 the FFmpeg developers.

Actual website motion runtime (mode recorded per cue); its real oscillator graph rendered through a zero-time stereo (matching the default browser destination) OfflineAudioContext facade. ffmpeg loudnorm input measurements; output normalization not used. Separate native AudioContext lifecycle instrumented in muted headless Chrome.

| Cue | Integrated LUFS | True peak dBTP | Target |
|---|---:|---:|---|
| opening | -23.77 | -12.41 | Pass |
| decisions-quiet | -25.23 | -12.54 | Pass |
| decisions-expressive | -25.78 | -12.54 | Pass |

Target: −24 ±2 LUFS and ≤−6 dBTP. Native AudioContext checks passed: no automatic or plain-replay audio, explicit activation, 20ms stop scheduling with completed context closure, and explicit audio while reduced motion leaves the drawing still.

No physical speaker/headphone audition or device-output-latency measurement. Sparse short-cue loudness is sensitive to gating. WAV files render the actual website runtime graph through browser Web Audio; no separately copied synthesizer or normalized output is substituted. Source and loaded entry bundle hashes are recorded in audio-measurements.json.
