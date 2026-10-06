import { expect, test, type Page } from '@playwright/test';

async function openPuzzle(page: Page, title: string) {
  await page.goto('/');
  await page.getByRole('button', { name: '퍼즐 시작하기' }).click();
  await page.getByRole('button', { name: new RegExp(title) }).click();
  await expect(page.getByRole('group', { name: '퍼즐 보드와 조각 트레이' })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

test('fixed pieces show paths and solve through selection and board taps', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await openPuzzle(page, '길을 이어요');
  await expect(page.locator('.piece-road')).toHaveCount(3);
  await page.getByRole('button', { name: '조각 1 선택' }).click();
  await expect(page.getByRole('button', { name: '선택한 조각 회전' })).toHaveCount(0);
  await expect(page.getByText('이 조각은 그대로 놓아요.')).toBeVisible();
  for (let index = 1; index <= 3; index++) {
    await page.getByRole('button', { name: `조각 ${index} 선택` }).click();
    await page.getByRole('button', { name: `3행 ${index + 1}열에 놓기`, exact: true }).click();
  }
  await expect(page.getByText('3 / 3 조각')).toBeVisible();
  await expect(page.getByText('길을 완성했어요!')).toBeVisible();
  await expect(page.getByTestId('celebration')).toBeVisible();
  const next = await page.getByRole('button', { name: '다음 퍼즐' }).boundingBox();
  expect(next!.y + next!.height).toBeLessThanOrEqual(768);
  await page.getByRole('button', { name: '다음 퍼즐' }).click();
  await expect(page.getByText('조각을 돌려요', { exact: true })).toBeVisible();
});

test('rotated paths are visible and a selected piece can return to its tray', async ({ page }) => {
  await openPuzzle(page, '조각을 돌려요');
  await page.getByRole('button', { name: '조각 1 선택' }).click();
  await expect(page.locator('[data-piece="turn"] .piece-road').first()).toHaveAttribute('data-ports', 'N S');
  await page.getByRole('button', { name: '선택한 조각 회전' }).click();
  await expect(page.locator('[data-piece="turn"] .piece-road').first()).toHaveAttribute('data-ports', 'E W');
  await page.getByRole('button', { name: '3행 1열에 놓기', exact: true }).click();
  await page.getByRole('button', { name: '선택한 조각 트레이로' }).click();
  await expect(page.getByText('0 / 3 조각')).toBeVisible();
  await page.getByRole('button', { name: '3행 1열에 놓기', exact: true }).click();
  await page.getByRole('button', { name: '조각 2 선택' }).click();
  await page.getByRole('button', { name: '3행 3열에 놓기', exact: true }).click();
  await page.getByRole('button', { name: '조각 3 선택' }).click();
  await page.getByRole('button', { name: '3행 4열에 놓기', exact: true }).click();
  await expect(page.getByText('길을 완성했어요!')).toBeVisible();
});

test('restart also clears rotation in the tray before any piece is placed', async ({ page }) => {
  await openPuzzle(page, '조각을 돌려요');
  await page.getByRole('button', { name: '조각 1 선택' }).click();
  await page.getByRole('button', { name: '선택한 조각 회전' }).click();
  await page.getByRole('button', { name: '다시 하기' }).click();
  await page.getByRole('button', { name: '처음부터 풀기' }).click();
  await expect(page.locator('[data-piece="turn"] .piece-road').first()).toHaveAttribute('data-ports', 'N S');
});

test('a rotation that crosses the board edge preserves shape and placement', async ({ page }) => {
  await openPuzzle(page, '조각을 돌려요');
  await page.getByRole('button', { name: '조각 1 선택' }).click();
  await page.getByRole('button', { name: '선택한 조각 회전' }).click();
  await page.getByRole('button', { name: '5행 1열에 놓기', exact: true }).click();
  await page.getByRole('button', { name: '선택한 조각 회전' }).click();
  await expect(page.getByText('돌릴 공간이 부족해요. 빈 곳으로 옮기거나 트레이에서 돌려 보세요.')).toBeVisible();
  await expect(page.locator('[data-piece="turn"] .piece-road').first()).toHaveAttribute('data-ports', 'E W');
  await expect(page.getByText('1 / 3 조각')).toBeVisible();
});

test('tablet and phone layouts keep the full tray visible and preserve placement on resize', async ({ page }) => {
  await openPuzzle(page, '조각을 돌려요');
  await page.getByRole('button', { name: '조각 2 선택' }).click();
  await page.getByRole('button', { name: '3행 3열에 놓기', exact: true }).click();
  for (const [width, height] of [[390, 844], [768, 1024], [1024, 768]]) {
    await page.setViewportSize({ width, height });
    await expect(page.getByText('1 / 3 조각')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const fits = await page.locator('.board-stage').evaluate((stage) => {
      const bounds = stage.getBoundingClientRect();
      return [...stage.querySelectorAll('.piece-cell')].every((cell) => {
        const b = cell.getBoundingClientRect();
        return b.left >= bounds.left && b.right <= bounds.right && b.top >= bounds.top && b.bottom <= bounds.bottom;
      });
    });
    expect(fits).toBe(true);
    if (width === 1024) {
      const button = await page.getByRole('button', { name: '완성 확인' }).boundingBox();
      expect(button!.y + button!.height).toBeLessThanOrEqual(height);
    }
  }
});

test('keyboard placement reports collisions without replacing the existing piece', async ({ page }) => {
  await openPuzzle(page, '길을 이어요');
  await page.getByRole('button', { name: '조각 1 선택' }).click();
  const cell = page.getByRole('button', { name: '3행 2열에 놓기', exact: true });
  await cell.focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: '조각 2 선택' }).click();
  await cell.focus();
  await page.keyboard.press('Space');
  await expect(page.getByText('다른 조각이 있는 자리예요. 빈칸을 골라 주세요.')).toBeVisible();
  await expect(page.getByText('1 / 3 조각')).toBeVisible();
});

