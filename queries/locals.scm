(block) @local.scope

(function_declaration
  name: (identifier) @local.definition)

(parameter
  name: (identifier) @local.definition)

(variable_declarator
  name: (identifier) @local.definition)

(pointer_declarator
  name: (identifier) @local.definition)

(bitfield_field
  name: (identifier) @local.definition)

(identifier) @local.reference
