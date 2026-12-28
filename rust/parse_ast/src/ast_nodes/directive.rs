use swc_ecma_ast::{ExprStmt, Str};

use crate::convert_ast::converter::AstConverter;
use crate::store_directive;

impl AstConverter<'_> {
  pub(crate) fn store_directive(&mut self, expression_statement: &ExprStmt, directive: &Str) {
    store_directive!(
      self,
      span => expression_statement.span,
      directive => get_directive_source(directive),
      expression => [expression_statement.expr, convert_expression]
    );
  }
}

fn get_directive_source(directive: &Str) -> &str {
  directive
    .raw
    .as_ref()
    .map_or("", |raw| &raw[1..raw.len() - 1])
}