test('drag placement and an interrupted resize keep previously placed pieces', async ({ page }) => {
  await openPuzzle(page, '길을 이어요');
  const first = await page.locator('.piece-cell').first().boundingBox();
  const destination = await page.getByRole('button', { name: '3행 2열에 놓기', exact: true }).boundingBox();
  await page.mouse.move(first!.x + first!.width / 2, first!.y + first!.height / 2);
  await page.mouse.down();
  await page.mouse.move(destination!.x + destination!.width / 2, destination!.y + destination!.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect(page.getByText('1 / 3 조각')).toBeVisible();
  const second = await page.locator('.piece-cell').nth(1).boundingBox();
  await page.mouse.move(second!.x + second!.width / 2, second!.y + second!.height / 2);
  await page.mouse.down();
  await page.mouse.move(second!.x - 40, second!.y - 40, { steps: 4 });
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.mouse.up();
  await expect(page.getByText('1 / 3 조각')).toBeVisible();
  await expect(page.getByRole('button', { name: '조각 2 선택' })).toBeEnabled();
});

test('cancel and lost capture restore a drag while secondary pointers are ignored', async ({ page }) => {
  await openPuzzle(page, '길을 이어요');
  const stage = page.locator('.board-stage');
  await stage.evaluate((element) => element.addEventListener('pointerdown', (event) => {
    (element as HTMLElement).dataset.pointer = String((event as PointerEvent).pointerId);
  }));
  for (const eventType of ['pointercancel', 'lostpointercapture']) {
    const first = await page.locator('.piece-cell').first().boundingBox();
    const destination = await page.getByRole('button', { name: '3행 2열에 놓기', exact: true }).boundingBox();
    await page.mouse.move(first!.x + first!.width / 2, first!.y + first!.height / 2);
    await page.mouse.down();
    const pointerId = Number(await stage.getAttribute('data-pointer'));
    await page.mouse.move(destination!.x + destination!.width / 2, destination!.y + destination!.height / 2, { steps: 8 });
    await stage.dispatchEvent('pointerdown', { pointerId: 999, isPrimary: false, clientX: destination!.x + 30, clientY: destination!.y + 30 });
    await stage.dispatchEvent('pointerup', { pointerId: 999, isPrimary: false });
    await expect(page.getByText('0 / 3 조각')).toBeVisible();
    await stage.dispatchEvent(eventType, { pointerId, isPrimary: true });
    await page.mouse.up();
    await expect(page.getByText('0 / 3 조각')).toBeVisible();
    await expect(page.getByRole('button', { name: '조각 1 선택' })).toBeEnabled();
  }
});

test('the three puzzles reach completion and show solved progress in the list', async ({ page }) => {
  await openPuzzle(page, '길을 이어요');
  for (const [index, columns] of [[2, 3, 4], [1, 3, 4], [1, 3, 4]].entries()) {
    for (const [piece, col] of columns.entries()) {
      await page.getByRole('button', { name: `조각 ${piece + 1} 선택` }).click();
      if (index === 1 && piece === 0) await page.getByRole('button', { name: '선택한 조각 회전' }).click();
      await page.getByRole('button', { name: `3행 ${col}열에 놓기`, exact: true }).click();
    }
      await expect(page.getByText('길을 완성했어요!')).toBeVisible();
    await page.getByRole('button', { name: index === 2 ? '모두 풀었어요' : '다음 퍼즐' }).click();
  }
  await expect(page.getByRole('heading', { name: '세 가지 퍼즐을 모두 풀었어요!' })).toBeVisible();
  await page.getByRole('button', { name: '퍼즐 목록으로' }).click();
  await expect(page.getByText('3 / 3 완료')).toBeVisible();
});

test('solving only the last puzzle returns to the list with one completed puzzle', async ({ page }) => {
  await openPuzzle(page, '다른 길도 찾아요');
  for (const [index, col] of [1, 3, 4].entries()) {
    await page.getByRole('button', { name: `조각 ${index + 1} 선택` }).click();
    await page.getByRole('button', { name: `3행 ${col}열에 놓기`, exact: true }).click();
  }
  await page.getByRole('button', { name: '다른 퍼즐 고르기' }).click();
  await expect(page.getByText('1 / 3 완료')).toBeVisible();
  await expect(page.getByRole('heading', { name: '세 가지 퍼즐을 모두 풀었어요!' })).toHaveCount(0);
});

test('returning to the list during next-puzzle loading ignores the late response', async ({ page }) => {
  await openPuzzle(page, '길을 이어요');
  for (let index = 1; index <= 3; index++) {
    await page.getByRole('button', { name: `조각 ${index} 선택` }).click();
    await page.getByRole('button', { name: `3행 ${index + 1}열에 놓기`, exact: true }).click();
  }
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  await page.route('**/pz02.json', async (route) => { await gate; await route.continue(); });
  await page.getByRole('button', { name: '다음 퍼즐' }).click();
  await expect(page.getByText('조각을 돌려요 퍼즐을 준비하고 있어요…')).toBeVisible();
  await page.getByRole('button', { name: '문제 목록으로' }).click();
  const response = page.waitForResponse('**/pz02.json');
  release();
  await response;
  await expect(page.getByRole('heading', { name: '어떤 퍼즐을 해볼까요?' })).toBeVisible();
  await expect(page.getByRole('group', { name: '퍼즐 보드와 조각 트레이' })).toHaveCount(0);
});

test('returning home during puzzle loading ignores the late response', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '퍼즐 시작하기' }).click();
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  await page.route('**/pz01.json', async (route) => { await gate; await route.continue(); });
  await page.getByRole('button', { name: /길을 이어요/ }).click();
  await expect(page.getByText('길을 이어요 퍼즐을 준비하고 있어요…')).toBeVisible();
  await page.getByRole('button', { name: '처음 화면으로' }).click();
  const response = page.waitForResponse('**/pz01.json');
  release();
  await response;
  await expect(page.getByRole('button', { name: '퍼즐 시작하기' })).toBeVisible();
  await expect(page.getByRole('group', { name: '퍼즐 보드와 조각 트레이' })).toHaveCount(0);
});

