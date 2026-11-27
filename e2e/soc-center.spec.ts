import { expect, test } from '@playwright/test';
import { freshState, mockState, stubStream } from './support';

test('charge digits are aligned with the dial in 16 combinations', async ({ page, request }) => {
 test.setTimeout(60000);
 const basis = await freshState(request);
 if (!basis.latest?.battery) throw new Error('Expected local synthetic telemetry');
 const latest = basis.latest;
 let soc = 0;
 await stubStream(page);
 await mockState(page, () => ({ ...basis, latest: { ...latest, battery: { ...latest.battery, soc_percent: soc } } }));
 for (const width of [320, 390, 600, 1440]) {
  await page.setViewportSize({ width, height: 900 });
  for (soc of [0, 7, 42, 100]) {
   await page.goto(`/?soc=${soc}&width=${width}#overview`);
   const dial = page.getByRole('img', { name: `Заряд ${soc} відсотків` });
   await expect(dial).toBeVisible();
   await page.evaluate(() => document.fonts.ready);
   const clip = await dial.screenshot({ animations: 'disabled', scale: 'css' });
   const offset = await page.evaluate(async data => {
    const image = await createImageBitmap(new Blob([new Uint8Array(data)], { type: 'image/png' }));
    const canvas = new OffscreenCanvas(image.width, image.height);
    const context = canvas.getContext('2d');
    if (!context) throw new Error('No 2D context');
    context.drawImage(image, 0, 0);
    const { width, height } = canvas;
    const pixels = context.getImageData(0, 0, width, height).data;
    let minX = width; let maxX = 0; let minY = height; let maxY = 0;
    for (let y = Math.floor(height * 0.32); y < height * 0.68; y++) {
     for (let x = Math.floor(width * 0.20); x < width * 0.80; x++) {
      const at = (y * width + x) * 4;
      const [r = 0, g = 0, b = 0] = pixels.slice(at, at + 3);
      if (r < 222 || g < 219 || b < 211) continue; // The light digits, excluding the percent symbol and labels.
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minY = Math.min(minY, y); maxY = Math.max(maxY, y);
     }
    }
    if (maxX <= minX || maxY <= minY) throw new Error('The digits were not found in the screenshot');
    return { x: (minX + maxX + 1 - width) / 2, y: (minY + maxY + 1 - height) / 2 };
   }, [...clip]);
   console.log(`${width}px, ${soc}%: dx=${offset.x}px, dy=${offset.y}px`);
   expect.soft(Math.abs(offset.x), `${width}px, ${soc}% horizontal`).toBeLessThanOrEqual(2);
   expect.soft(Math.abs(offset.y), `${width}px, ${soc}% vertical`).toBeLessThanOrEqual(2);
   if (process.env.BMS_CONTROL_SCREENSHOTS) {
    await dial.screenshot({ animations: 'disabled', path: process.env.BMS_CONTROL_SCREENSHOTS + `/round2-gauge-${width}-${soc}.png` });
   }
  }
 }
});
