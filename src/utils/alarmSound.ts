/**
 * Synthesizes a two-tone marine engine-room alert bell using the Web Audio API.
 * Safe against browsers without AudioContext or blocked autoplay.
 */
export function playAlertBell(): void {
  if (typeof window === 'undefined') return
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioCtx) return

  try {
    const ctx = new AudioCtx()
    if (ctx.state === 'suspended') {
      void ctx.resume()
    }

    const now = ctx.currentTime
    const ringTimes = [0, 0.22, 0.44]

    ringTimes.forEach((offset) => {
      const osc1 = ctx.createOscillator()
      const osc2 = ctx.createOscillator()
      const gain = ctx.createGain()

      osc1.type = 'triangle'
      osc2.type = 'sine'
      osc1.frequency.setValueAtTime(880, now + offset)
      osc2.frequency.setValueAtTime(1320, now + offset)

      gain.gain.setValueAtTime(0.001, now + offset)
      gain.gain.exponentialRampToValueAtTime(0.18, now + offset + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.19)

      osc1.connect(gain)
      osc2.connect(gain)
      gain.connect(ctx.destination)

      osc1.start(now + offset)
      osc2.start(now + offset)
      osc1.stop(now + offset + 0.2)
      osc2.stop(now + offset + 0.2)
    })

    window.setTimeout(() => {
      void ctx.close()
    }, 1000)
  } catch {
    // Ignore audio errors when autoplay is restricted
  }
}
