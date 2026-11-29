use swc_ecma_ast::{Function, FunctionBody, Ident, Pat};

use crate::convert_ast::annotations::AnnotationKind;
use crate::convert_ast::converter::ast_constants::{
  FUNCTION_DECLARATION_ANNOTATIONS_OFFSET, FUNCTION_DECLARATION_BODY_OFFSET,
  FUNCTION_DECLARATION_ID_OFFSET, FUNCTION_DECLARATION_PARAMS_OFFSET,
  FUNCTION_DECLARATION_RESERVED_BYTES, FUNCTION_DECLARATION_SCOPE_OFFSET_OFFSET,
  NODE_TYPE_ID_FUNCTION_DECLARATION, NODE_TYPE_ID_FUNCTION_EXPRESSION, TYPE_FUNCTION_DECLARATION,
};
use crate::convert_ast::converter::{convert_annotation, AstConverter, DeclarationKind, ScopeType};
use crate::store_function_declaration_flags;

impl AstConverter<'_> {
  pub(crate) fn convert_function(
    &mut self,
    function: &Function,
    node_type: &[u8; 4],
    identifier: Option<&Ident>,
  ) {
    let parameters: Vec<&Pat> = function.params.iter().map(|param| &param.pat).collect();
    self.store_function_node(
      node_type,
      function.span.lo.0 - 1,
      function.span.hi.0 - 1,
      function.is_async,
      function.is_generator,
      identifier,
      &parameters,
      function.body.as_ref().unwrap(),
      true,
    );
  }

  #[allow(clippy::too_many_arguments)]
  pub(crate) fn store_function_node(
    &mut self,
    node_type: &[u8; 4],
    start: u32,
    end: u32,
    is_async: bool,
    is_generator: bool,
    identifier: Option<&Ident>,
    parameters: &[&Pat],
    body: &FunctionBody,
    observe_annotations: bool,
  ) {
    let is_declaration = node_type == &TYPE_FUNCTION_DECLARATION;
    let walk_entry = if is_declaration {
      self.on_node_enter::<NODE_TYPE_ID_FUNCTION_DECLARATION>()
    } else {
      self.on_node_enter::<NODE_TYPE_ID_FUNCTION_EXPRESSION>()
    };
    let end_position =
      self.add_type_and_explicit_start(node_type, start, FUNCTION_DECLARATION_RESERVED_BYTES);
    // flags
    store_function_declaration_flags!(
      self,
      end_position,
      async => is_async,
      generator => is_generator
    );
    // annotations
    if observe_annotations {
      let annotations = self
        .index_converter
        .take_collected_annotations(AnnotationKind::NoSideEffects);
      if !annotations.is_empty() {
        self.convert_item_list(
          &annotations,
          end_position + FUNCTION_DECLARATION_ANNOTATIONS_OFFSET,
          |ast_converter, annotation| {
            convert_annotation(&mut ast_converter.buffer, annotation);
            true
          },
        );
      }
    }
    // id
    // A FunctionDeclaration name binds in the parent/current lexical scope, so
    // the FunctionScope is pushed only after the id is recorded. A
    // FunctionExpression name binds in the function's own FunctionScope, so the
    // scope is pushed first.
    // The id node is converted next, in either branch.
    let name_position = identifier.map_or(0, |_| self.next_node_position());
    let scope_start_position = self.node_start_position(end_position);
    if !is_declaration {
      self.push_scope(
        ScopeType::Function,
        end_position + FUNCTION_DECLARATION_SCOPE_OFFSET_OFFSET,
        scope_start_position,
        end_position,
        name_position,
      );
    }
    if let Some(ident) = identifier {
      self.update_reference_position(end_position + FUNCTION_DECLARATION_ID_OFFSET);
      self.with_declaration_kind(DeclarationKind::Lexical, |ast_converter| {
        ast_converter.convert_identifier(ident);
      });
    }
    if is_declaration {
      self.push_scope(
        ScopeType::Function,
        end_position + FUNCTION_DECLARATION_SCOPE_OFFSET_OFFSET,
        scope_start_position,
        end_position,
        name_position,
      );
    }
    // params
    self.with_declaration_kind(DeclarationKind::Lexical, |ast_converter| {
      ast_converter.convert_item_list(
        parameters,
        end_position + FUNCTION_DECLARATION_PARAMS_OFFSET,
        |ast_converter, param| {
          ast_converter.convert_pattern(param);
          true
        },
      );
    });
    // body
    self.update_reference_position(end_position + FUNCTION_DECLARATION_BODY_OFFSET);
    self.store_block_statement(body, true, true);
    // end
    self.add_explicit_end(end_position, end);
    self.pop_scope();
    self.on_node_exit(walk_entry);
  }
}
