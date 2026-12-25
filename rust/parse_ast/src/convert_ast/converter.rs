use crate::ast_nodes::call_expression::StoredCallee;
use crate::ast_nodes::variable_declaration::VariableDeclaration;
use crate::convert_ast::annotations::{AnnotationKind, AnnotationWithType};
use crate::convert_ast::converter::ast_constants::{
  ENCODED_PARENT_BIAS, NODE_DATA_BYTES_AFTER_END, NODE_DATA_OFFSET, NODE_END_OFFSET,
  NODE_PARENT_OFFSET, NODE_START_OFFSET, NODE_TYPE_OFFSET, TYPE_CLASS_EXPRESSION,
  TYPE_FUNCTION_DECLARATION, TYPE_FUNCTION_EXPRESSION, WORD_SIZE,
};

use crate::convert_ast::converter::buffer_inventory_constants::{
  BUFFER_SCOPE_POSITIONS_BYTE_OFFSET, BUFFER_SOURCEMAP_LOCATIONS_BYTE_OFFSET,
  BUFFER_WALKING_INFO_BYTE_OFFSET,
};
use crate::convert_ast::converter::string_constants::{
  STRING_NOSIDEEFFECTS, STRING_PURE, STRING_SOURCEMAP,
};
use crate::convert_ast::converter::utf16_positions::{
  ConvertedAnnotation, Utf8ToUtf16ByteIndexConverterAndAnnotationHandler,
};
use scope_constants::{
  ScopeChildField, ScopeNode, SCOPE_DECLARATIONS_OFFSET, SCOPE_DECLARATION_COUNT_OFFSET,
  SCOPE_END_OFFSET, SCOPE_KIND_OFFSET, SCOPE_NAME_POSITION_OFFSET, SCOPE_PARENT_OFFSET,
  SCOPE_START_OFFSET,
};
use sourcemap_locations::SourcemapLocations;
use swc_common::Span;
use swc_ecma_ast::{
  AssignTarget, AssignTargetPat, CallExpr, Callee, Class, ClassMember, Decl, Decorator,
  ExportSpecifier, Expr, ExprOrSpread, ForHead, ImportSpecifier, JSXAttrName, JSXAttrOrSpread,
  JSXAttrValue, JSXElementChild, JSXElementName, JSXObject, Lit, ModuleDecl, ModuleExportName,
  ModuleItem, NamedExport, ObjectPatProp, OptChainBase, ParenExpr, Pat, Program, PropName,
  PropOrSpread, SimpleAssignTarget, Stmt, VarDeclOrExpr,
};

pub(crate) mod analyze_code;
pub(crate) mod ast_constants;
mod ast_macros;
pub(crate) mod buffer_inventory_constants;
pub(crate) mod scope_constants;
mod sourcemap_locations;
pub(crate) mod string_constants;
mod utf16_positions;

const _: () = {
  assert!(NODE_TYPE_OFFSET == 0);
  assert!(NODE_PARENT_OFFSET == NODE_TYPE_OFFSET + 1);
  assert!(NODE_START_OFFSET == NODE_PARENT_OFFSET + 1);
  assert!(NODE_END_OFFSET == NODE_START_OFFSET + 1);
  assert!(NODE_DATA_OFFSET == NODE_END_OFFSET + 1);
  assert!(NODE_DATA_BYTES_AFTER_END == (NODE_DATA_OFFSET - NODE_END_OFFSET) * WORD_SIZE);
};

const WALKING_ENTRY_WORDS: usize = 3;

pub(crate) struct WalkEntry {
  pub(crate) node_buffer_position: u32,
  pub(crate) skip_to_index: u32,
  pub(crate) scope_position: u32,
}

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub(crate) enum DeclarationKind {
  Lexical,
  Var,
}

pub(crate) struct ScopeRecord {
  scope: &'static ScopeNode,
  declarations: Vec<u32>,
  scope_offset_position: usize,
  start_word_position: usize,
  end_word_position: usize,
  name_position: u32,
  parent_scope_ref_positions: Vec<usize>,
  walking_entry_indices: Vec<usize>,
}

pub(crate) struct AstConverter<'a> {
  pub(crate) buffer: Vec<u8>,
  pub(crate) code: &'a [u8],
  pub(crate) index_converter: Utf8ToUtf16ByteIndexConverterAndAnnotationHandler<'a>,
  pub(crate) walked_nodes_bitset: Option<[u64; 2]>,
  pub(crate) collect_scopes: bool,
  pub(crate) sourcemap_locations: Option<SourcemapLocations>,
  pub(crate) walking_entries: Vec<WalkEntry>,
  pub(crate) scope_stack: Vec<ScopeRecord>,
  pub(crate) scope_positions: Vec<u32>,
  pub(crate) declaration_kind: Option<DeclarationKind>,
  node_position_stack: Vec<u32>,
}

impl<'a> AstConverter<'a> {
  pub(crate) fn new(
    buffer: Vec<u8>,
    code: &'a str,
    annotations: &'a [AnnotationWithType],
    walked_nodes_bitset: Option<[u64; 2]>,
    collect_scopes: bool,
    collect_sourcemap_locations: bool,
  ) -> Self {
    let sourcemap_locations =
      collect_sourcemap_locations.then(|| SourcemapLocations::new(code.len()));
    Self {
      buffer,
      code: code.as_bytes(),
      index_converter: Utf8ToUtf16ByteIndexConverterAndAnnotationHandler::new(code, annotations),
      walked_nodes_bitset,
      collect_scopes,
      sourcemap_locations,
      walking_entries: Vec::new(),
      scope_stack: Vec::new(),
      scope_positions: Vec::new(),
      declaration_kind: None,
      node_position_stack: Vec::new(),
    }
  }

