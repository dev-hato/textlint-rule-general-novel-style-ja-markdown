"use strict";

import source from "../src/general-novel-style";
import packaged from "..";

const TextLintTester = require("textlint-tester");
const tester = new TextLintTester();
const message = "2桁を超えるアラビア数字が使われています";

const cases = {
    valid: [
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
