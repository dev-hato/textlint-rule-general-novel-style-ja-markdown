"use strict";

Object.defineProperty(exports, "__esModule", {
    value: true
});

var _slicedToArray = function () { function sliceIterator(arr, i) { var _arr = []; var _n = true; var _d = false; var _e = undefined; try { for (var _i = arr[Symbol.iterator](), _s; !(_n = (_s = _i.next()).done); _n = true) { _arr.push(_s.value); if (i && _arr.length === i) break; } } catch (err) { _d = true; _e = err; } finally { try { if (!_n && _i["return"]) _i["return"](); } finally { if (_d) throw _e; } } return _arr; } return function (arr, i) { if (Array.isArray(arr)) { return arr; } else if (Symbol.iterator in Object(arr)) { return sliceIterator(arr, i); } else { throw new TypeError("Invalid attempt to destructure non-iterable instance"); } }; }();

var _textlintRuleHelper = require("textlint-rule-helper");

var _kansuji = require("kansuji");

var _kansuji2 = _interopRequireDefault(_kansuji);

function _interopRequireDefault(obj) { return obj && obj.__esModule ? obj : { default: obj }; }

function _defineProperty(obj, key, value) { if (key in obj) { Object.defineProperty(obj, key, { value: value, enumerable: true, configurable: true, writable: true }); } else { obj[key] = value; } return obj; }

var defaultOptions = {
    // 各段落の先頭に許可する文字
    "chars_leading_paragraph": "　「『【〈《（(“\"‘'［[〔｛{＜<",
    // 閉じ括弧の手前に句読点(。、)を置かない
    "no_punctuation_at_closing_quote": true,
    // 疑問符(？)と感嘆符(！)の直後にスペースを置く
    "space_after_marks": true,
    // 連続した三点リーダー(…)の数は偶数にする
    "even_number_ellipsises": true,
    // 連続したダッシュ(―)の数は偶数にする
    "even_number_dashes": true,
    // 連続した句読点(。、)を許可しない
    "appropriate_use_of_punctuation": true,
    // 連続した中黒(・)を許可しない
    "appropriate_use_of_interpunct": true,
    // 連続した長音符(ー)を許可しない
    "appropriate_use_of_choonpu": true,
    // マイナス記号(−)は数字の前にしか許可しない
    "appropriate_use_of_minus_sign": true,
    // アラビア数字の桁数は2桁まで (false: チェックしない)
    "max_arabic_numeral_digits": 2
};

function repeat(str, n) {
    if (String.prototype.repeat) return String.prototype.repeat.call(str, n);
    var arr = [];
    for (var i = 0; i < n; i++) {
        arr.push(str);
    }return arr.join("");
}

// kansuji は 100000 を「十」と変換するため、万以上の単位は4桁ごとに付ける。
function toKanjiNumber(value, integer, fraction) {
    var units = ["", "万", "億", "兆", "京", "垓"];
    // 先頭のゼロや、用意した単位を超える大きな数は桁を省略しない。
    if (/^[0０]./.test(integer) || integer.length > units.length * 4) {
        return (0, _kansuji2.default)(value, { wide: true, unit: false });
    }
    var result = "";
    for (var end = integer.length, i = 0; end > 0; end -= 4, i++) {
        var group = integer.slice(Math.max(0, end - 4), end);
        if (/[1-9１-９]/.test(group)) {
            result = (0, _kansuji2.default)(group, { wide: true }) + units[i] + result;
        }
    }
    var decimal = fraction ? "・" + (0, _kansuji2.default)(fraction, { wide: true, unit: false }) : "";
    return (result || "〇") + decimal;
}

// textlint 6 は引用やリスト内のリンク定義を通常の段落として読み込む。
function definitionEnd(node) {
    if (!node.children || node.children.length < 2) return 0;
    var label = node.children[0];
    if (label.referenceType !== "shortcut" || !label.identifier) return 0;
    var start = label.range[1] - node.range[0];
    // リンク先とタイトルはそれぞれ次の行に続くことがある。後ろに本文があれば定義ではない。
    var rest = node.raw.slice(start).replace(/\n[ \t>]*>/g, function (prefix) {
        return "\n" + repeat(" ", prefix.length - 1);
    });
    var definition = /^:[ \t]*(?:\r?\n[ \t]*)?(?:<[^>\r\n]*>|\S+)(?:(?:[ \t]+|[ \t]*\r?\n[ \t]*)(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\((?:[^()\\]|\\.)*\)))?[ \t]*(?=\r?\n|$)/.exec(rest);
    return definition ? start + definition[0].length : 0;
}

