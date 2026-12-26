# Audio fixtures

The sources here are original Sound recordings. Each was converted to mono, 24 kHz, 16-bit PCM for use as a fixed signal. Use the exact [courtyard](courtyard.wav) and [spoken line](path.wav) files to reproduce the prepared benchmark. They are each eight seconds long.

- The spoken line reads “The gate is open. Follow the gravel path. Just past the bridge, listen for the bell.” It uses a library voice with a clear, measured delivery.
- The synthetic outdoor recording contains a quiet background, rustling and steps. The mix script adds precisely timed bell and chirp signals for the event detection tests.
- The rhythm, instrument parts and pitch exercises are original procedural test signals generated from the [sample generator](../../scripts/audio-fixtures.py). No external music or samples are required.

Run `python3 scripts/audio-fixtures.py` from the project root. The script writes test copies to `.private/audio/<id>/input.wav`. Compare their digests with the prompt index before use. Each individual prompt kit includes its final WAV. Keep these preparation notes and clean stems out of the model's workspace.

| ID | File | Source and preparation |
| --- | --- | --- |
| 874 | [Noise Clinic](../../public/assets/874/input.wav) | Voice, two steady tones and seeded hiss |
| 875 | [Three Stems](../../public/assets/875/input.wav) | Three consecutive four-second mono instrument tracks |
| 876 | [Patch the Gaps](../../public/assets/876/input.wav) | Four short regions of digital silence inserted into speech |
| 877 | [Even Levels](../../public/assets/877/input.wav) | Two different mono timbres stored as left and right channels |
| 878 | [Courtyard Ear](../../public/assets/878/input.wav) | Outdoor recording and timed signals |
| 879 | [Find the Pulse](../../public/assets/879/input.wav) | Original rhythm with accented groups and subdivision |
| 880 | [Voice in the Rain](../../public/assets/880/input.wav) | Speech mixed with outdoor events |
| 881 | [Phrase Tracker](../../public/assets/881/input.wav) | Original pitch, amplitude and rest sequence |
| 882 | [Two Recorders](../../public/assets/882/input.wav) | Time-shifted stereo pair with gain and noise differences |
| 883 | [Flat Tops](../../public/assets/883/input.wav) | Local gain increases and digital saturation |