  pub(crate) fn convert_ast_to_buffer(mut self, node: &Program) -> Vec<u8> {
    self.convert_program(node);
    debug_assert!(
      self.node_position_stack.is_empty(),
      "Nodes were started but not ended"
    );

    if let Some(sourcemap_locations) = self.sourcemap_locations.take() {
      sourcemap_locations
        .append_to_buffer(&mut self.buffer, BUFFER_SOURCEMAP_LOCATIONS_BYTE_OFFSET);
    }

    // An empty section is written as well so that JS can tell a walk without
    // matches from a parse error.
    if self.walked_nodes_bitset.is_some() {
      update_reference_position(&mut self.buffer, BUFFER_WALKING_INFO_BYTE_OFFSET);
      self.buffer.extend_from_slice(
        &((self.walking_entries.len() * WALKING_ENTRY_WORDS) as u32).to_ne_bytes(),
      );
      for entry in &self.walking_entries {
        self
          .buffer
          .extend_from_slice(&entry.node_buffer_position.to_ne_bytes());
        self
          .buffer
          .extend_from_slice(&entry.skip_to_index.to_ne_bytes());
        self
          .buffer
          .extend_from_slice(&entry.scope_position.to_ne_bytes());
      }
    }

    // Scope records are written in post-order, so they are listed instead of
    // being walked.
    if self.collect_scopes {
      update_reference_position(&mut self.buffer, BUFFER_SCOPE_POSITIONS_BYTE_OFFSET);
      self
        .buffer
        .extend_from_slice(&(self.scope_positions.len() as u32).to_ne_bytes());
      for &scope_position in &self.scope_positions {
        self.buffer.extend_from_slice(&scope_position.to_ne_bytes());
      }
    }

    self.buffer.shrink_to_fit();
    self.buffer
  }

  // === walking hooks
  /// Called when entering a node. Returns Some(entry_index) if this node type is walked.
  pub(crate) fn on_node_enter<const NODE_TYPE: u32>(&mut self) -> Option<usize> {
    // Compile-time assertion
    const {
      assert!(
        NODE_TYPE < 128,
        "Node type must be less than 128 for bitset"
      )
    };

    // Check if this node type is in the bitset
    // Since NODE_TYPE is a const generic, the compiler will constant-fold these operations:
    // - (NODE_TYPE / 64) as usize  -> computed at compile time
    // - NODE_TYPE % 64             -> computed at compile time
    // - 1u64 << (compile-time value) -> computed at compile time
    self.walked_nodes_bitset.and_then(|bitset| {
      if (bitset[(NODE_TYPE / 64) as usize] & (1u64 << (NODE_TYPE % 64))) != 0 {
        let entry_index = self.walking_entries.len();
        self.walking_entries.push(WalkEntry {
          node_buffer_position: (self.buffer.len() / WORD_SIZE) as u32,
          skip_to_index: 0, // Will be updated in on_node_exit
          scope_position: 0,
        });
        if self.collect_scopes {
          if let Some(scope) = self.scope_stack.last_mut() {
            scope.walking_entry_indices.push(entry_index);
          }
        }
        Some(entry_index)
      } else {
        None
      }
    })
  }

  /// Registers an already-created walk entry with the current (top-of-stack)
  /// scope. This is only needed for the `Program` node, whose walking entry
  /// must be associated with its own `ModuleScope` rather than the (non-existent)
  /// parent scope. Must be called after the scope has been pushed.
  pub(crate) fn register_walk_entry_with_current_scope(&mut self, entry_index: Option<usize>) {
    if self.collect_scopes {
      if let (Some(index), Some(scope)) = (entry_index, self.scope_stack.last_mut()) {
        scope.walking_entry_indices.push(index);
      }
    }
  }

  /// The scope spans the node that is currently converted, starting after the
  /// children in `scope.enclosing_scope_children` that are evaluated in the
  /// enclosing scope. `name_position` is the buffer position of the identifier
  /// naming the scope.
  pub(crate) fn push_scope(&mut self, scope: &'static ScopeNode, name_position: u32) {
    if self.collect_scopes {
      let node_position = *self
        .node_position_stack
        .last()
        .expect("A scope can only be pushed while its node is converted")
        as usize;
      let end_word_position = (node_position + NODE_END_OFFSET) * WORD_SIZE;
      let start_word_position = self.get_scope_start_position(
        node_position,
        end_word_position,
        scope.enclosing_scope_children,
      );
      self.scope_stack.push(ScopeRecord {
        scope,
        declarations: Vec::new(),
        scope_offset_position: end_word_position + scope.scope_reference_offset,
        start_word_position,
        end_word_position,
        name_position,
        parent_scope_ref_positions: Vec::new(),
        walking_entry_indices: Vec::new(),
      });
    }
  }

  pub(crate) fn pop_scope(&mut self) {
    if !self.collect_scopes {
      return;
    }

    let record = self.scope_stack.pop().unwrap();
    let scope_node_start = self.buffer.len();

    // Reserve the fixed-size scope node header. The variable-length declaration
    // offsets are appended after.
    self
      .buffer
      .resize(scope_node_start + SCOPE_DECLARATIONS_OFFSET, 0);

    // parent — patched by the parent scope on its exit
    let parent_scope_ref_position = scope_node_start + SCOPE_PARENT_OFFSET;
    // start and end — read back from the node header as the node's end is only
    // final once it is converted
    let start = read_buffer_word(&self.buffer, record.start_word_position);
    let end = read_buffer_word(&self.buffer, record.end_word_position);

    write_buffer_word(
      &mut self.buffer,
      scope_node_start + SCOPE_KIND_OFFSET,
      record.scope.kind as u32,
    );
    write_buffer_word(
      &mut self.buffer,
      scope_node_start + SCOPE_START_OFFSET,
      start,
    );
    write_buffer_word(&mut self.buffer, scope_node_start + SCOPE_END_OFFSET, end);
    write_buffer_word(
      &mut self.buffer,
      scope_node_start + SCOPE_NAME_POSITION_OFFSET,
      record.name_position,
    );
    write_buffer_word(
      &mut self.buffer,
      scope_node_start + SCOPE_DECLARATION_COUNT_OFFSET,
      record.declarations.len() as u32,
    );

    // declaration[0..n] — buffer positions of Identifier nodes
    for declaration in record.declarations {
      self.buffer.extend_from_slice(&declaration.to_ne_bytes());
    }

    let scope_node_position = (scope_node_start / WORD_SIZE) as u32;

    self.buffer[record.scope_offset_position..record.scope_offset_position + WORD_SIZE]
      .copy_from_slice(&scope_node_position.to_ne_bytes());

    for &walking_entry_index in &record.walking_entry_indices {
      self.walking_entries[walking_entry_index].scope_position = scope_node_position;
    }

    for child_ref_position in record.parent_scope_ref_positions {
      self.buffer[child_ref_position..child_ref_position + WORD_SIZE]
        .copy_from_slice(&scope_node_position.to_ne_bytes());
    }

    if let Some(parent_scope) = self.scope_stack.last_mut() {
      parent_scope
        .parent_scope_ref_positions
        .push(parent_scope_ref_position);
    }

    self.scope_positions.push(scope_node_position);
  }