// 文字参照の前後でテキストが別のノードに分かれるため、段落単位でURLを探す。
// 本文以外は同じ長さの空白で置き換え、修正位置を元のテキストに合わせる。
function textForNumbers(paragraph, text, Syntax, definitions) {
    var chars = text.split("");
    var ignored = [Syntax.Link, Syntax.Image, Syntax.Code, Syntax.Html, Syntax.FootnoteReference || "footnoteReference"];
    var references = [Syntax.LinkReference || "linkReference", Syntax.ImageReference || "imageReference"];
    var htmlStarts = new Map();
    var autoLinks = [];
    var splitStarts = new Set();
    var closingMarkers = new Map();
    var markers = [];
    var hasReference = false;
    function hideMarkup(node) {
        // URLの一部分だけが自動リンクになることがある。URL全体を調べてから隠す。
        if (node.type === Syntax.Link && node.raw && !/^[<\[]/.test(node.raw)) {
            autoLinks.push(node.range);
            return;
        }
        // インラインHTMLでは開始タグと終了タグの間が通常のテキストになる。
        if (node.type === Syntax.Html) {
            var tag = /^<(\/?)(code|kbd|samp|pre|script|style|a)(?=[\s>])/i.exec(node.raw);
            if (tag) {
                var name = tag[2].toLowerCase();
                var stack = htmlStarts.get(name) || [];
                if (!tag[1]) {
                    stack.push(node.range[0]);
                    htmlStarts.set(name, stack);
                } else if (stack.length) {
                    var start = stack.pop();
                    if (!stack.length) chars.fill(" ", start - paragraph.range[0], node.range[1] - paragraph.range[0]);
                }
            }
        }
        // textlint 6 では [123円] も定義の有無にかかわらず参照ノードになる。
        var isReference = references.indexOf(node.type) !== -1;
        if (isReference) {
            hasReference = true;
            // 旧パーサーでは [前の文] [表示名] が1つの参照になる。空白があれば別々に調べる。
            var pair = node.referenceType === "full" && /^!?\[([^\]]*)\]\s+(\[[^\]]*\])$/.exec(node.raw);
            if (pair) {
                var end = node.range[1] - paragraph.range[0];
                var second = end - pair[2].length;
                if (definitions.has(pair[1].trim().toLowerCase())) {
                    chars.fill(" ", node.range[0] - paragraph.range[0], second);
                } else if (node.children) node.children.forEach(hideMarkup);
                if (definitions.has(node.identifier.trim()) && text[end] !== "(") chars.fill(" ", second, end);
                return;
            }
        }
        var isLink = isReference && (definitions.has(node.identifier.trim()) || /^\^/.test(node.identifier));
        if (isLink || ignored.indexOf(node.type) !== -1) {
            // [1.](url)234 のようにリンクの表示名から数字が続く場合は部分修正を防ぐ。
            var last = node.children && node.children[node.children.length - 1];
            var label = last ? last.raw : node.alt || node.value || "";
            if (/[0-9０-９][.．,，]?[*_~]*$/.test(label)) {
                var _end = node.range[1] - paragraph.range[0];
                while (_end < text.length && /[*_~,，]/.test(text[_end])) {
                    _end++;
                }splitStarts.add(_end);
            }
            chars.fill(" ", node.range[0] - paragraph.range[0], node.range[1] - paragraph.range[0]);
        } else if (node.children && node.children.length) {
            var _last = node.children[node.children.length - 1];
            var offset = paragraph.range[0];
            if (_last.range[1] < node.range[1]) {
                closingMarkers.set(_last.range[1] - offset, node.range[0] - offset);
                if (node.type === Syntax.Emphasis || node.type === Syntax.Strong || node.type === Syntax.Delete) {
                    markers.push([node.range[0] - offset, node.children[0].range[0] - offset]);
                    markers.push([_last.range[1] - offset, node.range[1] - offset]);
                }
            }
            node.children.forEach(hideMarkup);
        }
    }

    hideMarkup(paragraph);
    chars.fill(" ", 0, definitionEnd(paragraph));
    if (hasReference) hideSplitLinks(text, chars, definitions);
    hideURLs(chars, closingMarkers);
    // 強調の _ とユーザー名やリポジトリ名の一部である _ を区別する。
    markers.forEach(function (_ref) {
        var _ref2 = _slicedToArray(_ref, 2),
            start = _ref2[0],
            end = _ref2[1];

        return chars.fill(" ", start, end);
    });
    var body = hideReferences(chars.join("")).split("");
    autoLinks.forEach(function (_ref3) {
        var _ref4 = _slicedToArray(_ref3, 2),
            start = _ref4[0],
            end = _ref4[1];

        body.fill(" ", start - paragraph.range[0], end - paragraph.range[0]);
    });
    // No.123 のような略記や連続したピリオドを小数点として読み取らない。
    var source = body.join("").replace(/([a-zａ-ｚＡ-Ｚ.．])[.．](?=[0-9０-９])/gi, "$1 ");
    return { source: source, splitStarts: splitStarts };
}

