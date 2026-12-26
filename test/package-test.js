"use strict";

import source from "../src/general-novel-style";
import packaged from "..";

const TextLintTester = require("textlint-tester");
const tester = new TextLintTester();
const message = "2桁を超えるアラビア数字が使われています";

const cases = {
    valid: [
        "　#123 のコミット 123456a と 123456d、commit 12345cc、SHA 1234567",
        "　座標は1,2,3の順です。",
        "　単価は @123円。",
        "　#123 の残高は−百二十三円、先月は−千二百円。",
        // GitHubの自動リンクは、空白がなければ末尾の日本語もURLに含む。
        "　「https://example.com/123」は456件です。",
        "　https://example.com/123。次は456件です。",
        "　Issue #123、GH-456、org123/repo456#789",
        "　#123 と org123/repo456@abc123def、abc123def、@user123",
        "　#123 と @org123/team456",
        "　www.github.com/org123/repo456/pull/123",
        "　[#123](https://github.com/dev-hato/hato-bot/pull/123#issuecomment-456)",
        "　https://github.com/dev-hato/hato-bot/issues/123",
        "　<https://github.com/dev-hato/hato-bot/issues/123>",
        "　**[参照][123]**\n\n[123]: https://github.com/dev-hato/hato-bot/pull/123",
        "　<a href=\"/issues/123\">#123</a>",
        "　![画像](images/123.png) と `#123`",
        "# 123\n\n> 　456",
        {
            text: "　Issue #123 と 456件",
            options: { "max_arabic_numeral_digits": false }
        }
    ],
    invalid: [
        {
            text: "　#123 [old] [new456][ref] と987件。\n\n[ref]: /foo123.md",
            output: "　#123 [old] [new456][ref] と九百八十七件。\n\n[ref]: /foo123.md",
            errors: [{ message }]
        },
        {
            text: "　#123 [`foo123`] [新版](docs/v456.md) と987件。",
            output: "　#123 [`foo123`] [新版](docs/v456.md) と九百八十七件。",
            errors: [{ message }]
        },
        {
            text: "　#123 [旧版] [![新版](docs/v456.md)](docs/v789.md) と987件。",
            output: "　#123 [旧版] [![新版](docs/v456.md)](docs/v789.md) と九百八十七件。",
            errors: [{ message }]
        },
        {
            text: "　#123 の合計は 123,[456](a)円と 1&period;234円、1&#44;234円。",
            output: "　#123 の合計は 123,[456](a)円と 1&period;234円、1&#44;234円。",
            errors: [{ message }, { message }, { message }]
        },
        {
            text: "　#123 [旧版][新版](docs/v456.md) は789件。",
            output: "　#123 [旧版][新版](docs/v456.md) は七百八十九件。",
            errors: [{ message }]
        },
        {
            text: "　#123 [旧版] [新版](<dir(/file456.pdf>) は789件。",
            output: "　#123 [旧版] [新版](<dir(/file456.pdf>) は七百八十九件。",
            errors: [{ message }]
        },
        {
            text: "　#123 と [1](a),234円と 1<span class=\"x\">234円</span>",
            output: "　#123 と [1](a),234円と 1<span class=\"x\">234円</span>",
            errors: [{ message }, { message }]
        },
        {
            text: "　100kg@1234567.89円と100kg@1234567 円",
            output: "　百kg@百二十三万四千五百六十七・八九円と百kg@百二十三万四千五百六十七 円",
            errors: [{ message }, { message }, { message }, { message }]
        },
        {
            text: "　#123 [旧版] [新版](docs/v456.md) は789件。",
            output: "　#123 [旧版] [新版](docs/v456.md) は七百八十九件。",
            errors: [{ message }]
        },
        {
            text: "　#123 [前半123] [後半456] と789件\n\n[後半456]: /docs/123",
            output: "　#123 [前半百二十三] [後半456] と七百八十九件\n\n[後半456]: /docs/123",
            errors: [{ message }, { message }]
        },
        {
            text: "　#123 と user123@1234567 の合計 456件。",
            output: "　#123 と user123@1234567 の合計 四百五十六件。",
            errors: [{ message }]
        },
        {
            text: "　#123 の合計は [12](u)345円と [1.](u)234円。",
            output: "　#123 の合計は [12](u)345円と [1.](u)234円。",
            errors: [{ message }, { message }]
        },
        {
            text: "　#123 [doc123] は456件。\n\n> [doc123]:\n>   /docs/123",
            output: "　#123 [doc123] は四百五十六件。\n\n> [doc123]:\n>   /docs/123",
            errors: [{ message }]
        },
        {
            text: "　#123 [doc123] [未定] は456件。\n\n[doc123]: /docs/123",
            output: "　#123 [doc123] [未定] は四百五十六件。\n\n[doc123]: /docs/123",
            errors: [{ message }]
        },
        {
            text: "　[説明][doc123] は789件。\n\n- [doc123]: docs/123#456\n  \"統計\n  第456版\"",
            output: "　[説明][doc123] は七百八十九件。\n\n- [doc123]: docs/123#456\n  \"統計\n  第456版\"",
            errors: [{ message }]
        },
        {
            text: "　#123 の見積は100000萬円です。",
            output: "　#123 の見積は100000萬円です。",
            errors: [{ message }]
        },
        {
            text: "　コミットは 1234567 件です。",
            output: "　コミットは 百二十三万四千五百六十七 件です。",
            errors: [{ message }]
        },
        {
            text: "　#123 と _git@github.com:org123/repo456.git_ と _localhost:3000_ は789件",
            output: "　#123 と _git@github.com:org123/repo456.git_ と _localhost:3000_ は七百八十九件",
            errors: [{ message }]
        },
        {
            text: "[注]: #123 の価格は 456円です。",
            output: "[注]: #123 の価格は 四百五十六円です。",
            errors: [{ message }]
        },
        {
            text: "　#123 の 1.**234** 倍と 123,**456** 円",
            output: "　#123 の 1.**234** 倍と 123,**456** 円",
            errors: [{ message }, { message }, { message }]
        },
        {
            text: "　789 #123",
            output: "　七百八十九 #123",
            errors: [{ message }]
        },
        {
            text: "　コミットは1234567件です。",
            output: "　コミットは百二十三万四千五百六十七件です。",
            errors: [{ message }]
        },
        {
            text: "　#123 は1000[千円](u)と100[百万円](u)です。",
            output: "　#123 は1000[千円](u)と100[百万円](u)です。",
            errors: [{ message }, { message }]
        },
        {
            text: "　#123 の合計は123**456**円と100&#48;円です。",
            output: "　#123 の合計は123**456**円と100&#48;円です。",
            errors: [{ message }, { message }, { message }]
        },
        {
            text: "　#123 と <file:/tmp/123> と456件。Data:123件。",
            output: "　#123 と <file:/tmp/123> と四百五十六件。Data:百二十三件。",
            errors: [{ message }, { message }]
        },
        {
            text: "　#123 と _GH-456_、_@user789_、_abc123def_ で345件",
            output: "　#123 と _GH-456_、_@user789_、_abc123def_ で三百四十五件",
            errors: [{ message }]
        },
        {
            text: "[詳細][id]: 合計456件。\n\n[id]: /issues/123",
            output: "[詳細][id]: 合計四百五十六件。\n\n[id]: /issues/123",
            errors: [{ message }]
        },
        {
            text: "　#123 [詳細][abc123] は456件。\n\n- [abc123]:\n  /issues/789\n  \"title123\"",
            output: "　#123 [詳細][abc123] は四百五十六件。\n\n- [abc123]:\n  /issues/789\n  \"title123\"",
            errors: [{ message }]
        },
        {
            text: "　#123 の予算は100000`万円`と100000![万](u)円です。",
            output: "　#123 の予算は100000`万円`と100000![万](u)円です。",
            errors: [{ message }, { message }]
        },
        {
            text: "　参照先は #123．456人。先着順です[注](u)．123人が参加しました。",
            output: "　参照先は #123．456人。先着順です[注](u)．123人が参加しました。",
            errors: [{ message }, { message }]
        },
        {
            text: "　#123 と Commit ID: 1234567 と コミット ID: 1234567 は456件",
            output: "　#123 と Commit ID: 1234567 と コミット ID: 1234567 は四百五十六件",
            errors: [{ message }]
        },
        {
            text: "　#123 の作成者 41898282+github-actions[bot]@users.noreply.github.com と user123@[IPv6:2001:db8::1] は456件",
            output: "　#123 の作成者 41898282+github-actions[bot]@users.noreply.github.com と user123@[IPv6:2001:db8::1] は四百五十六件",
            errors: [{ message }]
        },
        {
            text: "　#123 [詳細][abc123] は456件。\n\n- [abc123]: /issues/789",
            output: "　#123 [詳細][abc123] は四百五十六件。\n\n- [abc123]: /issues/789",
            errors: [{ message }]
        },
        {
            text: "　#123 の修正コミットは 1234567 です。コミット **1234567** で456件修正。",
            output: "　#123 の修正コミットは 1234567 です。コミット **1234567** で四百五十六件修正。",
            errors: [{ message }]
        },
        {
            text: "　#123 は100000[万円](u)と100000&#x4E07;円です。",
            output: "　#123 は100000[万円](u)と100000&#x4E07;円です。",
            errors: [{ message }, { message }]
        },
        {
            text: "　#123 のメールは \"foo123\"@example.com と foo123@[192.0.2.1] で456件です。",
            output: "　#123 のメールは \"foo123\"@example.com と foo123@[192.0.2.1] で四百五十六件です。",
            errors: [{ message }]
        },
        {
            text: "　#123 と [詳細][abc123] と [abc123] は456件。\n\n> [abc123]: https://example.org",
            output: "　#123 と [詳細][abc123] と [abc123] は四百五十六件。\n\n> [abc123]: https://example.org",
            errors: [{ message }]
        },
        {
            text: "　#123 で github.com/owner/repo/blob/main/__tests__/2024/test.js と //example.com/__tests__/123.md を456件確認。",
            output: "　#123 で github.com/owner/repo/blob/main/__tests__/2024/test.js と //example.com/__tests__/123.md を四百五十六件確認。",
            errors: [{ message }]
        },
        {
            text: "　#123 の予算は<strong>100000</strong>万円と100000&nbsp;万円です。",
            output: "　#123 の予算は<strong>100000</strong>万円と100000&nbsp;万円です。",
            errors: [{ message }, { message }]
        },
        {
            text: "　残りは...123件です。",
            output: "　残りは...百二十三件です。",
            errors: [{ message }]
        },
        {
            text: "　先着順です．123人が参加しました。値は.125秒。",
            output: "　先着順です．123人が参加しました。値は.125秒。",
            errors: [{ message }, { message }]
        },
        {
            text: "　#123 の打率は **.345** です。",
            output: "　#123 の打率は **〇・三四五** です。",
            errors: [{ message }]
        },
        {
            text: "　#123 と **100000**万円 と 100000 万円 と .123.456",
            output: "　#123 と **100000**万円 と 100000 万円 と .123.456",
            errors: [{ message }, { message }, { message }]
        },
        {
            text: "　#123 と {ssh://example.com/123}は789件と 'ssh://example.com/123'は456件、github.com?issue=456 は789件。",
            output: "　#123 と {ssh://example.com/123}は七百八十九件と 'ssh://example.com/123'は四百五十六件、github.com?issue=456 は七百八十九件。",
            errors: [{ message }, { message }, { message }]
        },
        {
            text: "　項目No.123、値は−.125と−．１２５です。",
            output: "　項目No.百二十三、値は−〇・一二五と−〇・一二五です。",
            errors: [{ message }, { message }, { message }]
        },
        {
            text: "　#123 と github.com:443/org123/repo456/issues/789 と localhost:8080 と 127.0.0.1:3000 は456件。",
            output: "　#123 と github.com:443/org123/repo456/issues/789 と localhost:8080 と 127.0.0.1:3000 は四百五十六件。",
            errors: [{ message }]
        },
        {
            text: "　#123 の接続先は192.168.1.1です。",
            output: "　#123 の接続先は192.168.1.1です。",
            errors: [{ message }]
        },
        {
            text: "　**ssh://example.com/foo**には456件あります。",
            output: "　**ssh://example.com/foo**には四百五十六件あります。",
            errors: [{ message }]
        },
        {
            text: "　#123 と github.com/org/repo/issues/123 に456件",
            output: "　#123 と github.com/org/repo/issues/123 に四百五十六件",
            errors: [{ message }]
        },
        {
            text: "　金額は1,234.56円。",
            output: "　金額は1,234.56円。",
            options: { "max_arabic_numeral_digits": 3 },
            errors: [{ message: "3桁を超えるアラビア数字が使われています" }]
        },
        {
            text: "　#123 と [v123][ foo456 ] で 789件。\n\n[FOO456]: https://example.com",
            output: "　#123 と [v123][ foo456 ] で 七百八十九件。\n\n[FOO456]: https://example.com",
            errors: [{ message }]
        },
        {
            text: "　#123 と user123!foo@example.com、us123'abc@example.com、us123#456@example.com は456件。",
            output: "　#123 と user123!foo@example.com、us123'abc@example.com、us123#456@example.com は四百五十六件。",
            errors: [{ message }]
        },
        {
            text: "　#123 の費用は100000万円。",
            output: "　#123 の費用は100000万円。",
            errors: [{ message }]
        },
        {
            text: "　#123 と .125秒、．００１秒",
            output: "　#123 と 〇・一二五秒、〇・〇〇一秒",
            errors: [{ message }, { message }]
        },
        {
            text: "　#123 と //例え.テスト/dir123?x=456 と //host/資料（最新版）/2024/a123 は456件。",
            output: "　#123 と //例え.テスト/dir123?x=456 と //host/資料（最新版）/2024/a123 は四百五十六件。",
            errors: [{ message }]
        },
        {
            text: "　#123 と postgres://user:pass@example.com:5432/db123 は456件。",
            output: "　#123 と postgres://user:pass@example.com:5432/db123 は四百五十六件。",
            errors: [{ message }]
        },
        {
            text: "　#123 と mailto:user123@example.com?cc=user456@example.com&subject=789 は456件。",
            output: "　#123 と mailto:user123@example.com?cc=user456@example.com&subject=789 は四百五十六件。",
            errors: [{ message }]
        },
        {
            text: "　#123 の宛先は user123@www.example.com と user123@例.jp で全456件。",
            output: "　#123 の宛先は user123@www.example.com と user123@例.jp で全四百五十六件。",
            errors: [{ message }]
        },
        {
            text: "　座標は x,y = 123,456 です。",
            output: "　座標は x,y = 123,456 です。",
            errors: [{ message }]
        },
        {
            text: "　商品単価は @1234.567円。",
            output: "　商品単価は @千二百三十四・五六七円。",
            errors: [{ message }]
        },
        {
            text: "　座標は(−123,456)と(1,000)です。",
            output: "　座標は(−123,456)と(1,000)です。",
            errors: [{ message }, { message }]
        },
        {
            text: "　番号は00123です。",
            output: "　番号は〇〇一二三です。",
            errors: [{ message }]
        },
        {
            text: "　座標は(123,456)と（７８９，１２３）です。",
            output: "　座標は(123,456)と（７８９，１２３）です。",
            errors: [{ message }, { message }]
        },
        {
            text: "　#123 と //github.com/org123/repo456/issues/123 と789件",
            output: "　#123 と //github.com/org123/repo456/issues/123 と七百八十九件",
            errors: [{ message }]
        },
        {
            text: "　#123 で <kbd><kbd>Ctrl</kbd>+123</kbd> と456件。",
            output: "　#123 で <kbd><kbd>Ctrl</kbd>+123</kbd> と四百五十六件。",
            errors: [{ message }]
        },
        {
            text: "　100kg@1234.56円と100kg@1234567円",
            output: "　百kg@千二百三十四・五六円と百kg@百二十三万四千五百六十七円",
            errors: [{ message }, { message }, { message }, { message }]
        },
        {
            text: "　体積は12345CCです。",
            output: "　体積は一万二千三百四十五CCです。",
            errors: [{ message }]
        },
        {
            text: "　#123 は <code>const a = 123;</code> と456件。",
            output: "　#123 は <code>const a = 123;</code> と四百五十六件。",
            errors: [{ message }]
        },
        {
            text: "　#123 と &frac12; と456件。",
            output: "　#123 と &frac12; と四百五十六件。",
            options: { "max_arabic_numeral_digits": 1 },
            errors: [{ message: "1桁を超えるアラビア数字が使われています" }]
        },
        {
            text: "　#123 と <tel:123456789> と mailto:user123@example.com?body=456 と789件。",
            output: "　#123 と <tel:123456789> と mailto:user123@example.com?body=456 と七百八十九件。",
            errors: [{ message }]
        },
        {
            text: "　参照 [ssh://host/123]を456件。",
            output: "　参照 [ssh://host/123]を四百五十六件。",
            errors: [{ message }]
        },
        {
            text: "　参照 [https://[::1]/123]を456件、＜https://host/123＞を789件。",
            output: "　参照 [https://[::1]/123]を四百五十六件、＜https://host/123＞を七百八十九件。",
            ext: ".txt",
            errors: [{ message }, { message }]
        },
        {
            text: "　100kg@1234円",
            output: "　百kg@千二百三十四円",
            errors: [{ message }, { message }]
        },
        {
            text: "　#123 のコミット 1234abc と456件。",
            output: "　#123 のコミット 1234abc と四百五十六件。",
            errors: [{ message }]
        },
        {
            text: "　#123 の予算は1,000円と１，２３４，５６７．８９円。",
            output: "　#123 の予算は1,000円と１，２３４，５６７．８９円。",
            errors: [{ message }, { message }]
        },
        {
            text: "　#123 の (ssh://host/repo456)と(ssh://host/repo789)を123件参照。",
            output: "　#123 の (ssh://host/repo456)と(ssh://host/repo789)を百二十三件参照。",
            errors: [{ message }]
        },
        {
            text: "　#123 の (https://host/repo456)と(https://host/repo789)を123件参照。",
            output: "　#123 の (https://host/repo456)と(https://host/repo789)を百二十三件参照。",
            ext: ".txt",
            errors: [{ message }]
        },
        {
            text: "　#123 の残高は−123円、先月は−1200円。",
            output: "　#123 の残高は−百二十三円、先月は−千二百円。",
            errors: [{ message }, { message }]
        },
        {
            text: "　文字色は #0FF123 で光度は12000cdです。",
            output: "　文字色は #0FF123 で光度は一万二千cdです。",
            errors: [{ message }]
        },
        {
            text: "　#123 と [^123] で456件。\n\n[^123]: 　脚注 の内容",
            output: "　#123 と [^123] で四百五十六件。\n\n[^123]: 　脚注 の内容",
            options: { "chars_leading_paragraph": false },
            errors: [{ message }]
        },
        {
            text: "　[https://example.com/123](a)には456件。",
            output: "　[https://example.com/123](a)には四百五十六件。",
            errors: [{ message }]
        },
        {
            text: "　`https://example.com/123`には456件。",
            output: "　`https://example.com/123`には四百五十六件。",
            errors: [{ message }]
        },
        {
            text: "　#123 と [^123] で456件。\n\n[^123]: 「脚注」",
            output: "　#123 と [^123] で四百五十六件。\n\n[^123]: 「脚注」",
            errors: [{ message }]
        },
        {
            text: "　[123円] と [456円] と ![789円]\n\n[456円]: /456",
            output: "　[百二十三円] と [456円] と ![七百八十九円]\n\n[456円]: /456",
            errors: [{ message }, { message }]
        },
        {
            text: "　#123 の残高は１２３４５６７８９０１２３４５６７８９０１２３４５円。",
            output: "　#123 の残高は一二三四五六七八九〇一二三四五六七八九〇一二三四五円。",
            errors: [{ message }]
        },
        {
            text: "　#123 と git@github.com:org123/repo456.git と ssh://git@github.com/org123/repo456.git の合計は789件です。",
            output: "　#123 と git@github.com:org123/repo456.git と ssh://git@github.com/org123/repo456.git の合計は七百八十九件です。",
            errors: [{ message }]
        },
        {
            text: "　参照先“https://example.com/123”は456件です。",
            output: "　参照先“https://example.com/123”は四百五十六件です。",
            ext: ".txt",
            errors: [{ message }]
        },
        {
            text: "　#123 と https://example.com/a(b(c)d)/456 の合計は789件です。",
            output: "　#123 と https://example.com/a(b(c)d)/456 の合計は七百八十九件です。",
            ext: ".txt",
            errors: [{ message }]
        },
        {
            text: "　#123 の予算は100000円です。",
            output: "　#123 の予算は十万円です。",
            errors: [{ message }]
        },
        {
            text: "　#123 と １００００００００１．２３ と 1200034005600007800",
            output: "　#123 と 十億一・二三 と 百二十京三十四兆五十六億七千八百",
            errors: [{ message }, { message }]
        },
        {
            text: "　体積は10000ccです。",
            output: "　体積は一万ccです。",
            errors: [{ message }]
        },
        {
            text: "　体積は123.456789ccです。",
            output: "　体積は百二十三・四五六七八九ccです。",
            errors: [{ message }]
        },
        {
            text: "　#123 と www.example.com/a?x=123&amp;y=456 と 789件",
            output: "　#123 と www.example.com/a?x=123&amp;y=456 と 七百八十九件",
            errors: [{ message }]
        },
        {
            text: "　参照先 (https://example.com/path(123))は456件です。",
            output: "　参照先 (https://example.com/path(123))は四百五十六件です。",
            ext: ".txt",
            errors: [{ message }]
        },
        {
            text: "　#123 と user123@abc123def、user123@example.com と 456件",
            output: "　#123 と user123@abc123def、user123@example.com と 四百五十六件",
            errors: [{ message }]
        },
        {
            text: "　#123 と user123@abc123def、user123@example.com と 456件",
            output: "　#123 と user123@abc123def、user123@example.com と 四百五十六件",
            ext: ".txt",
            errors: [{ message }]
        },
        {
            text: "　Issue #123 と &#x3000; と 456件です。",
            output: "　Issue #123 と &#x3000; と 四百五十六件です。",
            errors: [{ message, line: 1, column: 26 }]
        },
        {
            text: "　&#X3000;と&#12288;を残し、123件を直す。",
            output: "　&#X3000;と&#12288;を残し、百二十三件を直す。",
            errors: [{ message }]
        },
        {
            text: "　参照先（https://example.com）には456件あります。",
            output: "　参照先（https://example.com）には四百五十六件あります。",
            ext: ".txt",
            errors: [{ message }]
        },
        {
            text: "　「https://github.com/owner/repo/pull/123」は456件、www.example.com/789。残り123件。",
            output: "　「https://github.com/owner/repo/pull/123」は四百五十六件、www.example.com/789。残り百二十三件。",
            ext: ".txt",
            errors: [{ message }, { message }]
        },
        {
            text: "　#123 と 1234567件",
            output: "　#123 と 百二十三万四千五百六十七件",
            errors: [{ message }]
        },
        {
            text: "　Issue #123 と 456件",
            output: "　Issue #123 と 四百五十六件",
            errors: [{ message, line: 1, column: 15 }]
        },
        {
            text: "　前の段落。\n\n　[参照](../issues/123)**456件**",
            output: "　前の段落。\n\n　[参照](../issues/123)**四百五十六件**",
            errors: [{ message, line: 3, column: 23 }]
        },
        {
            text: "　#123 と ４５６件",
            output: "　#123 と 四百五十六件",
            ext: ".txt",
            errors: [{ message }]
        }
    ]
};

tester.run("general-novel-style source", source, cases);
tester.run("general-novel-style package entry", packaged, cases);