  pub(crate) fn with_declaration_kind<F>(&mut self, declaration_kind: DeclarationKind, convert: F)
  where
    F: FnOnce(&mut Self),
  {
    if self.collect_scopes {
      let previous_declaration_kind = self.declaration_kind;
      self.declaration_kind = Some(declaration_kind);
      convert(self);
      self.declaration_kind = previous_declaration_kind;
    } else {
      convert(self);
    }
  }

  pub(crate) fn without_declaration_kind<F>(&mut self, convert: F)
  where
    F: FnOnce(&mut Self),
  {
    if self.collect_scopes {
      let previous_declaration_kind = self.declaration_kind;
      self.declaration_kind = None;
      convert(self);
      self.declaration_kind = previous_declaration_kind;
    } else {
      convert(self);
    }
  }

  pub(crate) fn record_declaration(&mut self, identifier_buffer_position: u32) {
    if let Some(declaration_kind) = self.declaration_kind {
      self.record_declaration_with_kind(identifier_buffer_position, declaration_kind);
    }
  }

  pub(crate) fn record_declaration_with_kind(
    &mut self,
    identifier_buffer_position: u32,
    declaration_kind: DeclarationKind,
  ) {
    if !self.collect_scopes {
      return;
    }
    let scope_index = match declaration_kind {
      DeclarationKind::Lexical => self.scope_stack.len() - 1,
      DeclarationKind::Var => self
        .scope_stack
        .iter()
        .rposition(|scope| scope.scope.var_scope)
        .expect("var declaration without an enclosing var scope"),
    };
    self.scope_stack[scope_index]
      .declarations
      .push(identifier_buffer_position);
  }

  /// Called when exiting a node. Updates the skip_to_index for the entry.
  pub(crate) fn on_node_exit(&mut self, entry_index: Option<usize>) {
    if let Some(index) = entry_index {
      let skip_to = self.walking_entries.len() as u32;
      self.walking_entries[index].skip_to_index = skip_to;
    }
  }

  // === helpers
  /// The buffer position at which the next converted node will start.
  pub(crate) fn next_node_position(&self) -> u32 {
    (self.buffer.len() / WORD_SIZE) as u32
  }

  /// The byte position of the end field of the last node in the list that
  /// `list_reference_position` refers to, or None for an empty list.
  fn get_last_item_end_position(&self, list_reference_position: usize) -> Option<usize> {
    let list_position = read_buffer_word(&self.buffer, list_reference_position) as usize;
    if list_position == 0 {
      return None;
    }
    let item_count = read_buffer_word(&self.buffer, list_position * WORD_SIZE) as usize;
    if item_count == 0 {
      return None;
    }
    let last_item_position =
      read_buffer_word(&self.buffer, (list_position + item_count) * WORD_SIZE) as usize;
    Some((last_item_position + NODE_END_OFFSET) * WORD_SIZE)
  }

  /// The byte position of the end field of the node that
  /// `node_reference_position` refers to, or None if no node was converted.
  fn get_node_end_position(&self, node_reference_position: usize) -> Option<usize> {
    let node_position = read_buffer_word(&self.buffer, node_reference_position) as usize;
    (node_position != 0).then(|| (node_position + NODE_END_OFFSET) * WORD_SIZE)
  }

  /// The position of the word a scope starts at: the start field of the node,
  /// or the end field of the last enclosing scope child that was converted
  /// after it. A child that was not converted yet has a 0 reference and does
  /// not move the start.
  fn get_scope_start_position(
    &self,
    node_position: usize,
    end_word_position: usize,
    enclosing_scope_children: &[ScopeChildField],
  ) -> usize {
    let mut scope_start_position = (node_position + NODE_START_OFFSET) * WORD_SIZE;
    for enclosing_scope_child in enclosing_scope_children {
      let child_end_position = match *enclosing_scope_child {
        ScopeChildField::Node(field_offset) => {
          self.get_node_end_position(end_word_position + field_offset)
        }
        ScopeChildField::NodeList(field_offset) => {
          self.get_last_item_end_position(end_word_position + field_offset)
        }
      };
      if let Some(child_end_position) = child_end_position {
        scope_start_position = scope_start_position.max(child_end_position);
      }
    }
    scope_start_position
  }

  pub(crate) fn add_sourcemap_location(&mut self, position: u32) {
    if let Some(sourcemap_locations) = &mut self.sourcemap_locations {
      sourcemap_locations.register(position);
    }
  }

  fn add_type_and_parent(&mut self, node_type: &[u8; 4]) -> u32 {
    let node_position = (self.buffer.len() / WORD_SIZE) as u32;
    let parent_position = self
      .node_position_stack
      .last()
      .copied()
      .map_or(0, |parent_position| {
        parent_position + ENCODED_PARENT_BIAS as u32
      });
    self.node_position_stack.push(node_position);
    // type
    self.buffer.extend_from_slice(node_type);
    // parent
    self
      .buffer
      .extend_from_slice(&parent_position.to_ne_bytes());
    node_position
  }

  fn add_type_and_utf8_start(
    &mut self,
    node_type: &[u8; 4],
    utf8_start: u32,
    reserved_bytes: usize,
    keep_annotations: bool,
  ) -> usize {
    let node_position = self.add_type_and_parent(node_type) as usize;
    debug_assert_eq!(
      self.buffer.len(),
      (node_position + NODE_START_OFFSET) * WORD_SIZE
    );
    // start
    let start = self.index_converter.convert(utf8_start, keep_annotations);
    self.add_sourcemap_location(start);
    self.buffer.extend_from_slice(&start.to_ne_bytes());
    // end
    let end_position = self.buffer.len();
    // reserved bytes
    self.buffer.resize(end_position + reserved_bytes, 0);
    end_position
  }

  pub(crate) fn add_type_and_start(
    &mut self,
    node_type: &[u8; 4],
    span: &Span,
    reserved_bytes: usize,
    keep_annotations: bool,
  ) -> usize {
    self.add_type_and_utf8_start(node_type, span.lo.0 - 1, reserved_bytes, keep_annotations)
  }

  pub(crate) fn add_type_and_explicit_start(
    &mut self,
    node_type: &[u8; 4],
    utf8_start: u32,
    reserved_bytes: usize,
  ) -> usize {
    self.add_type_and_utf8_start(node_type, utf8_start, reserved_bytes, false)
  }

  pub(crate) fn add_end(&mut self, end_position: usize, span: &Span) -> u32 {
    self.add_explicit_end(end_position, span.hi.0 - 1)
  }