test('large touch targets support finger selection, rotation and placement in all layouts', async ({ browser }) => {
  for (const [width, height] of [[390, 844], [768, 1024], [1024, 768]]) {
    const context = await browser.newContext({ hasTouch: true, viewport: { width, height } });
    const page = await context.newPage();
    await openPuzzle(page, '조각을 돌려요');
    const cell = await page.getByRole('button', { name: '3행 1열에 놓기', exact: true }).boundingBox();
    expect(cell!.width).toBeGreaterThanOrEqual(width < 700 ? 60 : 72);
    const choose = page.getByRole('button', { name: '조각 1 선택' });
    const choice = await choose.boundingBox();
    expect(choice!.height).toBeGreaterThanOrEqual(60);
    await choose.tap();
    const rotate = page.getByRole('button', { name: '선택한 조각 회전' });
    expect((await rotate.boundingBox())!.height).toBeGreaterThanOrEqual(60);
    await rotate.tap();
    await page.getByRole('button', { name: '3행 1열에 놓기', exact: true }).tap();
    await expect(page.getByText('1 / 3 조각')).toBeVisible();
    await page.getByRole('button', { name: '선택한 조각 트레이로' }).tap();
    await expect(page.getByText('0 / 3 조각')).toBeVisible();
    expect((await page.getByRole('button', { name: '완성 확인' }).boundingBox())!.height).toBeGreaterThanOrEqual(60);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await context.close();
  }
});

