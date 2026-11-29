use swc_ecma_ast::{ArrowExpr, ArrowFunctionBody};

use crate::convert_ast::annotations::AnnotationKind;
use crate::convert_ast::converter::ast_constants::{
  ARROW_FUNCTION_EXPRESSION_ANNOTATIONS_OFFSET, ARROW_FUNCTION_EXPRESSION_BODY_OFFSET,
  ARROW_FUNCTION_EXPRESSION_PARAMS_OFFSET, ARROW_FUNCTION_EXPRESSION_RESERVED_BYTES,
  ARROW_FUNCTION_EXPRESSION_SCOPE_OFFSET_OFFSET, NODE_TYPE_ID_ARROW_FUNCTION_EXPRESSION,
  TYPE_ARROW_FUNCTION_EXPRESSION,
};
use crate::convert_ast::converter::{convert_annotation, AstConverter, DeclarationKind, ScopeType};
use crate::store_arrow_function_expression_flags;

impl AstConverter<'_> {
  pub(crate) fn store_arrow_function_expression(&mut self, arrow_expression: &ArrowExpr) {
    let walk_entry = self.on_node_enter::<NODE_TYPE_ID_ARROW_FUNCTION_EXPRESSION>();
    let end_position = self.add_type_and_start(
      &TYPE_ARROW_FUNCTION_EXPRESSION,
      &arrow_expression.span,
      ARROW_FUNCTION_EXPRESSION_RESERVED_BYTES,
      false,
    );
    self.push_scope(
      ScopeType::Function,
      end_position + ARROW_FUNCTION_EXPRESSION_SCOPE_OFFSET_OFFSET,
      self.node_start_position(end_position),
      end_position,
      0,
    );
    // annotations
    let annotations = self
      .index_converter
      .take_collected_annotations(AnnotationKind::NoSideEffects);
    if !annotations.is_empty() {
      self.convert_item_list(
        &annotations,
        end_position + ARROW_FUNCTION_EXPRESSION_ANNOTATIONS_OFFSET,
        |ast_converter, annotation| {
          convert_annotation(&mut ast_converter.buffer, annotation);
          true
        },
      );
    }
    // flags
    store_arrow_function_expression_flags!(
      self,
      end_position,
      async => arrow_expression.is_async,
      expression => matches!(&*arrow_expression.body, ArrowFunctionBody::Expr(_)),
      generator => arrow_expression.is_generator
    );
    // params
    self.with_declaration_kind(DeclarationKind::Lexical, |ast_converter| {
      ast_converter.convert_item_list(
        &arrow_expression.params,
        end_position + ARROW_FUNCTION_EXPRESSION_PARAMS_OFFSET,
        |ast_converter, param| {
          ast_converter.convert_pattern(param);
          true
        },
      );
    });
    // body
    self.update_reference_position(end_position + ARROW_FUNCTION_EXPRESSION_BODY_OFFSET);
    match &*arrow_expression.body {
      ArrowFunctionBody::FunctionBody(function_body) => {
        self.store_block_statement(function_body, true, true)
      }
      ArrowFunctionBody::Expr(expression) => {
        self.convert_expression(expression);
      }
    }
    // end
    self.add_end(end_position, &arrow_expression.span);
    self.pop_scope();
    self.on_node_exit(walk_entry);
  }
}
