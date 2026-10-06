import { expect, test, type Page } from '@playwright/test';

async function openPuzzle(page: Page, title = '길을 이어요') {
  await page.goto('/');
  await page.getByRole('button', { name: '퍼즐 시작하기' }).click();
  await page.getByRole('button', { name: new RegExp(title) }).click();
  await expect(page.getByRole('group', { name: '퍼즐 보드와 조각 트레이' })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

async function place(page: Page, piece: number, col: number) {
  await page.getByRole('button', { name: `조각 ${piece} 선택` }).click();
  await page.getByRole('button', { name: `3행 ${col}열에 놓기`, exact: true }).click();
}

for (const [width, height] of [[390, 844], [768, 1024], [1024, 768]]) {
  test(`help appears immediately above the board at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openPuzzle(page);
    await place(page, 1, 2);
    await page.getByRole('button', { name: '놀이 방법' }).click();
    const help = await page.locator('#puzzle-help').boundingBox();
    const board = await page.locator('.board-stage').boundingBox();
    expect(help!.y).toBeGreaterThanOrEqual(0);
    expect(help!.y + help!.height).toBeLessThanOrEqual(height);
    expect(help!.y + help!.height).toBeLessThan(board!.y);
    await page.getByRole('button', { name: '안내 닫기' }).click();
    await expect(page.getByText('1 / 3 조각')).toBeVisible();
  });

  test(`celebration stays centered on the grid and notices remain readable at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openPuzzle(page);
    for (const selector of ['.demo-banner', 'footer']) {
      expect(await page.locator(selector).evaluate((el) => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(13);
    }
    for (let piece = 1; piece <= 3; piece++) await place(page, piece, piece + 1);
    for (const [nextWidth, nextHeight] of [[width, height], [1024, 768], [390, 844]]) {
      await page.setViewportSize({ width: nextWidth, height: nextHeight });
      await expect.poll(() => page.evaluate(() => {
        const first = document.querySelector('.grid-cell')!.getBoundingClientRect();
        const cells = document.querySelectorAll('.grid-cell');
        const end = cells[cells.length - 1]!.getBoundingClientRect();
        const burst = document.querySelector('.celebration')!.getBoundingClientRect();
        return Math.max(Math.abs(burst.x + burst.width / 2 - (first.x + end.x + end.width) / 2), Math.abs(burst.y + burst.height / 2 - (first.y + end.y + end.height) / 2));
      })).toBeLessThan(2);
    }
  });
}

test('reset and list dialogs preserve progress on cancel and restore keyboard focus', async ({ page }) => {
  await openPuzzle(page);
  await place(page, 1, 2);
  const restart = page.getByRole('button', { name: '다시 하기' });
  await restart.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: '계속 풀기' })).toBeFocused();
  await dialog.getByRole('button', { name: '계속 풀기' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(restart).toBeFocused();
  await expect(page.getByText('1 / 3 조각')).toBeVisible();
  const list = page.getByRole('button', { name: '문제 목록으로' });
  await list.click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(list).toBeFocused();
  await expect(page.getByText('1 / 3 조각')).toBeVisible();
  await restart.click();
  await dialog.getByRole('button', { name: '처음부터 풀기' }).click();
  await expect(page.getByText('0 / 3 조각')).toBeVisible();
  await place(page, 1, 2);
  await list.click();
  await dialog.getByRole('button', { name: '목록으로 가기' }).click();
  await expect(page.getByRole('heading', { name: '어떤 퍼즐을 해볼까요?' })).toBeVisible();
});

test('tray-only rotation is protected but an untouched puzzle can leave immediately', async ({ page }) => {
  await openPuzzle(page, '조각을 돌려요');
  await page.getByRole('button', { name: '조각 1 선택' }).click();
  await page.getByRole('button', { name: '선택한 조각 회전' }).click();
  await page.getByRole('button', { name: '문제 목록으로' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: '계속 풀기' }).click();
  await expect(page.locator('[data-piece="turn"] .piece-road').first()).toHaveAttribute('data-ports', 'E W');
  await page.getByRole('button', { name: '다시 하기' }).click();
  await page.getByRole('button', { name: '처음부터 풀기' }).click();
  await expect(page.locator('[data-piece="turn"] .piece-road').first()).toHaveAttribute('data-ports', 'N S');
  await page.getByRole('button', { name: '문제 목록으로' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: '어떤 퍼즐을 해볼까요?' })).toBeVisible();
});

test('an empty wrapped tray shows a single status and remains a usable drop target', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openPuzzle(page, '다른 길도 찾아요');
  for (const [piece, col] of [1, 3, 4].entries()) await place(page, piece + 1, col);
  await expect(page.locator('.tray-number')).toHaveCount(0);
  await expect(page.getByText('모든 조각을 놓았어요 ✓', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: '선택한 조각 트레이로' }).click();
  await expect(page.locator('.tray-number')).toHaveCount(3);
  await expect(page.getByText('2 / 3 조각')).toBeVisible();
  await page.getByRole('button', { name: '3행 4열에 놓기', exact: true }).click();
  await page.locator('.board-stage').scrollIntoViewIfNeeded();
  const piece = await page.locator('[data-piece="double-c"] .piece-cell').first().boundingBox();
  const tray = await page.locator('.board-stage svg > rect[stroke-dasharray]').boundingBox();
  await page.mouse.move(piece!.x + piece!.width / 2, piece!.y + piece!.height / 2);
  await page.mouse.down();
  await page.mouse.move(tray!.x + tray!.width / 2, tray!.y + tray!.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect(page.getByText('2 / 3 조각')).toBeVisible();
});


test('editing a solved board cancels a pending next-puzzle response before the leave dialog', async ({ page }) => {
  await openPuzzle(page);
  for (let piece = 1; piece <= 3; piece++) await place(page, piece, piece + 1);
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  await page.route('**/pz02.json', async (route) => { await gate; await route.continue(); });
  await page.getByRole('button', { name: '다음 퍼즐' }).click();
  await expect(page.getByText('조각을 돌려요 퍼즐을 준비하고 있어요…')).toBeVisible();
  await page.getByRole('button', { name: '선택한 조각 트레이로' }).click();
  await page.getByRole('button', { name: '문제 목록으로' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  const response = page.waitForResponse('**/pz02.json');
  release();
  await (await response).finished();
  await page.getByRole('button', { name: '계속 풀기' }).click();
  await expect(page.getByText('조각을 돌려요 퍼즐을 준비하고 있어요…')).toHaveCount(0);
  await expect(page.locator('.puzzle-title strong')).toHaveText('길을 이어요');
  await expect(page.getByText('2 / 3 조각')).toBeVisible();
  await expect(page.getByText('조각을 돌려요 퍼즐을 준비하고 있어요…')).toHaveCount(0);
});