  pub(crate) fn add_explicit_end(&mut self, end_position: usize, utf8_end: u32) -> u32 {
    let node_position = self
      .node_position_stack
      .pop()
      .expect("Cannot end a node that was not started") as usize;
    debug_assert_eq!(end_position, (node_position + NODE_END_OFFSET) * WORD_SIZE);
    let end = self.index_converter.convert(utf8_end, false);
    self.buffer[end_position..end_position + WORD_SIZE].copy_from_slice(&end.to_ne_bytes());
    self.add_sourcemap_location(end);
    end
  }

  pub(crate) fn convert_item_list<T, F>(
    &mut self,
    item_list: &[T],
    reference_position: usize,
    convert_item: F,
  ) where
    F: Fn(&mut AstConverter, &T) -> bool,
  {
    self.convert_item_list_internal(
      item_list,
      Some(reference_position),
      None,
      |ast_converter, item, _state: Option<&mut ()>| (convert_item(ast_converter, item), None),
    )
  }

  pub(crate) fn convert_item_list_with_state<T, S, F>(
    &mut self,
    item_list: &[T],
    reference_position: usize,
    state: &mut S,
    convert_item: F,
  ) where
    F: Fn(&mut AstConverter, &T, &mut S) -> (bool, Option<u32>),
  {
    self.convert_item_list_internal(
      item_list,
      Some(reference_position),
      Some(state),
      |ast_converter, item, state| convert_item(ast_converter, item, state.unwrap()),
    )
  }

  fn convert_item_list_internal<T, S, F>(
    &mut self,
    item_list: &[T],
    reference_position: Option<usize>,
    mut state: Option<&mut S>,
    convert_item: F,
  ) where
    F: Fn(&mut AstConverter, &T, Option<&mut S>) -> (bool, Option<u32>),
  {
    // for an empty list, we leave the referenced position at zero
    if item_list.is_empty() {
      return;
    }

    if let Some(pos) = reference_position {
      self.update_reference_position(pos);
    }

    // store number of items in first position
    self
      .buffer
      .extend_from_slice(&(item_list.len() as u32).to_ne_bytes());
    let mut reference_position = self.buffer.len();

    // make room for the reference positions of the items
    self
      .buffer
      .resize(self.buffer.len() + item_list.len() * WORD_SIZE, 0);

    for item in item_list {
      let mut insert_position = (self.buffer.len() / WORD_SIZE) as u32;
      let (should_update_reference_position, explicit_insert_position) =
        convert_item(self, item, state.as_deref_mut());
      if should_update_reference_position {
        if let Some(explicit_insert_position) = explicit_insert_position {
          insert_position = explicit_insert_position;
        }
        self.buffer[reference_position..reference_position + WORD_SIZE]
          .copy_from_slice(&insert_position.to_ne_bytes());
      }
      reference_position += WORD_SIZE;
    }
  }

  // TODO SWC deduplicate strings and see if we can easily compare atoms
  pub(crate) fn convert_string(&mut self, string: &str, reference_position: usize) {
    self.convert_wtf8_bytes(string.as_bytes(), reference_position);
  }

  // String values may contain lone surrogates, which only WTF-8 can encode
  pub(crate) fn convert_wtf8_bytes(&mut self, bytes: &[u8], reference_position: usize) {
    self.update_reference_position(reference_position);
    convert_bytes(&mut self.buffer, bytes);
  }

  pub(crate) fn update_reference_position(&mut self, reference_position: usize) {
    let insert_position = (self.buffer.len() / WORD_SIZE) as u32;
    self.buffer[reference_position..reference_position + WORD_SIZE]
      .copy_from_slice(&insert_position.to_ne_bytes());
  }

  // === shared enums
  pub(crate) fn convert_call_expression(
    &mut self,
    call_expression: &CallExpr,
    is_optional: bool,
    is_chained: bool,
  ) {
    match &call_expression.callee {
      Callee::Import(import) => {
        self.store_import_expression(&call_expression.span, &call_expression.args, import)
      }
      Callee::Expr(callee_expression) => self.store_call_expression(
        &call_expression.span,
        is_optional,
        &StoredCallee::Expression(callee_expression),
        &call_expression.args,
        is_chained,
      ),
      Callee::Super(callee_super) => self.store_call_expression(
        &call_expression.span,
        is_optional,
        &StoredCallee::Super(callee_super),
        &call_expression.args,
        is_chained,
      ),
    }
  }

  pub(crate) fn store_outside_class_span_decorators(
    &mut self,
    outside_class_span_decorators: Option<&Vec<Decorator>>,
    outside_class_span_decorators_insert_position: &mut Option<u32>,
  ) {
    if let Some(outside_class_span_decorators) = outside_class_span_decorators {
      *outside_class_span_decorators_insert_position = Some((self.buffer.len() / WORD_SIZE) as u32);
      self.convert_item_list_internal(
        outside_class_span_decorators,
        None,
        None,
        |ast_converter, decorator, _state: Option<&mut ()>| {
          ast_converter.store_decorator(decorator);
          (true, None)
        },
      );
    }
  }

  /// Reparents the decorators of the current class, which were converted before the class header existed.
  pub(crate) fn reparent_decorators(&mut self, decorator_list_position: u32) {
    let encoded_class_position = self
      .node_position_stack
      .last()
      .copied()
      .expect("Cannot reparent decorators without a class node")
      + ENCODED_PARENT_BIAS as u32;
    let list_start = decorator_list_position as usize * WORD_SIZE;
    let decorator_count = u32::from_ne_bytes(
      self.buffer[list_start..list_start + WORD_SIZE]
        .try_into()
        .expect("Decorator list is truncated"),
    );
    for index in 0..decorator_count as usize {
      let reference_position = list_start + WORD_SIZE + index * WORD_SIZE;
      let decorator_position = u32::from_ne_bytes(
        self.buffer[reference_position..reference_position + WORD_SIZE]
          .try_into()
          .expect("Decorator reference is truncated"),
      ) as usize;
      let parent_word_position = (decorator_position + NODE_PARENT_OFFSET) * WORD_SIZE;
      self.buffer[parent_word_position..parent_word_position + WORD_SIZE]
        .copy_from_slice(&encoded_class_position.to_ne_bytes());
    }
  }

