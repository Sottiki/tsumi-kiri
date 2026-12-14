/**
 * 確認ダイアログを、押したボタンの近くに置く位置を決める（tasks.md 11-2、SPEC 3.1・3.2、決定事項87。Issue #28）
 *
 * 確認ダイアログは、ふだんは画面の真ん中に出る。PJTタブは画面の左上にあるので、
 * 「▾」のメニューで「削除」を押した後、確認のボタンまでマウスを大きく動かすことになる。
 * そこで、削除の確認は押したボタンのすぐ下（PJTタブ）か、すぐ上（詳細パネル）に出す。
 *
 *   PJTタブ（下に出す）              詳細パネル（上に出す）
 *   [名前 ▾]                         ┌──────────────┐
 *    ┌──────────────┐               │ 確認ダイアログ │
 *    │ 確認ダイアログ │               └──────────────┘
 *    └──────────────┘                [削除]
 *
 * - 左端は、ボタンの左端にそろえる（メニューと同じ置き方）
 * - ボタンとの間は gap（DESIGN.md の 2xs、4px。メニューと同じ）
 * - 画面の端からはみ出すときは、端から margin（layout.panel-inset、16px）の所まで内側に寄せる。
 *   詳細パネルは画面の右端にあるので、タスクの削除では右端に寄せることになる
 *
 * 位置の測り方（DOM）は ConfirmDialog.tsx が受け持ち、ここでは数の計算だけを行う。
 * React にも DOM にも依存しないので、Vitest で確かめられる（tests/ui/dialogPlacement.test.ts）。
 */

/** ボタンのどちら側に出すか */
export type DialogSide = 'below' | 'above';

/** 計算に使う寸法。どれも px で、位置は画面（ブラウザの表示領域）の左上からの距離 */
export interface DialogPlacementInput {
  /** 近くに出す相手のボタンの位置（getBoundingClientRect の top・bottom・left） */
  anchor: { top: number; bottom: number; left: number };
  /** ボタンの下に出すか、上に出すか */
  side: DialogSide;
  /** ダイアログの幅と高さ */
  dialog: { width: number; height: number };
  /** 画面の幅と高さ */
  viewport: { width: number; height: number };
  /** ボタンとダイアログの間 */
  gap: number;
  /** はみ出すときに、画面の端から空ける幅 */
  margin: number;
}

/** ダイアログを置く位置（左上の角）。CSS の top・left にそのまま入れる */
export interface DialogPosition {
  top: number;
  left: number;
}

export function placeDialogNear(input: DialogPlacementInput): DialogPosition {
  const { anchor, side, dialog, viewport, gap, margin } = input;

  // まず、はみ出しを考えずに置く
  const left = anchor.left;
  const top =
    side === 'below'
      ? anchor.bottom + gap // ボタンの下端の、gap だけ下から始める
      : anchor.top - gap - dialog.height; // ダイアログの下端が、ボタンの上端の gap だけ上に来る

  // 次に、画面の中（端から margin 空けた範囲）に収める
  return {
    top: keepInside(top, dialog.height, viewport.height, margin),
    left: keepInside(left, dialog.width, viewport.width, margin),
  };
}

/**
 * 1つの向き（横か縦）について、start から size の長さの箱を、0〜total の範囲に、両端を margin 空けて収める。
 * - 終わりの端からはみ出すなら、終わりの端に寄せる
 * - 始まりの端からはみ出すなら、始まりの端に寄せる
 * 箱が範囲より大きくて両端に収まらないときは、始まりの端を優先する（ダイアログの問いが読めるように、上・左を見せる）
 */
function keepInside(start: number, size: number, total: number, margin: number): number {
  const maxStart = total - margin - size;
  return Math.max(margin, Math.min(start, maxStart));
}
