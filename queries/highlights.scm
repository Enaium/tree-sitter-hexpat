; ImHex Pattern Language (PatternLanguage) highlights

; ---------------------------------------------------------------------------
; Comments, preprocessor, literals
; ---------------------------------------------------------------------------

(comment) @comment

[
  (preproc_include)
  (preproc_define)
  (preproc_undef)
  (preproc_ifdef)
  (preproc_ifndef)
  (preproc_endif)
  (preproc_error)
  (preproc_pragma)
] @keyword.directive

(preproc_include) @keyword.import

(number) @number
(float_constant) @number
(string) @string
(char_literal) @character
(boolean_literal) @boolean
(null) @constant.builtin

; ---------------------------------------------------------------------------
; Keywords and built-in identifiers
; ---------------------------------------------------------------------------

; Fallback for identifiers; more specific patterns below override it.
(identifier) @variable

[
  "if"
  "else"
  "while"
  "for"
  "match"
  "try"
  "catch"
  "break"
  "continue"
] @keyword.control

"return" @keyword.return

[
  "struct"
  "union"
  "enum"
  "bitfield"
] @keyword.type

"fn" @keyword.function

[
  "using"
  "namespace"
] @keyword

[
  "import"
  "from"
] @keyword.import

"as" @keyword.operator

[
  "ref"
  "const"
  "in"
  "out"
  "le"
  "be"
  "unsigned"
  "signed"
  "padding"
] @keyword.modifier

[
  "addressof"
  "sizeof"
  "typenameof"
] @function.builtin

(dollar) @variable.builtin
(this) @variable.builtin
(parent) @variable.builtin

(macro_statement
  (identifier) @constant.macro)

(macro_statement
  (qualified_identifier
    (identifier) @constant.macro))

; ---------------------------------------------------------------------------
; Types and declarations
; ---------------------------------------------------------------------------

(builtin_type) @type.builtin

(type
  name: (identifier) @type)

(type
  name: (qualified_identifier
    (identifier) @type))

(struct_declaration
  name: (identifier) @type.definition)

(union_declaration
  name: (identifier) @type.definition)

(enum_declaration
  name: (identifier) @type.definition)

(bitfield_declaration
  name: (identifier) @type.definition)

(using_declaration
  name: (identifier) @type.definition)

(namespace_declaration
  name: (identifier) @namespace)

(namespace_declaration
  name: (qualified_identifier
    (identifier) @namespace))

(template_parameter
  name: (identifier) @type.parameter)

(enum_entry
  name: (identifier) @constant)

(bitfield_field
  name: (identifier) @variable)

(function_declaration
  name: (identifier) @function.definition)

(parameter
  name: (identifier) @variable.parameter)

(variable_declarator
  name: (identifier) @variable)

(pointer_declarator
  name: (identifier) @variable)

; ---------------------------------------------------------------------------
; Calls, members, attributes
; ---------------------------------------------------------------------------

(call_expression
  function: (identifier) @function.call)

(call_expression
  function: (qualified_identifier
    (identifier) @function.call))

(member_expression
  property: (identifier) @property)

(attribute_item
  name: (identifier) @attribute)

(attribute_item
  name: (qualified_identifier
    (identifier) @attribute))

(match_pattern
  "_" @constant.builtin)

; ---------------------------------------------------------------------------
; Operators and punctuation
; ---------------------------------------------------------------------------

[
  "+"
  "-"
  "*"
  "/"
  "%"
  "&"
  "|"
  "^"
  "~"
  "!"
  "=="
  "!="
  "<"
  ">"
  "<="
  ">="
  "&&"
  "||"
  "^^"
  "="
  "+="
  "-="
  "*="
  "/="
  "%="
  "&="
  "|="
  "^="
  "<<="
  ">>="
  "?"
  ":"
  "@"
] @operator

"..." @punctuation.special

[
  "::"
  "."
  ","
  ";"
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
  "[["
  "{"
  "}"
] @punctuation.bracket
