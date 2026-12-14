/**
 * 確認ダイアログを、押したボタンの近くに置く位置（src/ui/dialogPlacement.ts）のテスト（tasks.md 11-2、決定事項87）
 *
 * 画面は 1512 × 982（画面のテストと同じ）、ダイアログは 460 × 170、ボタンとの間は 4px、端からは 16px とする。
 */

import { describe, expect, it } from 'vitest';
import { placeDialogNear, type DialogPlacementInput } from '../../src/ui/dialogPlacement';

/** 決まった寸法に、ボタンの位置と向きだけを変えて渡す */
function input(
  anchor: DialogPlacementInput['anchor'],
  side: DialogPlacementInput['side'],
  viewport = { width: 1512, height: 982 },
): DialogPlacementInput {
  return { anchor, side, dialog: { width: 460, height: 170 }, viewport, gap: 4, margin: 16 };
}

describe('placeDialogNear', () => {
  it('下に出すときは、ボタンの下端から 4px 下に、左端をそろえて置く（PJTタブの「▾」）', () => {
    expect(placeDialogNear(input({ top: 8, bottom: 36, left: 200 }, 'below'))).toEqual({
      top: 40,
      left: 200,
    });
  });

  it('上に出すときは、ダイアログの下端がボタンの上端から 4px 上に来るよう置く（詳細パネルの「削除」）', () => {
    // 下端 = 800 - 4 = 796、上端 = 796 - 170 = 626
    expect(placeDialogNear(input({ top: 800, bottom: 832, left: 900 }, 'above'))).toEqual({
      top: 626,
      left: 900,
    });
  });

  it('右にはみ出すときは、右端が画面の右端から 16px の所に来るよう左へ寄せる', () => {
    // 1512 - 16 - 460 = 1036
    expect(placeDialogNear(input({ top: 800, bottom: 832, left: 1056 }, 'above')).left).toBe(1036);
  });

  it('下にはみ出すときは、下端が画面の下端から 16px の所に来るよう上へ寄せる', () => {
    // 982 - 16 - 170 = 796
    expect(placeDialogNear(input({ top: 900, bottom: 930, left: 200 }, 'below')).top).toBe(796);
  });

  it('上にはみ出すときは、画面の上端から 16px の所に置く', () => {
    // そのままだと 50 - 4 - 170 = -124
    expect(placeDialogNear(input({ top: 50, bottom: 80, left: 200 }, 'above')).top).toBe(16);
  });

  it('画面がダイアログより狭いときは、左上の端を 16px 空けた所にそろえる（問いが読めるように）', () => {
    const narrow = { width: 400, height: 150 };
    expect(placeDialogNear(input({ top: 8, bottom: 36, left: 200 }, 'below', narrow))).toEqual({
      top: 16,
      left: 16,
    });
  });
});