  pub(crate) fn convert_class_member(&mut self, class_member: &ClassMember) {
    match class_member {
      ClassMember::ClassProp(class_property) => self.convert_class_property(class_property),
      ClassMember::Constructor(constructor) => self.convert_constructor(constructor),
      ClassMember::Method(method) => self.convert_method(method),
      ClassMember::PrivateMethod(private_method) => self.convert_private_method(private_method),
      ClassMember::PrivateProp(private_property) => self.convert_private_property(private_property),
      ClassMember::StaticBlock(static_block) => self.store_static_block(static_block),
      ClassMember::TsIndexSignature(_) => {
        unimplemented!("Cannot convert ClassMember::TsIndexSignature")
      }
      ClassMember::AutoAccessor(_) => unimplemented!("Cannot convert ClassMember::AutoAccessor"),
      ClassMember::Empty(_) => {}
    }
  }

  pub(crate) fn convert_declaration(
    &mut self,
    declaration: &Decl,
    outside_class_span_decorators_insert_position: Option<u32>,
  ) {
    match declaration {
      Decl::Var(variable_declaration) => {
        self.store_variable_declaration(&VariableDeclaration::Var(variable_declaration))
      }
      Decl::Fn(function_declaration) => self.convert_function(
        &function_declaration.function,
        &TYPE_FUNCTION_DECLARATION,
        Some(&function_declaration.ident),
      ),
      Decl::Class(class_declaration) => self.store_class_declaration(
        class_declaration,
        outside_class_span_decorators_insert_position,
      ),
      Decl::Using(using_declaration) => {
        self.store_variable_declaration(&VariableDeclaration::Using(using_declaration))
      }
      Decl::TsInterface(_) => unimplemented!("Cannot convert Decl::TsInterface"),
      Decl::TsTypeAlias(_) => unimplemented!("Cannot convert Decl::TsTypeAlias"),
      Decl::TsEnum(_) => unimplemented!("Cannot convert Decl::TsEnum"),
      Decl::TsModule(_) => unimplemented!("Cannot convert Decl::TsModule"),
    }
  }

  fn convert_export_named_declaration(
    &mut self,
    export_named_declaration: &NamedExport,
    module_item_insert_position: &mut u32,
  ) {
    match export_named_declaration.specifiers.first() {
      Some(ExportSpecifier::Namespace(export_namespace_specifier)) => self
        .store_export_all_declaration(
          &export_named_declaration.span,
          export_named_declaration.src.as_ref().unwrap(),
          &export_named_declaration.with,
          Some(&export_namespace_specifier.name),
        ),
      None | Some(ExportSpecifier::Named(_)) => self.store_export_named_declaration(
        &export_named_declaration.span,
        &export_named_declaration.specifiers,
        export_named_declaration.src.as_deref(),
        None,
        &export_named_declaration.with,
        Some(module_item_insert_position),
      ),
      Some(ExportSpecifier::Default(_)) => panic!("Unexpected default export specifier"),
    }
  }

  pub(crate) fn convert_export_specifier(&mut self, export_specifier: &ExportSpecifier) {
    match export_specifier {
      ExportSpecifier::Named(export_named_specifier) => {
        self.store_export_specifier(export_named_specifier)
      }
      ExportSpecifier::Namespace(_) => unimplemented!("Cannot convert ExportSpecifier::Namespace"),
      ExportSpecifier::Default(_) => unimplemented!("Cannot convert ExportSpecifier::Default"),
    }
  }

  pub(crate) fn convert_expression(&mut self, expression: &Expr) {
    match expression {
      Expr::Array(array_literal) => {
        self.store_array_expression(array_literal);
      }
      Expr::Arrow(arrow_expression) => {
        self.store_arrow_function_expression(arrow_expression);
      }
      Expr::Assign(assignment_expression) => {
        self.store_assignment_expression(assignment_expression);
      }
      Expr::Await(await_expression) => {
        self.store_await_expression(await_expression);
      }
      Expr::Bin(binary_expression) => {
        self.store_binary_expression(binary_expression);
      }
      Expr::Call(call_expression) => {
        self.convert_call_expression(call_expression, false, false);
      }
      Expr::Class(class_expression) => {
        self.store_class_expression(class_expression, &TYPE_CLASS_EXPRESSION, None);
      }
      Expr::Cond(conditional_expression) => {
        self.store_conditional_expression(conditional_expression);
      }
      Expr::Fn(function_expression) => {
        self.convert_function(
          &function_expression.function,
          &TYPE_FUNCTION_EXPRESSION,
          function_expression.ident.as_ref(),
        );
      }
      Expr::Ident(identifier) => {
        self.convert_identifier(identifier);
      }
      Expr::Lit(literal) => {
        self.convert_literal(literal);
      }
      Expr::Member(member_expression) => {
        self.convert_member_expression(member_expression, false, false);
      }
      Expr::MetaProp(meta_property) => {
        self.store_meta_property(meta_property);
      }
      Expr::New(new_expression) => {
        self.store_new_expression(new_expression);
      }
      Expr::Object(object_literal) => {
        self.store_object_expression(object_literal);
      }
      Expr::OptChain(optional_chain_expression) => {
        self.store_chain_expression(optional_chain_expression, false);
      }
      Expr::Paren(parenthesized_expression) => {
        self.convert_parenthesized_expression(parenthesized_expression)
      }
      Expr::PrivateName(private_name) => {
        self.store_private_identifier(private_name);
      }
      Expr::Seq(sequence_expression) => {
        self.store_sequence_expression(sequence_expression);
      }
      Expr::SuperProp(super_property) => {
        self.convert_super_property(super_property);
      }
      Expr::TaggedTpl(tagged_template_expression) => {
        self.store_tagged_template_expression(tagged_template_expression);
      }
      Expr::This(this_expression) => {
        self.store_this_expression(this_expression);
      }
      Expr::Tpl(template_literal) => {
        self.store_template_literal(template_literal);
      }
      Expr::Unary(unary_expression) => {
        self.store_unary_expression(unary_expression);
      }
      Expr::Update(update_expression) => {
        self.store_update_expression(update_expression);
      }
      Expr::Yield(yield_expression) => {
        self.store_yield_expression(yield_expression);
      }
      Expr::JSXMember(_) => unimplemented!("Cannot convert Expr::JSXMember"),
      Expr::JSXNamespacedName(_) => unimplemented!("Cannot convert Expr::JSXNamespacedName"),
      Expr::JSXEmpty(_) => unimplemented!("Cannot convert Expr::JSXEmpty"),
      Expr::JSXElement(jsx_element) => {
        self.store_jsx_element(jsx_element);
      }
      Expr::JSXFragment(jsx_fragment) => {
        self.store_jsx_fragment(jsx_fragment);
      }
      Expr::TsTypeAssertion(_) => unimplemented!("Cannot convert Expr::TsTypeAssertion"),
      Expr::TsConstAssertion(_) => unimplemented!("Cannot convert Expr::TsConstAssertion"),
      Expr::TsNonNull(_) => unimplemented!("Cannot convert Expr::TsNonNull"),
      Expr::TsAs(_) => unimplemented!("Cannot convert Expr::TsAs"),
      Expr::TsInstantiation(_) => unimplemented!("Cannot convert Expr::TsInstantiation"),
      Expr::TsSatisfies(_) => unimplemented!("Cannot convert Expr::TsSatisfies"),
      Expr::Invalid(_) => unimplemented!("Cannot convert Expr::Invalid"),
    }
  }

