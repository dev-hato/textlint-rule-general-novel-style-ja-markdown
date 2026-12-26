"use strict";

import rule from "..";

const TextLintTester = require("textlint-tester");
const tester = new TextLintTester();

tester.run("general-novel-style package entry", rule, {
    valid: [
        {
            text: "　Issue #123",
            options: { "max_arabic_numeral_digits": false }
        }
    ],
    invalid: [
        {
            text: "　Issue #123",
            output: "　Issue #百二十三",
            errors: [
                {
                    message: "2桁を超えるアラビア数字が使われています",
                    line: 1,
                    column: 9
                }
            ]
        }
    ]
});
