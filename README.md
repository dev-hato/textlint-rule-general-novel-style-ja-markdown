# textlint-rule-general-novel-style-ja-markdown

日本語の小説向けに、段落の字下げや会話文の句読点、記号の使い方を検査する[textlint](https://github.com/textlint/textlint)ルールです。
[原版](https://github.com/io-monad/textlint-rule-general-novel-style-ja)を基に、1行で書いたインラインリンクの表示名が句読点で終わる場合に対応しています。

## インストール

Markdown対応版はGitHubからインストールします。
[パッケージ名](package.json)と設定に使うルール名は原版と共通です。
npmのパッケージ名だけを指定すると原版が入ります。

```sh
npm install --save-dev textlint github:dev-hato/textlint-rule-general-novel-style-ja-markdown
```

## 使い方

```sh
npx textlint --rule general-novel-style-ja story.md
```

たとえば、`「驚いた！本当？」`の感嘆符の後ろに全角スペースが必要だと指摘します。
`--fix`を付けると、`「驚いた！　本当？」`に修正します。

### 技術文書で使う場合

段落の字下げを省き、西暦やバージョン番号など本文中の数字をそのまま残すには、`.textlintrc.json`で次の2項目を無効にします。

```json
{
    "rules": {
        "general-novel-style-ja": {
            "chars_leading_paragraph": false,
            "max_arabic_numeral_digits": false
        }
    }
}
```

textlint 6.11.1では`.textlintrc.json`を自動で読み込まないため、設定ファイルを明示します。
自動修正はファイルを直接書き換えます。実行後に差分を確認してください。

```sh
npx textlint --config .textlintrc.json README.md
npx textlint --config .textlintrc.json --fix README.md
```

## Markdownでの検査範囲

引用ブロック内の段落、見出し、コードブロックは検査しません。
句読点や記号の検査では、段落内のリンク先やインラインコードも対象です。

GitHubからインストールした場合も、既定の`--fix`でリンク先の数字が漢数字に変わり、リンクが切れることがあります。
桁数検査がリンク先にも適用されると、`[章](https://example.com/2024)`のURLの末尾が`/二千二十四`に変わります。
数字を含むリンクやGitHubのIssue番号を残すには、[技術文書向けの設定](#技術文書で使う場合)のように`max_arabic_numeral_digits`を`false`にしてください。

```markdown
[参照。](https://example.com)と「同じ段落。」

「次の段落。」
```

`[参照。](URL)`のように、インラインリンクを1行で書き、表示名を`。`か`、`で終えると、閉じ括弧直前の句読点の検査を**その段落全体**で省きます。
上の例では`「同じ段落。」`はそのまま残り、`「次の段落。」`だけが`「次の段落」`に変わります。
感嘆符の後の空白など、他の検査は引き続き行います。

### 複数行のリンクと参照形式のリンク

表示名からリンク先までの間に改行がある場合や、参照形式で書いた場合は、この例外の対象になりません。
次の例で`--fix`を実行すると、本文だけが`[参照][]`に変わり、定義名と一致しなくなるためリンクが切れます。

```markdown
[参照。][]

[参照。]: https://example.com
```

句点を残すには、1行のインラインリンクにするか、`.textlintrc.json`で`no_punctuation_at_closing_quote`を`false`にします。
後者は会話文などの閉じ括弧の前でも句読点を残します。

## 設定項目

すべての検査は既定で有効です。各項目に`false`を指定すると、その検査を無効にできます。
字下げに使える文字の一覧など、厳密な条件は[実装](src/general-novel-style.js)を参照してください。

| 項目                              | 検査と自動修正                                                                                          |
| --------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `chars_leading_paragraph`         | 段落の先頭に全角スペースか開き括弧を許可。許可する文字を文字列で指定すると、修正時には先頭の1文字を挿入 |
| `no_punctuation_at_closing_quote` | 閉じ括弧の直前にある`。`と`、`を削除                                                                    |
| `space_after_marks`               | `！`と`？`の後に全角スペースを挿入。段落末や閉じ括弧、`！`、`？`の直前は除外                            |
| `even_number_ellipsises`          | 三点リーダー`…`が奇数個続く場合に1個追加                                                                |
| `even_number_dashes`              | ダッシュ`―`が奇数個続く場合に1個追加                                                                    |
| `appropriate_use_of_punctuation`  | `。。`や`、、`など同じ句読点の連続を三点リーダーに置換                                                  |
| `appropriate_use_of_interpunct`   | 連続する中黒`・`を三点リーダーに置換                                                                    |
| `appropriate_use_of_choonpu`      | 連続する長音符`ー`をダッシュに置換                                                                      |
| `appropriate_use_of_minus_sign`   | 数字や一部の漢数字の直前以外にあるマイナス記号`−`を長音符に置換                                         |
| `max_arabic_numeral_digits`       | 半角・全角の整数部と小数部を別々に数え、上限（既定は2桁）を超えた数値を漢数字に変換                     |

## 開発

[ルールのテスト](test/general-novel-style-test.js)では[ソース](src/general-novel-style.js)を読み込みます。利用者が読み込むのはビルド後の[JavaScript](lib/general-novel-style.js)です。
両者で検査条件が違うと、再ビルドで自動修正の結果が変わります。
たとえば`　[章](https://example.com/#123)は2024年公開。`では、`#123`を含む段落を一律に除外すると`2024`も検査されません。
逆に段落全体の数字を変換すると、リンク先まで`#百二十三`に変わります。
数字を含むリンクを扱う場合は、ビルド前後でリンク先と本文を分けて確認してください。

```sh
npm install --ignore-scripts
npm run build
npm test
```

ソースを変更したら、`npm run build`で再生成したJavaScriptとソースマップの差分も確認してください。

## ライセンス

[MIT](LICENSE)
