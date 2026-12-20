const commaSep1 = rule => seq(rule, repeat(seq(',', rule)));
const commaSep = rule => optional(commaSep1(rule));

module.exports = grammar({
  name: 'hexpat',

  extras: $ => [/\s/, $.comment, $.preproc_directive],

  word: $ => $.identifier,

  conflicts: $ => [
    [$._rvalue_base, $._name],
    [$.type],
    [$.binary_expression],
    [$.binary_expression_no_pipe],
    [$.binary_expression_template],
  ],

  rules: {
    program: $ => repeat($._statement),

    /* ------------------------------------------------------------------ */
    /* Preprocessor and comments                                           */
    /* ------------------------------------------------------------------ */

    comment: $ => token(choice(
      seq('//', /[^\r\n]*/),
      /\/\*[^*]*\*+([^/*][^*]*\*+)*\//,
    )),

    // Directives occupy a whole line in the Pattern Language lexer.
    preproc_directive: $ => choice(
      $.preproc_include,
      $.preproc_define,
      $.preproc_undef,
      $.preproc_ifdef,
      $.preproc_ifndef,
      $.preproc_endif,
      $.preproc_error,
      $.preproc_pragma,
    ),

    preproc_include: $ => token(/#include[^\r\n]*/),
    preproc_define: $ => token(/#define[^\r\n]*/),
    preproc_undef: $ => token(/#undef[^\r\n]*/),
    preproc_ifdef: $ => token(/#ifdef[^\r\n]*/),
    preproc_ifndef: $ => token(/#ifndef[^\r\n]*/),
    preproc_endif: $ => token(/#endif[^\r\n]*/),
    preproc_error: $ => token(/#error[^\r\n]*/),
    preproc_pragma: $ => token(/#pragma[^\r\n]*/),

    /* ------------------------------------------------------------------ */
    /* Statements                                                          */
    /* ------------------------------------------------------------------ */

    _statement: $ => choice(
      $.using_declaration,
      $.import_declaration,
      $.struct_declaration,
      $.union_declaration,
      $.enum_declaration,
      $.bitfield_declaration,
      $.function_declaration,
      $.namespace_declaration,
      $.variable_declaration,
      $.bitfield_field,
      $.padding_declaration,
      $.macro_statement,
      $.assignment_statement,
      $.call_statement,
      $.if_statement,
      $.match_statement,
      $.try_statement,
      $.while_statement,
      $.for_statement,
      $.return_statement,
      $.break_statement,
      $.continue_statement,
      ';',
    ),

    block: $ => seq('{', repeat($._statement), '}'),

    // Preprocessor macros expand before parsing; a macro that expands to one or
    // more statements is encountered as a bare name in the raw source.
    macro_statement: $ => prec(-1, $._name),

    /* ------------------------------------------------------------------ */
    /* Declarations                                                        */
    /* ------------------------------------------------------------------ */

    using_declaration: $ => seq(
      'using',
      field('name', $.identifier),
      optional($.template_parameter_list),
      // A `using` declaration may also be a forward declaration without `=`.
      optional(seq('=', field('type', $.type))),
      optional($.attribute),
      ';',
    ),

    import_declaration: $ => seq(
      'import',
      choice(
        seq('*', 'from', field('path', $._import_path), 'as', field('alias', $._name)),
        seq(field('path', $._import_path), optional(seq('as', field('alias', $._name)))),
      ),
      ';',
    ),

    _import_path: $ => choice(
      $.string,
      seq($.identifier, repeat(seq('.', $.identifier))),
    ),

    template_parameter_list: $ => seq(
      '<',
      commaSep1($.template_parameter),
      '>',
    ),

    template_parameter: $ => choice(
      seq('auto', field('name', $.identifier)),
      field('name', $.identifier),
    ),

    template_argument_list: $ => seq(
      '<',
      commaSep1($.template_argument),
      '>',
    ),

    template_argument: $ => choice(
      $.type,
      $._template_expression,
    ),

    struct_declaration: $ => seq(
      'struct',
      field('name', $.identifier),
      optional($.template_parameter_list),
      optional(seq(':', commaSep1(field('base', $.type)))),
      field('body', $.block),
      optional($.attribute),
      ';',
    ),

    union_declaration: $ => seq(
      'union',
      field('name', $.identifier),
      optional($.template_parameter_list),
      field('body', $.block),
      optional($.attribute),
      ';',
    ),

    enum_declaration: $ => seq(
      'enum',
      field('name', $.identifier),
      ':',
      field('type', $.type),
      $.enum_body,
      optional($.attribute),
      ';',
    ),

    enum_body: $ => seq(
      '{',
      optional(seq(
        $.enum_entry,
        repeat(seq(',', $.enum_entry)),
        optional(','),
      )),
      '}',
    ),

    enum_entry: $ => seq(
      field('name', $.identifier),
      optional(seq('=', field('value', $._expression))),
      optional(seq('...', field('end', $._expression))),
    ),

    bitfield_declaration: $ => seq(
      'bitfield',
      field('name', $.identifier),
      optional($.template_parameter_list),
      field('body', $.block),
      optional($.attribute),
      ';',
    ),

    function_declaration: $ => seq(
      'fn',
      field('name', $.identifier),
      field('parameters', $.parameter_list),
      field('body', $.block),
      optional($.attribute),
      ';',
    ),

    parameter_list: $ => seq(
      '(',
      optional(commaSep1($.parameter)),
      ')',
    ),

    parameter: $ => choice(
      seq('auto', '...', field('name', $.identifier)),
      seq(
        field('type', $.type),
        optional(field('name', $.identifier)),
        optional(seq('=', field('default', $._expression))),
      ),
    ),

    namespace_declaration: $ => seq(
      'namespace',
      optional('auto'),
      field('name', $._name),
      field('body', $.block),
    ),

    variable_declaration: $ => seq(
      optional('const'),
      field('type', $.type),
      choice(
        seq(
          field('declarator', $.variable_declarator),
          repeat(seq(',', field('declarator', $.variable_declarator))),
          optional($.attribute),
          ';',
        ),
        seq(
          field('declarator', $.pointer_declarator),
          optional($.attribute),
          ';',
        ),
        seq(
          optional(field('placement', $.placement_clause)),
          optional($.attribute),
          ';',
        ),
      ),
    ),

    variable_declarator: $ => seq(
      field('name', $.identifier),
      optional($.array_suffix),
      optional(choice(
        $.placement_clause,
        seq('=', field('value', choice($._expression, $.array_initializer))),
        seq('in', optional(seq('=', field('default', $._expression)))),
        'out',
        seq(':', field('bit_size', $._expression)),
      )),
    ),

    pointer_declarator: $ => seq(
      '*',
      field('name', $.identifier),
      optional($.array_suffix),
      ':',
      field('pointed_type', $.type),
      optional($.placement_clause),
    ),

    placement_clause: $ => seq(
      '@',
      field('offset', $._expression),
      optional(seq('in', field('section', $._expression))),
    ),

    array_suffix: $ => seq(
      '[',
      optional(choice(
        seq('while', '(', field('condition', $._expression), ')'),
        field('size', $._expression),
      )),
      ']',
    ),

    array_initializer: $ => seq(
      '{',
      optional(seq($._expression, repeat(seq(',', $._expression)))),
      '}',
    ),

    bitfield_field: $ => seq(
      choice(
        seq(optional('unsigned'), field('name', $.identifier)),
        seq('signed', field('name', $.identifier)),
        'padding',
      ),
      ':',
      field('size', $._expression),
      optional($.attribute),
      ';',
    ),

    padding_declaration: $ => seq(
      'padding',
      '[',
      choice(
        seq('while', '(', field('condition', $._expression), ')'),
        field('size', $._expression),
      ),
      ']',
      optional($.attribute),
      ';',
    ),

    /* ------------------------------------------------------------------ */
    /* Attributes                                                          */
    /* ------------------------------------------------------------------ */

    attribute: $ => seq(
      '[[',
      commaSep1($.attribute_item),
      ']',
      ']',
    ),

    attribute_item: $ => seq(
      field('name', $._name),
      optional(field('arguments', $.argument_list)),
    ),

    /* ------------------------------------------------------------------ */
    /* Types                                                               */
    /* ------------------------------------------------------------------ */

    type: $ => seq(
      optional('ref'),
      optional($._endian),
      choice(
        $.builtin_type,
        seq(field('name', $._name), optional($.template_argument_list)),
      ),
    ),

    _endian: $ => choice('le', 'be'),

    builtin_type: $ => choice(
      'auto',
      'any',
      'u8',
      'u16',
      'u24',
      'u32',
      'u48',
      'u64',
      'u96',
      'u128',
      's8',
      's16',
      's24',
      's32',
      's48',
      's64',
      's96',
      's128',
      'float',
      'double',
      'bool',
      'char',
      'char16',
      'str',
    ),

    /* ------------------------------------------------------------------ */
    /* Control flow                                                        */
    /* ------------------------------------------------------------------ */

    if_statement: $ => prec.right(seq(
      'if',
      '(',
      field('condition', $._expression),
      ')',
      field('consequence', $._body),
      optional(seq('else', field('alternative', $._body))),
    )),

    _body: $ => choice($.block, $._statement),

    while_statement: $ => seq(
      'while',
      '(',
      field('condition', $._expression),
      ')',
      field('body', $._body),
    ),

    for_statement: $ => seq(
      'for',
      '(',
      field('initializer', $._for_clause),
      ',',
      field('condition', $._expression),
      ',',
      field('update', $._for_clause),
      ')',
      field('body', $._body),
    ),

    _for_clause: $ => choice(
      $.variable_declaration_no_semicolon,
      $.assignment_statement_no_semicolon,
      $.call_expression,
    ),

    variable_declaration_no_semicolon: $ => seq(
      optional('const'),
      field('type', $.type),
      field('declarator', $.variable_declarator),
    ),

    match_statement: $ => seq(
      'match',
      '(',
      optional(commaSep1(field('condition', $._expression))),
      ')',
      $.match_body,
    ),

    match_body: $ => seq(
      '{',
      repeat($.match_case),
      '}',
    ),

    match_case: $ => seq(
      '(',
      commaSep1($.match_pattern),
      ')',
      ':',
      field('body', $._body),
    ),

    match_pattern: $ => choice(
      '_',
      seq($._match_value, repeat(seq('|', $._match_value))),
    ),

    _match_value: $ => choice(
      $._expression_no_pipe,
      seq(
        prec(1, seq($._expression_no_pipe, '...', $._expression_no_pipe)),
      ),
    ),

    try_statement: $ => seq(
      'try',
      field('body', $.block),
      optional(seq('catch', field('handler', $.block))),
    ),

    return_statement: $ => seq(
      'return',
      optional(field('value', $._expression)),
      optional($.attribute),
      ';',
    ),

    break_statement: $ => seq('break', optional($.attribute), ';'),
    continue_statement: $ => seq('continue', optional($.attribute), ';'),

    /* ------------------------------------------------------------------ */
    /* Assignments and calls                                               */
    /* ------------------------------------------------------------------ */

    assignment_statement: $ => seq(
      field('left', $._lvalue),
      field('operator', $.assignment_operator),
      field('right', $._expression),
      optional($.attribute),
      ';',
    ),

    assignment_statement_no_semicolon: $ => seq(
      field('left', $._lvalue),
      field('operator', $.assignment_operator),
      field('right', $._expression),
    ),

    _lvalue: $ => $._rvalue_expression,

    assignment_operator: $ => choice(
      '=',
      '+=',
      '-=',
      '*=',
      '/=',
      '%=',
      '&=',
      '|=',
      '^=',
      '<<=',
      '>>=',
    ),

    call_statement: $ => seq(
      field('call', $.call_expression),
      optional($.attribute),
      ';',
    ),

    /* ------------------------------------------------------------------ */
    /* Expressions                                                         */
    /* ------------------------------------------------------------------ */

    _expression: $ => choice(
      $._primary_expression,
      $.unary_expression,
      $.binary_expression,
      $.ternary_expression,
      $.reinterpret_expression,
      $.cast_expression,
    ),

    unary_expression: $ => prec.right(13, seq(
      field('operator', choice('+', '-', '!', '~')),
      field('operand', $._expression),
    )),

    binary_expression: $ => choice(
      prec.left(2, seq(field('left', $._expression), '||', field('right', $._expression))),
      prec.left(3, seq(field('left', $._expression), '^^', field('right', $._expression))),
      prec.left(4, seq(field('left', $._expression), '&&', field('right', $._expression))),
      prec.left(5, seq(field('left', $._expression), choice('==', '!='), field('right', $._expression))),
      prec.left(6, seq(field('left', $._expression), choice('<', '>', '<=', '>='), field('right', $._expression))),
      prec.left(7, seq(field('left', $._expression), '|', field('right', $._expression))),
      prec.left(8, seq(field('left', $._expression), '^', field('right', $._expression))),
      prec.left(9, seq(field('left', $._expression), '&', field('right', $._expression))),
      prec.left(10, seq(
        field('left', $._expression),
        choice(seq('<', '<'), seq('>', '>')),
        field('right', $._expression),
      )),
      prec.left(11, seq(field('left', $._expression), choice('+', '-'), field('right', $._expression))),
      prec.left(12, seq(field('left', $._expression), choice('*', '/', '%'), field('right', $._expression))),
    ),

    ternary_expression: $ => prec.right(1, seq(
      field('condition', $._expression),
      '?',
      field('consequence', $._expression),
      ':',
      field('alternative', $._expression),
    )),

    reinterpret_expression: $ => prec.left(14, seq(
      field('value', $._expression),
      'as',
      field('type', $.type),
    )),

    cast_expression: $ => prec(15, seq(
      optional('ref'),
      optional($._endian),
      field('type', $.builtin_type),
      '(',
      field('value', $._expression),
      ')',
    )),

    _rvalue_expression: $ => choice(
      $._rvalue_base,
      $.member_expression,
      $.subscript_expression,
    ),

    _rvalue_base: $ => choice(
      $.identifier,
      $.qualified_identifier,
      $.this,
      $.parent,
      $.dollar,
      $.null,
    ),

    member_expression: $ => prec.left(15, seq(
      field('object', $._rvalue_expression),
      '.',
      field('property', choice($.identifier, 'parent')),
    )),

    subscript_expression: $ => prec.left(15, seq(
      field('object', $._rvalue_expression),
      '[',
      field('index', $._expression),
      ']',
    )),

    _primary_expression: $ => choice(
      $._rvalue_expression,
      $.boolean_literal,
      $.float_constant,
      $.number,
      $.string,
      $.char_literal,
      $.parenthesized_expression,
      $.type_operator,
      $.call_expression,
      $.user_defined_literal,
    ),

    parenthesized_expression: $ => seq('(', $._expression, ')'),

    call_expression: $ => seq(
      field('function', $._name),
      field('arguments', $.argument_list),
    ),

    argument_list: $ => seq(
      '(',
      optional(commaSep1($._expression)),
      ')',
    ),

    user_defined_literal: $ => seq(
      choice($.number, $.string, $.char_literal),
      field('function', $._name),
      optional($.argument_list),
    ),

    type_operator: $ => seq(
      choice('addressof', 'sizeof', 'typenameof'),
      '(',
      choice(
        field('value', $._expression),
        field('type', $.type),
      ),
      ')',
    ),

    /* ------------------------------------------------------------------ */
    /* Template-argument expression (stops at top-level `>`)               */
    /* ------------------------------------------------------------------ */

    _template_expression: $ => choice(
      $._primary_expression,
      $.unary_expression_template,
      $.binary_expression_template,
      $.ternary_expression_template,
      $.reinterpret_expression_template,
      $.cast_expression,
    ),

    unary_expression_template: $ => prec.right(13, seq(
      choice('+', '-', '!', '~'),
      $._template_expression,
    )),

    binary_expression_template: $ => choice(
      prec.left(2, seq($._template_expression, '||', $._template_expression)),
      prec.left(3, seq($._template_expression, '^^', $._template_expression)),
      prec.left(4, seq($._template_expression, '&&', $._template_expression)),
      prec.left(5, seq($._template_expression, choice('==', '!='), $._template_expression)),
      prec.left(6, seq($._template_expression, choice('<', '<='), $._template_expression)),
      prec.left(7, seq($._template_expression, '|', $._template_expression)),
      prec.left(8, seq($._template_expression, '^', $._template_expression)),
      prec.left(9, seq($._template_expression, '&', $._template_expression)),
      prec.left(10, seq($._template_expression, seq('<', '<'), $._template_expression)),
      prec.left(11, seq($._template_expression, choice('+', '-'), $._template_expression)),
      prec.left(12, seq($._template_expression, choice('*', '/', '%'), $._template_expression)),
    ),

    ternary_expression_template: $ => prec.right(1, seq(
      $._template_expression,
      '?',
      $._template_expression,
      ':',
      $._template_expression,
    )),

    reinterpret_expression_template: $ => prec.left(14, seq(
      $._template_expression,
      'as',
      field('type', $.type),
    )),

    /* ------------------------------------------------------------------ */
    /* Match-range expression (no top-level `|`, which separates cases)    */
    /* ------------------------------------------------------------------ */

    _expression_no_pipe: $ => choice(
      $._primary_expression,
      $.unary_expression_no_pipe,
      $.binary_expression_no_pipe,
      $.ternary_expression_no_pipe,
      $.reinterpret_expression_no_pipe,
      $.cast_expression,
    ),

    unary_expression_no_pipe: $ => prec.right(13, seq(
      choice('+', '-', '!', '~'),
      $._expression_no_pipe,
    )),

    binary_expression_no_pipe: $ => choice(
      prec.left(2, seq($._expression_no_pipe, '||', $._expression_no_pipe)),
      prec.left(3, seq($._expression_no_pipe, '^^', $._expression_no_pipe)),
      prec.left(4, seq($._expression_no_pipe, '&&', $._expression_no_pipe)),
      prec.left(5, seq($._expression_no_pipe, choice('==', '!='), $._expression_no_pipe)),
      prec.left(6, seq($._expression_no_pipe, choice('<', '>', '<=', '>='), $._expression_no_pipe)),
      prec.left(8, seq($._expression_no_pipe, '^', $._expression_no_pipe)),
      prec.left(9, seq($._expression_no_pipe, '&', $._expression_no_pipe)),
      prec.left(10, seq(
        $._expression_no_pipe,
        choice(seq('<', '<'), seq('>', '>')),
        $._expression_no_pipe,
      )),
      prec.left(11, seq($._expression_no_pipe, choice('+', '-'), $._expression_no_pipe)),
      prec.left(12, seq($._expression_no_pipe, choice('*', '/', '%'), $._expression_no_pipe)),
    ),

    ternary_expression_no_pipe: $ => prec.right(1, seq(
      $._expression_no_pipe,
      '?',
      $._expression_no_pipe,
      ':',
      $._expression_no_pipe,
    )),

    reinterpret_expression_no_pipe: $ => prec.left(14, seq(
      $._expression_no_pipe,
      'as',
      field('type', $.type),
    )),

    /* ------------------------------------------------------------------ */
    /* Names, literals                                                     */
    /* ------------------------------------------------------------------ */

    _name: $ => choice(
      $.identifier,
      $.qualified_identifier,
    ),

    identifier: $ => /[A-Za-z_][A-Za-z0-9_]*/,

    qualified_identifier: $ => seq(
      field('scope', $.identifier),
      repeat1(seq('::', field('name', $.identifier))),
    ),

    this: $ => 'this',
    parent: $ => 'parent',
    dollar: $ => '$',
    null: $ => 'null',

    boolean_literal: $ => choice('true', 'false'),
    float_constant: $ => choice('nan', 'inf'),

    number: $ => token(choice(
      /0[xX][0-9a-fA-F']+(\.[0-9a-fA-F']*)?([pP][+-]?[0-9']+)?[fFdD]?/,
      /0[xX][0-9a-fA-F']+[uU]?/,
      /0[bB][01']+[uU]?/,
      /0[oO][0-7']+[uU]?/,
      /[0-9][0-9']*\.[0-9']*([eE][+-]?[0-9']+)?[fFdD]?/,
      /[0-9][0-9']*[eE][+-]?[0-9']+[fFdD]?/,
      /[0-9][0-9']*[fFdD]/,
      /[0-9][0-9']*[uU]?/,
    )),

    string: $ => token(/"(?:[^"\\\r\n]|\\[^\r\n])*"/),

    char_literal: $ => token(/'([^\\\r\n]|\\(x[0-9a-fA-F]{2}|u[0-9a-fA-F]{4}|U[0-9a-fA-F]{8}|[^\r\n]))'/),
  },
});
