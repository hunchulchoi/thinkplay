import { describe, expect, it, vi } from 'vitest';
import { createSoundEffects } from './soundEffects';

function harness(initial = 'suspended') {
  const oscillators: Array<{ start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn>; disconnect: ReturnType<typeof vi.fn>; onended: (() => void) | null }> = [];
  const param = () => ({ setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() });
  const context = {
    state: initial, currentTime: 0, destination: {},
    resume: vi.fn(async () => { context.state = 'running'; }),
    suspend: vi.fn(async () => { context.state = 'suspended'; }),
    close: vi.fn(async () => { context.state = 'closed'; }),
    createOscillator: vi.fn(() => {
      const node = { frequency: param(), type: 'sine', connect: vi.fn(), disconnect: vi.fn(), start: vi.fn(), stop: vi.fn(), onended: null as (() => void) | null };
      oscillators.push(node); return node;
    }),
    createGain: vi.fn(() => ({ gain: param(), connect: vi.fn(), disconnect: vi.fn() })),
  };
  const factory = vi.fn(() => context as unknown as AudioContext);
  const sound = createSoundEffects({ createContext: factory, storage: null });
  return { sound, context, factory, oscillators };
}

describe('short interaction sounds', () => {
  it('creates and resumes audio only from the first requested interaction', async () => {
    const { sound, factory, context, oscillators } = harness();
    expect(factory).not.toHaveBeenCalled();
    const pending = sound.play('select');
    expect(context.resume).toHaveBeenCalledOnce(); // Synchronous call in the gesture handler.
    await pending;
    expect(oscillators[0]!.start).toHaveBeenCalled();
    await sound.play('place');
    expect(factory).toHaveBeenCalledOnce();
  });
  it('resumes an interrupted Safari context on the next interaction', async () => {
    const { sound, context, oscillators } = harness('interrupted');
    await sound.play('rotate');
    expect(context.resume).toHaveBeenCalledOnce();
    expect(oscillators).toHaveLength(2);
  });
  it('mute stops active sounds and never creates audio while muted', async () => {
    const { sound, oscillators, context } = harness('running');
    await sound.play('success');
    const count = oscillators.length;
    sound.setEnabled(false);
    expect(oscillators.every(node => node.stop.mock.calls.length >= 2)).toBe(true);
    await sound.play('select');
    expect(oscillators).toHaveLength(count);
    expect(context.suspend).toHaveBeenCalled();
    const silent = harness(); silent.sound.setEnabled(false); await silent.sound.play('select');
    expect(silent.factory).not.toHaveBeenCalled();
  });
  it('discards a late resume after mute, then plays only the new interaction', async () => {
    const { sound, context, oscillators } = harness();
    let resolve!: () => void;
    context.resume.mockImplementationOnce(() => new Promise<void>(done => { resolve = () => { context.state = 'running'; done(); }; }));
    const pending = sound.play('success');
    sound.setEnabled(false); sound.setEnabled(true); resolve(); await pending;
    expect(oscillators).toHaveLength(0);
    await sound.play('select'); expect(oscillators).toHaveLength(1);
  });
  it('pauses in the background and waits for another gesture after returning', async () => {
    const { sound, context, oscillators } = harness('running');
    await sound.play('select'); sound.pause();
    await sound.play('success'); expect(oscillators).toHaveLength(1);
    sound.activate(); expect(context.resume).not.toHaveBeenCalled();
    await sound.play('place'); expect(context.resume).toHaveBeenCalledOnce();
  });
  it('survives unavailable audio and denied resume without throwing', async () => {
    const { sound, context, oscillators } = harness();
    context.resume.mockRejectedValueOnce(new Error('NotAllowedError'));
    await expect(sound.play('select')).resolves.toBeUndefined();
    expect(oscillators).toHaveLength(0);
    await sound.play('select'); expect(oscillators).toHaveLength(1);
    const missing = createSoundEffects({ createContext: () => { throw new Error('unsupported'); }, storage: null });
    await expect(missing.play('place')).resolves.toBeUndefined();
  });
  it('a rejected old resume never stops a newer celebration sound', async () => {
    const { sound, context, oscillators } = harness();
    let reject!: (error: Error) => void;
    context.resume.mockImplementationOnce(() => new Promise<void>((_resolve, fail) => { reject = fail; }));
    const old = sound.play('select');
    context.state = 'running';
    await sound.play('success');
    reject(new Error('Old resume denied')); await old;
    expect(oscillators).toHaveLength(4);
    expect(oscillators.every(node => node.stop.mock.calls.length === 1)).toBe(true);
  });
  it('persists mute and works when storage is blocked', () => {
    const storage = { getItem: vi.fn(() => 'off'), setItem: vi.fn() };
    const sound = createSoundEffects({ storage });
    expect(sound.isEnabled()).toBe(false); sound.setEnabled(true);
    expect(storage.setItem).toHaveBeenCalledWith('thinkplay-sound', 'on');
    expect(() => createSoundEffects({ storage: { getItem: () => { throw new Error(); }, setItem: () => { throw new Error(); } } }).setEnabled(false)).not.toThrow();
  });
  it('disconnects finished voices and releases the context on dispose', async () => {
    const { sound, context, oscillators } = harness('running');
    await sound.play('select'); oscillators[0]!.onended!();
    expect(oscillators[0]!.disconnect).toHaveBeenCalled();
    sound.dispose(); expect(context.close).toHaveBeenCalledOnce();
  });
});
