/**
 * 画面のテストで共通に使うもの。
 *
 * ■ test と expect
 * 各テストファイルは、@playwright/test ではなく、ここから test と expect を読み込む。
 * ここの test は、すべてのテストで「ページで JavaScript のエラーが起きていないか」を自動で確かめる。
 * テストごとに書き忘れることがなく、どの操作の途中でエラーが出ても見つけられる。
 *
 * ■ 開く画面
 * ビルドした dist/index.html を file:// で開く。公開するのはこのファイルなので、テストもこれを確かめる。
 * PC に置いて開く使い方と同じ条件で、GitHub Pages（http）よりダウンロードなどの条件が厳しい。
 *
 * ■ 時計
 * 時計を画面案と同じ「2026-11-19(木) 東京」から始めて開く。
 * サンプルPJTの開始日は「開いた日を含む週の月曜」なので 2026-11-16 になり、
 * 画面案・docs/test-cases.md 1章と同じ日程・カードの値になる。
 */

import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { expect, test as base, type Page } from '@playwright/test';

export { expect };

/** ビルドした画面のファイル。npm run build で作られる */
const DIST_HTML = fileURLToPath(new URL('../dist/index.html', import.meta.url));

/** 画面案の「今」。2026-11-19(木) 10:00 東京 */
const MOCKUP_NOW = new Date('2026-11-19T10:00:00+09:00');

/**
 * すべてのテストで使う test。
 *
 * Playwright の「フィクスチャ」という仕組みで、テストの前後に決まった処理をはさむ。
 * auto: true にすると、テストの中で使わなくても毎回動く。
 * use() の前がテストの前、use() の後がテストの後に動く。
 */
export const test = base.extend<{ failOnPageError: void; cspViolations: string[] }>({
  failOnPageError: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await use();
      expect(errors, 'ページで JavaScript のエラーが起きた').toEqual([]);
    },
    { auto: true },
  ],
  /**
   * CSP（Content-Security-Policy。build/csp.ts）に止められたものの一覧。
   *
   * ビルドした HTML には、外とつないでよい先を絞る CSP が書いてある。
   * 画面・Excel出力・バックアップなど、ふつうの操作で何かが止められたら、CSP の書き漏れなので失敗にする。
   * ブラウザは、止めたときに「Refused to ... Content Security Policy ...」というエラーをコンソールに出すので、それを集める。
   * ページを読み込み直しても、コンソールの知らせは続けて受け取れる。
   *
   * わざと止めさせるテスト（e2e/csp.spec.ts）は、この一覧を受け取って中身を確かめ、確かめた後に空にする。
   */
  cspViolations: [
    async ({ page }, use) => {
      const violations: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error' && message.text().includes('Content Security Policy')) {
          violations.push(message.text());
        }
      });
      await use(violations);
      expect(violations, 'CSP に止められたものがある').toEqual([]);
    },
    { auto: true },
  ],
});

/**
 * 時計を画面案の日に合わせてから、ビルドした dist/index.html を開く。
 * 毎回まっさらなブラウザなので、保存データはなくサンプルPJTで始まる。
 *
 * clock.install は、ページの時計（Date・setTimeout など）を Playwright が動かせる時計に差し替える。
 * 時間はふつうに流れるが、clock.fastForward で先へ進められる。
 * ハイライトが消えるまでの 1.5 秒などを、実際に待たずに確かめるために使う。
 */
export async function openOnMockupDay(page: Page) {
  // ビルドしていないと、ファイルがなくて開けない。何をすればよいかが分かるように、先に確かめる
  expect(
    existsSync(DIST_HTML),
    '先に npm run build を行う（npm run test:e2e なら自動で行う）',
  ).toBe(true);
  await page.clock.install({ time: MOCKUP_NOW });
  await page.goto(pathToFileURL(DIST_HTML).href);
  // 書体（Google Fonts）が後から読み込まれると、文字の高さが変わって部品の位置がずれる。
  // 位置を比べるテストがあるので、書体の読み込みが終わるまで待つ
  await page.evaluate(() => document.fonts.ready);
}

/**
 * 画面が正しく開けたこと（tasks.md 段階0 の完了条件）
 * - タイトルと、React が描いた画面がある
 * - tokens.css が読み込まれ、背景が DESIGN.md の background になっている
 * - 画面の大きさが 1512 × 982（等倍）になっている
 */
export async function expectAppOpens(page: Page) {
  await expect(page).toHaveTitle('Tsumikiri（工数ガント）');
  await expect(page.locator('#root > main')).toBeAttached();
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(246, 247, 249)');
  expect(page.viewportSize()).toEqual({ width: 1512, height: 982 });
  expect(await page.evaluate(() => window.devicePixelRatio)).toBe(1);
}

/** 行（data-testid="row-<ID>"） */
export const row = (page: Page, label: string) => page.getByTestId(`row-${label}`);
