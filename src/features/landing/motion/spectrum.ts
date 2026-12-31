// Read the pitches in a recording while it plays.
export function spectrum(audio: HTMLAudioElement) {
  let context: AudioContext | undefined;
  let analyser: AnalyserNode | undefined;
  let bins = new Uint8Array(0);

  async function listen() {
    context ??= new AudioContext();
    await context.resume();
    if (analyser) return;
    // Route the sound only once the context runs, so it can never go silent.
    analyser = new AnalyserNode(context, {
      fftSize: 2048,
      smoothingTimeConstant: 0.6,
      minDecibels: -80,
      maxDecibels: -22,
    });
    bins = new Uint8Array(analyser.frequencyBinCount);
    context
      .createMediaElementSource(audio)
      .connect(analyser)
      .connect(context.destination);
  }
  return {
    listen,
    read() {
      if (!context || !analyser) return undefined;
      analyser.getByteFrequencyData(bins);
      return { bins, width: context.sampleRate / analyser.fftSize };
    },
  };
}