  pub(crate) fn convert_expression_or_spread(&mut self, expression_or_spread: &ExprOrSpread) {
    match expression_or_spread.spread {
      Some(spread_span) => self.store_spread_element(&spread_span, &expression_or_spread.expr),
      None => {
        self.convert_expression(&expression_or_spread.expr);
      }
    }
  }

  pub(crate) fn convert_for_head(&mut self, for_head: &ForHead) {
    match for_head {
      ForHead::VarDecl(variable_declaration) => {
        self.store_variable_declaration(&VariableDeclaration::Var(variable_declaration))
      }
      ForHead::Pat(pattern) => {
        self.without_declaration_kind(|ast_converter| ast_converter.convert_pattern(pattern));
      }
      ForHead::UsingDecl(using_declaration) => {
        self.store_variable_declaration(&VariableDeclaration::Using(using_declaration))
      }
    }
  }

  pub(crate) fn convert_import_specifier(&mut self, import_specifier: &ImportSpecifier) {
    match import_specifier {
      ImportSpecifier::Named(import_named_specifier) => {
        self.store_import_specifier(import_named_specifier)
      }
      ImportSpecifier::Default(import_default_specifier) => {
        self.store_import_default_specifier(import_default_specifier)
      }
      ImportSpecifier::Namespace(import_namespace_specifier) => {
        self.store_import_namespace_specifier(import_namespace_specifier)
      }
    }
  }

  pub(crate) fn convert_jsx_attribute_name(&mut self, jsx_attribute_name: &JSXAttrName) {
    match jsx_attribute_name {
      JSXAttrName::Ident(identifier) => {
        self.store_jsx_identifier(&identifier.span, &identifier.sym);
      }
      JSXAttrName::JSXNamespacedName(jsx_namespaced_name) => {
        self.store_jsx_namespaced_name(jsx_namespaced_name);
      }
    }
  }

  pub(crate) fn convert_jsx_attribute_or_spread(
    &mut self,
    jsx_attribute_or_spread: &JSXAttrOrSpread,
    previous_element_end: u32,
  ) {
    match jsx_attribute_or_spread {
      JSXAttrOrSpread::JSXAttr(jsx_attribute) => {
        self.store_jsx_attribute(jsx_attribute);
      }
      JSXAttrOrSpread::SpreadElement(spread_element) => {
        self.store_jsx_spread_attribute(spread_element, previous_element_end);
      }
    }
  }

  pub(crate) fn convert_jsx_attribute_value(&mut self, jsx_attribute_value: &JSXAttrValue) {
    match jsx_attribute_value {
      JSXAttrValue::Str(string_literal) => self.store_literal_string(string_literal),
      JSXAttrValue::JSXExprContainer(expression_container) => {
        self.store_jsx_expression_container(expression_container)
      }
      JSXAttrValue::JSXElement(jsx_element) => self.store_jsx_element(jsx_element),
      JSXAttrValue::JSXFragment(jsx_fragment) => self.store_jsx_fragment(jsx_fragment),
    }
  }

  pub(crate) fn convert_jsx_element_child(&mut self, jsx_element_child: &JSXElementChild) {
    match jsx_element_child {
      JSXElementChild::JSXText(jsx_text) => {
        self.store_jsx_text(jsx_text);
      }
      JSXElementChild::JSXExprContainer(jsx_expr_container) => {
        self.store_jsx_expression_container(jsx_expr_container);
      }
      JSXElementChild::JSXSpreadChild(jsx_spread_child) => {
        self.store_jsx_spread_child(jsx_spread_child);
      }
      JSXElementChild::JSXFragment(jsx_fragment) => {
        self.store_jsx_fragment(jsx_fragment);
      }
      JSXElementChild::JSXElement(jsx_element) => {
        self.store_jsx_element(jsx_element);
      }
    }
  }

  pub(crate) fn convert_jsx_element_name(&mut self, jsx_element_name: &JSXElementName) {
    match jsx_element_name {
      JSXElementName::Ident(identifier) => {
        self.store_jsx_identifier(&identifier.span, &identifier.sym)
      }
      JSXElementName::JSXMemberExpr(jsx_member_expression) => {
        self.store_jsx_member_expression(jsx_member_expression);
      }
      JSXElementName::JSXNamespacedName(jsx_namespaced_name) => {
        self.store_jsx_namespaced_name(jsx_namespaced_name);
      }
    }
  }

  pub(crate) fn convert_jsx_object(&mut self, jsx_object: &JSXObject) {
    match jsx_object {
      JSXObject::JSXMemberExpr(jsx_member_expression) => {
        self.store_jsx_member_expression(jsx_member_expression);
      }
      JSXObject::Ident(identifier) => {
        self.store_jsx_identifier(&identifier.span, &identifier.sym);
      }
    }
  }

  fn convert_literal(&mut self, literal: &Lit) {
    match literal {
      Lit::BigInt(bigint_literal) => self.store_literal_bigint(bigint_literal),
      Lit::Bool(boolean_literal) => {
        self.store_literal_boolean(boolean_literal);
      }
      Lit::Null(null_literal) => {
        self.store_literal_null(null_literal);
      }
      Lit::Num(number_literal) => {
        self.store_literal_number(number_literal);
      }
      Lit::Regex(regex_literal) => {
        self.store_literal_regex(regex_literal);
      }
      Lit::Str(string_literal) => {
        self.store_literal_string(string_literal);
      }
      Lit::JSXText(_) => unimplemented!("Lit::JsxText"),
    }
  }

