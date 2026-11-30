/**
 * ビルドした HTML の頭に CSP（Content-Security-Policy）を書く Vite のプラグイン。
 *
 * ■ ねらい
 * 万一、使っているパッケージに悪いコードが混ざっても、画面のデータを外へ送れないようにする。
 * ブラウザに「このページが外とつないでよい先」を伝え、それ以外への通信を止めてもらう。
 * つないでよい先は、書体を読む Google Fonts だけにする。
 *
 * ■ なぜ <meta> で書くか
 * CSP はふつうサーバーの応答の頭（HTTP ヘッダ）で送る。
 * このアプリは file:// で開く使い方と GitHub Pages があり、どちらもヘッダを決められない。
 * そこで、HTML の <head> に <meta http-equiv="Content-Security-Policy"> として書く。
 * <meta> の CSP は、それより後に出てくる要素にだけ効くので、<head> の先頭近くに置く。
 *
 * ■ スクリプトの許し方（ハッシュ）
 * ビルドすると、スクリプトと CSS は HTML の中に埋め込まれる（vite-plugin-singlefile）。
 * 埋め込みのスクリプトをまとめて許す 'unsafe-inline' は使わず、
 * ビルドしたスクリプトの中身の指紋（sha256 のハッシュ）だけを許す。
 * 中身が1文字でも違うスクリプトは動かないので、「ビルドしたスクリプトしか動かない」状態になる。
 * 埋め込みの CSS も同じくハッシュで許す。
 *
 * ■ 防げないこと
 * 悪いコードがページごと外の URL へ移動させる（location を書き換える）送り方は、CSP では止められない。
 *
 * ■ 開発サーバーでは書かない
 * 開発サーバー（npm run dev）は、画面の自動更新などでスクリプトの中身が変わり続けるので、
 * ハッシュで縛れない。ビルドのときだけ動かす（apply: 'build'）。
 * 画面のテストはビルドしたファイルを開くので、CSP の下で確かめられる。
 */

import { createHash } from 'node:crypto';
import type { Plugin } from 'vite';

/** 書体の CSS を配る先（Google Fonts） */
const GOOGLE_FONTS_CSS = 'https://fonts.googleapis.com';

/** 書体のファイルを配る先（Google Fonts） */
const GOOGLE_FONTS_FILES = 'https://fonts.gstatic.com';

/**
 * 文字列の sha256 のハッシュを、CSP に書く形（'sha256-<base64>'）にする。
 * ブラウザは、埋め込みの要素の中身を UTF-8 にしてハッシュを取り、これと比べる。
 */
export function sha256Source(text: string): string {
  const digest = createHash('sha256').update(text, 'utf8').digest('base64');
  return `'sha256-${digest}'`;
}

/**
 * HTML の中の、埋め込みの <script> か <style> の中身を、出てくる順に取り出す。
 *
 * 正規表現は「開きタグから、最初に出てくる閉じタグまで」を1つとして取る。
 * スクリプトの中の文字列に "<script>" と書かれていても、閉じタグ "</script>" はそのまま書けない
 * （書くと HTML がそこで切れる）ので、最初の閉じタグが本当の終わりになる。
 * src 付きの <script>（外のファイルを読むもの）は中身がないので除く。このアプリにはない。
 */
function inlineContents(html: string, tag: 'script' | 'style'): string[] {
  const pattern = new RegExp(`<${tag}\\b([^>]*)>([\\s\\S]*?)</${tag}>`, 'g');
  const contents: string[] = [];
  for (const match of html.matchAll(pattern)) {
    const attributes = match[1] ?? '';
    const content = match[2] ?? '';
    const loadsExternalFile = tag === 'script' && /\bsrc\s*=/.test(attributes);
    if (!loadsExternalFile) {
      contents.push(content);
    }
  }
  return contents;
}

/**
 * ビルドした HTML から、CSP の中身（指示を「; 」でつないだ文字列）を作る。
 *
 * default-src 'none' で全部をいったん止め、要るものだけを1つずつ許す。
 * default-src が効かない指示（form-action・base-uri）は、別に止める。
 */
export function buildCsp(html: string): string {
  const scriptHashes = inlineContents(html, 'script').map(sha256Source);
  const styleHashes = inlineContents(html, 'style').map(sha256Source);

  // スクリプトが見つからないのは、ビルドの形が変わったとき。黙って空の CSP を書くと画面が動かないので、ビルドを止める
  if (scriptHashes.length === 0) {
    throw new Error(
      'CSP：埋め込みのスクリプトが見つかりません。ビルドの形が変わっていないか確かめてください',
    );
  }

  const directives = [
    // 書いていない種類（画像・通信・フレームなど）は、すべて止める
    "default-src 'none'",
    // スクリプト：ビルドしたものだけ
    `script-src ${scriptHashes.join(' ')}`,
    // CSS：ビルドしたものと、Google Fonts の書体の CSS
    `style-src ${[...styleHashes, GOOGLE_FONTS_CSS].join(' ')}`,
    // 書体のファイル：Google Fonts だけ
    `font-src ${GOOGLE_FONTS_FILES}`,
    // fetch などの通信：どこへも送らない（default-src でも止まるが、ねらいの中心なので明示する）
    "connect-src 'none'",
    // フォームの送り先：どこへも送らない
    "form-action 'none'",
    // <base> で相対パスの行き先を変えさせない
    "base-uri 'none'",
  ];
  return directives.join('; ');
}

/**
 * HTML の <meta charset> の直後に、CSP の <meta> を差し込む。
 * <meta> の CSP はそれより後の要素にだけ効くので、書体の <link> やスクリプトより前に置く。
 */
export function addCspMeta(html: string): string {
  const charsetMeta = /<meta charset="UTF-8"\s*\/?>/i;
  if (!charsetMeta.test(html)) {
    throw new Error('CSP：<meta charset="UTF-8"> が見つからず、CSP を差し込む場所が決まりません');
  }
  const cspMeta = `<meta http-equiv="Content-Security-Policy" content="${buildCsp(html)}" />`;
  return html.replace(charsetMeta, (found) => `${found}\n    ${cspMeta}`);
}

/**
 * Vite のプラグイン。ビルドの一番最後に、HTML に CSP を書く。
 *
 * スクリプトと CSS を HTML に埋め込むのは vite-plugin-singlefile で、
 * これも最後（enforce: 'post'・generateBundle の order: 'post'）に動く。
 * 同じ順番のものはプラグインを並べた順に動くので、vite.config.ts では viteSingleFile() の後ろに置く。
 * 埋め込みが済んだ後の中身でハッシュを取らないと、ブラウザが比べるものと合わない。
 */
export function cspPlugin(): Plugin {
  return {
    name: 'tsumikiri-csp',
    apply: 'build',
    enforce: 'post',
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        for (const file of Object.values(bundle)) {
          if (file.type === 'asset' && file.fileName.endsWith('.html')) {
            const html =
              typeof file.source === 'string' ? file.source : new TextDecoder().decode(file.source);
            file.source = addCspMeta(html);
          }
        }
      },
    },
  };
}
