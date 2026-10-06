import { expect, test } from '@playwright/test';

test.use({ hasTouch: true, viewport: { width: 1024, height: 768 } });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const NativeContext = window.AudioContext;
    const probe = { contexts: [] as AudioContext[], frequencies: [] as number[], peak: 0 };
    Object.assign(window, { soundProbe: probe });
    window.AudioContext = class extends NativeContext {
      constructor() {
        super(); probe.contexts.push(this);
        const analyser = this.createAnalyser(); analyser.fftSize = 256; analyser.connect(this.destination);
        const createGain = this.createGain.bind(this);
        this.createGain = () => {
          const gain = createGain(); const connect = gain.connect.bind(gain);
          gain.connect = ((target: AudioNode) => connect(target === this.destination ? analyser : target)) as typeof gain.connect;
          return gain;
        };
        const createOscillator = this.createOscillator.bind(this);
        this.createOscillator = () => {
          const oscillator = createOscillator(); const start = oscillator.start.bind(oscillator);
          oscillator.start = (time?: number) => { probe.frequencies.push(oscillator.frequency.value); start(time); };
          return oscillator;
        };
        const data = new Float32Array(analyser.fftSize);
        window.setInterval(() => { analyser.getFloatTimeDomainData(data); probe.peak = Math.max(probe.peak, ...data.map(Math.abs)); }, 10);
      }
    };
  });
});

test('sound starts on a touch, outputs audio, and celebrates a completed puzzle', async ({ page }) => {
  await page.goto('/');
  expect(await page.evaluate(() => (window as unknown as { soundProbe: { contexts: AudioContext[] } }).soundProbe.contexts.length)).toBe(0);
  await page.getByRole('button', { name: '효과음', exact: true }).waitFor();
  await page.getByRole('button', { name: '퍼즐 시작하기' }).tap();
  await page.waitForFunction(() => (window as unknown as { soundProbe: { peak: number } }).soundProbe.peak > .001);
  await page.getByRole('button', { name: /길을 이어요/ }).tap();
  let count = 0;
  for (let index = 1; index <= 3; index++) {
    await page.getByRole('button', { name: `조각 ${index} 선택` }).tap();
    if (index === 3) count = await page.evaluate(() => (window as unknown as { soundProbe: { frequencies: number[] } }).soundProbe.frequencies.length);
    await page.getByRole('button', { name: `3행 ${index + 1}열에 놓기`, exact: true }).tap();
  }
  await expect(page.getByText('길을 완성했어요!')).toBeVisible();
  await page.waitForFunction(previous => (window as unknown as { soundProbe: { frequencies: number[] } }).soundProbe.frequencies.length === previous + 4, count);
});

test('mute persists across reload and turning it on unlocks audio again', async ({ page }) => {
  await page.goto('/');
  const toggle = page.getByRole('button', { name: '효과음', exact: true });
  await toggle.tap(); await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await page.reload(); await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: '퍼즐 시작하기' }).tap();
  await page.getByRole('button', { name: /조각을 돌려요/ }).tap();
  await page.getByRole('button', { name: '조각 1 선택' }).tap();
  expect(await page.evaluate(() => (window as unknown as { soundProbe: { contexts: AudioContext[] } }).soundProbe.contexts.length)).toBe(0);
  await toggle.tap(); await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await page.waitForFunction(() => (window as unknown as { soundProbe: { peak: number } }).soundProbe.peak > .001);
  await page.getByRole('button', { name: '선택한 조각 회전' }).tap();
  await expect(page.locator('[data-piece="turn"] .piece-road').first()).toHaveAttribute('data-ports', 'E W');
});

test('audio pauses on page hide and resumes only with the next interaction', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '퍼즐 시작하기' }).tap();
  await page.getByRole('button', { name: /조각을 돌려요/ }).tap();
  await page.getByRole('button', { name: '조각 1 선택' }).tap();
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  await page.waitForFunction(() => (window as unknown as { soundProbe: { contexts: AudioContext[] } }).soundProbe.contexts[0]?.state === 'suspended');
  await page.evaluate(() => window.dispatchEvent(new Event('pageshow')));
  expect(await page.evaluate(() => (window as unknown as { soundProbe: { contexts: AudioContext[] } }).soundProbe.contexts[0]?.state)).toBe('suspended');
  await page.getByRole('button', { name: '선택한 조각 회전' }).tap();
  await page.waitForFunction(() => (window as unknown as { soundProbe: { contexts: AudioContext[] } }).soundProbe.contexts[0]?.state === 'running');
});