test('five-piece content keeps wrapped touch controls inside the landscape board', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.route('**/pz01.json', async (route) => {
    const response = await route.fetch();
    const problem = await response.json();
    problem.pieces = Array.from({ length: 5 }, (_, index) => ({ ...problem.pieces[index % 3], instanceId: `piece-${index}`, shapeId: `piece-${index}` }));
    problem.start.col = 0;
    problem.end.col = 4;
    problem.referenceSolutions = [problem.pieces.map((piece: { instanceId: string }, col: number) => ({ instanceId: piece.instanceId, row: 2, col, rotation: 0 }))];
    await route.fulfill({ json: problem });
  });
  await openPuzzle(page, '길을 이어요');
  await page.getByRole('button', { name: '조각 1 선택' }).click();
  const controls = await page.locator('.board-controls').boundingBox();
  const surface = await page.locator('.board-surface').boundingBox();
  expect(controls!.y + controls!.height).toBeLessThanOrEqual(surface!.y + surface!.height);
  await page.getByRole('button', { name: '3행 1열에 놓기', exact: true }).click();
  await page.getByRole('button', { name: '선택한 조각 트레이로' }).click();
  await expect(page.getByText('0 / 5 조각')).toBeVisible();
});


test('unfinished paths allow manual hints and reduced motion suppresses fireworks', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openPuzzle(page, '길을 이어요');
  await page.getByRole('button', { name: '완성 확인' }).click();
  await expect(page.getByText('조각 3개를 더 놓아 보세요. 모든 빈칸을 채울 필요는 없어요.')).toBeVisible();
  for (let index = 1; index <= 3; index++) {
    await page.getByRole('button', { name: `조각 ${index} 선택` }).click();
    await page.getByRole('button', { name: `2행 ${index + 1}열에 놓기`, exact: true }).click();
  }
  await expect(page.getByTestId('celebration')).toHaveCount(0);
  await page.getByRole('button', { name: '완성 확인' }).click();
  await expect(page.getByText('흰 선이 끊긴 곳을 찾아 조각을 옮겨 보세요.')).toBeVisible();
  for (let index = 1; index <= 3; index++) {
    await page.getByRole('button', { name: `조각 ${index} 선택` }).click();
    await page.getByRole('button', { name: `3행 ${index + 1}열에 놓기`, exact: true }).click();
  }
  await expect(page.getByText('길을 완성했어요!')).toBeVisible();
  await expect(page.getByTestId('celebration')).toBeHidden();
  await page.getByRole('button', { name: '선택한 조각 트레이로' }).click();
  await expect(page.getByRole('button', { name: '완성 확인' })).toBeVisible();
});
