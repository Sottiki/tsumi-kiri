/**
 * 確認ダイアログ（tasks.md 6-10、SPEC 3.2、決定事項70）
 *
 * 取り返しのつきにくい操作の前に、本当に行うかを聞く。
 * 段階6ではタスクの削除に使い、段階8のPJTの削除・バックアップの上書きでも使い回す。
 * 実行するボタンは、削除なら赤（button-danger）、バックアップの上書きなら主ボタン（button-primary）にする
 * （DESIGN.md：赤は削除にだけ使う。決定事項83）。
 *
 * ■ 作り
 * HTML の <dialog> 要素を showModal() で開く。こうすると、ブラウザが次のことをしてくれる：
 * - ダイアログの外の部品を押せなくする（キーボードのフォーカスもダイアログの中だけを回る）
 * - Esc キーで cancel イベントを出す（ここではキャンセルとして扱う）
 * - 閉じたら、開く前にフォーカスがあった部品へ戻す
 *
 * ブラウザの window.confirm を使わないのは、見た目をアプリにそろえるため（決定事項70）。
 *
 * ■ 置く場所（段階11B、決定事項87。Issue #28）
 * ふだんは画面の真ん中に出す（ブラウザの既定）。anchor を渡すと、そのボタンのすぐ下か上に出す。
 * 削除の確認は、押したボタンから遠くならないよう、近くに出す：
 * - PJTの削除：タブの「▾」ボタンのすぐ下（メニューと同じ所）
 * - タスクの削除：詳細パネルの「削除」ボタンのすぐ上
 * バックアップの上書きは、ファイルを選んだ後に出るので、真ん中のまま。
 * 位置の計算は dialogPlacement.ts（純粋な関数）、寸法を測るのはここ（DOM）で行う。
 *
 * ■ 使い方
 * 開きたいときだけ描き、閉じたいときは描かない（呼ぶ側の state で出し入れする）。
 *   {deleting && <ConfirmDialog title=… onConfirm=… onCancel={() => setDeleting(false)} />}
 *
 * 見た目は画面案にないので、DESIGN.md のトークンと部品だけで作る（Components Not In The Mockup）。
 */

import { useId, useLayoutEffect, useRef } from 'react';
import controls from './controls.module.css';
import { cx } from './cx';
import { placeDialogNear, type DialogSide } from './dialogPlacement';
import styles from './ConfirmDialog.module.css';

/** 確認を、押したボタンの近くに出すときの目印（決定事項87） */
export interface DialogAnchor {
  /** 近くに出す相手のボタン */
  element: HTMLElement;
  /** ボタンの下（below）に出すか、上（above）に出すか */
  side: DialogSide;
}

interface ConfirmDialogProps {
  /** 1行目の問い（例：「「本番リリース」を削除しますか？」） */
  title: string;
  /** 問いの下に出す説明。1つが1段落 */
  messages: readonly string[];
  /** 実行するボタンの文字（例：「削除」） */
  confirmLabel: string;
  /** 実行するボタンの見た目。danger は赤（削除）、primary は青の主ボタン（上書き）。省略すると danger */
  confirmVariant?: 'danger' | 'primary';
  onConfirm: () => void;
  /** キャンセル・Esc キーのとき */
  onCancel: () => void;
  /** 押したボタンの近くに出すときの目印。省略すると画面の真ん中に出す */
  anchor?: DialogAnchor | undefined;
}

export function ConfirmDialog({
  title,
  messages,
  confirmLabel,
  confirmVariant = 'danger',
  onConfirm,
  onCancel,
  anchor,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  // 問いの文を、ダイアログの名前として読み上げに伝えるための id（aria-labelledby）
  const titleId = useId();

  // 描いたら開く。消えるときは閉じる（閉じると、前にフォーカスがあった部品へ戻る）。
  // useLayoutEffect は、画面に描く前に動く。開いてから、下の「近くに置き直す」までを描く前に済ませ、
  // 真ん中に一瞬出てから動く、という見え方をさせないため（下の置き直しより先に書く。同じ部品の中では書いた順に動く）
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (dialog === null) return;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close();
  }, []);

  // 近くに出すとき：開いた後に、ボタンと自分の大きさを測って置き直す。
  // 開いている間に画面の大きさが変わったら、置き直す（画面の外にはみ出さないように）
  const anchorElement = anchor?.element;
  const anchorSide = anchor?.side;
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (dialog === null || anchorElement === undefined || anchorSide === undefined) return;

    const place = () => {
      // ボタンが画面から消えていたら、置き直さない（測っても位置が 0 になるため）
      if (!anchorElement.isConnected) return;
      const rect = anchorElement.getBoundingClientRect();
      // 大きさは小数まで測る（offsetWidth・offsetHeight は整数に丸めるので、上に出すと下端が 1px 未満ずれる）
      const size = dialog.getBoundingClientRect();
      // 間と端の余白は、DESIGN.md のトークン（CSS の変数）を読む。値を2か所に書かないように（PopoverMenu と同じ）
      const css = getComputedStyle(dialog);
      const position = placeDialogNear({
        anchor: { top: rect.top, bottom: rect.bottom, left: rect.left },
        side: anchorSide,
        dialog: { width: size.width, height: size.height },
        viewport: {
          width: document.documentElement.clientWidth,
          height: document.documentElement.clientHeight,
        },
        gap: parseFloat(css.getPropertyValue('--spacing-2xs')) || 0,
        margin: parseFloat(css.getPropertyValue('--spacing-layout-panel-inset')) || 0,
      });
      dialog.style.top = `${position.top}px`;
      dialog.style.left = `${position.left}px`;
    };

    place();
    // ダイアログ自身と相手のボタンの大きさが変わったときも置き直す。
    // 書体（Google Fonts の Noto Sans JP）は文字の範囲ごとに分かれていて、初めて出す文字の書体は、
    // 画面に出た後に届くことがある。届くと高さが少し変わり、ダイアログの下端や、ボタンの位置がずれるため
    // （詳細パネルの「削除」ボタンは、高さが変わるとフッターの高さも変わり、ボタンの上端が動く）
    const observer = new ResizeObserver(place);
    observer.observe(dialog);
    observer.observe(anchorElement);
    window.addEventListener('resize', place);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', place);
    };
  }, [anchorElement, anchorSide]);

  return (
    <dialog
      ref={dialogRef}
      // 近くに出すときは、ブラウザの「真ん中に置く」を消す（.anchored）。位置は上の place が決める
      className={cx(styles.dialog, anchor !== undefined && styles.anchored)}
      aria-labelledby={titleId}
      onCancel={(event) => {
        // Esc キーで来る。ブラウザに閉じさせず、呼ぶ側に「描かない」と決めてもらう
        event.preventDefault();
        onCancel();
      }}
      onKeyDown={(event) => {
        // Esc を、詳細パネルの「Esc で閉じる」（画面全体で受けている）まで届けない。
        // 届くと、ダイアログと一緒にパネルまで閉じてしまうため
        if (event.key === 'Escape') event.stopPropagation();
      }}
    >
      <h2 id={titleId} className={styles.title}>
        {title}
      </h2>
      {messages.map((message) => (
        <p key={message} className={styles.message}>
          {message}
        </p>
      ))}
      <div className={styles.buttons}>
        {/* 取り消せる方（キャンセル）に、はじめのフォーカスを置く。Enter をうっかり押しても実行しないように */}
        <button type="button" className={controls.secondary} autoFocus onClick={onCancel}>
          キャンセル
        </button>
        <button
          type="button"
          className={confirmVariant === 'danger' ? controls.danger : controls.primary}
          onClick={onConfirm}
        >
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