  fn convert_module_declaration(
    &mut self,
    module_declaration: &ModuleDecl,
    module_item_insert_position: &mut u32,
  ) {
    match module_declaration {
      ModuleDecl::ExportDecl(export_declaration) => {
        self.convert_export_declaration(export_declaration, module_item_insert_position)
      }
      ModuleDecl::ExportNamed(export_named) => {
        self.convert_export_named_declaration(export_named, module_item_insert_position)
      }
      ModuleDecl::Import(import_declaration) => self.store_import_declaration(import_declaration),
      ModuleDecl::ExportDefaultExpr(export_default_expression) => self
        .convert_export_default_expression(export_default_expression, module_item_insert_position),
      ModuleDecl::ExportAll(export_all) => self.convert_export_all(export_all),
      ModuleDecl::ExportDefaultDecl(export_default_declaration) => self
        .convert_export_default_declaration(
          export_default_declaration,
          module_item_insert_position,
        ),
      ModuleDecl::TsImportEquals(_) => unimplemented!("Cannot convert ModuleDecl::TsImportEquals"),
      ModuleDecl::TsExportAssignment(_) => {
        unimplemented!("Cannot convert ModuleDecl::TsExportAssignment")
      }
      ModuleDecl::TsNamespaceExport(_) => {
        unimplemented!("Cannot convert ModuleDecl::TsNamespaceExport")
      }
    }
  }

  pub(crate) fn convert_module_export_name(&mut self, module_export_name: &ModuleExportName) {
    match module_export_name {
      ModuleExportName::Ident(identifier) => self.convert_identifier(identifier),
      ModuleExportName::Str(string_literal) => self.store_literal_string(string_literal),
    }
  }

  pub(crate) fn convert_module_item(
    &mut self,
    module_item: &ModuleItem,
    module_item_insert_position: &mut u32,
  ) {
    match module_item {
      ModuleItem::Stmt(statement) => self.convert_statement(statement),
      ModuleItem::ModuleDecl(module_declaration) => {
        self.convert_module_declaration(module_declaration, module_item_insert_position);
      }
    }
  }

  pub(crate) fn convert_object_pattern_property(
    &mut self,
    object_pattern_property: &ObjectPatProp,
  ) {
    match object_pattern_property {
      ObjectPatProp::Assign(assignment_pattern_property) => {
        self.convert_assignment_pattern_property(assignment_pattern_property)
      }
      ObjectPatProp::KeyValue(key_value_pattern_property) => {
        self.convert_key_value_pattern_property(key_value_pattern_property)
      }
      ObjectPatProp::Rest(rest_pattern) => self.store_rest_element(rest_pattern),
    }
  }

  pub(crate) fn convert_optional_chain_base(
    &mut self,
    optional_chain_base: &OptChainBase,
    is_optional: bool,
  ) {
    match optional_chain_base {
      OptChainBase::Member(member_expression) => {
        self.convert_member_expression(member_expression, is_optional, true)
      }
      OptChainBase::Call(optional_call) => {
        self.convert_optional_call(optional_call, is_optional, true)
      }
    }
  }

  fn convert_parenthesized_expression(&mut self, parenthesized_expression: &ParenExpr) {
    // We are doing this for the side effect of keeping annotations for call expressions
    self.index_converter.convert(
      parenthesized_expression.span.lo.0 - 1,
      matches!(
        &*parenthesized_expression.expr,
        Expr::Call(_) | Expr::New(_) | Expr::Paren(_)
      ),
    );
    self.convert_expression(&parenthesized_expression.expr);
  }

  pub(crate) fn convert_pattern(&mut self, pattern: &Pat) {
    match pattern {
      Pat::Array(array_pattern) => {
        self.store_array_pattern(array_pattern);
      }
      Pat::Assign(assignment_pattern) => {
        self.convert_assignment_pattern(assignment_pattern);
      }
      Pat::Expr(expression) => {
        self.without_declaration_kind(|ast_converter| ast_converter.convert_expression(expression))
      }
      Pat::Ident(binding_identifier) => {
        self.convert_binding_identifier(binding_identifier);
      }
      Pat::Object(object) => {
        self.store_object_pattern(object);
      }
      Pat::Rest(rest_pattern) => {
        self.store_rest_element(rest_pattern);
      }
      Pat::Invalid(_) => unimplemented!("Cannot convert Pat::Invalid"),
    }
  }

  pub(crate) fn convert_pattern_or_expression(&mut self, pattern_or_expression: &AssignTarget) {
    match pattern_or_expression {
      AssignTarget::Pat(assignment_target_pattern) => {
        self.convert_assignment_target_pattern(assignment_target_pattern);
      }
      AssignTarget::Simple(simple_assigment_target) => {
        self.convert_simple_assignment_target(simple_assigment_target);
      }
    }
  }

  fn convert_assignment_target_pattern(&mut self, assignment_target_pattern: &AssignTargetPat) {
    match assignment_target_pattern {
      AssignTargetPat::Array(array_pattern) => self.store_array_pattern(array_pattern),
      AssignTargetPat::Object(object_pattern) => self.store_object_pattern(object_pattern),
      AssignTargetPat::Invalid(_) => unimplemented!("Cannot convert AssignTargetPat::Invalid"),
    }
  }

  fn convert_simple_assignment_target(&mut self, simple_assignment_target: &SimpleAssignTarget) {
    match simple_assignment_target {
      SimpleAssignTarget::Ident(binding_identifier) => {
        self.convert_binding_identifier(binding_identifier)
      }
      SimpleAssignTarget::Member(member_expression) => {
        self.convert_member_expression(member_expression, false, false)
      }
      SimpleAssignTarget::SuperProp(super_property) => self.convert_super_property(super_property),
      SimpleAssignTarget::Paren(parenthesized_expression) => {
        self.convert_parenthesized_expression(parenthesized_expression);
      }
      SimpleAssignTarget::OptChain(optional_chain_expression) => {
        self.store_chain_expression(optional_chain_expression, false)
      }
      SimpleAssignTarget::TsAs(_) => unimplemented!("Cannot convert SimpleAssignTarget::TsAs"),
      SimpleAssignTarget::TsSatisfies(_) => {
        unimplemented!("Cannot convert SimpleAssignTarget::TsSatisfies")
      }
      SimpleAssignTarget::TsNonNull(_) => {
        unimplemented!("Cannot convert SimpleAssignTarget::TsNonNull")
      }
      SimpleAssignTarget::TsTypeAssertion(_) => {
        unimplemented!("Cannot convert SimpleAssignTarget::TsTypeAssertion")
      }
      SimpleAssignTarget::TsInstantiation(_) => {
        unimplemented!("Cannot convert SimpleAssignTarget::TsInstantiation")
      }
      SimpleAssignTarget::Invalid(_) => {
        unimplemented!("Cannot convert SimpleAssignTarget::Invalid")
      }
    }
  }