// textlint 6 が隣接するリンクを分割した場合、参照ノードの外にもリンク先が残る。
// コードや認識済みのリンクはすでに空白なので、残りの角括弧だけを対応させる。
function hideSplitLinks(text, chars, definitions) {
    var brackets = [];
    for (var i = 0; i < chars.length; i++) {
        if (chars[i] === "\\") i++;else if (chars[i] === "[") brackets.push(i);else if (chars[i] === "]" && brackets.length) {
            var start = brackets.pop();
            if (text[i + 1] === "[") {
                var ref = /^\[([^\[\]]{0,999})\]/.exec(text.slice(i + 1));
                if (ref && definitions.has((ref[1] || text.slice(start + 1, i)).trim().toLowerCase())) {
                    chars.fill(" ", start, i + 1 + ref[0].length);
                }
            } else if (text[i + 1] === "(") {
                var depth = 0,
                    delimiter = "";
                for (i++; i < text.length; i++) {
                    if (text[i] === "\\") i++;else if (delimiter) {
                        if (text[i] === delimiter) delimiter = "";
                    } else if (text[i] === "<") delimiter = ">";else if (/\s/.test(text[i - 1]) && /["']/.test(text[i])) delimiter = text[i];else if (text[i] === "(") depth++;else if (text[i] === ")" && --depth === 0) {
                        chars.fill(" ", start, i + 1);
                        break;
                    }
                }
            }
        }
    }
}

// URLを囲む括弧で走査を止める。直後の本文と次のURLは別々に扱う。
function hideURLs(chars, closingMarkers) {
    var source = chars.join("");
    var urlStart = /<[a-z][a-z\d+.-]{1,31}:|\/\/(?=[^\s/])|\b_{0,3}(?:[a-z][a-z\d+.-]{0,31}:\/\/|(?:mailto|tel|sms|news|urn|magnet):|file:\/|data:(?=[\w.+;=\/-]*,)|www\.|(?:(?:[\w-]{1,63}\.){1,10}[a-z]{2,63}|localhost|(?:\d{1,3}\.){3}\d{1,3})(?=\/|:\d|[?#])|git@[\w.-]+:)/gi;
    var open = "([{（［｛「『【〈《〔＜“‘";
    var close = ")]}）］｝」』】〉》〕＞”’";
    var separator = /[\s<>"]/;
    var match = void 0;
    while (match = urlStart.exec(source)) {
        if (source[match.index - 1] === "@") continue;
        var stack = [];
        var quoted = source[match.index - 1] === "'";
        var end = urlStart.lastIndex;
        while (end < source.length && !separator.test(source[end])) {
            // URL外側の強調は境界になるが、パス中の __tests__ はURLの一部。
            if (closingMarkers.has(end) && closingMarkers.get(end) <= match.index) break;
            var c = source[end];
            if (quoted && c === "'") break;
            if (!stack.length && /[、。，．！？：；]/.test(c)) break;
            var opening = open.indexOf(c);
            if (opening >= 0) stack.push(close[opening]);else if (close.indexOf(c) >= 0 && stack.pop() !== c) break;
            end++;
        }
        chars.fill(" ", match.index, end);
        urlStart.lastIndex = end;
    }
}

function hideReferences(source) {
    var blank = function blank(ref) {
        return repeat(" ", ref.length);
    };
    var characterReference = /&(?:#(?:\d+|x[a-f\d]+)|[a-z][a-z\d]*);/gi;
    // 区切り文字の多い長文で同じ範囲を繰り返し検索しないように、前方の探索を制限する。
    var repository = /\b[\w-]{1,39}\/[\w.-]{1,100}(?:#\d+|@[a-f\d]{7,40}\b)/gi;
    var issueOrColor = /#(?:[a-f\d]{8}\b|[a-f\d]{6}\b|[a-f\d]{3,4}\b|\d+)|\bGH-\d+/gi;
    var address = /(?:"(?:[^"\\\r\n]|\\.){1,64}"|[\w.!#$%&'*+\/=?^`{|}~-]{1,64}(?:\[bot\])?)@(?:\[(?:IPv6:)?[a-f\d:.]+\]|(?:[\w\u3040-\u30ff\u3400-\u9fff-]+\.)+[a-z\u3040-\u30ff\u3400-\u9fff][\w-]*|(?=[a-f\d]{7,40}\b)\d*[a-f][a-f\d]*\b)/gi;
    var numericCommit = /\b[\w-]{1,39}@\d{7,40}\b(?![.．,，]\d|\s*[件個行回本枚人台円日年])/g;
    var mention = /(^|[^\w@])(@[\w-]+(?:\/[\w-]+)?)/g;
    // 短い16進数のうち、数字だけの値や単位付きの量、小数の一部は本文とみなす。
    var commit = /\b[a-f\d]{7,40}\b/gi;
    return source.replace(repository, blank).replace(address, blank).replace(numericCommit, blank).replace(characterReference, blank).replace(issueOrColor, blank).replace(mention, function (s, before, ref, index) {
        var end = index + s.length;
        if (/^@\d+$/.test(ref) && /^[.．,，][0-9０-９]/.test(source.slice(end, end + 2))) return s;
        return before + blank(ref);
    }).replace(commit, function (ref, index, source) {
        var before = source.slice(Math.max(0, index - 24), index);
        if (/^\d+$/.test(ref) && /^\s*[件個行回本枚人台円日年]/.test(source.slice(index + ref.length))) return ref;
        if (/(?:コミット|\bcommit|\bsha(?:-?1)?)(?:\s*(?:ID|hash|ハッシュ))?[はがの\s*_~:：]*$/i.test(before)) return blank(ref);
        var quantity = /^\d+(?:cc|cd|db)$/i.test(ref) || /^\d+[ABCF]$/.test(ref);
        if (/^\d+$/.test(ref) || ref.length < 40 && quantity) return ref;
        if (/[0-9０-９][.．]/.test(source.slice(Math.max(0, index - 2), index))) return ref;
        return blank(ref);
    });
}

// 強調記号や文字参照で分割された数の一部だけを漢数字にすると値が変わる。
var digitOrEntity = /(?:[0-9０-９]|&#(?:\d+|x[a-f\d]+);)/;
// 文字参照の44、46はカンマとピリオド。
var separatorOrMarkup = /(?:[*_~.,．，]|&(?:period|comma|#(?:0*4[46]|x0*2[ce]));|<\/?[\w-]+(?:\s[^<>]*)?>)*/;
var precedingDigit = new RegExp(digitOrEntity.source + separatorOrMarkup.source + "$", "i");
var followingDigit = new RegExp("^" + separatorOrMarkup.source + digitOrEntity.source, "i");

function isSplitNumber(text, range) {
    return precedingDigit.test(text.slice(Math.max(0, range[0] - 128), range[0])) || followingDigit.test(text.slice(range[1]));
}

function reporter(context) {
    var _ref6;

    var options = arguments.length > 1 && arguments[1] !== undefined ? arguments[1] : {};

    var opts = Object.assign({}, defaultOptions, options);
    var charsLeadingParagraph = opts["chars_leading_paragraph"] || "";
    var noPunctuationAtClosingQuote = opts["no_punctuation_at_closing_quote"];
    var spaceAfterMarks = opts["space_after_marks"];
    var evenNumberEllipsises = opts["even_number_ellipsises"];
    var evenNumberDashes = opts["even_number_dashes"];
    var appropriateUseOfPunctuation = opts["appropriate_use_of_punctuation"];
    var appropriateUseOfInterpunct = opts["appropriate_use_of_interpunct"];
    var appropriateUseOfChoonpu = opts["appropriate_use_of_choonpu"];
    var appropriateUseOfMinusSign = opts["appropriate_use_of_minus_sign"];
    var maxArabicNumeralDigits = opts["max_arabic_numeral_digits"];

    var helper = new _textlintRuleHelper.RuleHelper(context);
    var Syntax = context.Syntax,
        RuleError = context.RuleError,
        _fixer = context.fixer,
        report = context.report,
        getSource = context.getSource;

    var definitions = new Set();
    return _ref6 = {}, _defineProperty(_ref6, Syntax.Document, function (root) {
        if (typeof maxArabicNumeralDigits !== "number") return;
        definitions.clear();
        function collect(node) {
            if (node.type === (Syntax.Definition || "definition")) definitions.add(node.identifier.trim());
            if (node.type === Syntax.Paragraph && definitionEnd(node)) {
                definitions.add(node.children[0].identifier.trim());
            }
            if (node.children) node.children.forEach(collect);
        }
        collect(root);
    }), _defineProperty(_ref6, Syntax.Paragraph, function (node) {
        if (helper.isChildNode(node, [Syntax.BlockQuote])) {
            return;
        }

        return new Promise(function (resolve, reject) {
            var text = getSource(node);

            var reportMatches = function reportMatches(_ref5) {
                var pattern = _ref5.pattern,
                    test = _ref5.test,
                    message = _ref5.message,
                    indexer = _ref5.indexer,
                    fixer = _ref5.fixer,
                    _ref5$source = _ref5.source,
                    source = _ref5$source === undefined ? text : _ref5$source;

                var matches = void 0;
                pattern.lastIndex = 0;
                while (matches = pattern.exec(source)) {
                    if (!test || test.apply(null, matches)) {
                        var range = [matches.index, matches.index + matches[0].length];
                        var args = [range].concat(matches);
                        var index = indexer ? indexer.apply(null, args) : matches.index;
                        var fix = fixer ? fixer.apply(null, args) : null;
                        report(node, new RuleError(message, fix ? { index: index, fix: fix } : { index: index }));
                    }
                }
            };

            if (charsLeadingParagraph) {
                if (charsLeadingParagraph.indexOf(text.charAt(0)) == -1) {
                    report(node, new RuleError("\u6BB5\u843D\u306E\u5148\u982D\u306B\u8A31\u53EF\u3055\u308C\u3066\u3044\u306A\u3044\u6587\u5B57\u304C\u5B58\u5728\u3057\u3066\u3044\u307E\u3059", {
                        fix: _fixer.insertTextBeforeRange([0, 0], charsLeadingParagraph[0])
                    }));
                }
            }

            if (spaceAfterMarks) {
                reportMatches({
                    pattern: /[？！](?![　？！」』】〉》）\)”"’'］\]〕｝\}＞>]|$)/g,
                    message: "感嘆符(！)・疑問符(？)の直後にスペースか閉じ括弧が必要です",
                    fixer: function fixer(range) {
                        return _fixer.insertTextAfterRange(range, "　");
                    }
                });
            }

            if (evenNumberEllipsises) {
                reportMatches({
                    pattern: /…+/g,
                    test: function test(s) {
                        return s.length % 2 == 1;
                    },
                    message: "連続した三点リーダー(…)の数が偶数ではありません",
                    fixer: function fixer(range) {
                        return _fixer.insertTextAfterRange(range, "…");
                    }
                });
            }

            if (evenNumberDashes) {
                reportMatches({
                    pattern: /―+/g,
                    test: function test(s) {
                        return s.length % 2 == 1;
                    },
                    message: "連続したダッシュ(―)の数が偶数ではありません",
                    fixer: function fixer(range) {
                        return _fixer.insertTextAfterRange(range, "―");
                    }
                });
            }

            if (appropriateUseOfPunctuation) {
                reportMatches({
                    pattern: /。。+|、、+/g,
                    message: "連続した句読点(。、)が使われています",
                    fixer: function fixer(range, s) {
                        return _fixer.replaceTextRange(range, repeat("……", Math.ceil(s.length / 3)));
                    }
                });
            }

            if (appropriateUseOfInterpunct) {
                reportMatches({
                    pattern: /・・+/g,
                    message: "連続した中黒(・)が使われています",
                    fixer: function fixer(range, s) {
                        return _fixer.replaceTextRange(range, repeat("……", Math.ceil(s.length / 3)));
                    }
                });
            }

            if (appropriateUseOfChoonpu) {
                reportMatches({
                    pattern: /ーー+/g,
                    message: "連続した長音符(ー)が使われています",
                    fixer: function fixer(range, s) {
                        return _fixer.replaceTextRange(range, repeat("――", Math.ceil(s.length / 2)));
                    }
                });
            }

            if (noPunctuationAtClosingQuote && !/\[.*[。、]+\]\(.*\)/g.test(text)) {
                reportMatches({
                    pattern: /[。、]+(?=[」』】〉》）\)”"’'］\]〕｝\}＞>])/g,
                    message: "句読点(。、)が閉じ括弧の直前に存在しています",
                    indexer: function indexer(range) {
                        return range[1] - 1;
                    },
                    fixer: function fixer(range) {
                        return _fixer.removeRange(range);
                    }
                });
            }

            if (appropriateUseOfMinusSign) {
                reportMatches({
                    pattern: /−(?![0-9０１２３４５６７８９〇一二三四五六七八九十百千]|[.．][0-9０-９])/g,
                    message: "マイナス記号(−)の直後が数字ではありません",
                    fixer: function fixer(range, s) {
                        return _fixer.replaceTextRange(range, "ー");
                    }
                });
            }

            if (typeof maxArabicNumeralDigits === "number") {
                var _textForNumbers = textForNumbers(node, text, Syntax, definitions),
                    source = _textForNumbers.source,
                    splitStarts = _textForNumbers.splitStarts;

                reportMatches({
                    source: source,
                    pattern: /[.．]?[0-9０-９]+(?:[,，.．][0-9０-９]+)*/g,
                    test: function test(s) {
                        var integer = s.split(/[.．]/, 1)[0];
                        if (/^[0-9０-９]{1,3}(?:[,，][0-9０-９]{3})+$/.test(integer) && integer.replace(/[,，]/g, "").length > maxArabicNumeralDigits) return true;
                        return s.split(/[,，.．]/).some(function (part) {
                            return part.length > maxArabicNumeralDigits;
                        });
                    },
                    message: maxArabicNumeralDigits + "\u6841\u3092\u8D85\u3048\u308B\u30A2\u30E9\u30D3\u30A2\u6570\u5B57\u304C\u4F7F\u308F\u308C\u3066\u3044\u307E\u3059",
                    fixer: function fixer(range, s) {
                        // 桁区切りや列挙、複数の小数点、既存の位がある場合は指摘だけにする。
                        var _s$split = s.split(/[.．]/),
                            _s$split2 = _slicedToArray(_s$split, 3),
                            integer = _s$split2[0],
                            fraction = _s$split2[1],
                            extra = _s$split2[2];

                        var hasUnit = /^[\s*_~]*[十拾百佰陌千仟阡万萬億兆京垓]/.test(source.slice(range[1]));
                        // 後続の表示内容が検査対象外なら「万」などが含まれるか判断できない。
                        var next = text.slice(range[1]).search(/[^\s*_~.,．，]/);
                        var hiddenUnit = next >= 0 && source[range[1] + next] === " " && /[\[!&<`]/.test(text[range[1] + next]);
                        if (/[,，]/.test(s) || extra || hasUnit || hiddenUnit || splitStarts.has(range[0]) || isSplitNumber(text, range)) return null;
                        // 整数部がない場合、文末のピリオドと区別できなければ修正しない。
                        if (!integer && range[0] > 0 && !/[\s*_~+＋−=＝:：、,，(（\[［「『-]/.test(text[range[0] - 1])) return null;
                        return _fixer.replaceTextRange(range, toKanjiNumber(s, integer, fraction));
                    }
                });
            }
            resolve();
        });
    }), _ref6;
}

exports.default = {
    linter: reporter,
    fixer: reporter
};
//# sourceMappingURL=general-novel-style.js.map