# tree-sitter-hexpat

[Tree-sitter](https://tree-sitter.github.io/) grammar for the **ImHex Pattern
Language** (PatternLanguage), the language used by
[ImHex Patterns](https://github.com/WerWolv/ImHex-Patterns) (`.hexpat`,
`.pat`, `.hexinc`).

References:

- [WerWolv/PatternLanguage](https://github.com/WerWolv/PatternLanguage) —
  lexer/parser implementation and language semantics
- [WerWolv/ImHex-Patterns](https://github.com/WerWolv/ImHex-Patterns) —
  pattern library used as the integration test corpus

## Supported syntax

- Preprocessor directives: `#include`, `#define`, `#undef`, `#ifdef`,
  `#ifndef`, `#endif`, `#error`, `#pragma`
- Comments (`//`, `/* ... */`) and documentation comments (`///`, `/** ... */`,
  `/*! ... */`)
- Imports (`import std.mem;`, `import * from fs.fat32 as FAT32;`)
- Namespaces (`namespace auto std::mem { ... }`)
- Structs, unions, enums (including ranges), bitfields, template parameters
  and template instantiation, struct inheritance
- `using` aliases and forward declarations, attributes (`[[...]]`)
- Pattern variables, arrays (`[]`, `[size]`, `[while(cond)]`), placements
  (`@ offset in section`), pointers (`*p : u32`), pointer arrays, in/out
  variables, anonymous variables, array initializers
- Functions with `ref`, `auto`, variadic (`auto ... args`) and default
  parameters; `const` locals
- Control flow: `if`/`else`, `while`, `for (init, cond, update)`, `match`
  (alternation `|`, ranges `...`, wildcard `_`), `try`/`catch`, `return`,
  `break`, `continue`
- Expressions with PatternLanguage precedence, ternary `?:`, endian casts
  (`le u32(x)`), `as` casts, `addressof`/`sizeof`/`typenameof`, `$`, `parent`,
  `this`, `null`, literals (hex, binary, octal, floats, digit separators,
  characters with escapes, strings)
- Statement macros in raw source (`DECODERET`-style bare macro names)

The grammar parses raw source without running the preprocessor. Directives are
tokens on their own lines, so code inside conditional blocks and unexpanded
macro names are still parsed. Template value arguments use a template-mode
expression that stops at a top-level `>`, which allows nested template
arguments such as `Array<Color<true>, 4>` and `Foo<Bar<u32>>`.

## Usage

### Tree-sitter CLI

```sh
tree-sitter generate
tree-sitter parse path/to/file.hexpat
```

### Node.js

```js
const Parser = require("tree-sitter");
const Hexpat = require("tree-sitter-hexpat");

const parser = new Parser();
parser.setLanguage(Hexpat);

const tree = parser.parse(`
struct Header {
    u32 magic;
    u8 version;
};

Header header @ 0x00;
`);

console.log(tree.rootNode.toString());
```

### Rust

```rust
let mut parser = tree_sitter::Parser::new();
parser
    .set_language(&tree_sitter_hexpat::LANGUAGE.into())
    .unwrap();
```

### Queries

- `queries/highlights.scm` — syntax highlighting captures
- `queries/locals.scm` — local scope/definition/reference queries

## Tests

### Corpus tests

```sh
tree-sitter test
```

Covers declarations, functions/control flow, match patterns, expressions and
preprocessor/attribute syntax.

### ImHex-Patterns integration test

```sh
npm run test:patterns
# or: node scripts/test-imhex-patterns.js [path/to/ImHex-Patterns]
```

The script shallow-clones `WerWolv/ImHex-Patterns` into `.cache/ImHex-Patterns`
when no path or `IMHEX_PATTERNS_DIR` is supplied, then parses every
PatternLanguage source under `patterns/` and `includes/` (`.hexpat`, `.pat`,
`.hexinc`, and the GoldBox `.cs` patterns) and fails on any `ERROR` or `MISSING`
node. Binary test fixtures under `tests/patterns/test_data/` are intentionally
excluded.

Verified against `WerWolv/ImHex-Patterns@d2d3e7c`:

```text
Parsed 365/365 PatternLanguage files from ImHex-Patterns (6 .cs, 1 .hexinc, 312 .hexpat, 46 .pat) — no errors.
```

## License

MIT