  pub(crate) fn convert_property_name(&mut self, property_name: &PropName) {
    match property_name {
      PropName::Computed(computed_property_name) => {
        self.convert_expression(computed_property_name.expr.as_ref())
      }
      PropName::Ident(identifier_name) => {
        self.convert_identifier_name(identifier_name);
      }
      PropName::Str(string) => {
        self.store_literal_string(string);
      }
      PropName::Num(number) => {
        self.store_literal_number(number);
      }
      PropName::BigInt(bigint) => {
        self.store_literal_bigint(bigint);
      }
    }
  }

  pub(crate) fn convert_property_or_spread(&mut self, property_or_spread: &PropOrSpread) {
    match property_or_spread {
      PropOrSpread::Prop(property) => self.convert_property(property),
      PropOrSpread::Spread(spread_element) => self.convert_spread_element(spread_element),
    }
  }

  pub(crate) fn convert_statement(&mut self, statement: &Stmt) {
    match statement {
      Stmt::Break(break_statement) => self.store_break_statement(break_statement),
      Stmt::Block(block_statement) => self.store_block_statement(block_statement, false, false),
      Stmt::Continue(continue_statement) => self.store_continue_statement(continue_statement),
      Stmt::Decl(declaration) => self.convert_declaration(declaration, None),
      Stmt::Debugger(debugger_statement) => self.store_debugger_statement(debugger_statement),
      Stmt::DoWhile(do_while_statement) => self.store_do_while_statement(do_while_statement),
      Stmt::Empty(empty_statement) => self.store_empty_statement(empty_statement),
      Stmt::Expr(expression_statement) => self.store_expression_statement(expression_statement),
      Stmt::For(for_statement) => self.store_for_statement(for_statement),
      Stmt::ForIn(for_in_statement) => self.store_for_in_statement(for_in_statement),
      Stmt::ForOf(for_of_statement) => self.store_for_of_statement(for_of_statement),
      Stmt::If(if_statement) => self.store_if_statement(if_statement),
      Stmt::Labeled(labeled_statement) => self.store_labeled_statement(labeled_statement),
      Stmt::Return(return_statement) => self.store_return_statement(return_statement),
      Stmt::Switch(switch_statement) => self.store_switch_statement(switch_statement),
      Stmt::Throw(throw_statement) => self.store_throw_statement(throw_statement),
      Stmt::Try(try_statement) => self.store_try_statement(try_statement),
      Stmt::While(while_statement) => self.store_while_statement(while_statement),
      Stmt::With(_) => unimplemented!("Cannot convert Stmt::With"),
    }
  }

  pub(crate) fn convert_variable_declaration_or_expression(
    &mut self,
    variable_declaration_or_expression: &VarDeclOrExpr,
  ) {
    match variable_declaration_or_expression {
      VarDeclOrExpr::VarDecl(variable_declaration) => {
        self.store_variable_declaration(&VariableDeclaration::Var(variable_declaration));
      }
      VarDeclOrExpr::Expr(expression) => {
        self.convert_expression(expression);
      }
    }
  }

  pub(crate) fn move_to_specific_index(&mut self, index: u32) {
    self.index_converter.convert(index, false);
  }
}

pub(crate) fn convert_annotation(buffer: &mut Vec<u8>, annotation: &ConvertedAnnotation) {
  // start
  buffer.extend_from_slice(&annotation.start.to_ne_bytes());
  // end
  buffer.extend_from_slice(&annotation.end.to_ne_bytes());
  // kind
  buffer.extend_from_slice(match annotation.kind {
    AnnotationKind::Pure => &STRING_PURE,
    AnnotationKind::NoSideEffects => &STRING_NOSIDEEFFECTS,
    AnnotationKind::SourceMappingUrl => &STRING_SOURCEMAP,
  });
}

// Strings are packed LSB-first into 4-byte-aligned native-order u32 words: every
// 32-bit word of the buffer must be readable as a native-endian u32.
pub(crate) fn convert_string(buffer: &mut Vec<u8>, string: &str) {
  convert_bytes(buffer, string.as_bytes());
}

fn convert_bytes(buffer: &mut Vec<u8>, bytes: &[u8]) {
  buffer.extend_from_slice(&(bytes.len() as u32).to_ne_bytes());
  #[cfg(target_endian = "big")]
  let start = buffer.len();
  buffer.extend_from_slice(bytes);
  buffer.resize(buffer.len().next_multiple_of(WORD_SIZE), 0);
  // On big-endian hosts, the bytes within each word are reversed so that the
  // word values match the little-endian packing of the JS readers.
  #[cfg(target_endian = "big")]
  for word in buffer[start..].as_chunks_mut::<WORD_SIZE>().0 {
    word.reverse();
  }
}

pub(crate) fn update_reference_position(buffer: &mut [u8], reference_position: usize) {
  let insert_position = (buffer.len() / WORD_SIZE) as u32;
  write_buffer_word(buffer, reference_position, insert_position);
}

pub(crate) fn write_buffer_word(buffer: &mut [u8], position: usize, value: u32) {
  buffer[position..position + WORD_SIZE].copy_from_slice(&value.to_ne_bytes());
}

pub(crate) fn read_buffer_word(buffer: &[u8], position: usize) -> u32 {
  u32::from_ne_bytes(
    buffer[position..position + WORD_SIZE]
      .try_into()
      .expect("Buffer word is truncated"),
  )
}

pub(crate) fn get_outside_class_span_decorators_info<'a>(
  span: &Span,
  class: Option<&'a Class>,
) -> (Option<u32>, bool, bool, Option<&'a Vec<Decorator>>) {
  let mut are_decorators_before_export = false;
  let mut are_decorators_after_export = false;
  let mut outside_class_span_decorators = None;

  if let Some(class) = class {
    if !class.decorators.is_empty() {
      let decorator_start_boundary = class.decorators[0].span.lo.0 - 1;
      if decorator_start_boundary < span.lo.0 - 1 {
        are_decorators_before_export = true;
        outside_class_span_decorators = Some(&class.decorators);
      } else if decorator_start_boundary < class.span.lo.0 - 1 {
        are_decorators_after_export = true;
        outside_class_span_decorators = Some(&class.decorators);
      }
    }
  }

  (
    None,
    are_decorators_before_export,
    are_decorators_after_export,
    outside_class_span_decorators,
  )
}
