//region block: polyfills
if (typeof Math.imul === 'undefined') {
  Math.imul = function imul(a, b) {
    return (a & 4.29490176E9) * (b & 65535) + (a & 65535) * (b | 0) | 0;
  };
}
if (typeof ArrayBuffer.isView === 'undefined') {
  ArrayBuffer.isView = function (a) {
    return a != null && a.__proto__ != null && a.__proto__.__proto__ === Int8Array.prototype.__proto__;
  };
}
if (typeof Array.prototype.fill === 'undefined') {
  // Polyfill from https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/fill#Polyfill
  Object.defineProperty(Array.prototype, 'fill', {value: function (value) {
    // Steps 1-2.
    if (this == null) {
      throw new TypeError('this is null or not defined');
    }
    var O = Object(this); // Steps 3-5.
    var len = O.length >>> 0; // Steps 6-7.
    var start = arguments[1];
    var relativeStart = start >> 0; // Step 8.
    var k = relativeStart < 0 ? Math.max(len + relativeStart, 0) : Math.min(relativeStart, len); // Steps 9-10.
    var end = arguments[2];
    var relativeEnd = end === undefined ? len : end >> 0; // Step 11.
    var finalValue = relativeEnd < 0 ? Math.max(len + relativeEnd, 0) : Math.min(relativeEnd, len); // Step 12.
    while (k < finalValue) {
      O[k] = value;
      k++;
    }
    ; // Step 13.
    return O;
  }});
}
[Int8Array, Int16Array, Uint16Array, Int32Array, Float32Array, Float64Array].forEach(function (TypedArray) {
  if (typeof TypedArray.prototype.fill === 'undefined') {
    Object.defineProperty(TypedArray.prototype, 'fill', {value: Array.prototype.fill});
  }
});
if (typeof Math.clz32 === 'undefined') {
  Math.clz32 = function (log, LN2) {
    return function (x) {
      var asUint = x >>> 0;
      if (asUint === 0) {
        return 32;
      }
      return 31 - (log(asUint) / LN2 | 0) | 0; // the "| 0" acts like math.floor
    };
  }(Math.log, Math.LN2);
}
if (typeof String.prototype.startsWith === 'undefined') {
  Object.defineProperty(String.prototype, 'startsWith', {value: function (searchString, position) {
    position = position || 0;
    return this.lastIndexOf(searchString, position) === position;
  }});
}
//endregion
var sstv = function (_) {
  'use strict';
  //region block: imports
  var imul = Math.imul;
  var isView = ArrayBuffer.isView;
  var clz32 = Math.clz32;
  //endregion
  //region block: pre-declaration
  initMetadataForInterface(CharSequence, 'CharSequence');
  initMetadataForInterface(Comparable, 'Comparable');
  initMetadataForClass(Number_0, 'Number');
  initMetadataForClass(Char, 'Char', VOID, VOID, [Comparable]);
  initMetadataForInterface(Collection, 'Collection');
  initMetadataForInterface(KtList, 'List', VOID, VOID, [Collection]);
  initMetadataForInterface(KtSet, 'Set', VOID, VOID, [Collection]);
  initMetadataForInterface(Entry, 'Entry');
  initMetadataForInterface(KtMap, 'Map');
  initMetadataForCompanion(Companion);
  initMetadataForClass(Enum, 'Enum', VOID, VOID, [Comparable]);
  initMetadataForCompanion(Companion_0);
  initMetadataForClass(Long, 'Long', VOID, Number_0, [Number_0, Comparable]);
  initMetadataForInterface(FunctionAdapter, 'FunctionAdapter');
  initMetadataForClass(arrayIterator$1);
  initMetadataForInterface(Comparator, 'Comparator');
  initMetadataForObject(Unit, 'Unit');
  initMetadataForClass(AbstractCollection, 'AbstractCollection', VOID, VOID, [Collection]);
  initMetadataForClass(AbstractMutableCollection, 'AbstractMutableCollection', VOID, AbstractCollection, [AbstractCollection, Collection]);
  initMetadataForClass(IteratorImpl, 'IteratorImpl');
  initMetadataForClass(ListIteratorImpl, 'ListIteratorImpl', VOID, IteratorImpl);
  initMetadataForClass(AbstractMutableList, 'AbstractMutableList', VOID, AbstractMutableCollection, [AbstractMutableCollection, Collection, KtList]);
  initMetadataForClass(SubList, 'SubList', VOID, AbstractMutableList);
  initMetadataForClass(AbstractMap, 'AbstractMap', VOID, VOID, [KtMap]);
  initMetadataForClass(AbstractMutableMap, 'AbstractMutableMap', VOID, AbstractMap, [AbstractMap, KtMap]);
  initMetadataForClass(AbstractMutableSet, 'AbstractMutableSet', VOID, AbstractMutableCollection, [AbstractMutableCollection, KtSet, Collection]);
  initMetadataForCompanion(Companion_1);
  initMetadataForClass(ArrayList, 'ArrayList', ArrayList_init_$Create$, AbstractMutableList, [AbstractMutableList, Collection, KtList]);
  initMetadataForClass(HashMap, 'HashMap', HashMap_init_$Create$, AbstractMutableMap, [AbstractMutableMap, KtMap]);
  initMetadataForClass(HashMapEntrySetBase, 'HashMapEntrySetBase', VOID, AbstractMutableSet, [KtSet, Collection, AbstractMutableSet]);
  initMetadataForClass(HashMapEntrySet, 'HashMapEntrySet', VOID, HashMapEntrySetBase);
  initMetadataForClass(HashSet, 'HashSet', HashSet_init_$Create$, AbstractMutableSet, [AbstractMutableSet, KtSet, Collection]);
  initMetadataForCompanion(Companion_2);
  initMetadataForClass(Itr, 'Itr');
  initMetadataForClass(KeysItr, 'KeysItr', VOID, Itr);
  initMetadataForClass(EntriesItr, 'EntriesItr', VOID, Itr);
  initMetadataForClass(EntryRef, 'EntryRef', VOID, VOID, [Entry]);
  function containsAllEntries(m) {
    var tmp$ret$0;
    $l$block_0: {
      // Inline function 'kotlin.collections.all' call
      var tmp;
      if (isInterface(m, Collection)) {
        tmp = m.isEmpty_y1axqb_k$();
      } else {
        tmp = false;
      }
      if (tmp) {
        tmp$ret$0 = true;
        break $l$block_0;
      }
      var _iterator__ex2g4s = m.iterator_jk1svi_k$();
      while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
        var element = _iterator__ex2g4s.next_20eer_k$();
        // Inline function 'kotlin.js.unsafeCast' call
        // Inline function 'kotlin.js.asDynamic' call
        var entry = element;
        var tmp_0;
        if (!(entry == null) ? isInterface(entry, Entry) : false) {
          tmp_0 = this.containsOtherEntry_yvdc55_k$(entry);
        } else {
          tmp_0 = false;
        }
        if (!tmp_0) {
          tmp$ret$0 = false;
          break $l$block_0;
        }
      }
      tmp$ret$0 = true;
    }
    return tmp$ret$0;
  }
  initMetadataForInterface(InternalMap, 'InternalMap');
  initMetadataForClass(InternalHashMap, 'InternalHashMap', InternalHashMap_init_$Create$, VOID, [InternalMap]);
  initMetadataForClass(LinkedHashSet, 'LinkedHashSet', LinkedHashSet_init_$Create$, HashSet, [HashSet, KtSet, Collection]);
  initMetadataForClass(Exception, 'Exception', Exception_init_$Create$, Error);
  initMetadataForClass(RuntimeException, 'RuntimeException', RuntimeException_init_$Create$, Exception);
  initMetadataForClass(IllegalArgumentException, 'IllegalArgumentException', IllegalArgumentException_init_$Create$, RuntimeException);
  initMetadataForClass(IllegalStateException, 'IllegalStateException', IllegalStateException_init_$Create$, RuntimeException);
  initMetadataForClass(UnsupportedOperationException, 'UnsupportedOperationException', UnsupportedOperationException_init_$Create$, RuntimeException);
  initMetadataForClass(NoSuchElementException, 'NoSuchElementException', NoSuchElementException_init_$Create$, RuntimeException);
  initMetadataForClass(IndexOutOfBoundsException, 'IndexOutOfBoundsException', IndexOutOfBoundsException_init_$Create$, RuntimeException);
  initMetadataForClass(ConcurrentModificationException, 'ConcurrentModificationException', ConcurrentModificationException_init_$Create$, RuntimeException);
  initMetadataForClass(NullPointerException, 'NullPointerException', NullPointerException_init_$Create$, RuntimeException);
  initMetadataForClass(ClassCastException, 'ClassCastException', ClassCastException_init_$Create$, RuntimeException);
  initMetadataForClass(StringBuilder, 'StringBuilder', StringBuilder_init_$Create$_0, VOID, [CharSequence]);
  initMetadataForCompanion(Companion_3);
  initMetadataForCompanion(Companion_4);
  initMetadataForCompanion(Companion_5);
  initMetadataForCompanion(Companion_6);
  initMetadataForClass(ArrayDeque, 'ArrayDeque', ArrayDeque_init_$Create$, AbstractMutableList);
  initMetadataForObject(EmptyList, 'EmptyList', VOID, VOID, [KtList]);
  initMetadataForClass(ArrayAsCollection, 'ArrayAsCollection', VOID, VOID, [Collection]);
  initMetadataForObject(EmptyIterator, 'EmptyIterator');
  initMetadataForObject(EmptySet, 'EmptySet', VOID, VOID, [KtSet]);
  initMetadataForObject(NaturalOrderComparator, 'NaturalOrderComparator', VOID, VOID, [Comparator]);
  initMetadataForClass(Triple, 'Triple');
  initMetadataForClass(Pair, 'Pair');
  initMetadataForClass(Comp, 'Comp', VOID, Enum);
  initMetadataForClass(Chan, 'Chan');
  initMetadataForClass(Mark, 'Mark');
  initMetadataForCompanion(Companion_7);
  initMetadataForClass(SstvMode, 'SstvMode');
  initMetadataForClass(SstvImage, 'SstvImage');
  initMetadataForClass(Pulse, 'Pulse');
  initMetadataForClass(Anchor, 'Anchor');
  initMetadataForClass(Run, 'Run');
  initMetadataForClass(TemplateRes, 'TemplateRes');
  initMetadataForCompanion(Companion_8);
  initMetadataForClass(sam$kotlin_Comparator$0, 'sam$kotlin_Comparator$0', VOID, VOID, [Comparator, FunctionAdapter]);
  initMetadataForClass(SstvDecoder, 'SstvDecoder', SstvDecoder);
  initMetadataForClass(PhoneDecoder, 'PhoneDecoder');
  //endregion
  function CharSequence() {
  }
  function Comparable() {
  }
  function Number_0() {
  }
  function sum(_this__u8e3s4) {
    var sum = 0.0;
    var inductionVariable = 0;
    var last = _this__u8e3s4.length;
    while (inductionVariable < last) {
      var element = _this__u8e3s4[inductionVariable];
      inductionVariable = inductionVariable + 1 | 0;
      sum = sum + element;
    }
    return sum;
  }
  function get_lastIndex(_this__u8e3s4) {
    return _this__u8e3s4.length - 1 | 0;
  }
  function indexOf(_this__u8e3s4, element) {
    if (element == null) {
      var inductionVariable = 0;
      var last = _this__u8e3s4.length - 1 | 0;
      if (inductionVariable <= last)
        do {
          var index = inductionVariable;
          inductionVariable = inductionVariable + 1 | 0;
          if (_this__u8e3s4[index] == null) {
            return index;
          }
        }
         while (inductionVariable <= last);
    } else {
      var inductionVariable_0 = 0;
      var last_0 = _this__u8e3s4.length - 1 | 0;
      if (inductionVariable_0 <= last_0)
        do {
          var index_0 = inductionVariable_0;
          inductionVariable_0 = inductionVariable_0 + 1 | 0;
          if (equals(element, _this__u8e3s4[index_0])) {
            return index_0;
          }
        }
         while (inductionVariable_0 <= last_0);
    }
    return -1;
  }
  function toCollection(_this__u8e3s4, destination) {
    var inductionVariable = 0;
    var last = _this__u8e3s4.length;
    while (inductionVariable < last) {
      var item = _this__u8e3s4[inductionVariable];
      inductionVariable = inductionVariable + 1 | 0;
      destination.add_utx5q5_k$(item);
    }
    return destination;
  }
  function joinToString(_this__u8e3s4, separator, prefix, postfix, limit, truncated, transform) {
    separator = separator === VOID ? ', ' : separator;
    prefix = prefix === VOID ? '' : prefix;
    postfix = postfix === VOID ? '' : postfix;
    limit = limit === VOID ? -1 : limit;
    truncated = truncated === VOID ? '...' : truncated;
    transform = transform === VOID ? null : transform;
    return joinTo(_this__u8e3s4, StringBuilder_init_$Create$_0(), separator, prefix, postfix, limit, truncated, transform).toString();
  }
  function joinTo(_this__u8e3s4, buffer, separator, prefix, postfix, limit, truncated, transform) {
    separator = separator === VOID ? ', ' : separator;
    prefix = prefix === VOID ? '' : prefix;
    postfix = postfix === VOID ? '' : postfix;
    limit = limit === VOID ? -1 : limit;
    truncated = truncated === VOID ? '...' : truncated;
    transform = transform === VOID ? null : transform;
    buffer.append_jgojdo_k$(prefix);
    var count = 0;
    var inductionVariable = 0;
    var last = _this__u8e3s4.length;
    $l$loop: while (inductionVariable < last) {
      var element = _this__u8e3s4[inductionVariable];
      inductionVariable = inductionVariable + 1 | 0;
      count = count + 1 | 0;
      if (count > 1) {
        buffer.append_jgojdo_k$(separator);
      }
      if (limit < 0 || count <= limit) {
        appendElement(buffer, element, transform);
      } else
        break $l$loop;
    }
    if (limit >= 0 && count > limit) {
      buffer.append_jgojdo_k$(truncated);
    }
    buffer.append_jgojdo_k$(postfix);
    return buffer;
  }
  function joinToString_0(_this__u8e3s4, separator, prefix, postfix, limit, truncated, transform) {
    separator = separator === VOID ? ', ' : separator;
    prefix = prefix === VOID ? '' : prefix;
    postfix = postfix === VOID ? '' : postfix;
    limit = limit === VOID ? -1 : limit;
    truncated = truncated === VOID ? '...' : truncated;
    transform = transform === VOID ? null : transform;
    return joinTo_0(_this__u8e3s4, StringBuilder_init_$Create$_0(), separator, prefix, postfix, limit, truncated, transform).toString();
  }
  function joinTo_0(_this__u8e3s4, buffer, separator, prefix, postfix, limit, truncated, transform) {
    separator = separator === VOID ? ', ' : separator;
    prefix = prefix === VOID ? '' : prefix;
    postfix = postfix === VOID ? '' : postfix;
    limit = limit === VOID ? -1 : limit;
    truncated = truncated === VOID ? '...' : truncated;
    transform = transform === VOID ? null : transform;
    buffer.append_jgojdo_k$(prefix);
    var count = 0;
    var _iterator__ex2g4s = _this__u8e3s4.iterator_jk1svi_k$();
    $l$loop: while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var element = _iterator__ex2g4s.next_20eer_k$();
      count = count + 1 | 0;
      if (count > 1) {
        buffer.append_jgojdo_k$(separator);
      }
      if (limit < 0 || count <= limit) {
        appendElement(buffer, element, transform);
      } else
        break $l$loop;
    }
    if (limit >= 0 && count > limit) {
      buffer.append_jgojdo_k$(truncated);
    }
    buffer.append_jgojdo_k$(postfix);
    return buffer;
  }
  function first(_this__u8e3s4) {
    if (_this__u8e3s4.isEmpty_y1axqb_k$())
      throw NoSuchElementException_init_$Create$_0('List is empty.');
    return _this__u8e3s4.get_c1px32_k$(0);
  }
  function last(_this__u8e3s4) {
    if (_this__u8e3s4.isEmpty_y1axqb_k$())
      throw NoSuchElementException_init_$Create$_0('List is empty.');
    return _this__u8e3s4.get_c1px32_k$(get_lastIndex_0(_this__u8e3s4));
  }
  function lastOrNull(_this__u8e3s4) {
    return _this__u8e3s4.isEmpty_y1axqb_k$() ? null : _this__u8e3s4.get_c1px32_k$(_this__u8e3s4.get_size_woubt6_k$() - 1 | 0);
  }
  function take(_this__u8e3s4, n) {
    // Inline function 'kotlin.require' call
    if (!(n >= 0)) {
      var message = 'Requested element count ' + n + ' is less than zero.';
      throw IllegalArgumentException_init_$Create$_0(toString_1(message));
    }
    if (n === 0)
      return emptyList();
    if (isInterface(_this__u8e3s4, Collection)) {
      if (n >= _this__u8e3s4.get_size_woubt6_k$())
        return toList(_this__u8e3s4);
      if (n === 1)
        return listOf(first_0(_this__u8e3s4));
    }
    var count = 0;
    var list = ArrayList_init_$Create$_0(n);
    var _iterator__ex2g4s = _this__u8e3s4.iterator_jk1svi_k$();
    $l$loop: while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var item = _iterator__ex2g4s.next_20eer_k$();
      list.add_utx5q5_k$(item);
      count = count + 1 | 0;
      if (count === n)
        break $l$loop;
    }
    return optimizeReadOnlyList(list);
  }
  function toSet(_this__u8e3s4) {
    if (isInterface(_this__u8e3s4, Collection)) {
      var tmp;
      switch (_this__u8e3s4.get_size_woubt6_k$()) {
        case 0:
          tmp = emptySet();
          break;
        case 1:
          var tmp_0;
          if (isInterface(_this__u8e3s4, KtList)) {
            tmp_0 = _this__u8e3s4.get_c1px32_k$(0);
          } else {
            tmp_0 = _this__u8e3s4.iterator_jk1svi_k$().next_20eer_k$();
          }

          tmp = setOf(tmp_0);
          break;
        default:
          tmp = toCollection_0(_this__u8e3s4, LinkedHashSet_init_$Create$_0(mapCapacity(_this__u8e3s4.get_size_woubt6_k$())));
          break;
      }
      return tmp;
    }
    return optimizeReadOnlySet(toCollection_0(_this__u8e3s4, LinkedHashSet_init_$Create$()));
  }
  function toMutableList(_this__u8e3s4) {
    return ArrayList_init_$Create$_1(_this__u8e3s4);
  }
  function toList(_this__u8e3s4) {
    if (isInterface(_this__u8e3s4, Collection)) {
      var tmp;
      switch (_this__u8e3s4.get_size_woubt6_k$()) {
        case 0:
          tmp = emptyList();
          break;
        case 1:
          var tmp_0;
          if (isInterface(_this__u8e3s4, KtList)) {
            tmp_0 = _this__u8e3s4.get_c1px32_k$(0);
          } else {
            tmp_0 = _this__u8e3s4.iterator_jk1svi_k$().next_20eer_k$();
          }

          tmp = listOf(tmp_0);
          break;
        default:
          tmp = toMutableList(_this__u8e3s4);
          break;
      }
      return tmp;
    }
    return optimizeReadOnlyList(toMutableList_0(_this__u8e3s4));
  }
  function first_0(_this__u8e3s4) {
    if (isInterface(_this__u8e3s4, KtList))
      return first(_this__u8e3s4);
    else {
      var iterator = _this__u8e3s4.iterator_jk1svi_k$();
      if (!iterator.hasNext_bitz1p_k$())
        throw NoSuchElementException_init_$Create$_0('Collection is empty.');
      return iterator.next_20eer_k$();
    }
  }
  function sortedWith(_this__u8e3s4, comparator) {
    if (isInterface(_this__u8e3s4, Collection)) {
      if (_this__u8e3s4.get_size_woubt6_k$() <= 1)
        return toList(_this__u8e3s4);
      // Inline function 'kotlin.collections.toTypedArray' call
      var tmp = copyToArray(_this__u8e3s4);
      // Inline function 'kotlin.apply' call
      var this_0 = isArray(tmp) ? tmp : THROW_CCE();
      sortWith(this_0, comparator);
      return asList(this_0);
    }
    // Inline function 'kotlin.apply' call
    var this_1 = toMutableList_0(_this__u8e3s4);
    sortWith_0(this_1, comparator);
    return this_1;
  }
  function toCollection_0(_this__u8e3s4, destination) {
    var _iterator__ex2g4s = _this__u8e3s4.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var item = _iterator__ex2g4s.next_20eer_k$();
      destination.add_utx5q5_k$(item);
    }
    return destination;
  }
  function toMutableList_0(_this__u8e3s4) {
    if (isInterface(_this__u8e3s4, Collection))
      return toMutableList(_this__u8e3s4);
    return toCollection_0(_this__u8e3s4, ArrayList_init_$Create$());
  }
  function coerceAtLeast(_this__u8e3s4, minimumValue) {
    return _this__u8e3s4 < minimumValue ? minimumValue : _this__u8e3s4;
  }
  function coerceAtMost(_this__u8e3s4, maximumValue) {
    return _this__u8e3s4 > maximumValue ? maximumValue : _this__u8e3s4;
  }
  function _Char___init__impl__6a9atx(value) {
    return value;
  }
  function _get_value__a43j40($this) {
    return $this;
  }
  function _Char___init__impl__6a9atx_0(code) {
    // Inline function 'kotlin.UShort.toInt' call
    var tmp$ret$0 = _UShort___get_data__impl__g0245(code) & 65535;
    return _Char___init__impl__6a9atx(tmp$ret$0);
  }
  function toString($this) {
    // Inline function 'kotlin.js.unsafeCast' call
    return String.fromCharCode(_get_value__a43j40($this));
  }
  function Char() {
  }
  function KtList() {
  }
  function Collection() {
  }
  function KtSet() {
  }
  function Entry() {
  }
  function KtMap() {
  }
  function Companion() {
  }
  var Companion_instance;
  function Companion_getInstance() {
    return Companion_instance;
  }
  function Enum(name, ordinal) {
    this.name_1 = name;
    this.ordinal_1 = ordinal;
  }
  protoOf(Enum).compareTo_30rs7w_k$ = function (other) {
    return compareTo(this.ordinal_1, other.ordinal_1);
  };
  protoOf(Enum).compareTo_hpufkf_k$ = function (other) {
    return this.compareTo_30rs7w_k$(other instanceof Enum ? other : THROW_CCE());
  };
  protoOf(Enum).equals = function (other) {
    return this === other;
  };
  protoOf(Enum).hashCode = function () {
    return identityHashCode(this);
  };
  protoOf(Enum).toString = function () {
    return this.name_1;
  };
  function toString_0(_this__u8e3s4) {
    var tmp1_elvis_lhs = _this__u8e3s4 == null ? null : toString_1(_this__u8e3s4);
    return tmp1_elvis_lhs == null ? 'null' : tmp1_elvis_lhs;
  }
  function Companion_0() {
    Companion_instance_0 = this;
    this.MIN_VALUE_1 = new Long(0, -2147483648);
    this.MAX_VALUE_1 = new Long(-1, 2147483647);
    this.SIZE_BYTES_1 = 8;
    this.SIZE_BITS_1 = 64;
  }
  var Companion_instance_0;
  function Companion_getInstance_0() {
    if (Companion_instance_0 == null)
      new Companion_0();
    return Companion_instance_0;
  }
  function Long(low, high) {
    Companion_getInstance_0();
    Number_0.call(this);
    this.low_1 = low;
    this.high_1 = high;
  }
  protoOf(Long).compareTo_222nlo_k$ = function (other) {
    return compare(this, other);
  };
  protoOf(Long).compareTo_hpufkf_k$ = function (other) {
    return this.compareTo_222nlo_k$(other instanceof Long ? other : THROW_CCE());
  };
  protoOf(Long).plus_gdf42y_k$ = function (other) {
    return add(this, other);
  };
  protoOf(Long).div_c9tht9_k$ = function (other) {
    return divide(this, other);
  };
  protoOf(Long).unaryMinus_6uz0qp_k$ = function () {
    return this.inv_28kx_k$().plus_gdf42y_k$(new Long(1, 0));
  };
  protoOf(Long).inv_28kx_k$ = function () {
    return new Long(~this.low_1, ~this.high_1);
  };
  protoOf(Long).toInt_1tsl84_k$ = function () {
    return this.low_1;
  };
  protoOf(Long).toDouble_ygsx0s_k$ = function () {
    return toNumber(this);
  };
  protoOf(Long).toString = function () {
    return toStringImpl(this, 10);
  };
  protoOf(Long).equals = function (other) {
    var tmp;
    if (other instanceof Long) {
      tmp = equalsLong(this, other);
    } else {
      tmp = false;
    }
    return tmp;
  };
  protoOf(Long).hashCode = function () {
    return hashCode_0(this);
  };
  protoOf(Long).valueOf = function () {
    return this.toDouble_ygsx0s_k$();
  };
  function implement(interfaces) {
    var maxSize = 1;
    var masks = [];
    var inductionVariable = 0;
    var last = interfaces.length;
    while (inductionVariable < last) {
      var i = interfaces[inductionVariable];
      inductionVariable = inductionVariable + 1 | 0;
      var currentSize = maxSize;
      var tmp0_elvis_lhs = i.prototype.$imask$;
      var imask = tmp0_elvis_lhs == null ? i.$imask$ : tmp0_elvis_lhs;
      if (!(imask == null)) {
        masks.push(imask);
        currentSize = imask.length;
      }
      var iid = i.$metadata$.iid;
      var tmp;
      if (iid == null) {
        tmp = null;
      } else {
        // Inline function 'kotlin.let' call
        tmp = bitMaskWith(iid);
      }
      var iidImask = tmp;
      if (!(iidImask == null)) {
        masks.push(iidImask);
        currentSize = Math.max(currentSize, iidImask.length);
      }
      if (currentSize > maxSize) {
        maxSize = currentSize;
      }
    }
    return compositeBitMask(maxSize, masks);
  }
  function bitMaskWith(activeBit) {
    var numberIndex = activeBit >> 5;
    var intArray = new Int32Array(numberIndex + 1 | 0);
    var positionInNumber = activeBit & 31;
    var numberWithSettledBit = 1 << positionInNumber;
    intArray[numberIndex] = intArray[numberIndex] | numberWithSettledBit;
    return intArray;
  }
  function compositeBitMask(capacity, masks) {
    var tmp = 0;
    var tmp_0 = new Int32Array(capacity);
    while (tmp < capacity) {
      var tmp_1 = tmp;
      var result = 0;
      var inductionVariable = 0;
      var last = masks.length;
      while (inductionVariable < last) {
        var mask = masks[inductionVariable];
        inductionVariable = inductionVariable + 1 | 0;
        if (tmp_1 < mask.length) {
          result = result | mask[tmp_1];
        }
      }
      tmp_0[tmp_1] = result;
      tmp = tmp + 1 | 0;
    }
    return tmp_0;
  }
  function isBitSet(_this__u8e3s4, possibleActiveBit) {
    var numberIndex = possibleActiveBit >> 5;
    if (numberIndex > _this__u8e3s4.length)
      return false;
    var positionInNumber = possibleActiveBit & 31;
    var numberWithSettledBit = 1 << positionInNumber;
    return !((_this__u8e3s4[numberIndex] & numberWithSettledBit) === 0);
  }
  function FunctionAdapter() {
  }
  function arrayIterator(array) {
    return new arrayIterator$1(array);
  }
  function booleanArray(size) {
    var tmp0 = 'BooleanArray';
    // Inline function 'withType' call
    var array = fillArrayVal(Array(size), false);
    array.$type$ = tmp0;
    // Inline function 'kotlin.js.unsafeCast' call
    return array;
  }
  function fillArrayVal(array, initValue) {
    var inductionVariable = 0;
    var last = array.length - 1 | 0;
    if (inductionVariable <= last)
      do {
        var i = inductionVariable;
        inductionVariable = inductionVariable + 1 | 0;
        array[i] = initValue;
      }
       while (!(i === last));
    return array;
  }
  function arrayIterator$1($array) {
    this.$array_1 = $array;
    this.index_1 = 0;
  }
  protoOf(arrayIterator$1).hasNext_bitz1p_k$ = function () {
    return !(this.index_1 === this.$array_1.length);
  };
  protoOf(arrayIterator$1).next_20eer_k$ = function () {
    var tmp;
    if (!(this.index_1 === this.$array_1.length)) {
      var _unary__edvuaz = this.index_1;
      this.index_1 = _unary__edvuaz + 1 | 0;
      tmp = this.$array_1[_unary__edvuaz];
    } else {
      throw NoSuchElementException_init_$Create$_0('' + this.index_1);
    }
    return tmp;
  };
  function get_buf() {
    _init_properties_bitUtils_kt__nfcg4k();
    return buf;
  }
  var buf;
  function get_bufFloat64() {
    _init_properties_bitUtils_kt__nfcg4k();
    return bufFloat64;
  }
  var bufFloat64;
  var bufFloat32;
  function get_bufInt32() {
    _init_properties_bitUtils_kt__nfcg4k();
    return bufInt32;
  }
  var bufInt32;
  function get_lowIndex() {
    _init_properties_bitUtils_kt__nfcg4k();
    return lowIndex;
  }
  var lowIndex;
  function get_highIndex() {
    _init_properties_bitUtils_kt__nfcg4k();
    return highIndex;
  }
  var highIndex;
  function getNumberHashCode(obj) {
    _init_properties_bitUtils_kt__nfcg4k();
    // Inline function 'kotlin.js.jsBitwiseOr' call
    // Inline function 'kotlin.js.unsafeCast' call
    // Inline function 'kotlin.js.asDynamic' call
    if ((obj | 0) === obj) {
      return numberToInt(obj);
    }
    get_bufFloat64()[0] = obj;
    return imul(get_bufInt32()[get_highIndex()], 31) + get_bufInt32()[get_lowIndex()] | 0;
  }
  var properties_initialized_bitUtils_kt_i2bo3e;
  function _init_properties_bitUtils_kt__nfcg4k() {
    if (!properties_initialized_bitUtils_kt_i2bo3e) {
      properties_initialized_bitUtils_kt_i2bo3e = true;
      buf = new ArrayBuffer(8);
      // Inline function 'kotlin.js.unsafeCast' call
      // Inline function 'kotlin.js.asDynamic' call
      bufFloat64 = new Float64Array(get_buf());
      // Inline function 'kotlin.js.unsafeCast' call
      // Inline function 'kotlin.js.asDynamic' call
      bufFloat32 = new Float32Array(get_buf());
      // Inline function 'kotlin.js.unsafeCast' call
      // Inline function 'kotlin.js.asDynamic' call
      bufInt32 = new Int32Array(get_buf());
      // Inline function 'kotlin.run' call
      get_bufFloat64()[0] = -1.0;
      lowIndex = !(get_bufInt32()[0] === 0) ? 1 : 0;
      highIndex = 1 - get_lowIndex() | 0;
    }
  }
  function charSequenceGet(a, index) {
    var tmp;
    if (isString(a)) {
      // Inline function 'kotlin.js.asDynamic' call
      // Inline function 'kotlin.js.unsafeCast' call
      var tmp$ret$1 = a.charCodeAt(index);
      tmp = numberToChar(tmp$ret$1);
    } else {
      tmp = a.get_kdzpvg_k$(index);
    }
    return tmp;
  }
  function isString(a) {
    return typeof a === 'string';
  }
  function charSequenceLength(a) {
    var tmp;
    if (isString(a)) {
      // Inline function 'kotlin.js.asDynamic' call
      // Inline function 'kotlin.js.unsafeCast' call
      tmp = a.length;
    } else {
      tmp = a.get_length_g42xv3_k$();
    }
    return tmp;
  }
  function arrayToString(array) {
    return joinToString(array, ', ', '[', ']', VOID, VOID, arrayToString$lambda);
  }
  function arrayToString$lambda(it) {
    return toString_1(it);
  }
  function compareTo(a, b) {
    var tmp;
    switch (typeof a) {
      case 'number':
        var tmp_0;
        if (typeof b === 'number') {
          tmp_0 = doubleCompareTo(a, b);
        } else {
          if (b instanceof Long) {
            tmp_0 = doubleCompareTo(a, b.toDouble_ygsx0s_k$());
          } else {
            tmp_0 = primitiveCompareTo(a, b);
          }
        }

        tmp = tmp_0;
        break;
      case 'string':
      case 'boolean':
        tmp = primitiveCompareTo(a, b);
        break;
      default:
        tmp = compareToDoNotIntrinsicify(a, b);
        break;
    }
    return tmp;
  }
  function doubleCompareTo(a, b) {
    var tmp;
    if (a < b) {
      tmp = -1;
    } else if (a > b) {
      tmp = 1;
    } else if (a === b) {
      var tmp_0;
      if (a !== 0) {
        tmp_0 = 0;
      } else {
        // Inline function 'kotlin.js.asDynamic' call
        var ia = 1 / a;
        var tmp_1;
        // Inline function 'kotlin.js.asDynamic' call
        if (ia === 1 / b) {
          tmp_1 = 0;
        } else {
          if (ia < 0) {
            tmp_1 = -1;
          } else {
            tmp_1 = 1;
          }
        }
        tmp_0 = tmp_1;
      }
      tmp = tmp_0;
    } else if (a !== a) {
      tmp = b !== b ? 0 : 1;
    } else {
      tmp = -1;
    }
    return tmp;
  }
  function primitiveCompareTo(a, b) {
    return a < b ? -1 : a > b ? 1 : 0;
  }
  function compareToDoNotIntrinsicify(a, b) {
    return a.compareTo_hpufkf_k$(b);
  }
  function identityHashCode(obj) {
    return getObjectHashCode(obj);
  }
  function getObjectHashCode(obj) {
    // Inline function 'kotlin.js.jsIn' call
    if (!('kotlinHashCodeValue$' in obj)) {
      var hash = calculateRandomHash();
      var descriptor = new Object();
      descriptor.value = hash;
      descriptor.enumerable = false;
      Object.defineProperty(obj, 'kotlinHashCodeValue$', descriptor);
    }
    // Inline function 'kotlin.js.unsafeCast' call
    return obj['kotlinHashCodeValue$'];
  }
  function calculateRandomHash() {
    // Inline function 'kotlin.js.jsBitwiseOr' call
    return Math.random() * 4.294967296E9 | 0;
  }
  function defineProp(obj, name, getter, setter) {
    return Object.defineProperty(obj, name, {configurable: true, get: getter, set: setter});
  }
  function objectCreate(proto) {
    proto = proto === VOID ? null : proto;
    return Object.create(proto);
  }
  function toString_1(o) {
    var tmp;
    if (o == null) {
      tmp = 'null';
    } else if (isArrayish(o)) {
      tmp = '[...]';
    } else if (!(typeof o.toString === 'function')) {
      tmp = anyToString(o);
    } else {
      // Inline function 'kotlin.js.unsafeCast' call
      tmp = o.toString();
    }
    return tmp;
  }
  function anyToString(o) {
    return Object.prototype.toString.call(o);
  }
  function hashCode(obj) {
    if (obj == null)
      return 0;
    var typeOf = typeof obj;
    var tmp;
    switch (typeOf) {
      case 'object':
        tmp = 'function' === typeof obj.hashCode ? obj.hashCode() : getObjectHashCode(obj);
        break;
      case 'function':
        tmp = getObjectHashCode(obj);
        break;
      case 'number':
        tmp = getNumberHashCode(obj);
        break;
      case 'boolean':
        // Inline function 'kotlin.js.unsafeCast' call

        tmp = getBooleanHashCode(obj);
        break;
      case 'string':
        tmp = getStringHashCode(String(obj));
        break;
      case 'bigint':
        tmp = getBigIntHashCode(obj);
        break;
      case 'symbol':
        tmp = getSymbolHashCode(obj);
        break;
      default:
        tmp = function () {
          throw new Error('Unexpected typeof `' + typeOf + '`');
        }();
        break;
    }
    return tmp;
  }
  function getBooleanHashCode(value) {
    return value ? 1231 : 1237;
  }
  function getStringHashCode(str) {
    var hash = 0;
    var length = str.length;
    var inductionVariable = 0;
    var last = length - 1 | 0;
    if (inductionVariable <= last)
      do {
        var i = inductionVariable;
        inductionVariable = inductionVariable + 1 | 0;
        // Inline function 'kotlin.js.asDynamic' call
        var code = str.charCodeAt(i);
        hash = imul(hash, 31) + code | 0;
      }
       while (!(i === last));
    return hash;
  }
  function getBigIntHashCode(value) {
    var shiftNumber = BigInt(32);
    var MASK = BigInt(4.294967295E9);
    var bigNumber = value < 0 ? -value : value;
    var hashCode = 0;
    var signum = value < 0 ? -1 : 1;
    while (bigNumber != 0) {
      // Inline function 'kotlin.js.unsafeCast' call
      var chunk = Number(bigNumber & MASK);
      hashCode = imul(31, hashCode) + chunk | 0;
      bigNumber = bigNumber >> shiftNumber;
    }
    return imul(hashCode, signum);
  }
  function getSymbolHashCode(value) {
    var hashCodeMap = symbolIsSharable(value) ? getSymbolMap() : getSymbolWeakMap();
    var cachedHashCode = hashCodeMap.get(value);
    if (cachedHashCode !== VOID)
      return cachedHashCode;
    var hash = calculateRandomHash();
    hashCodeMap.set(value, hash);
    return hash;
  }
  function symbolIsSharable(symbol) {
    return Symbol.keyFor(symbol) != VOID;
  }
  function getSymbolMap() {
    if (symbolMap === VOID) {
      symbolMap = new Map();
    }
    return symbolMap;
  }
  function getSymbolWeakMap() {
    if (symbolWeakMap === VOID) {
      symbolWeakMap = new WeakMap();
    }
    return symbolWeakMap;
  }
  var symbolMap;
  var symbolWeakMap;
  function equals(obj1, obj2) {
    if (obj1 == null) {
      return obj2 == null;
    }
    if (obj2 == null) {
      return false;
    }
    if (typeof obj1 === 'object' && typeof obj1.equals === 'function') {
      return obj1.equals(obj2);
    }
    if (obj1 !== obj1) {
      return obj2 !== obj2;
    }
    if (typeof obj1 === 'number' && typeof obj2 === 'number') {
      var tmp;
      if (obj1 === obj2) {
        var tmp_0;
        if (obj1 !== 0) {
          tmp_0 = true;
        } else {
          // Inline function 'kotlin.js.asDynamic' call
          var tmp_1 = 1 / obj1;
          // Inline function 'kotlin.js.asDynamic' call
          tmp_0 = tmp_1 === 1 / obj2;
        }
        tmp = tmp_0;
      } else {
        tmp = false;
      }
      return tmp;
    }
    return obj1 === obj2;
  }
  function unboxIntrinsic(x) {
    var message = 'Should be lowered';
    throw IllegalStateException_init_$Create$_0(toString_1(message));
  }
  function captureStack(instance, constructorFunction) {
    if (Error.captureStackTrace != null) {
      Error.captureStackTrace(instance, constructorFunction);
    } else {
      // Inline function 'kotlin.js.asDynamic' call
      instance.stack = (new Error()).stack;
    }
  }
  function protoOf(constructor) {
    return constructor.prototype;
  }
  function extendThrowable(this_, message, cause) {
    Error.call(this_);
    setPropertiesToThrowableInstance(this_, message, cause);
  }
  function setPropertiesToThrowableInstance(this_, message, cause) {
    var errorInfo = calculateErrorInfo(Object.getPrototypeOf(this_));
    if ((errorInfo & 1) === 0) {
      var tmp;
      if (message == null) {
        var tmp_0;
        if (!(message === null)) {
          var tmp1_elvis_lhs = cause == null ? null : cause.toString();
          tmp_0 = tmp1_elvis_lhs == null ? VOID : tmp1_elvis_lhs;
        } else {
          tmp_0 = VOID;
        }
        tmp = tmp_0;
      } else {
        tmp = message;
      }
      this_.message = tmp;
    }
    if ((errorInfo & 2) === 0) {
      this_.cause = cause;
    }
    this_.name = Object.getPrototypeOf(this_).constructor.name;
  }
  function ensureNotNull(v) {
    var tmp;
    if (v == null) {
      THROW_NPE();
    } else {
      tmp = v;
    }
    return tmp;
  }
  function THROW_NPE() {
    throw NullPointerException_init_$Create$();
  }
  function THROW_CCE() {
    throw ClassCastException_init_$Create$();
  }
  function get_ZERO() {
    _init_properties_longJs_kt__elc2w5();
    return ZERO;
  }
  var ZERO;
  function get_ONE() {
    _init_properties_longJs_kt__elc2w5();
    return ONE;
  }
  var ONE;
  function get_NEG_ONE() {
    _init_properties_longJs_kt__elc2w5();
    return NEG_ONE;
  }
  var NEG_ONE;
  function get_MAX_VALUE() {
    _init_properties_longJs_kt__elc2w5();
    return MAX_VALUE;
  }
  var MAX_VALUE;
  function get_MIN_VALUE() {
    _init_properties_longJs_kt__elc2w5();
    return MIN_VALUE;
  }
  var MIN_VALUE;
  function get_TWO_PWR_24_() {
    _init_properties_longJs_kt__elc2w5();
    return TWO_PWR_24_;
  }
  var TWO_PWR_24_;
  function compare(_this__u8e3s4, other) {
    _init_properties_longJs_kt__elc2w5();
    if (equalsLong(_this__u8e3s4, other)) {
      return 0;
    }
    var thisNeg = isNegative(_this__u8e3s4);
    var otherNeg = isNegative(other);
    return thisNeg && !otherNeg ? -1 : !thisNeg && otherNeg ? 1 : isNegative(subtract(_this__u8e3s4, other)) ? -1 : 1;
  }
  function add(_this__u8e3s4, other) {
    _init_properties_longJs_kt__elc2w5();
    var a48 = _this__u8e3s4.high_1 >>> 16 | 0;
    var a32 = _this__u8e3s4.high_1 & 65535;
    var a16 = _this__u8e3s4.low_1 >>> 16 | 0;
    var a00 = _this__u8e3s4.low_1 & 65535;
    var b48 = other.high_1 >>> 16 | 0;
    var b32 = other.high_1 & 65535;
    var b16 = other.low_1 >>> 16 | 0;
    var b00 = other.low_1 & 65535;
    var c48 = 0;
    var c32 = 0;
    var c16 = 0;
    var c00 = 0;
    c00 = c00 + (a00 + b00 | 0) | 0;
    c16 = c16 + (c00 >>> 16 | 0) | 0;
    c00 = c00 & 65535;
    c16 = c16 + (a16 + b16 | 0) | 0;
    c32 = c32 + (c16 >>> 16 | 0) | 0;
    c16 = c16 & 65535;
    c32 = c32 + (a32 + b32 | 0) | 0;
    c48 = c48 + (c32 >>> 16 | 0) | 0;
    c32 = c32 & 65535;
    c48 = c48 + (a48 + b48 | 0) | 0;
    c48 = c48 & 65535;
    return new Long(c16 << 16 | c00, c48 << 16 | c32);
  }
  function subtract(_this__u8e3s4, other) {
    _init_properties_longJs_kt__elc2w5();
    return add(_this__u8e3s4, other.unaryMinus_6uz0qp_k$());
  }
  function multiply(_this__u8e3s4, other) {
    _init_properties_longJs_kt__elc2w5();
    if (isZero(_this__u8e3s4)) {
      return get_ZERO();
    } else if (isZero(other)) {
      return get_ZERO();
    }
    if (equalsLong(_this__u8e3s4, get_MIN_VALUE())) {
      return isOdd(other) ? get_MIN_VALUE() : get_ZERO();
    } else if (equalsLong(other, get_MIN_VALUE())) {
      return isOdd(_this__u8e3s4) ? get_MIN_VALUE() : get_ZERO();
    }
    if (isNegative(_this__u8e3s4)) {
      var tmp;
      if (isNegative(other)) {
        tmp = multiply(negate(_this__u8e3s4), negate(other));
      } else {
        tmp = negate(multiply(negate(_this__u8e3s4), other));
      }
      return tmp;
    } else if (isNegative(other)) {
      return negate(multiply(_this__u8e3s4, negate(other)));
    }
    if (lessThan(_this__u8e3s4, get_TWO_PWR_24_()) && lessThan(other, get_TWO_PWR_24_())) {
      return fromNumber(toNumber(_this__u8e3s4) * toNumber(other));
    }
    var a48 = _this__u8e3s4.high_1 >>> 16 | 0;
    var a32 = _this__u8e3s4.high_1 & 65535;
    var a16 = _this__u8e3s4.low_1 >>> 16 | 0;
    var a00 = _this__u8e3s4.low_1 & 65535;
    var b48 = other.high_1 >>> 16 | 0;
    var b32 = other.high_1 & 65535;
    var b16 = other.low_1 >>> 16 | 0;
    var b00 = other.low_1 & 65535;
    var c48 = 0;
    var c32 = 0;
    var c16 = 0;
    var c00 = 0;
    c00 = c00 + imul(a00, b00) | 0;
    c16 = c16 + (c00 >>> 16 | 0) | 0;
    c00 = c00 & 65535;
    c16 = c16 + imul(a16, b00) | 0;
    c32 = c32 + (c16 >>> 16 | 0) | 0;
    c16 = c16 & 65535;
    c16 = c16 + imul(a00, b16) | 0;
    c32 = c32 + (c16 >>> 16 | 0) | 0;
    c16 = c16 & 65535;
    c32 = c32 + imul(a32, b00) | 0;
    c48 = c48 + (c32 >>> 16 | 0) | 0;
    c32 = c32 & 65535;
    c32 = c32 + imul(a16, b16) | 0;
    c48 = c48 + (c32 >>> 16 | 0) | 0;
    c32 = c32 & 65535;
    c32 = c32 + imul(a00, b32) | 0;
    c48 = c48 + (c32 >>> 16 | 0) | 0;
    c32 = c32 & 65535;
    c48 = c48 + (((imul(a48, b00) + imul(a32, b16) | 0) + imul(a16, b32) | 0) + imul(a00, b48) | 0) | 0;
    c48 = c48 & 65535;
    return new Long(c16 << 16 | c00, c48 << 16 | c32);
  }
  function divide(_this__u8e3s4, other) {
    _init_properties_longJs_kt__elc2w5();
    if (isZero(other)) {
      throw Exception_init_$Create$_0('division by zero');
    } else if (isZero(_this__u8e3s4)) {
      return get_ZERO();
    }
    if (equalsLong(_this__u8e3s4, get_MIN_VALUE())) {
      if (equalsLong(other, get_ONE()) || equalsLong(other, get_NEG_ONE())) {
        return get_MIN_VALUE();
      } else if (equalsLong(other, get_MIN_VALUE())) {
        return get_ONE();
      } else {
        var halfThis = shiftRight(_this__u8e3s4, 1);
        var approx = shiftLeft(halfThis.div_c9tht9_k$(other), 1);
        if (equalsLong(approx, get_ZERO())) {
          return isNegative(other) ? get_ONE() : get_NEG_ONE();
        } else {
          var rem = subtract(_this__u8e3s4, multiply(other, approx));
          return add(approx, rem.div_c9tht9_k$(other));
        }
      }
    } else if (equalsLong(other, get_MIN_VALUE())) {
      return get_ZERO();
    }
    if (isNegative(_this__u8e3s4)) {
      var tmp;
      if (isNegative(other)) {
        tmp = negate(_this__u8e3s4).div_c9tht9_k$(negate(other));
      } else {
        tmp = negate(negate(_this__u8e3s4).div_c9tht9_k$(other));
      }
      return tmp;
    } else if (isNegative(other)) {
      return negate(_this__u8e3s4.div_c9tht9_k$(negate(other)));
    }
    var res = get_ZERO();
    var rem_0 = _this__u8e3s4;
    while (greaterThanOrEqual(rem_0, other)) {
      var approxDouble = toNumber(rem_0) / toNumber(other);
      var approx2 = Math.max(1.0, Math.floor(approxDouble));
      var log2 = Math.ceil(Math.log(approx2) / Math.LN2);
      var delta = log2 <= 48 ? 1.0 : Math.pow(2.0, log2 - 48);
      var approxRes = fromNumber(approx2);
      var approxRem = multiply(approxRes, other);
      while (isNegative(approxRem) || greaterThan(approxRem, rem_0)) {
        approx2 = approx2 - delta;
        approxRes = fromNumber(approx2);
        approxRem = multiply(approxRes, other);
      }
      if (isZero(approxRes)) {
        approxRes = get_ONE();
      }
      res = add(res, approxRes);
      rem_0 = subtract(rem_0, approxRem);
    }
    return res;
  }
  function shiftLeft(_this__u8e3s4, numBits) {
    _init_properties_longJs_kt__elc2w5();
    var numBits_0 = numBits & 63;
    if (numBits_0 === 0) {
      return _this__u8e3s4;
    } else {
      if (numBits_0 < 32) {
        return new Long(_this__u8e3s4.low_1 << numBits_0, _this__u8e3s4.high_1 << numBits_0 | (_this__u8e3s4.low_1 >>> (32 - numBits_0 | 0) | 0));
      } else {
        return new Long(0, _this__u8e3s4.low_1 << (numBits_0 - 32 | 0));
      }
    }
  }
  function shiftRight(_this__u8e3s4, numBits) {
    _init_properties_longJs_kt__elc2w5();
    var numBits_0 = numBits & 63;
    if (numBits_0 === 0) {
      return _this__u8e3s4;
    } else {
      if (numBits_0 < 32) {
        return new Long(_this__u8e3s4.low_1 >>> numBits_0 | 0 | _this__u8e3s4.high_1 << (32 - numBits_0 | 0), _this__u8e3s4.high_1 >> numBits_0);
      } else {
        return new Long(_this__u8e3s4.high_1 >> (numBits_0 - 32 | 0), _this__u8e3s4.high_1 >= 0 ? 0 : -1);
      }
    }
  }
  function toNumber(_this__u8e3s4) {
    _init_properties_longJs_kt__elc2w5();
    return _this__u8e3s4.high_1 * 4.294967296E9 + getLowBitsUnsigned(_this__u8e3s4);
  }
  function toStringImpl(_this__u8e3s4, radix) {
    _init_properties_longJs_kt__elc2w5();
    if (radix < 2 || 36 < radix) {
      throw Exception_init_$Create$_0('radix out of range: ' + radix);
    }
    if (isZero(_this__u8e3s4)) {
      return '0';
    }
    if (isNegative(_this__u8e3s4)) {
      if (equalsLong(_this__u8e3s4, get_MIN_VALUE())) {
        var radixLong = fromInt(radix);
        var div = _this__u8e3s4.div_c9tht9_k$(radixLong);
        var rem = subtract(multiply(div, radixLong), _this__u8e3s4).toInt_1tsl84_k$();
        var tmp = toStringImpl(div, radix);
        // Inline function 'kotlin.js.asDynamic' call
        // Inline function 'kotlin.js.unsafeCast' call
        return tmp + rem.toString(radix);
      } else {
        return '-' + toStringImpl(negate(_this__u8e3s4), radix);
      }
    }
    var digitsPerTime = radix === 2 ? 31 : radix <= 10 ? 9 : radix <= 21 ? 7 : radix <= 35 ? 6 : 5;
    var radixToPower = fromNumber(Math.pow(radix, digitsPerTime));
    var rem_0 = _this__u8e3s4;
    var result = '';
    while (true) {
      var remDiv = rem_0.div_c9tht9_k$(radixToPower);
      var intval = subtract(rem_0, multiply(remDiv, radixToPower)).toInt_1tsl84_k$();
      // Inline function 'kotlin.js.asDynamic' call
      // Inline function 'kotlin.js.unsafeCast' call
      var digits = intval.toString(radix);
      rem_0 = remDiv;
      if (isZero(rem_0)) {
        return digits + result;
      } else {
        while (digits.length < digitsPerTime) {
          digits = '0' + digits;
        }
        result = digits + result;
      }
    }
  }
  function equalsLong(_this__u8e3s4, other) {
    _init_properties_longJs_kt__elc2w5();
    return _this__u8e3s4.high_1 === other.high_1 && _this__u8e3s4.low_1 === other.low_1;
  }
  function hashCode_0(l) {
    _init_properties_longJs_kt__elc2w5();
    return l.low_1 ^ l.high_1;
  }
  function fromInt(value) {
    _init_properties_longJs_kt__elc2w5();
    return new Long(value, value < 0 ? -1 : 0);
  }
  function isNegative(_this__u8e3s4) {
    _init_properties_longJs_kt__elc2w5();
    return _this__u8e3s4.high_1 < 0;
  }
  function isZero(_this__u8e3s4) {
    _init_properties_longJs_kt__elc2w5();
    return _this__u8e3s4.high_1 === 0 && _this__u8e3s4.low_1 === 0;
  }
  function isOdd(_this__u8e3s4) {
    _init_properties_longJs_kt__elc2w5();
    return (_this__u8e3s4.low_1 & 1) === 1;
  }
  function negate(_this__u8e3s4) {
    _init_properties_longJs_kt__elc2w5();
    return _this__u8e3s4.unaryMinus_6uz0qp_k$();
  }
  function lessThan(_this__u8e3s4, other) {
    _init_properties_longJs_kt__elc2w5();
    return compare(_this__u8e3s4, other) < 0;
  }
  function fromNumber(value) {
    _init_properties_longJs_kt__elc2w5();
    if (isNaN_0(value)) {
      return get_ZERO();
    } else if (value <= -9.223372036854776E18) {
      return get_MIN_VALUE();
    } else if (value + 1 >= 9.223372036854776E18) {
      return get_MAX_VALUE();
    } else if (value < 0) {
      return negate(fromNumber(-value));
    } else {
      var twoPwr32 = 4.294967296E9;
      // Inline function 'kotlin.js.jsBitwiseOr' call
      var tmp = value % twoPwr32 | 0;
      // Inline function 'kotlin.js.jsBitwiseOr' call
      var tmp$ret$1 = value / twoPwr32 | 0;
      return new Long(tmp, tmp$ret$1);
    }
  }
  function greaterThan(_this__u8e3s4, other) {
    _init_properties_longJs_kt__elc2w5();
    return compare(_this__u8e3s4, other) > 0;
  }
  function greaterThanOrEqual(_this__u8e3s4, other) {
    _init_properties_longJs_kt__elc2w5();
    return compare(_this__u8e3s4, other) >= 0;
  }
  function getLowBitsUnsigned(_this__u8e3s4) {
    _init_properties_longJs_kt__elc2w5();
    return _this__u8e3s4.low_1 >= 0 ? _this__u8e3s4.low_1 : 4.294967296E9 + _this__u8e3s4.low_1;
  }
  var properties_initialized_longJs_kt_4syf89;
  function _init_properties_longJs_kt__elc2w5() {
    if (!properties_initialized_longJs_kt_4syf89) {
      properties_initialized_longJs_kt_4syf89 = true;
      ZERO = fromInt(0);
      ONE = fromInt(1);
      NEG_ONE = fromInt(-1);
      MAX_VALUE = new Long(-1, 2147483647);
      MIN_VALUE = new Long(0, -2147483648);
      TWO_PWR_24_ = fromInt(16777216);
    }
  }
  function createMetadata(kind, name, defaultConstructor, associatedObjectKey, associatedObjects, suspendArity) {
    var undef = VOID;
    var iid = kind === 'interface' ? generateInterfaceId() : VOID;
    return {kind: kind, simpleName: name, associatedObjectKey: associatedObjectKey, associatedObjects: associatedObjects, suspendArity: suspendArity, $kClass$: undef, defaultConstructor: defaultConstructor, iid: iid};
  }
  function generateInterfaceId() {
    if (globalInterfaceId === VOID) {
      globalInterfaceId = 0;
    }
    // Inline function 'kotlin.js.unsafeCast' call
    globalInterfaceId = globalInterfaceId + 1 | 0;
    // Inline function 'kotlin.js.unsafeCast' call
    return globalInterfaceId;
  }
  var globalInterfaceId;
  function initMetadataFor(kind, ctor, name, defaultConstructor, parent, interfaces, suspendArity, associatedObjectKey, associatedObjects) {
    if (!(parent == null)) {
      ctor.prototype = Object.create(parent.prototype);
      ctor.prototype.constructor = ctor;
    }
    var metadata = createMetadata(kind, name, defaultConstructor, associatedObjectKey, associatedObjects, suspendArity);
    ctor.$metadata$ = metadata;
    if (!(interfaces == null)) {
      var receiver = !equals(metadata.iid, VOID) ? ctor : ctor.prototype;
      receiver.$imask$ = implement(interfaces);
    }
  }
  function initMetadataForClass(ctor, name, defaultConstructor, parent, interfaces, suspendArity, associatedObjectKey, associatedObjects) {
    var kind = 'class';
    initMetadataFor(kind, ctor, name, defaultConstructor, parent, interfaces, suspendArity, associatedObjectKey, associatedObjects);
  }
  function initMetadataForObject(ctor, name, defaultConstructor, parent, interfaces, suspendArity, associatedObjectKey, associatedObjects) {
    var kind = 'object';
    initMetadataFor(kind, ctor, name, defaultConstructor, parent, interfaces, suspendArity, associatedObjectKey, associatedObjects);
  }
  function initMetadataForInterface(ctor, name, defaultConstructor, parent, interfaces, suspendArity, associatedObjectKey, associatedObjects) {
    var kind = 'interface';
    initMetadataFor(kind, ctor, name, defaultConstructor, parent, interfaces, suspendArity, associatedObjectKey, associatedObjects);
  }
  function initMetadataForLambda(ctor, parent, interfaces, suspendArity) {
    initMetadataForClass(ctor, 'Lambda', VOID, parent, interfaces, suspendArity, VOID, VOID);
  }
  function initMetadataForCoroutine(ctor, parent, interfaces, suspendArity) {
    initMetadataForClass(ctor, 'Coroutine', VOID, parent, interfaces, suspendArity, VOID, VOID);
  }
  function initMetadataForFunctionReference(ctor, parent, interfaces, suspendArity) {
    initMetadataForClass(ctor, 'FunctionReference', VOID, parent, interfaces, suspendArity, VOID, VOID);
  }
  function initMetadataForCompanion(ctor, parent, interfaces, suspendArity) {
    initMetadataForObject(ctor, 'Companion', VOID, parent, interfaces, suspendArity, VOID, VOID);
  }
  function toByte(a) {
    // Inline function 'kotlin.js.unsafeCast' call
    return a << 24 >> 24;
  }
  function numberToInt(a) {
    var tmp;
    if (a instanceof Long) {
      tmp = a.toInt_1tsl84_k$();
    } else {
      tmp = doubleToInt(a);
    }
    return tmp;
  }
  function doubleToInt(a) {
    var tmp;
    if (a > 2147483647) {
      tmp = 2147483647;
    } else if (a < -2147483648) {
      tmp = -2147483648;
    } else {
      // Inline function 'kotlin.js.jsBitwiseOr' call
      tmp = a | 0;
    }
    return tmp;
  }
  function toShort(a) {
    // Inline function 'kotlin.js.unsafeCast' call
    return a << 16 >> 16;
  }
  function numberToChar(a) {
    // Inline function 'kotlin.toUShort' call
    var this_0 = numberToInt(a);
    var tmp$ret$0 = _UShort___init__impl__jigrne(toShort(this_0));
    return _Char___init__impl__6a9atx_0(tmp$ret$0);
  }
  function isArrayish(o) {
    return isJsArray(o) || isView(o);
  }
  function isJsArray(obj) {
    // Inline function 'kotlin.js.unsafeCast' call
    return Array.isArray(obj);
  }
  function isInterface(obj, iface) {
    return isInterfaceImpl(obj, iface.$metadata$.iid);
  }
  function isInterfaceImpl(obj, iface) {
    // Inline function 'kotlin.js.unsafeCast' call
    var tmp0_elvis_lhs = obj.$imask$;
    var tmp;
    if (tmp0_elvis_lhs == null) {
      return false;
    } else {
      tmp = tmp0_elvis_lhs;
    }
    var mask = tmp;
    return isBitSet(mask, iface);
  }
  function isArray(obj) {
    var tmp;
    if (isJsArray(obj)) {
      // Inline function 'kotlin.js.asDynamic' call
      tmp = !obj.$type$;
    } else {
      tmp = false;
    }
    return tmp;
  }
  function isNumber(a) {
    var tmp;
    if (typeof a === 'number') {
      tmp = true;
    } else {
      tmp = a instanceof Long;
    }
    return tmp;
  }
  function isComparable(value) {
    var type = typeof value;
    return type === 'string' || type === 'boolean' || isNumber(value) || isInterface(value, Comparable);
  }
  function isCharSequence(value) {
    return typeof value === 'string' || isInterface(value, CharSequence);
  }
  function calculateErrorInfo(proto) {
    var tmp0_safe_receiver = proto.constructor;
    var metadata = tmp0_safe_receiver == null ? null : tmp0_safe_receiver.$metadata$;
    var tmp2_safe_receiver = metadata == null ? null : metadata.errorInfo;
    if (tmp2_safe_receiver == null)
      null;
    else {
      // Inline function 'kotlin.let' call
      return tmp2_safe_receiver;
    }
    var result = 0;
    if (hasProp(proto, 'message'))
      result = result | 1;
    if (hasProp(proto, 'cause'))
      result = result | 2;
    if (!(result === 3)) {
      var parentProto = getPrototypeOf(proto);
      if (parentProto != Error.prototype) {
        result = result | calculateErrorInfo(parentProto);
      }
    }
    if (!(metadata == null)) {
      metadata.errorInfo = result;
    }
    return result;
  }
  function hasProp(proto, propName) {
    return proto.hasOwnProperty(propName);
  }
  function getPrototypeOf(obj) {
    return Object.getPrototypeOf(obj);
  }
  function get_VOID() {
    _init_properties_void_kt__3zg9as();
    return VOID;
  }
  var VOID;
  var properties_initialized_void_kt_e4ret2;
  function _init_properties_void_kt__3zg9as() {
    if (!properties_initialized_void_kt_e4ret2) {
      properties_initialized_void_kt_e4ret2 = true;
      VOID = void 0;
    }
  }
  function copyOf(_this__u8e3s4, newSize) {
    // Inline function 'kotlin.require' call
    if (!(newSize >= 0)) {
      var message = 'Invalid new array size: ' + newSize + '.';
      throw IllegalArgumentException_init_$Create$_0(toString_1(message));
    }
    return fillFrom(_this__u8e3s4, new Float32Array(newSize));
  }
  function copyOf_0(_this__u8e3s4, newSize) {
    // Inline function 'kotlin.require' call
    if (!(newSize >= 0)) {
      var message = 'Invalid new array size: ' + newSize + '.';
      throw IllegalArgumentException_init_$Create$_0(toString_1(message));
    }
    var tmp1 = 'BooleanArray';
    // Inline function 'withType' call
    var array = arrayCopyResize(_this__u8e3s4, newSize, false);
    array.$type$ = tmp1;
    return array;
  }
  function asList(_this__u8e3s4) {
    // Inline function 'kotlin.js.unsafeCast' call
    // Inline function 'kotlin.js.asDynamic' call
    return new ArrayList(_this__u8e3s4);
  }
  function sortWith(_this__u8e3s4, comparator) {
    if (_this__u8e3s4.length > 1) {
      sortArrayWith(_this__u8e3s4, comparator);
    }
  }
  function fill(_this__u8e3s4, element, fromIndex, toIndex) {
    fromIndex = fromIndex === VOID ? 0 : fromIndex;
    toIndex = toIndex === VOID ? _this__u8e3s4.length : toIndex;
    Companion_instance_3.checkRangeIndexes_mmy49x_k$(fromIndex, toIndex, _this__u8e3s4.length);
    // Inline function 'kotlin.js.nativeFill' call
    // Inline function 'kotlin.js.asDynamic' call
    _this__u8e3s4.fill(element, fromIndex, toIndex);
  }
  function copyOf_1(_this__u8e3s4, newSize) {
    // Inline function 'kotlin.require' call
    if (!(newSize >= 0)) {
      var message = 'Invalid new array size: ' + newSize + '.';
      throw IllegalArgumentException_init_$Create$_0(toString_1(message));
    }
    return fillFrom(_this__u8e3s4, new Int32Array(newSize));
  }
  function copyOf_2(_this__u8e3s4, newSize) {
    // Inline function 'kotlin.require' call
    if (!(newSize >= 0)) {
      var message = 'Invalid new array size: ' + newSize + '.';
      throw IllegalArgumentException_init_$Create$_0(toString_1(message));
    }
    return arrayCopyResize(_this__u8e3s4, newSize, null);
  }
  function Comparator() {
  }
  function isNaN_0(_this__u8e3s4) {
    return !(_this__u8e3s4 === _this__u8e3s4);
  }
  function takeHighestOneBit(_this__u8e3s4) {
    var tmp;
    if (_this__u8e3s4 === 0) {
      tmp = 0;
    } else {
      // Inline function 'kotlin.countLeadingZeroBits' call
      tmp = 1 << (31 - clz32(_this__u8e3s4) | 0);
    }
    return tmp;
  }
  function Unit() {
  }
  protoOf(Unit).toString = function () {
    return 'kotlin.Unit';
  };
  var Unit_instance;
  function Unit_getInstance() {
    return Unit_instance;
  }
  function collectionToArray(collection) {
    return collectionToArrayCommonImpl(collection);
  }
  function terminateCollectionToArray(collectionSize, array) {
    return array;
  }
  function arrayOfNulls(reference, size) {
    // Inline function 'kotlin.arrayOfNulls' call
    // Inline function 'kotlin.js.unsafeCast' call
    // Inline function 'kotlin.js.asDynamic' call
    return Array(size);
  }
  function listOf(element) {
    return arrayListOf([element]);
  }
  function sort(_this__u8e3s4) {
    collectionsSort(_this__u8e3s4, naturalOrder());
  }
  function collectionsSort(list, comparator) {
    if (list.get_size_woubt6_k$() <= 1)
      return Unit_instance;
    var array = copyToArray(list);
    sortArrayWith(array, comparator);
    var inductionVariable = 0;
    var last = array.length;
    if (inductionVariable < last)
      do {
        var i = inductionVariable;
        inductionVariable = inductionVariable + 1 | 0;
        list.set_82063s_k$(i, array[i]);
      }
       while (inductionVariable < last);
  }
  function copyToArray(collection) {
    var tmp;
    // Inline function 'kotlin.js.asDynamic' call
    if (collection.toArray !== undefined) {
      // Inline function 'kotlin.js.asDynamic' call
      // Inline function 'kotlin.js.unsafeCast' call
      tmp = collection.toArray();
    } else {
      // Inline function 'kotlin.js.unsafeCast' call
      // Inline function 'kotlin.js.asDynamic' call
      tmp = collectionToArray(collection);
    }
    return tmp;
  }
  function setOf(element) {
    return hashSetOf([element]);
  }
  function mapCapacity(expectedSize) {
    return expectedSize;
  }
  function sortWith_0(_this__u8e3s4, comparator) {
    collectionsSort(_this__u8e3s4, comparator);
  }
  function arrayCopy(source, destination, destinationOffset, startIndex, endIndex) {
    Companion_instance_3.checkRangeIndexes_mmy49x_k$(startIndex, endIndex, source.length);
    var rangeSize = endIndex - startIndex | 0;
    Companion_instance_3.checkRangeIndexes_mmy49x_k$(destinationOffset, destinationOffset + rangeSize | 0, destination.length);
    if (isView(destination) && isView(source)) {
      // Inline function 'kotlin.js.asDynamic' call
      var subrange = source.subarray(startIndex, endIndex);
      // Inline function 'kotlin.js.asDynamic' call
      destination.set(subrange, destinationOffset);
    } else {
      if (!(source === destination) || destinationOffset <= startIndex) {
        var inductionVariable = 0;
        if (inductionVariable < rangeSize)
          do {
            var index = inductionVariable;
            inductionVariable = inductionVariable + 1 | 0;
            destination[destinationOffset + index | 0] = source[startIndex + index | 0];
          }
           while (inductionVariable < rangeSize);
      } else {
        var inductionVariable_0 = rangeSize - 1 | 0;
        if (0 <= inductionVariable_0)
          do {
            var index_0 = inductionVariable_0;
            inductionVariable_0 = inductionVariable_0 + -1 | 0;
            destination[destinationOffset + index_0 | 0] = source[startIndex + index_0 | 0];
          }
           while (0 <= inductionVariable_0);
      }
    }
  }
  function AbstractMutableCollection() {
    AbstractCollection.call(this);
  }
  protoOf(AbstractMutableCollection).toJSON = function () {
    return this.toArray();
  };
  protoOf(AbstractMutableCollection).checkIsMutable_jn1ih0_k$ = function () {
  };
  function IteratorImpl($outer) {
    this.$this_1 = $outer;
    this.index_1 = 0;
    this.last_1 = -1;
  }
  protoOf(IteratorImpl).hasNext_bitz1p_k$ = function () {
    return this.index_1 < this.$this_1.get_size_woubt6_k$();
  };
  protoOf(IteratorImpl).next_20eer_k$ = function () {
    if (!this.hasNext_bitz1p_k$())
      throw NoSuchElementException_init_$Create$();
    var tmp = this;
    var _unary__edvuaz = this.index_1;
    this.index_1 = _unary__edvuaz + 1 | 0;
    tmp.last_1 = _unary__edvuaz;
    return this.$this_1.get_c1px32_k$(this.last_1);
  };
  protoOf(IteratorImpl).remove_ldkf9o_k$ = function () {
    // Inline function 'kotlin.check' call
    if (!!(this.last_1 === -1)) {
      var message = 'Call next() or previous() before removing element from the iterator.';
      throw IllegalStateException_init_$Create$_0(toString_1(message));
    }
    this.$this_1.removeAt_6niowx_k$(this.last_1);
    this.index_1 = this.last_1;
    this.last_1 = -1;
  };
  function ListIteratorImpl($outer, index) {
    this.$this_2 = $outer;
    IteratorImpl.call(this, $outer);
    Companion_instance_3.checkPositionIndex_w4k0on_k$(index, this.$this_2.get_size_woubt6_k$());
    this.index_1 = index;
  }
  function SubList(list, fromIndex, toIndex) {
    AbstractMutableList.call(this);
    this.list_1 = list;
    this.fromIndex_1 = fromIndex;
    this._size_1 = 0;
    Companion_instance_3.checkRangeIndexes_mmy49x_k$(this.fromIndex_1, toIndex, this.list_1.get_size_woubt6_k$());
    this._size_1 = toIndex - this.fromIndex_1 | 0;
  }
  protoOf(SubList).add_dl6gt3_k$ = function (index, element) {
    Companion_instance_3.checkPositionIndex_w4k0on_k$(index, this._size_1);
    this.list_1.add_dl6gt3_k$(this.fromIndex_1 + index | 0, element);
    this._size_1 = this._size_1 + 1 | 0;
  };
  protoOf(SubList).get_c1px32_k$ = function (index) {
    Companion_instance_3.checkElementIndex_s0yg86_k$(index, this._size_1);
    return this.list_1.get_c1px32_k$(this.fromIndex_1 + index | 0);
  };
  protoOf(SubList).removeAt_6niowx_k$ = function (index) {
    Companion_instance_3.checkElementIndex_s0yg86_k$(index, this._size_1);
    var result = this.list_1.removeAt_6niowx_k$(this.fromIndex_1 + index | 0);
    this._size_1 = this._size_1 - 1 | 0;
    return result;
  };
  protoOf(SubList).set_82063s_k$ = function (index, element) {
    Companion_instance_3.checkElementIndex_s0yg86_k$(index, this._size_1);
    return this.list_1.set_82063s_k$(this.fromIndex_1 + index | 0, element);
  };
  protoOf(SubList).removeRange_sm1kzt_k$ = function (fromIndex, toIndex) {
    this.list_1.removeRange_sm1kzt_k$(this.fromIndex_1 + fromIndex | 0, this.fromIndex_1 + toIndex | 0);
    this._size_1 = this._size_1 - (toIndex - fromIndex | 0) | 0;
  };
  protoOf(SubList).get_size_woubt6_k$ = function () {
    return this._size_1;
  };
  protoOf(SubList).checkIsMutable_jn1ih0_k$ = function () {
    return this.list_1.checkIsMutable_jn1ih0_k$();
  };
  function AbstractMutableList() {
    AbstractMutableCollection.call(this);
    this.modCount_1 = 0;
  }
  protoOf(AbstractMutableList).add_utx5q5_k$ = function (element) {
    this.checkIsMutable_jn1ih0_k$();
    this.add_dl6gt3_k$(this.get_size_woubt6_k$(), element);
    return true;
  };
  protoOf(AbstractMutableList).clear_j9egeb_k$ = function () {
    this.checkIsMutable_jn1ih0_k$();
    this.removeRange_sm1kzt_k$(0, this.get_size_woubt6_k$());
  };
  protoOf(AbstractMutableList).iterator_jk1svi_k$ = function () {
    return new IteratorImpl(this);
  };
  protoOf(AbstractMutableList).contains_aljjnj_k$ = function (element) {
    return this.indexOf_si1fv9_k$(element) >= 0;
  };
  protoOf(AbstractMutableList).indexOf_si1fv9_k$ = function (element) {
    var tmp$ret$1;
    $l$block: {
      // Inline function 'kotlin.collections.indexOfFirst' call
      var index = 0;
      var _iterator__ex2g4s = this.iterator_jk1svi_k$();
      while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
        var item = _iterator__ex2g4s.next_20eer_k$();
        if (equals(item, element)) {
          tmp$ret$1 = index;
          break $l$block;
        }
        index = index + 1 | 0;
      }
      tmp$ret$1 = -1;
    }
    return tmp$ret$1;
  };
  protoOf(AbstractMutableList).listIterator_70e65o_k$ = function (index) {
    return new ListIteratorImpl(this, index);
  };
  protoOf(AbstractMutableList).subList_xle3r2_k$ = function (fromIndex, toIndex) {
    return new SubList(this, fromIndex, toIndex);
  };
  protoOf(AbstractMutableList).removeRange_sm1kzt_k$ = function (fromIndex, toIndex) {
    var iterator = this.listIterator_70e65o_k$(fromIndex);
    // Inline function 'kotlin.repeat' call
    var times = toIndex - fromIndex | 0;
    var inductionVariable = 0;
    if (inductionVariable < times)
      do {
        var index = inductionVariable;
        inductionVariable = inductionVariable + 1 | 0;
        iterator.next_20eer_k$();
        iterator.remove_ldkf9o_k$();
      }
       while (inductionVariable < times);
  };
  protoOf(AbstractMutableList).equals = function (other) {
    if (other === this)
      return true;
    if (!(!(other == null) ? isInterface(other, KtList) : false))
      return false;
    return Companion_instance_3.orderedEquals_jt170c_k$(this, other);
  };
  protoOf(AbstractMutableList).hashCode = function () {
    return Companion_instance_3.orderedHashCode_srkix_k$(this);
  };
  function AbstractMutableMap() {
    AbstractMap.call(this);
    this.keysView_1 = null;
    this.valuesView_1 = null;
  }
  function AbstractMutableSet() {
    AbstractMutableCollection.call(this);
  }
  protoOf(AbstractMutableSet).equals = function (other) {
    if (other === this)
      return true;
    if (!(!(other == null) ? isInterface(other, KtSet) : false))
      return false;
    return Companion_instance_5.setEquals_mjzluv_k$(this, other);
  };
  protoOf(AbstractMutableSet).hashCode = function () {
    return Companion_instance_5.unorderedHashCode_8c2ypq_k$(this);
  };
  function arrayOfUninitializedElements(capacity) {
    // Inline function 'kotlin.require' call
    if (!(capacity >= 0)) {
      var message = 'capacity must be non-negative.';
      throw IllegalArgumentException_init_$Create$_0(toString_1(message));
    }
    // Inline function 'kotlin.arrayOfNulls' call
    // Inline function 'kotlin.js.unsafeCast' call
    // Inline function 'kotlin.js.asDynamic' call
    return Array(capacity);
  }
  function resetRange(_this__u8e3s4, fromIndex, toIndex) {
    // Inline function 'kotlin.js.nativeFill' call
    // Inline function 'kotlin.js.asDynamic' call
    _this__u8e3s4.fill(null, fromIndex, toIndex);
  }
  function copyOfUninitializedElements(_this__u8e3s4, newSize) {
    // Inline function 'kotlin.js.unsafeCast' call
    // Inline function 'kotlin.js.asDynamic' call
    return copyOf_2(_this__u8e3s4, newSize);
  }
  function Companion_1() {
    Companion_instance_1 = this;
    var tmp = this;
    // Inline function 'kotlin.also' call
    var this_0 = ArrayList_init_$Create$_0(0);
    this_0.isReadOnly_1 = true;
    tmp.Empty_1 = this_0;
  }
  var Companion_instance_1;
  function Companion_getInstance_1() {
    if (Companion_instance_1 == null)
      new Companion_1();
    return Companion_instance_1;
  }
  function ArrayList_init_$Init$($this) {
    // Inline function 'kotlin.emptyArray' call
    var tmp$ret$0 = [];
    ArrayList.call($this, tmp$ret$0);
    return $this;
  }
  function ArrayList_init_$Create$() {
    return ArrayList_init_$Init$(objectCreate(protoOf(ArrayList)));
  }
  function ArrayList_init_$Init$_0(initialCapacity, $this) {
    // Inline function 'kotlin.emptyArray' call
    var tmp$ret$0 = [];
    ArrayList.call($this, tmp$ret$0);
    // Inline function 'kotlin.require' call
    if (!(initialCapacity >= 0)) {
      var message = 'Negative initial capacity: ' + initialCapacity;
      throw IllegalArgumentException_init_$Create$_0(toString_1(message));
    }
    return $this;
  }
  function ArrayList_init_$Create$_0(initialCapacity) {
    return ArrayList_init_$Init$_0(initialCapacity, objectCreate(protoOf(ArrayList)));
  }
  function ArrayList_init_$Init$_1(elements, $this) {
    // Inline function 'kotlin.collections.toTypedArray' call
    var tmp$ret$0 = copyToArray(elements);
    ArrayList.call($this, tmp$ret$0);
    return $this;
  }
  function ArrayList_init_$Create$_1(elements) {
    return ArrayList_init_$Init$_1(elements, objectCreate(protoOf(ArrayList)));
  }
  function rangeCheck($this, index) {
    // Inline function 'kotlin.apply' call
    Companion_instance_3.checkElementIndex_s0yg86_k$(index, $this.get_size_woubt6_k$());
    return index;
  }
  function insertionRangeCheck($this, index) {
    // Inline function 'kotlin.apply' call
    Companion_instance_3.checkPositionIndex_w4k0on_k$(index, $this.get_size_woubt6_k$());
    return index;
  }
  function ArrayList(array) {
    Companion_getInstance_1();
    AbstractMutableList.call(this);
    this.array_1 = array;
    this.isReadOnly_1 = false;
  }
  protoOf(ArrayList).get_size_woubt6_k$ = function () {
    return this.array_1.length;
  };
  protoOf(ArrayList).get_c1px32_k$ = function (index) {
    var tmp = this.array_1[rangeCheck(this, index)];
    return (tmp == null ? true : !(tmp == null)) ? tmp : THROW_CCE();
  };
  protoOf(ArrayList).set_82063s_k$ = function (index, element) {
    this.checkIsMutable_jn1ih0_k$();
    rangeCheck(this, index);
    // Inline function 'kotlin.apply' call
    var this_0 = this.array_1[index];
    this.array_1[index] = element;
    var tmp = this_0;
    return (tmp == null ? true : !(tmp == null)) ? tmp : THROW_CCE();
  };
  protoOf(ArrayList).add_utx5q5_k$ = function (element) {
    this.checkIsMutable_jn1ih0_k$();
    // Inline function 'kotlin.js.asDynamic' call
    this.array_1.push(element);
    this.modCount_1 = this.modCount_1 + 1 | 0;
    return true;
  };
  protoOf(ArrayList).add_dl6gt3_k$ = function (index, element) {
    this.checkIsMutable_jn1ih0_k$();
    // Inline function 'kotlin.js.asDynamic' call
    this.array_1.splice(insertionRangeCheck(this, index), 0, element);
    this.modCount_1 = this.modCount_1 + 1 | 0;
  };
  protoOf(ArrayList).removeAt_6niowx_k$ = function (index) {
    this.checkIsMutable_jn1ih0_k$();
    rangeCheck(this, index);
    this.modCount_1 = this.modCount_1 + 1 | 0;
    var tmp;
    if (index === get_lastIndex_0(this)) {
      // Inline function 'kotlin.js.asDynamic' call
      tmp = this.array_1.pop();
    } else {
      // Inline function 'kotlin.js.asDynamic' call
      tmp = this.array_1.splice(index, 1)[0];
    }
    return tmp;
  };
  protoOf(ArrayList).removeRange_sm1kzt_k$ = function (fromIndex, toIndex) {
    this.checkIsMutable_jn1ih0_k$();
    this.modCount_1 = this.modCount_1 + 1 | 0;
    // Inline function 'kotlin.js.asDynamic' call
    this.array_1.splice(fromIndex, toIndex - fromIndex | 0);
  };
  protoOf(ArrayList).clear_j9egeb_k$ = function () {
    this.checkIsMutable_jn1ih0_k$();
    var tmp = this;
    // Inline function 'kotlin.emptyArray' call
    tmp.array_1 = [];
    this.modCount_1 = this.modCount_1 + 1 | 0;
  };
  protoOf(ArrayList).indexOf_si1fv9_k$ = function (element) {
    return indexOf(this.array_1, element);
  };
  protoOf(ArrayList).toString = function () {
    return arrayToString(this.array_1);
  };
  protoOf(ArrayList).toArray_jjyjqa_k$ = function () {
    return [].slice.call(this.array_1);
  };
  protoOf(ArrayList).toArray = function () {
    return this.toArray_jjyjqa_k$();
  };
  protoOf(ArrayList).checkIsMutable_jn1ih0_k$ = function () {
    if (this.isReadOnly_1)
      throw UnsupportedOperationException_init_$Create$();
  };
  var _stableSortingIsSupported;
  function sortArrayWith(array, comparator) {
    if (getStableSortingIsSupported()) {
      var comparison = sortArrayWith$lambda(comparator);
      // Inline function 'kotlin.js.asDynamic' call
      array.sort(comparison);
    } else {
      // Inline function 'kotlin.js.unsafeCast' call
      // Inline function 'kotlin.js.asDynamic' call
      mergeSort(array, 0, get_lastIndex(array), comparator);
    }
  }
  function getStableSortingIsSupported() {
    var tmp0_safe_receiver = _stableSortingIsSupported;
    if (tmp0_safe_receiver == null)
      null;
    else {
      // Inline function 'kotlin.let' call
      return tmp0_safe_receiver;
    }
    _stableSortingIsSupported = false;
    // Inline function 'kotlin.js.unsafeCast' call
    var array = [];
    var inductionVariable = 0;
    if (inductionVariable < 600)
      do {
        var index = inductionVariable;
        inductionVariable = inductionVariable + 1 | 0;
        // Inline function 'kotlin.js.asDynamic' call
        array.push(index);
      }
       while (inductionVariable < 600);
    var comparison = getStableSortingIsSupported$lambda;
    // Inline function 'kotlin.js.asDynamic' call
    array.sort(comparison);
    var inductionVariable_0 = 1;
    var last = array.length;
    if (inductionVariable_0 < last)
      do {
        var index_0 = inductionVariable_0;
        inductionVariable_0 = inductionVariable_0 + 1 | 0;
        var a = array[index_0 - 1 | 0];
        var b = array[index_0];
        if ((a & 3) === (b & 3) && a >= b)
          return false;
      }
       while (inductionVariable_0 < last);
    _stableSortingIsSupported = true;
    return true;
  }
  function mergeSort(array, start, endInclusive, comparator) {
    // Inline function 'kotlin.arrayOfNulls' call
    var size = array.length;
    // Inline function 'kotlin.js.unsafeCast' call
    // Inline function 'kotlin.js.asDynamic' call
    var buffer = Array(size);
    var result = mergeSort_0(array, buffer, start, endInclusive, comparator);
    if (!(result === array)) {
      var inductionVariable = start;
      if (inductionVariable <= endInclusive)
        do {
          var i = inductionVariable;
          inductionVariable = inductionVariable + 1 | 0;
          array[i] = result[i];
        }
         while (!(i === endInclusive));
    }
  }
  function mergeSort_0(array, buffer, start, end, comparator) {
    if (start === end) {
      return array;
    }
    var median = (start + end | 0) / 2 | 0;
    var left = mergeSort_0(array, buffer, start, median, comparator);
    var right = mergeSort_0(array, buffer, median + 1 | 0, end, comparator);
    var target = left === buffer ? array : buffer;
    var leftIndex = start;
    var rightIndex = median + 1 | 0;
    var inductionVariable = start;
    if (inductionVariable <= end)
      do {
        var i = inductionVariable;
        inductionVariable = inductionVariable + 1 | 0;
        if (leftIndex <= median && rightIndex <= end) {
          var leftValue = left[leftIndex];
          var rightValue = right[rightIndex];
          if (comparator.compare(leftValue, rightValue) <= 0) {
            target[i] = leftValue;
            leftIndex = leftIndex + 1 | 0;
          } else {
            target[i] = rightValue;
            rightIndex = rightIndex + 1 | 0;
          }
        } else if (leftIndex <= median) {
          target[i] = left[leftIndex];
          leftIndex = leftIndex + 1 | 0;
        } else {
          target[i] = right[rightIndex];
          rightIndex = rightIndex + 1 | 0;
        }
      }
       while (!(i === end));
    return target;
  }
  function sortArrayWith$lambda($comparator) {
    return function (a, b) {
      return $comparator.compare(a, b);
    };
  }
  function getStableSortingIsSupported$lambda(a, b) {
    return (a & 3) - (b & 3) | 0;
  }
  function HashMap_init_$Init$(internalMap, $this) {
    AbstractMutableMap.call($this);
    HashMap.call($this);
    $this.internalMap_1 = internalMap;
    return $this;
  }
  function HashMap_init_$Init$_0($this) {
    HashMap_init_$Init$(InternalHashMap_init_$Create$(), $this);
    return $this;
  }
  function HashMap_init_$Create$() {
    return HashMap_init_$Init$_0(objectCreate(protoOf(HashMap)));
  }
  protoOf(HashMap).clear_j9egeb_k$ = function () {
    this.internalMap_1.clear_j9egeb_k$();
  };
  protoOf(HashMap).containsKey_aw81wo_k$ = function (key) {
    return this.internalMap_1.contains_vbgn2f_k$(key);
  };
  protoOf(HashMap).get_entries_p20ztl_k$ = function () {
    var tmp0_elvis_lhs = this.entriesView_1;
    var tmp;
    if (tmp0_elvis_lhs == null) {
      // Inline function 'kotlin.also' call
      var this_0 = new HashMapEntrySet(this.internalMap_1);
      this.entriesView_1 = this_0;
      tmp = this_0;
    } else {
      tmp = tmp0_elvis_lhs;
    }
    return tmp;
  };
  protoOf(HashMap).get_wei43m_k$ = function (key) {
    return this.internalMap_1.get_wei43m_k$(key);
  };
  protoOf(HashMap).put_4fpzoq_k$ = function (key, value) {
    return this.internalMap_1.put_4fpzoq_k$(key, value);
  };
  protoOf(HashMap).get_size_woubt6_k$ = function () {
    return this.internalMap_1.get_size_woubt6_k$();
  };
  function HashMap() {
    this.entriesView_1 = null;
  }
  function HashMapEntrySet(backing) {
    HashMapEntrySetBase.call(this, backing);
  }
  protoOf(HashMapEntrySet).iterator_jk1svi_k$ = function () {
    return this.backing_1.entriesIterator_or017i_k$();
  };
  function HashMapEntrySetBase(backing) {
    AbstractMutableSet.call(this);
    this.backing_1 = backing;
  }
  protoOf(HashMapEntrySetBase).get_size_woubt6_k$ = function () {
    return this.backing_1.get_size_woubt6_k$();
  };
  protoOf(HashMapEntrySetBase).isEmpty_y1axqb_k$ = function () {
    return this.backing_1.get_size_woubt6_k$() === 0;
  };
  protoOf(HashMapEntrySetBase).contains_pftbw2_k$ = function (element) {
    return this.backing_1.containsEntry_jg6xfi_k$(element);
  };
  protoOf(HashMapEntrySetBase).contains_aljjnj_k$ = function (element) {
    if (!(!(element == null) ? isInterface(element, Entry) : false))
      return false;
    return this.contains_pftbw2_k$((!(element == null) ? isInterface(element, Entry) : false) ? element : THROW_CCE());
  };
  protoOf(HashMapEntrySetBase).add_k8z7xs_k$ = function (element) {
    throw UnsupportedOperationException_init_$Create$();
  };
  protoOf(HashMapEntrySetBase).add_utx5q5_k$ = function (element) {
    return this.add_k8z7xs_k$((!(element == null) ? isInterface(element, Entry) : false) ? element : THROW_CCE());
  };
  protoOf(HashMapEntrySetBase).containsAll_bwkf3g_k$ = function (elements) {
    return this.backing_1.containsAllEntries_m9iqdx_k$(elements);
  };
  function HashSet_init_$Init$(map, $this) {
    AbstractMutableSet.call($this);
    HashSet.call($this);
    $this.internalMap_1 = map;
    return $this;
  }
  function HashSet_init_$Init$_0($this) {
    HashSet_init_$Init$(InternalHashMap_init_$Create$(), $this);
    return $this;
  }
  function HashSet_init_$Create$() {
    return HashSet_init_$Init$_0(objectCreate(protoOf(HashSet)));
  }
  function HashSet_init_$Init$_1(initialCapacity, loadFactor, $this) {
    HashSet_init_$Init$(InternalHashMap_init_$Create$_0(initialCapacity, loadFactor), $this);
    return $this;
  }
  function HashSet_init_$Init$_2(initialCapacity, $this) {
    HashSet_init_$Init$_1(initialCapacity, 1.0, $this);
    return $this;
  }
  function HashSet_init_$Create$_0(initialCapacity) {
    return HashSet_init_$Init$_2(initialCapacity, objectCreate(protoOf(HashSet)));
  }
  protoOf(HashSet).add_utx5q5_k$ = function (element) {
    return this.internalMap_1.put_4fpzoq_k$(element, true) == null;
  };
  protoOf(HashSet).contains_aljjnj_k$ = function (element) {
    return this.internalMap_1.contains_vbgn2f_k$(element);
  };
  protoOf(HashSet).isEmpty_y1axqb_k$ = function () {
    return this.internalMap_1.get_size_woubt6_k$() === 0;
  };
  protoOf(HashSet).iterator_jk1svi_k$ = function () {
    return this.internalMap_1.keysIterator_mjslfm_k$();
  };
  protoOf(HashSet).get_size_woubt6_k$ = function () {
    return this.internalMap_1.get_size_woubt6_k$();
  };
  function HashSet() {
  }
  function computeHashSize($this, capacity) {
    return takeHighestOneBit(imul(coerceAtLeast(capacity, 1), 3));
  }
  function computeShift($this, hashSize) {
    // Inline function 'kotlin.countLeadingZeroBits' call
    return clz32(hashSize) + 1 | 0;
  }
  function checkForComodification($this) {
    if (!($this.map_1.modCount_1 === $this.expectedModCount_1))
      throw ConcurrentModificationException_init_$Create$_0('The backing map has been modified after this entry was obtained.');
  }
  function InternalHashMap_init_$Init$($this) {
    InternalHashMap_init_$Init$_0(8, $this);
    return $this;
  }
  function InternalHashMap_init_$Create$() {
    return InternalHashMap_init_$Init$(objectCreate(protoOf(InternalHashMap)));
  }
  function InternalHashMap_init_$Init$_0(initialCapacity, $this) {
    InternalHashMap.call($this, arrayOfUninitializedElements(initialCapacity), null, new Int32Array(initialCapacity), new Int32Array(computeHashSize(Companion_instance_2, initialCapacity)), 2, 0);
    return $this;
  }
  function InternalHashMap_init_$Init$_1(initialCapacity, loadFactor, $this) {
    InternalHashMap_init_$Init$_0(initialCapacity, $this);
    // Inline function 'kotlin.require' call
    if (!(loadFactor > 0)) {
      var message = 'Non-positive load factor: ' + loadFactor;
      throw IllegalArgumentException_init_$Create$_0(toString_1(message));
    }
    return $this;
  }
  function InternalHashMap_init_$Create$_0(initialCapacity, loadFactor) {
    return InternalHashMap_init_$Init$_1(initialCapacity, loadFactor, objectCreate(protoOf(InternalHashMap)));
  }
  function _get_capacity__a9k9f3($this) {
    return $this.keysArray_1.length;
  }
  function _get_hashSize__tftcho($this) {
    return $this.hashArray_1.length;
  }
  function registerModification($this) {
    $this.modCount_1 = $this.modCount_1 + 1 | 0;
  }
  function ensureExtraCapacity($this, n) {
    if (shouldCompact($this, n)) {
      compact($this, true);
    } else {
      ensureCapacity($this, $this.length_1 + n | 0);
    }
  }
  function shouldCompact($this, extraCapacity) {
    var spareCapacity = _get_capacity__a9k9f3($this) - $this.length_1 | 0;
    var gaps = $this.length_1 - $this.get_size_woubt6_k$() | 0;
    return spareCapacity < extraCapacity && (gaps + spareCapacity | 0) >= extraCapacity && gaps >= (_get_capacity__a9k9f3($this) / 4 | 0);
  }
  function ensureCapacity($this, minCapacity) {
    if (minCapacity < 0)
      throw RuntimeException_init_$Create$_0('too many elements');
    if (minCapacity > _get_capacity__a9k9f3($this)) {
      var newSize = Companion_instance_3.newCapacity_k5ozfy_k$(_get_capacity__a9k9f3($this), minCapacity);
      $this.keysArray_1 = copyOfUninitializedElements($this.keysArray_1, newSize);
      var tmp = $this;
      var tmp0_safe_receiver = $this.valuesArray_1;
      tmp.valuesArray_1 = tmp0_safe_receiver == null ? null : copyOfUninitializedElements(tmp0_safe_receiver, newSize);
      $this.presenceArray_1 = copyOf_1($this.presenceArray_1, newSize);
      var newHashSize = computeHashSize(Companion_instance_2, newSize);
      if (newHashSize > _get_hashSize__tftcho($this)) {
        rehash($this, newHashSize);
      }
    }
  }
  function allocateValuesArray($this) {
    var curValuesArray = $this.valuesArray_1;
    if (!(curValuesArray == null))
      return curValuesArray;
    var newValuesArray = arrayOfUninitializedElements(_get_capacity__a9k9f3($this));
    $this.valuesArray_1 = newValuesArray;
    return newValuesArray;
  }
  function hash($this, key) {
    return key == null ? 0 : imul(hashCode(key), -1640531527) >>> $this.hashShift_1 | 0;
  }
  function compact($this, updateHashArray) {
    var i = 0;
    var j = 0;
    var valuesArray = $this.valuesArray_1;
    while (i < $this.length_1) {
      var hash = $this.presenceArray_1[i];
      if (hash >= 0) {
        $this.keysArray_1[j] = $this.keysArray_1[i];
        if (!(valuesArray == null)) {
          valuesArray[j] = valuesArray[i];
        }
        if (updateHashArray) {
          $this.presenceArray_1[j] = hash;
          $this.hashArray_1[hash] = j + 1 | 0;
        }
        j = j + 1 | 0;
      }
      i = i + 1 | 0;
    }
    resetRange($this.keysArray_1, j, $this.length_1);
    if (valuesArray == null)
      null;
    else {
      resetRange(valuesArray, j, $this.length_1);
    }
    $this.length_1 = j;
  }
  function rehash($this, newHashSize) {
    registerModification($this);
    if ($this.length_1 > $this._size_1) {
      compact($this, false);
    }
    $this.hashArray_1 = new Int32Array(newHashSize);
    $this.hashShift_1 = computeShift(Companion_instance_2, newHashSize);
    var i = 0;
    while (i < $this.length_1) {
      var _unary__edvuaz = i;
      i = _unary__edvuaz + 1 | 0;
      if (!putRehash($this, _unary__edvuaz)) {
        throw IllegalStateException_init_$Create$_0('This cannot happen with fixed magic multiplier and grow-only hash array. Have object hashCodes changed?');
      }
    }
  }
  function putRehash($this, i) {
    var hash_0 = hash($this, $this.keysArray_1[i]);
    var probesLeft = $this.maxProbeDistance_1;
    while (true) {
      var index = $this.hashArray_1[hash_0];
      if (index === 0) {
        $this.hashArray_1[hash_0] = i + 1 | 0;
        $this.presenceArray_1[i] = hash_0;
        return true;
      }
      probesLeft = probesLeft - 1 | 0;
      if (probesLeft < 0)
        return false;
      var _unary__edvuaz = hash_0;
      hash_0 = _unary__edvuaz - 1 | 0;
      if (_unary__edvuaz === 0)
        hash_0 = _get_hashSize__tftcho($this) - 1 | 0;
    }
  }
  function findKey($this, key) {
    var hash_0 = hash($this, key);
    var probesLeft = $this.maxProbeDistance_1;
    while (true) {
      var index = $this.hashArray_1[hash_0];
      if (index === 0)
        return -1;
      if (index > 0 && equals($this.keysArray_1[index - 1 | 0], key))
        return index - 1 | 0;
      probesLeft = probesLeft - 1 | 0;
      if (probesLeft < 0)
        return -1;
      var _unary__edvuaz = hash_0;
      hash_0 = _unary__edvuaz - 1 | 0;
      if (_unary__edvuaz === 0)
        hash_0 = _get_hashSize__tftcho($this) - 1 | 0;
    }
  }
  function addKey($this, key) {
    $this.checkIsMutable_h5js84_k$();
    retry: while (true) {
      var hash_0 = hash($this, key);
      var tentativeMaxProbeDistance = coerceAtMost(imul($this.maxProbeDistance_1, 2), _get_hashSize__tftcho($this) / 2 | 0);
      var probeDistance = 0;
      while (true) {
        var index = $this.hashArray_1[hash_0];
        if (index <= 0) {
          if ($this.length_1 >= _get_capacity__a9k9f3($this)) {
            ensureExtraCapacity($this, 1);
            continue retry;
          }
          var _unary__edvuaz = $this.length_1;
          $this.length_1 = _unary__edvuaz + 1 | 0;
          var putIndex = _unary__edvuaz;
          $this.keysArray_1[putIndex] = key;
          $this.presenceArray_1[putIndex] = hash_0;
          $this.hashArray_1[hash_0] = putIndex + 1 | 0;
          $this._size_1 = $this._size_1 + 1 | 0;
          registerModification($this);
          if (probeDistance > $this.maxProbeDistance_1)
            $this.maxProbeDistance_1 = probeDistance;
          return putIndex;
        }
        if (equals($this.keysArray_1[index - 1 | 0], key)) {
          return -index | 0;
        }
        probeDistance = probeDistance + 1 | 0;
        if (probeDistance > tentativeMaxProbeDistance) {
          rehash($this, imul(_get_hashSize__tftcho($this), 2));
          continue retry;
        }
        var _unary__edvuaz_0 = hash_0;
        hash_0 = _unary__edvuaz_0 - 1 | 0;
        if (_unary__edvuaz_0 === 0)
          hash_0 = _get_hashSize__tftcho($this) - 1 | 0;
      }
    }
  }
  function contentEquals($this, other) {
    return $this._size_1 === other.get_size_woubt6_k$() && $this.containsAllEntries_m9iqdx_k$(other.get_entries_p20ztl_k$());
  }
  function Companion_2() {
    this.MAGIC_1 = -1640531527;
    this.INITIAL_CAPACITY_1 = 8;
    this.INITIAL_MAX_PROBE_DISTANCE_1 = 2;
    this.TOMBSTONE_1 = -1;
  }
  var Companion_instance_2;
  function Companion_getInstance_2() {
    return Companion_instance_2;
  }
  function Itr(map) {
    this.map_1 = map;
    this.index_1 = 0;
    this.lastIndex_1 = -1;
    this.expectedModCount_1 = this.map_1.modCount_1;
    this.initNext_evzkid_k$();
  }
  protoOf(Itr).initNext_evzkid_k$ = function () {
    while (this.index_1 < this.map_1.length_1 && this.map_1.presenceArray_1[this.index_1] < 0) {
      this.index_1 = this.index_1 + 1 | 0;
    }
  };
  protoOf(Itr).hasNext_bitz1p_k$ = function () {
    return this.index_1 < this.map_1.length_1;
  };
  protoOf(Itr).checkForComodification_o4dljl_k$ = function () {
    if (!(this.map_1.modCount_1 === this.expectedModCount_1))
      throw ConcurrentModificationException_init_$Create$();
  };
  function KeysItr(map) {
    Itr.call(this, map);
  }
  protoOf(KeysItr).next_20eer_k$ = function () {
    this.checkForComodification_o4dljl_k$();
    if (this.index_1 >= this.map_1.length_1)
      throw NoSuchElementException_init_$Create$();
    var tmp = this;
    var _unary__edvuaz = this.index_1;
    this.index_1 = _unary__edvuaz + 1 | 0;
    tmp.lastIndex_1 = _unary__edvuaz;
    var result = this.map_1.keysArray_1[this.lastIndex_1];
    this.initNext_evzkid_k$();
    return result;
  };
  function EntriesItr(map) {
    Itr.call(this, map);
  }
  protoOf(EntriesItr).next_20eer_k$ = function () {
    this.checkForComodification_o4dljl_k$();
    if (this.index_1 >= this.map_1.length_1)
      throw NoSuchElementException_init_$Create$();
    var tmp = this;
    var _unary__edvuaz = this.index_1;
    this.index_1 = _unary__edvuaz + 1 | 0;
    tmp.lastIndex_1 = _unary__edvuaz;
    var result = new EntryRef(this.map_1, this.lastIndex_1);
    this.initNext_evzkid_k$();
    return result;
  };
  protoOf(EntriesItr).nextHashCode_b13whm_k$ = function () {
    if (this.index_1 >= this.map_1.length_1)
      throw NoSuchElementException_init_$Create$();
    var tmp = this;
    var _unary__edvuaz = this.index_1;
    this.index_1 = _unary__edvuaz + 1 | 0;
    tmp.lastIndex_1 = _unary__edvuaz;
    // Inline function 'kotlin.hashCode' call
    var tmp0_safe_receiver = this.map_1.keysArray_1[this.lastIndex_1];
    var tmp1_elvis_lhs = tmp0_safe_receiver == null ? null : hashCode(tmp0_safe_receiver);
    var tmp_0 = tmp1_elvis_lhs == null ? 0 : tmp1_elvis_lhs;
    // Inline function 'kotlin.hashCode' call
    var tmp0_safe_receiver_0 = ensureNotNull(this.map_1.valuesArray_1)[this.lastIndex_1];
    var tmp1_elvis_lhs_0 = tmp0_safe_receiver_0 == null ? null : hashCode(tmp0_safe_receiver_0);
    var result = tmp_0 ^ (tmp1_elvis_lhs_0 == null ? 0 : tmp1_elvis_lhs_0);
    this.initNext_evzkid_k$();
    return result;
  };
  protoOf(EntriesItr).nextAppendString_konuli_k$ = function (sb) {
    if (this.index_1 >= this.map_1.length_1)
      throw NoSuchElementException_init_$Create$();
    var tmp = this;
    var _unary__edvuaz = this.index_1;
    this.index_1 = _unary__edvuaz + 1 | 0;
    tmp.lastIndex_1 = _unary__edvuaz;
    var key = this.map_1.keysArray_1[this.lastIndex_1];
    if (equals(key, this.map_1))
      sb.append_22ad7x_k$('(this Map)');
    else
      sb.append_t8pm91_k$(key);
    sb.append_58al37_k$(_Char___init__impl__6a9atx(61));
    var value = ensureNotNull(this.map_1.valuesArray_1)[this.lastIndex_1];
    if (equals(value, this.map_1))
      sb.append_22ad7x_k$('(this Map)');
    else
      sb.append_t8pm91_k$(value);
    this.initNext_evzkid_k$();
  };
  function EntryRef(map, index) {
    this.map_1 = map;
    this.index_1 = index;
    this.expectedModCount_1 = this.map_1.modCount_1;
  }
  protoOf(EntryRef).get_key_18j28a_k$ = function () {
    checkForComodification(this);
    return this.map_1.keysArray_1[this.index_1];
  };
  protoOf(EntryRef).get_value_j01efc_k$ = function () {
    checkForComodification(this);
    return ensureNotNull(this.map_1.valuesArray_1)[this.index_1];
  };
  protoOf(EntryRef).equals = function (other) {
    var tmp;
    var tmp_0;
    if (!(other == null) ? isInterface(other, Entry) : false) {
      tmp_0 = equals(other.get_key_18j28a_k$(), this.get_key_18j28a_k$());
    } else {
      tmp_0 = false;
    }
    if (tmp_0) {
      tmp = equals(other.get_value_j01efc_k$(), this.get_value_j01efc_k$());
    } else {
      tmp = false;
    }
    return tmp;
  };
  protoOf(EntryRef).hashCode = function () {
    // Inline function 'kotlin.hashCode' call
    var tmp0_safe_receiver = this.get_key_18j28a_k$();
    var tmp1_elvis_lhs = tmp0_safe_receiver == null ? null : hashCode(tmp0_safe_receiver);
    var tmp = tmp1_elvis_lhs == null ? 0 : tmp1_elvis_lhs;
    // Inline function 'kotlin.hashCode' call
    var tmp0_safe_receiver_0 = this.get_value_j01efc_k$();
    var tmp1_elvis_lhs_0 = tmp0_safe_receiver_0 == null ? null : hashCode(tmp0_safe_receiver_0);
    return tmp ^ (tmp1_elvis_lhs_0 == null ? 0 : tmp1_elvis_lhs_0);
  };
  protoOf(EntryRef).toString = function () {
    return toString_0(this.get_key_18j28a_k$()) + '=' + toString_0(this.get_value_j01efc_k$());
  };
  function InternalHashMap(keysArray, valuesArray, presenceArray, hashArray, maxProbeDistance, length) {
    this.keysArray_1 = keysArray;
    this.valuesArray_1 = valuesArray;
    this.presenceArray_1 = presenceArray;
    this.hashArray_1 = hashArray;
    this.maxProbeDistance_1 = maxProbeDistance;
    this.length_1 = length;
    this.hashShift_1 = computeShift(Companion_instance_2, _get_hashSize__tftcho(this));
    this.modCount_1 = 0;
    this._size_1 = 0;
    this.isReadOnly_1 = false;
  }
  protoOf(InternalHashMap).get_size_woubt6_k$ = function () {
    return this._size_1;
  };
  protoOf(InternalHashMap).get_wei43m_k$ = function (key) {
    var index = findKey(this, key);
    if (index < 0)
      return null;
    return ensureNotNull(this.valuesArray_1)[index];
  };
  protoOf(InternalHashMap).contains_vbgn2f_k$ = function (key) {
    return findKey(this, key) >= 0;
  };
  protoOf(InternalHashMap).put_4fpzoq_k$ = function (key, value) {
    var index = addKey(this, key);
    var valuesArray = allocateValuesArray(this);
    if (index < 0) {
      var oldValue = valuesArray[(-index | 0) - 1 | 0];
      valuesArray[(-index | 0) - 1 | 0] = value;
      return oldValue;
    } else {
      valuesArray[index] = value;
      return null;
    }
  };
  protoOf(InternalHashMap).clear_j9egeb_k$ = function () {
    this.checkIsMutable_h5js84_k$();
    var inductionVariable = 0;
    var last = this.length_1 - 1 | 0;
    if (inductionVariable <= last)
      do {
        var i = inductionVariable;
        inductionVariable = inductionVariable + 1 | 0;
        var hash = this.presenceArray_1[i];
        if (hash >= 0) {
          this.hashArray_1[hash] = 0;
          this.presenceArray_1[i] = -1;
        }
      }
       while (!(i === last));
    resetRange(this.keysArray_1, 0, this.length_1);
    var tmp0_safe_receiver = this.valuesArray_1;
    if (tmp0_safe_receiver == null)
      null;
    else {
      resetRange(tmp0_safe_receiver, 0, this.length_1);
    }
    this._size_1 = 0;
    this.length_1 = 0;
    registerModification(this);
  };
  protoOf(InternalHashMap).equals = function (other) {
    var tmp;
    if (other === this) {
      tmp = true;
    } else {
      var tmp_0;
      if (!(other == null) ? isInterface(other, KtMap) : false) {
        tmp_0 = contentEquals(this, other);
      } else {
        tmp_0 = false;
      }
      tmp = tmp_0;
    }
    return tmp;
  };
  protoOf(InternalHashMap).hashCode = function () {
    var result = 0;
    var it = this.entriesIterator_or017i_k$();
    while (it.hasNext_bitz1p_k$()) {
      result = result + it.nextHashCode_b13whm_k$() | 0;
    }
    return result;
  };
  protoOf(InternalHashMap).toString = function () {
    var sb = StringBuilder_init_$Create$(2 + imul(this._size_1, 3) | 0);
    sb.append_22ad7x_k$('{');
    var i = 0;
    var it = this.entriesIterator_or017i_k$();
    while (it.hasNext_bitz1p_k$()) {
      if (i > 0) {
        sb.append_22ad7x_k$(', ');
      }
      it.nextAppendString_konuli_k$(sb);
      i = i + 1 | 0;
    }
    sb.append_22ad7x_k$('}');
    return sb.toString();
  };
  protoOf(InternalHashMap).checkIsMutable_h5js84_k$ = function () {
    if (this.isReadOnly_1)
      throw UnsupportedOperationException_init_$Create$();
  };
  protoOf(InternalHashMap).containsEntry_jg6xfi_k$ = function (entry) {
    var index = findKey(this, entry.get_key_18j28a_k$());
    if (index < 0)
      return false;
    return equals(ensureNotNull(this.valuesArray_1)[index], entry.get_value_j01efc_k$());
  };
  protoOf(InternalHashMap).containsOtherEntry_yvdc55_k$ = function (entry) {
    return this.containsEntry_jg6xfi_k$(isInterface(entry, Entry) ? entry : THROW_CCE());
  };
  protoOf(InternalHashMap).keysIterator_mjslfm_k$ = function () {
    return new KeysItr(this);
  };
  protoOf(InternalHashMap).entriesIterator_or017i_k$ = function () {
    return new EntriesItr(this);
  };
  function InternalMap() {
  }
  function LinkedHashSet_init_$Init$($this) {
    HashSet_init_$Init$_0($this);
    LinkedHashSet.call($this);
    return $this;
  }
  function LinkedHashSet_init_$Create$() {
    return LinkedHashSet_init_$Init$(objectCreate(protoOf(LinkedHashSet)));
  }
  function LinkedHashSet_init_$Init$_0(initialCapacity, loadFactor, $this) {
    HashSet_init_$Init$_1(initialCapacity, loadFactor, $this);
    LinkedHashSet.call($this);
    return $this;
  }
  function LinkedHashSet_init_$Init$_1(initialCapacity, $this) {
    LinkedHashSet_init_$Init$_0(initialCapacity, 1.0, $this);
    return $this;
  }
  function LinkedHashSet_init_$Create$_0(initialCapacity) {
    return LinkedHashSet_init_$Init$_1(initialCapacity, objectCreate(protoOf(LinkedHashSet)));
  }
  function LinkedHashSet() {
  }
  function Exception_init_$Init$($this) {
    extendThrowable($this);
    Exception.call($this);
    return $this;
  }
  function Exception_init_$Create$() {
    var tmp = Exception_init_$Init$(objectCreate(protoOf(Exception)));
    captureStack(tmp, Exception_init_$Create$);
    return tmp;
  }
  function Exception_init_$Init$_0(message, $this) {
    extendThrowable($this, message);
    Exception.call($this);
    return $this;
  }
  function Exception_init_$Create$_0(message) {
    var tmp = Exception_init_$Init$_0(message, objectCreate(protoOf(Exception)));
    captureStack(tmp, Exception_init_$Create$_0);
    return tmp;
  }
  function Exception() {
    captureStack(this, Exception);
  }
  function IllegalArgumentException_init_$Init$($this) {
    RuntimeException_init_$Init$($this);
    IllegalArgumentException.call($this);
    return $this;
  }
  function IllegalArgumentException_init_$Create$() {
    var tmp = IllegalArgumentException_init_$Init$(objectCreate(protoOf(IllegalArgumentException)));
    captureStack(tmp, IllegalArgumentException_init_$Create$);
    return tmp;
  }
  function IllegalArgumentException_init_$Init$_0(message, $this) {
    RuntimeException_init_$Init$_0(message, $this);
    IllegalArgumentException.call($this);
    return $this;
  }
  function IllegalArgumentException_init_$Create$_0(message) {
    var tmp = IllegalArgumentException_init_$Init$_0(message, objectCreate(protoOf(IllegalArgumentException)));
    captureStack(tmp, IllegalArgumentException_init_$Create$_0);
    return tmp;
  }
  function IllegalArgumentException() {
    captureStack(this, IllegalArgumentException);
  }
  function IllegalStateException_init_$Init$($this) {
    RuntimeException_init_$Init$($this);
    IllegalStateException.call($this);
    return $this;
  }
  function IllegalStateException_init_$Create$() {
    var tmp = IllegalStateException_init_$Init$(objectCreate(protoOf(IllegalStateException)));
    captureStack(tmp, IllegalStateException_init_$Create$);
    return tmp;
  }
  function IllegalStateException_init_$Init$_0(message, $this) {
    RuntimeException_init_$Init$_0(message, $this);
    IllegalStateException.call($this);
    return $this;
  }
  function IllegalStateException_init_$Create$_0(message) {
    var tmp = IllegalStateException_init_$Init$_0(message, objectCreate(protoOf(IllegalStateException)));
    captureStack(tmp, IllegalStateException_init_$Create$_0);
    return tmp;
  }
  function IllegalStateException() {
    captureStack(this, IllegalStateException);
  }
  function UnsupportedOperationException_init_$Init$($this) {
    RuntimeException_init_$Init$($this);
    UnsupportedOperationException.call($this);
    return $this;
  }
  function UnsupportedOperationException_init_$Create$() {
    var tmp = UnsupportedOperationException_init_$Init$(objectCreate(protoOf(UnsupportedOperationException)));
    captureStack(tmp, UnsupportedOperationException_init_$Create$);
    return tmp;
  }
  function UnsupportedOperationException() {
    captureStack(this, UnsupportedOperationException);
  }
  function RuntimeException_init_$Init$($this) {
    Exception_init_$Init$($this);
    RuntimeException.call($this);
    return $this;
  }
  function RuntimeException_init_$Create$() {
    var tmp = RuntimeException_init_$Init$(objectCreate(protoOf(RuntimeException)));
    captureStack(tmp, RuntimeException_init_$Create$);
    return tmp;
  }
  function RuntimeException_init_$Init$_0(message, $this) {
    Exception_init_$Init$_0(message, $this);
    RuntimeException.call($this);
    return $this;
  }
  function RuntimeException_init_$Create$_0(message) {
    var tmp = RuntimeException_init_$Init$_0(message, objectCreate(protoOf(RuntimeException)));
    captureStack(tmp, RuntimeException_init_$Create$_0);
    return tmp;
  }
  function RuntimeException() {
    captureStack(this, RuntimeException);
  }
  function NoSuchElementException_init_$Init$($this) {
    RuntimeException_init_$Init$($this);
    NoSuchElementException.call($this);
    return $this;
  }
  function NoSuchElementException_init_$Create$() {
    var tmp = NoSuchElementException_init_$Init$(objectCreate(protoOf(NoSuchElementException)));
    captureStack(tmp, NoSuchElementException_init_$Create$);
    return tmp;
  }
  function NoSuchElementException_init_$Init$_0(message, $this) {
    RuntimeException_init_$Init$_0(message, $this);
    NoSuchElementException.call($this);
    return $this;
  }
  function NoSuchElementException_init_$Create$_0(message) {
    var tmp = NoSuchElementException_init_$Init$_0(message, objectCreate(protoOf(NoSuchElementException)));
    captureStack(tmp, NoSuchElementException_init_$Create$_0);
    return tmp;
  }
  function NoSuchElementException() {
    captureStack(this, NoSuchElementException);
  }
  function IndexOutOfBoundsException_init_$Init$($this) {
    RuntimeException_init_$Init$($this);
    IndexOutOfBoundsException.call($this);
    return $this;
  }
  function IndexOutOfBoundsException_init_$Create$() {
    var tmp = IndexOutOfBoundsException_init_$Init$(objectCreate(protoOf(IndexOutOfBoundsException)));
    captureStack(tmp, IndexOutOfBoundsException_init_$Create$);
    return tmp;
  }
  function IndexOutOfBoundsException_init_$Init$_0(message, $this) {
    RuntimeException_init_$Init$_0(message, $this);
    IndexOutOfBoundsException.call($this);
    return $this;
  }
  function IndexOutOfBoundsException_init_$Create$_0(message) {
    var tmp = IndexOutOfBoundsException_init_$Init$_0(message, objectCreate(protoOf(IndexOutOfBoundsException)));
    captureStack(tmp, IndexOutOfBoundsException_init_$Create$_0);
    return tmp;
  }
  function IndexOutOfBoundsException() {
    captureStack(this, IndexOutOfBoundsException);
  }
  function ConcurrentModificationException_init_$Init$($this) {
    RuntimeException_init_$Init$($this);
    ConcurrentModificationException.call($this);
    return $this;
  }
  function ConcurrentModificationException_init_$Create$() {
    var tmp = ConcurrentModificationException_init_$Init$(objectCreate(protoOf(ConcurrentModificationException)));
    captureStack(tmp, ConcurrentModificationException_init_$Create$);
    return tmp;
  }
  function ConcurrentModificationException_init_$Init$_0(message, $this) {
    RuntimeException_init_$Init$_0(message, $this);
    ConcurrentModificationException.call($this);
    return $this;
  }
  function ConcurrentModificationException_init_$Create$_0(message) {
    var tmp = ConcurrentModificationException_init_$Init$_0(message, objectCreate(protoOf(ConcurrentModificationException)));
    captureStack(tmp, ConcurrentModificationException_init_$Create$_0);
    return tmp;
  }
  function ConcurrentModificationException() {
    captureStack(this, ConcurrentModificationException);
  }
  function NullPointerException_init_$Init$($this) {
    RuntimeException_init_$Init$($this);
    NullPointerException.call($this);
    return $this;
  }
  function NullPointerException_init_$Create$() {
    var tmp = NullPointerException_init_$Init$(objectCreate(protoOf(NullPointerException)));
    captureStack(tmp, NullPointerException_init_$Create$);
    return tmp;
  }
  function NullPointerException() {
    captureStack(this, NullPointerException);
  }
  function ClassCastException_init_$Init$($this) {
    RuntimeException_init_$Init$($this);
    ClassCastException.call($this);
    return $this;
  }
  function ClassCastException_init_$Create$() {
    var tmp = ClassCastException_init_$Init$(objectCreate(protoOf(ClassCastException)));
    captureStack(tmp, ClassCastException_init_$Create$);
    return tmp;
  }
  function ClassCastException() {
    captureStack(this, ClassCastException);
  }
  function fillFrom(src, dst) {
    var srcLen = src.length;
    var dstLen = dst.length;
    var index = 0;
    // Inline function 'kotlin.js.unsafeCast' call
    var arr = dst;
    while (index < srcLen && index < dstLen) {
      var tmp = index;
      var _unary__edvuaz = index;
      index = _unary__edvuaz + 1 | 0;
      arr[tmp] = src[_unary__edvuaz];
    }
    return dst;
  }
  function arrayCopyResize(source, newSize, defaultValue) {
    // Inline function 'kotlin.js.unsafeCast' call
    var result = source.slice(0, newSize);
    // Inline function 'kotlin.copyArrayType' call
    if (source.$type$ !== undefined) {
      result.$type$ = source.$type$;
    }
    var index = source.length;
    if (newSize > index) {
      // Inline function 'kotlin.js.asDynamic' call
      result.length = newSize;
      while (index < newSize) {
        var _unary__edvuaz = index;
        index = _unary__edvuaz + 1 | 0;
        result[_unary__edvuaz] = defaultValue;
      }
    }
    return result;
  }
  function roundToInt(_this__u8e3s4) {
    var tmp;
    if (isNaN_0(_this__u8e3s4)) {
      throw IllegalArgumentException_init_$Create$_0('Cannot round NaN value.');
    } else if (_this__u8e3s4 > 2147483647) {
      tmp = 2147483647;
    } else if (_this__u8e3s4 < -2147483648) {
      tmp = -2147483648;
    } else {
      tmp = numberToInt(Math.round(_this__u8e3s4));
    }
    return tmp;
  }
  function round(x) {
    if (!(x % 0.5 === 0.0)) {
      return Math.round(x);
    }
    // Inline function 'kotlin.math.floor' call
    var floor = Math.floor(x);
    var tmp;
    if (floor % 2 === 0.0) {
      tmp = floor;
    } else {
      // Inline function 'kotlin.math.ceil' call
      tmp = Math.ceil(x);
    }
    return tmp;
  }
  function abs(n) {
    return n < 0 ? -n | 0 | 0 : n;
  }
  function StringBuilder_init_$Init$(capacity, $this) {
    StringBuilder_init_$Init$_0($this);
    return $this;
  }
  function StringBuilder_init_$Create$(capacity) {
    return StringBuilder_init_$Init$(capacity, objectCreate(protoOf(StringBuilder)));
  }
  function StringBuilder_init_$Init$_0($this) {
    StringBuilder.call($this, '');
    return $this;
  }
  function StringBuilder_init_$Create$_0() {
    return StringBuilder_init_$Init$_0(objectCreate(protoOf(StringBuilder)));
  }
  function StringBuilder(content) {
    this.string_1 = content;
  }
  protoOf(StringBuilder).get_length_g42xv3_k$ = function () {
    // Inline function 'kotlin.js.asDynamic' call
    return this.string_1.length;
  };
  protoOf(StringBuilder).get_kdzpvg_k$ = function (index) {
    // Inline function 'kotlin.text.getOrElse' call
    var this_0 = this.string_1;
    var tmp;
    if (0 <= index ? index <= (charSequenceLength(this_0) - 1 | 0) : false) {
      tmp = charSequenceGet(this_0, index);
    } else {
      throw IndexOutOfBoundsException_init_$Create$_0('index: ' + index + ', length: ' + this.get_length_g42xv3_k$() + '}');
    }
    return tmp;
  };
  protoOf(StringBuilder).append_58al37_k$ = function (value) {
    this.string_1 = this.string_1 + toString(value);
    return this;
  };
  protoOf(StringBuilder).append_jgojdo_k$ = function (value) {
    this.string_1 = this.string_1 + toString_0(value);
    return this;
  };
  protoOf(StringBuilder).append_t8pm91_k$ = function (value) {
    this.string_1 = this.string_1 + toString_0(value);
    return this;
  };
  protoOf(StringBuilder).append_22ad7x_k$ = function (value) {
    var tmp = this;
    var tmp_0 = this.string_1;
    tmp.string_1 = tmp_0 + (value == null ? 'null' : value);
    return this;
  };
  protoOf(StringBuilder).toString = function () {
    return this.string_1;
  };
  function uppercaseChar(_this__u8e3s4) {
    // Inline function 'kotlin.text.uppercase' call
    // Inline function 'kotlin.js.asDynamic' call
    // Inline function 'kotlin.js.unsafeCast' call
    var uppercase = toString(_this__u8e3s4).toUpperCase();
    return uppercase.length > 1 ? _this__u8e3s4 : charSequenceGet(uppercase, 0);
  }
  function startsWith(_this__u8e3s4, prefix, ignoreCase) {
    ignoreCase = ignoreCase === VOID ? false : ignoreCase;
    if (!ignoreCase) {
      // Inline function 'kotlin.text.nativeStartsWith' call
      // Inline function 'kotlin.js.asDynamic' call
      return _this__u8e3s4.startsWith(prefix, 0);
    } else
      return regionMatches(_this__u8e3s4, 0, prefix, 0, prefix.length, ignoreCase);
  }
  function regionMatches(_this__u8e3s4, thisOffset, other, otherOffset, length, ignoreCase) {
    ignoreCase = ignoreCase === VOID ? false : ignoreCase;
    return regionMatchesImpl(_this__u8e3s4, thisOffset, other, otherOffset, length, ignoreCase);
  }
  function AbstractCollection$toString$lambda(this$0) {
    return function (it) {
      return it === this$0 ? '(this Collection)' : toString_0(it);
    };
  }
  function AbstractCollection() {
  }
  protoOf(AbstractCollection).contains_aljjnj_k$ = function (element) {
    var tmp$ret$0;
    $l$block_0: {
      // Inline function 'kotlin.collections.any' call
      var tmp;
      if (isInterface(this, Collection)) {
        tmp = this.isEmpty_y1axqb_k$();
      } else {
        tmp = false;
      }
      if (tmp) {
        tmp$ret$0 = false;
        break $l$block_0;
      }
      var _iterator__ex2g4s = this.iterator_jk1svi_k$();
      while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
        var element_0 = _iterator__ex2g4s.next_20eer_k$();
        if (equals(element_0, element)) {
          tmp$ret$0 = true;
          break $l$block_0;
        }
      }
      tmp$ret$0 = false;
    }
    return tmp$ret$0;
  };
  protoOf(AbstractCollection).containsAll_bwkf3g_k$ = function (elements) {
    var tmp$ret$0;
    $l$block_0: {
      // Inline function 'kotlin.collections.all' call
      var tmp;
      if (isInterface(elements, Collection)) {
        tmp = elements.isEmpty_y1axqb_k$();
      } else {
        tmp = false;
      }
      if (tmp) {
        tmp$ret$0 = true;
        break $l$block_0;
      }
      var _iterator__ex2g4s = elements.iterator_jk1svi_k$();
      while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
        var element = _iterator__ex2g4s.next_20eer_k$();
        if (!this.contains_aljjnj_k$(element)) {
          tmp$ret$0 = false;
          break $l$block_0;
        }
      }
      tmp$ret$0 = true;
    }
    return tmp$ret$0;
  };
  protoOf(AbstractCollection).isEmpty_y1axqb_k$ = function () {
    return this.get_size_woubt6_k$() === 0;
  };
  protoOf(AbstractCollection).toString = function () {
    return joinToString_0(this, ', ', '[', ']', VOID, VOID, AbstractCollection$toString$lambda(this));
  };
  protoOf(AbstractCollection).toArray = function () {
    return collectionToArray(this);
  };
  function Companion_3() {
    this.maxArraySize_1 = 2147483639;
  }
  protoOf(Companion_3).checkElementIndex_s0yg86_k$ = function (index, size) {
    if (index < 0 || index >= size) {
      throw IndexOutOfBoundsException_init_$Create$_0('index: ' + index + ', size: ' + size);
    }
  };
  protoOf(Companion_3).checkPositionIndex_w4k0on_k$ = function (index, size) {
    if (index < 0 || index > size) {
      throw IndexOutOfBoundsException_init_$Create$_0('index: ' + index + ', size: ' + size);
    }
  };
  protoOf(Companion_3).checkRangeIndexes_mmy49x_k$ = function (fromIndex, toIndex, size) {
    if (fromIndex < 0 || toIndex > size) {
      throw IndexOutOfBoundsException_init_$Create$_0('fromIndex: ' + fromIndex + ', toIndex: ' + toIndex + ', size: ' + size);
    }
    if (fromIndex > toIndex) {
      throw IllegalArgumentException_init_$Create$_0('fromIndex: ' + fromIndex + ' > toIndex: ' + toIndex);
    }
  };
  protoOf(Companion_3).newCapacity_k5ozfy_k$ = function (oldCapacity, minCapacity) {
    var newCapacity = oldCapacity + (oldCapacity >> 1) | 0;
    if ((newCapacity - minCapacity | 0) < 0)
      newCapacity = minCapacity;
    if ((newCapacity - 2147483639 | 0) > 0)
      newCapacity = minCapacity > 2147483639 ? 2147483647 : 2147483639;
    return newCapacity;
  };
  protoOf(Companion_3).orderedHashCode_srkix_k$ = function (c) {
    var hashCode_0 = 1;
    var _iterator__ex2g4s = c.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var e = _iterator__ex2g4s.next_20eer_k$();
      var tmp = imul(31, hashCode_0);
      var tmp1_elvis_lhs = e == null ? null : hashCode(e);
      hashCode_0 = tmp + (tmp1_elvis_lhs == null ? 0 : tmp1_elvis_lhs) | 0;
    }
    return hashCode_0;
  };
  protoOf(Companion_3).orderedEquals_jt170c_k$ = function (c, other) {
    if (!(c.get_size_woubt6_k$() === other.get_size_woubt6_k$()))
      return false;
    var otherIterator = other.iterator_jk1svi_k$();
    var _iterator__ex2g4s = c.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var elem = _iterator__ex2g4s.next_20eer_k$();
      var elemOther = otherIterator.next_20eer_k$();
      if (!equals(elem, elemOther)) {
        return false;
      }
    }
    return true;
  };
  var Companion_instance_3;
  function Companion_getInstance_3() {
    return Companion_instance_3;
  }
  function toString_2($this, entry) {
    return toString_3($this, entry.get_key_18j28a_k$()) + '=' + toString_3($this, entry.get_value_j01efc_k$());
  }
  function toString_3($this, o) {
    return o === $this ? '(this Map)' : toString_0(o);
  }
  function implFindEntry($this, key) {
    var tmp0 = $this.get_entries_p20ztl_k$();
    var tmp$ret$1;
    $l$block: {
      // Inline function 'kotlin.collections.firstOrNull' call
      var _iterator__ex2g4s = tmp0.iterator_jk1svi_k$();
      while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
        var element = _iterator__ex2g4s.next_20eer_k$();
        if (equals(element.get_key_18j28a_k$(), key)) {
          tmp$ret$1 = element;
          break $l$block;
        }
      }
      tmp$ret$1 = null;
    }
    return tmp$ret$1;
  }
  function Companion_4() {
  }
  var Companion_instance_4;
  function Companion_getInstance_4() {
    return Companion_instance_4;
  }
  function AbstractMap$toString$lambda(this$0) {
    return function (it) {
      return toString_2(this$0, it);
    };
  }
  function AbstractMap() {
    this._keys_1 = null;
    this._values_1 = null;
  }
  protoOf(AbstractMap).containsKey_aw81wo_k$ = function (key) {
    return !(implFindEntry(this, key) == null);
  };
  protoOf(AbstractMap).containsEntry_50dpfo_k$ = function (entry) {
    if (!(!(entry == null) ? isInterface(entry, Entry) : false))
      return false;
    var key = entry.get_key_18j28a_k$();
    var value = entry.get_value_j01efc_k$();
    // Inline function 'kotlin.collections.get' call
    var ourValue = (isInterface(this, KtMap) ? this : THROW_CCE()).get_wei43m_k$(key);
    if (!equals(value, ourValue)) {
      return false;
    }
    var tmp;
    if (ourValue == null) {
      // Inline function 'kotlin.collections.containsKey' call
      tmp = !(isInterface(this, KtMap) ? this : THROW_CCE()).containsKey_aw81wo_k$(key);
    } else {
      tmp = false;
    }
    if (tmp) {
      return false;
    }
    return true;
  };
  protoOf(AbstractMap).equals = function (other) {
    if (other === this)
      return true;
    if (!(!(other == null) ? isInterface(other, KtMap) : false))
      return false;
    if (!(this.get_size_woubt6_k$() === other.get_size_woubt6_k$()))
      return false;
    var tmp0 = other.get_entries_p20ztl_k$();
    var tmp$ret$0;
    $l$block_0: {
      // Inline function 'kotlin.collections.all' call
      var tmp;
      if (isInterface(tmp0, Collection)) {
        tmp = tmp0.isEmpty_y1axqb_k$();
      } else {
        tmp = false;
      }
      if (tmp) {
        tmp$ret$0 = true;
        break $l$block_0;
      }
      var _iterator__ex2g4s = tmp0.iterator_jk1svi_k$();
      while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
        var element = _iterator__ex2g4s.next_20eer_k$();
        if (!this.containsEntry_50dpfo_k$(element)) {
          tmp$ret$0 = false;
          break $l$block_0;
        }
      }
      tmp$ret$0 = true;
    }
    return tmp$ret$0;
  };
  protoOf(AbstractMap).get_wei43m_k$ = function (key) {
    var tmp0_safe_receiver = implFindEntry(this, key);
    return tmp0_safe_receiver == null ? null : tmp0_safe_receiver.get_value_j01efc_k$();
  };
  protoOf(AbstractMap).hashCode = function () {
    return hashCode(this.get_entries_p20ztl_k$());
  };
  protoOf(AbstractMap).get_size_woubt6_k$ = function () {
    return this.get_entries_p20ztl_k$().get_size_woubt6_k$();
  };
  protoOf(AbstractMap).toString = function () {
    var tmp = this.get_entries_p20ztl_k$();
    return joinToString_0(tmp, ', ', '{', '}', VOID, VOID, AbstractMap$toString$lambda(this));
  };
  function Companion_5() {
  }
  protoOf(Companion_5).unorderedHashCode_8c2ypq_k$ = function (c) {
    var hashCode_0 = 0;
    var _iterator__ex2g4s = c.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var element = _iterator__ex2g4s.next_20eer_k$();
      var tmp = hashCode_0;
      var tmp1_elvis_lhs = element == null ? null : hashCode(element);
      hashCode_0 = tmp + (tmp1_elvis_lhs == null ? 0 : tmp1_elvis_lhs) | 0;
    }
    return hashCode_0;
  };
  protoOf(Companion_5).setEquals_mjzluv_k$ = function (c, other) {
    if (!(c.get_size_woubt6_k$() === other.get_size_woubt6_k$()))
      return false;
    return c.containsAll_bwkf3g_k$(other);
  };
  var Companion_instance_5;
  function Companion_getInstance_5() {
    return Companion_instance_5;
  }
  function ArrayDeque_init_$Init$($this) {
    AbstractMutableList.call($this);
    ArrayDeque.call($this);
    $this.elementData_1 = Companion_getInstance_6().emptyElementData_1;
    return $this;
  }
  function ArrayDeque_init_$Create$() {
    return ArrayDeque_init_$Init$(objectCreate(protoOf(ArrayDeque)));
  }
  function ensureCapacity_0($this, minCapacity) {
    if (minCapacity < 0)
      throw IllegalStateException_init_$Create$_0('Deque is too big.');
    if (minCapacity <= $this.elementData_1.length)
      return Unit_instance;
    if ($this.elementData_1 === Companion_getInstance_6().emptyElementData_1) {
      var tmp = $this;
      // Inline function 'kotlin.arrayOfNulls' call
      var size = coerceAtLeast(minCapacity, 10);
      tmp.elementData_1 = Array(size);
      return Unit_instance;
    }
    var newCapacity = Companion_instance_3.newCapacity_k5ozfy_k$($this.elementData_1.length, minCapacity);
    copyElements($this, newCapacity);
  }
  function copyElements($this, newCapacity) {
    // Inline function 'kotlin.arrayOfNulls' call
    var newElements = Array(newCapacity);
    var tmp1 = $this.elementData_1;
    var tmp4 = $this.head_1;
    // Inline function 'kotlin.collections.copyInto' call
    var endIndex = $this.elementData_1.length;
    arrayCopy(tmp1, newElements, 0, tmp4, endIndex);
    var tmp6 = $this.elementData_1;
    var tmp8 = $this.elementData_1.length - $this.head_1 | 0;
    // Inline function 'kotlin.collections.copyInto' call
    var endIndex_0 = $this.head_1;
    arrayCopy(tmp6, newElements, tmp8, 0, endIndex_0);
    $this.head_1 = 0;
    $this.elementData_1 = newElements;
  }
  function positiveMod($this, index) {
    return index >= $this.elementData_1.length ? index - $this.elementData_1.length | 0 : index;
  }
  function negativeMod($this, index) {
    return index < 0 ? index + $this.elementData_1.length | 0 : index;
  }
  function incremented($this, index) {
    return index === get_lastIndex($this.elementData_1) ? 0 : index + 1 | 0;
  }
  function decremented($this, index) {
    return index === 0 ? get_lastIndex($this.elementData_1) : index - 1 | 0;
  }
  function removeRangeShiftPreceding($this, fromIndex, toIndex) {
    // Inline function 'kotlin.collections.ArrayDeque.internalIndex' call
    var index = fromIndex - 1 | 0;
    var copyFromIndex = positiveMod($this, $this.head_1 + index | 0);
    // Inline function 'kotlin.collections.ArrayDeque.internalIndex' call
    var index_0 = toIndex - 1 | 0;
    var copyToIndex = positiveMod($this, $this.head_1 + index_0 | 0);
    var copyCount = fromIndex;
    while (copyCount > 0) {
      var tmp0 = copyCount;
      var tmp1 = copyFromIndex + 1 | 0;
      // Inline function 'kotlin.comparisons.minOf' call
      var c = copyToIndex + 1 | 0;
      var segmentLength = Math.min(tmp0, tmp1, c);
      var tmp3 = $this.elementData_1;
      var tmp4 = $this.elementData_1;
      var tmp5 = (copyToIndex - segmentLength | 0) + 1 | 0;
      var tmp6 = (copyFromIndex - segmentLength | 0) + 1 | 0;
      // Inline function 'kotlin.collections.copyInto' call
      var endIndex = copyFromIndex + 1 | 0;
      arrayCopy(tmp3, tmp4, tmp5, tmp6, endIndex);
      copyFromIndex = negativeMod($this, copyFromIndex - segmentLength | 0);
      copyToIndex = negativeMod($this, copyToIndex - segmentLength | 0);
      copyCount = copyCount - segmentLength | 0;
    }
  }
  function removeRangeShiftSucceeding($this, fromIndex, toIndex) {
    // Inline function 'kotlin.collections.ArrayDeque.internalIndex' call
    var copyFromIndex = positiveMod($this, $this.head_1 + toIndex | 0);
    // Inline function 'kotlin.collections.ArrayDeque.internalIndex' call
    var copyToIndex = positiveMod($this, $this.head_1 + fromIndex | 0);
    var copyCount = $this.size_1 - toIndex | 0;
    while (copyCount > 0) {
      var tmp0 = copyCount;
      var tmp1 = $this.elementData_1.length - copyFromIndex | 0;
      // Inline function 'kotlin.comparisons.minOf' call
      var c = $this.elementData_1.length - copyToIndex | 0;
      var segmentLength = Math.min(tmp0, tmp1, c);
      var tmp3 = $this.elementData_1;
      var tmp4 = $this.elementData_1;
      var tmp5 = copyToIndex;
      var tmp6 = copyFromIndex;
      // Inline function 'kotlin.collections.copyInto' call
      var endIndex = copyFromIndex + segmentLength | 0;
      arrayCopy(tmp3, tmp4, tmp5, tmp6, endIndex);
      copyFromIndex = positiveMod($this, copyFromIndex + segmentLength | 0);
      copyToIndex = positiveMod($this, copyToIndex + segmentLength | 0);
      copyCount = copyCount - segmentLength | 0;
    }
  }
  function nullifyNonEmpty($this, internalFromIndex, internalToIndex) {
    if (internalFromIndex < internalToIndex) {
      fill($this.elementData_1, null, internalFromIndex, internalToIndex);
    } else {
      fill($this.elementData_1, null, internalFromIndex, $this.elementData_1.length);
      fill($this.elementData_1, null, 0, internalToIndex);
    }
  }
  function registerModification_0($this) {
    $this.modCount_1 = $this.modCount_1 + 1 | 0;
  }
  function Companion_6() {
    Companion_instance_6 = this;
    var tmp = this;
    // Inline function 'kotlin.emptyArray' call
    tmp.emptyElementData_1 = [];
    this.defaultMinCapacity_1 = 10;
  }
  var Companion_instance_6;
  function Companion_getInstance_6() {
    if (Companion_instance_6 == null)
      new Companion_6();
    return Companion_instance_6;
  }
  protoOf(ArrayDeque).get_size_woubt6_k$ = function () {
    return this.size_1;
  };
  protoOf(ArrayDeque).isEmpty_y1axqb_k$ = function () {
    return this.size_1 === 0;
  };
  protoOf(ArrayDeque).first_1m0hio_k$ = function () {
    var tmp;
    if (this.isEmpty_y1axqb_k$()) {
      throw NoSuchElementException_init_$Create$_0('ArrayDeque is empty.');
    } else {
      // Inline function 'kotlin.collections.ArrayDeque.internalGet' call
      var internalIndex = this.head_1;
      var tmp_0 = this.elementData_1[internalIndex];
      tmp = (tmp_0 == null ? true : !(tmp_0 == null)) ? tmp_0 : THROW_CCE();
    }
    return tmp;
  };
  protoOf(ArrayDeque).addFirst_7io6zl_k$ = function (element) {
    registerModification_0(this);
    ensureCapacity_0(this, this.size_1 + 1 | 0);
    this.head_1 = decremented(this, this.head_1);
    this.elementData_1[this.head_1] = element;
    this.size_1 = this.size_1 + 1 | 0;
  };
  protoOf(ArrayDeque).addLast_gaaijb_k$ = function (element) {
    registerModification_0(this);
    ensureCapacity_0(this, this.size_1 + 1 | 0);
    var tmp = this.elementData_1;
    // Inline function 'kotlin.collections.ArrayDeque.internalIndex' call
    var index = this.size_1;
    tmp[positiveMod(this, this.head_1 + index | 0)] = element;
    this.size_1 = this.size_1 + 1 | 0;
  };
  protoOf(ArrayDeque).removeFirst_58pi0k_k$ = function () {
    if (this.isEmpty_y1axqb_k$())
      throw NoSuchElementException_init_$Create$_0('ArrayDeque is empty.');
    registerModification_0(this);
    // Inline function 'kotlin.collections.ArrayDeque.internalGet' call
    var internalIndex = this.head_1;
    var tmp = this.elementData_1[internalIndex];
    var element = (tmp == null ? true : !(tmp == null)) ? tmp : THROW_CCE();
    this.elementData_1[this.head_1] = null;
    this.head_1 = incremented(this, this.head_1);
    this.size_1 = this.size_1 - 1 | 0;
    return element;
  };
  protoOf(ArrayDeque).removeLast_i5wx8a_k$ = function () {
    if (this.isEmpty_y1axqb_k$())
      throw NoSuchElementException_init_$Create$_0('ArrayDeque is empty.');
    registerModification_0(this);
    // Inline function 'kotlin.collections.ArrayDeque.internalIndex' call
    var index = get_lastIndex_0(this);
    var internalLastIndex = positiveMod(this, this.head_1 + index | 0);
    // Inline function 'kotlin.collections.ArrayDeque.internalGet' call
    var tmp = this.elementData_1[internalLastIndex];
    var element = (tmp == null ? true : !(tmp == null)) ? tmp : THROW_CCE();
    this.elementData_1[internalLastIndex] = null;
    this.size_1 = this.size_1 - 1 | 0;
    return element;
  };
  protoOf(ArrayDeque).add_utx5q5_k$ = function (element) {
    this.addLast_gaaijb_k$(element);
    return true;
  };
  protoOf(ArrayDeque).add_dl6gt3_k$ = function (index, element) {
    Companion_instance_3.checkPositionIndex_w4k0on_k$(index, this.size_1);
    if (index === this.size_1) {
      this.addLast_gaaijb_k$(element);
      return Unit_instance;
    } else if (index === 0) {
      this.addFirst_7io6zl_k$(element);
      return Unit_instance;
    }
    registerModification_0(this);
    ensureCapacity_0(this, this.size_1 + 1 | 0);
    // Inline function 'kotlin.collections.ArrayDeque.internalIndex' call
    var internalIndex = positiveMod(this, this.head_1 + index | 0);
    if (index < (this.size_1 + 1 | 0) >> 1) {
      var decrementedInternalIndex = decremented(this, internalIndex);
      var decrementedHead = decremented(this, this.head_1);
      if (decrementedInternalIndex >= this.head_1) {
        this.elementData_1[decrementedHead] = this.elementData_1[this.head_1];
        var tmp0 = this.elementData_1;
        var tmp1 = this.elementData_1;
        var tmp2 = this.head_1;
        var tmp3 = this.head_1 + 1 | 0;
        // Inline function 'kotlin.collections.copyInto' call
        var endIndex = decrementedInternalIndex + 1 | 0;
        arrayCopy(tmp0, tmp1, tmp2, tmp3, endIndex);
      } else {
        var tmp5 = this.elementData_1;
        var tmp6 = this.elementData_1;
        var tmp7 = this.head_1 - 1 | 0;
        var tmp8 = this.head_1;
        // Inline function 'kotlin.collections.copyInto' call
        var endIndex_0 = this.elementData_1.length;
        arrayCopy(tmp5, tmp6, tmp7, tmp8, endIndex_0);
        this.elementData_1[this.elementData_1.length - 1 | 0] = this.elementData_1[0];
        var tmp10 = this.elementData_1;
        var tmp11 = this.elementData_1;
        // Inline function 'kotlin.collections.copyInto' call
        var endIndex_1 = decrementedInternalIndex + 1 | 0;
        arrayCopy(tmp10, tmp11, 0, 1, endIndex_1);
      }
      this.elementData_1[decrementedInternalIndex] = element;
      this.head_1 = decrementedHead;
    } else {
      // Inline function 'kotlin.collections.ArrayDeque.internalIndex' call
      var index_0 = this.size_1;
      var tail = positiveMod(this, this.head_1 + index_0 | 0);
      if (internalIndex < tail) {
        var tmp15 = this.elementData_1;
        var tmp16 = this.elementData_1;
        // Inline function 'kotlin.collections.copyInto' call
        var destinationOffset = internalIndex + 1 | 0;
        arrayCopy(tmp15, tmp16, destinationOffset, internalIndex, tail);
      } else {
        var tmp20 = this.elementData_1;
        // Inline function 'kotlin.collections.copyInto' call
        var destination = this.elementData_1;
        arrayCopy(tmp20, destination, 1, 0, tail);
        this.elementData_1[0] = this.elementData_1[this.elementData_1.length - 1 | 0];
        var tmp25 = this.elementData_1;
        var tmp26 = this.elementData_1;
        var tmp27 = internalIndex + 1 | 0;
        // Inline function 'kotlin.collections.copyInto' call
        var endIndex_2 = this.elementData_1.length - 1 | 0;
        arrayCopy(tmp25, tmp26, tmp27, internalIndex, endIndex_2);
      }
      this.elementData_1[internalIndex] = element;
    }
    this.size_1 = this.size_1 + 1 | 0;
  };
  protoOf(ArrayDeque).get_c1px32_k$ = function (index) {
    Companion_instance_3.checkElementIndex_s0yg86_k$(index, this.size_1);
    // Inline function 'kotlin.collections.ArrayDeque.internalIndex' call
    // Inline function 'kotlin.collections.ArrayDeque.internalGet' call
    var internalIndex = positiveMod(this, this.head_1 + index | 0);
    var tmp = this.elementData_1[internalIndex];
    return (tmp == null ? true : !(tmp == null)) ? tmp : THROW_CCE();
  };
  protoOf(ArrayDeque).set_82063s_k$ = function (index, element) {
    Companion_instance_3.checkElementIndex_s0yg86_k$(index, this.size_1);
    // Inline function 'kotlin.collections.ArrayDeque.internalIndex' call
    var internalIndex = positiveMod(this, this.head_1 + index | 0);
    // Inline function 'kotlin.collections.ArrayDeque.internalGet' call
    var tmp = this.elementData_1[internalIndex];
    var oldElement = (tmp == null ? true : !(tmp == null)) ? tmp : THROW_CCE();
    this.elementData_1[internalIndex] = element;
    return oldElement;
  };
  protoOf(ArrayDeque).contains_aljjnj_k$ = function (element) {
    return !(this.indexOf_si1fv9_k$(element) === -1);
  };
  protoOf(ArrayDeque).indexOf_si1fv9_k$ = function (element) {
    // Inline function 'kotlin.collections.ArrayDeque.internalIndex' call
    var index = this.size_1;
    var tail = positiveMod(this, this.head_1 + index | 0);
    if (this.head_1 < tail) {
      var inductionVariable = this.head_1;
      if (inductionVariable < tail)
        do {
          var index_0 = inductionVariable;
          inductionVariable = inductionVariable + 1 | 0;
          if (equals(element, this.elementData_1[index_0]))
            return index_0 - this.head_1 | 0;
        }
         while (inductionVariable < tail);
    } else if (this.head_1 >= tail) {
      var inductionVariable_0 = this.head_1;
      var last = this.elementData_1.length;
      if (inductionVariable_0 < last)
        do {
          var index_1 = inductionVariable_0;
          inductionVariable_0 = inductionVariable_0 + 1 | 0;
          if (equals(element, this.elementData_1[index_1]))
            return index_1 - this.head_1 | 0;
        }
         while (inductionVariable_0 < last);
      var inductionVariable_1 = 0;
      if (inductionVariable_1 < tail)
        do {
          var index_2 = inductionVariable_1;
          inductionVariable_1 = inductionVariable_1 + 1 | 0;
          if (equals(element, this.elementData_1[index_2]))
            return (index_2 + this.elementData_1.length | 0) - this.head_1 | 0;
        }
         while (inductionVariable_1 < tail);
    }
    return -1;
  };
  protoOf(ArrayDeque).removeAt_6niowx_k$ = function (index) {
    Companion_instance_3.checkElementIndex_s0yg86_k$(index, this.size_1);
    if (index === get_lastIndex_0(this)) {
      return this.removeLast_i5wx8a_k$();
    } else if (index === 0) {
      return this.removeFirst_58pi0k_k$();
    }
    registerModification_0(this);
    // Inline function 'kotlin.collections.ArrayDeque.internalIndex' call
    var internalIndex = positiveMod(this, this.head_1 + index | 0);
    // Inline function 'kotlin.collections.ArrayDeque.internalGet' call
    var tmp = this.elementData_1[internalIndex];
    var element = (tmp == null ? true : !(tmp == null)) ? tmp : THROW_CCE();
    if (index < this.size_1 >> 1) {
      if (internalIndex >= this.head_1) {
        var tmp0 = this.elementData_1;
        var tmp1 = this.elementData_1;
        var tmp2 = this.head_1 + 1 | 0;
        // Inline function 'kotlin.collections.copyInto' call
        var startIndex = this.head_1;
        arrayCopy(tmp0, tmp1, tmp2, startIndex, internalIndex);
      } else {
        var tmp5 = this.elementData_1;
        // Inline function 'kotlin.collections.copyInto' call
        var destination = this.elementData_1;
        arrayCopy(tmp5, destination, 1, 0, internalIndex);
        this.elementData_1[0] = this.elementData_1[this.elementData_1.length - 1 | 0];
        var tmp10 = this.elementData_1;
        var tmp11 = this.elementData_1;
        var tmp12 = this.head_1 + 1 | 0;
        var tmp13 = this.head_1;
        // Inline function 'kotlin.collections.copyInto' call
        var endIndex = this.elementData_1.length - 1 | 0;
        arrayCopy(tmp10, tmp11, tmp12, tmp13, endIndex);
      }
      this.elementData_1[this.head_1] = null;
      this.head_1 = incremented(this, this.head_1);
    } else {
      // Inline function 'kotlin.collections.ArrayDeque.internalIndex' call
      var index_0 = get_lastIndex_0(this);
      var internalLastIndex = positiveMod(this, this.head_1 + index_0 | 0);
      if (internalIndex <= internalLastIndex) {
        var tmp15 = this.elementData_1;
        var tmp16 = this.elementData_1;
        var tmp18 = internalIndex + 1 | 0;
        // Inline function 'kotlin.collections.copyInto' call
        var endIndex_0 = internalLastIndex + 1 | 0;
        arrayCopy(tmp15, tmp16, internalIndex, tmp18, endIndex_0);
      } else {
        var tmp20 = this.elementData_1;
        var tmp21 = this.elementData_1;
        var tmp23 = internalIndex + 1 | 0;
        // Inline function 'kotlin.collections.copyInto' call
        var endIndex_1 = this.elementData_1.length;
        arrayCopy(tmp20, tmp21, internalIndex, tmp23, endIndex_1);
        this.elementData_1[this.elementData_1.length - 1 | 0] = this.elementData_1[0];
        var tmp25 = this.elementData_1;
        var tmp26 = this.elementData_1;
        // Inline function 'kotlin.collections.copyInto' call
        var endIndex_2 = internalLastIndex + 1 | 0;
        arrayCopy(tmp25, tmp26, 0, 1, endIndex_2);
      }
      this.elementData_1[internalLastIndex] = null;
    }
    this.size_1 = this.size_1 - 1 | 0;
    return element;
  };
  protoOf(ArrayDeque).clear_j9egeb_k$ = function () {
    // Inline function 'kotlin.collections.isNotEmpty' call
    if (!this.isEmpty_y1axqb_k$()) {
      registerModification_0(this);
      // Inline function 'kotlin.collections.ArrayDeque.internalIndex' call
      var index = this.size_1;
      var tail = positiveMod(this, this.head_1 + index | 0);
      nullifyNonEmpty(this, this.head_1, tail);
    }
    this.head_1 = 0;
    this.size_1 = 0;
  };
  protoOf(ArrayDeque).toArray_6cwqme_k$ = function (array) {
    var tmp = array.length >= this.size_1 ? array : arrayOfNulls(array, this.size_1);
    var dest = isArray(tmp) ? tmp : THROW_CCE();
    // Inline function 'kotlin.collections.ArrayDeque.internalIndex' call
    var index = this.size_1;
    var tail = positiveMod(this, this.head_1 + index | 0);
    if (this.head_1 < tail) {
      var tmp0 = this.elementData_1;
      // Inline function 'kotlin.collections.copyInto' call
      var startIndex = this.head_1;
      arrayCopy(tmp0, dest, 0, startIndex, tail);
    } else {
      // Inline function 'kotlin.collections.isNotEmpty' call
      if (!this.isEmpty_y1axqb_k$()) {
        var tmp6 = this.elementData_1;
        var tmp9 = this.head_1;
        // Inline function 'kotlin.collections.copyInto' call
        var endIndex = this.elementData_1.length;
        arrayCopy(tmp6, dest, 0, tmp9, endIndex);
        var tmp11 = this.elementData_1;
        // Inline function 'kotlin.collections.copyInto' call
        var destinationOffset = this.elementData_1.length - this.head_1 | 0;
        arrayCopy(tmp11, dest, destinationOffset, 0, tail);
      }
    }
    var tmp_0 = terminateCollectionToArray(this.size_1, dest);
    return isArray(tmp_0) ? tmp_0 : THROW_CCE();
  };
  protoOf(ArrayDeque).toArray_jjyjqa_k$ = function () {
    // Inline function 'kotlin.arrayOfNulls' call
    var size = this.size_1;
    var tmp$ret$0 = Array(size);
    return this.toArray_6cwqme_k$(tmp$ret$0);
  };
  protoOf(ArrayDeque).toArray = function () {
    return this.toArray_jjyjqa_k$();
  };
  protoOf(ArrayDeque).removeRange_sm1kzt_k$ = function (fromIndex, toIndex) {
    Companion_instance_3.checkRangeIndexes_mmy49x_k$(fromIndex, toIndex, this.size_1);
    var length = toIndex - fromIndex | 0;
    if (length === 0)
      return Unit_instance;
    else if (length === this.size_1) {
      this.clear_j9egeb_k$();
      return Unit_instance;
    } else if (length === 1) {
      this.removeAt_6niowx_k$(fromIndex);
      return Unit_instance;
    }
    registerModification_0(this);
    if (fromIndex < (this.size_1 - toIndex | 0)) {
      removeRangeShiftPreceding(this, fromIndex, toIndex);
      var newHead = positiveMod(this, this.head_1 + length | 0);
      nullifyNonEmpty(this, this.head_1, newHead);
      this.head_1 = newHead;
    } else {
      removeRangeShiftSucceeding(this, fromIndex, toIndex);
      // Inline function 'kotlin.collections.ArrayDeque.internalIndex' call
      var index = this.size_1;
      var tail = positiveMod(this, this.head_1 + index | 0);
      nullifyNonEmpty(this, negativeMod(this, tail - length | 0), tail);
    }
    this.size_1 = this.size_1 - length | 0;
  };
  function ArrayDeque() {
    Companion_getInstance_6();
    this.head_1 = 0;
    this.size_1 = 0;
  }
  function collectionToArrayCommonImpl(collection) {
    if (collection.isEmpty_y1axqb_k$()) {
      // Inline function 'kotlin.emptyArray' call
      return [];
    }
    // Inline function 'kotlin.arrayOfNulls' call
    var size = collection.get_size_woubt6_k$();
    var destination = Array(size);
    var iterator = collection.iterator_jk1svi_k$();
    var index = 0;
    while (iterator.hasNext_bitz1p_k$()) {
      var _unary__edvuaz = index;
      index = _unary__edvuaz + 1 | 0;
      destination[_unary__edvuaz] = iterator.next_20eer_k$();
    }
    return destination;
  }
  function emptyList() {
    return EmptyList_getInstance();
  }
  function listOf_0(elements) {
    return elements.length > 0 ? asList(elements) : emptyList();
  }
  function mutableListOf(elements) {
    return elements.length === 0 ? ArrayList_init_$Create$() : ArrayList_init_$Create$_1(new ArrayAsCollection(elements, true));
  }
  function arrayListOf(elements) {
    return elements.length === 0 ? ArrayList_init_$Create$() : ArrayList_init_$Create$_1(new ArrayAsCollection(elements, true));
  }
  function EmptyList() {
    EmptyList_instance = this;
    this.serialVersionUID_1 = new Long(-1478467534, -1720727600);
  }
  protoOf(EmptyList).equals = function (other) {
    var tmp;
    if (!(other == null) ? isInterface(other, KtList) : false) {
      tmp = other.isEmpty_y1axqb_k$();
    } else {
      tmp = false;
    }
    return tmp;
  };
  protoOf(EmptyList).hashCode = function () {
    return 1;
  };
  protoOf(EmptyList).toString = function () {
    return '[]';
  };
  protoOf(EmptyList).get_size_woubt6_k$ = function () {
    return 0;
  };
  protoOf(EmptyList).isEmpty_y1axqb_k$ = function () {
    return true;
  };
  protoOf(EmptyList).get_c1px32_k$ = function (index) {
    throw IndexOutOfBoundsException_init_$Create$_0("Empty list doesn't contain element at index " + index + '.');
  };
  protoOf(EmptyList).iterator_jk1svi_k$ = function () {
    return EmptyIterator_instance;
  };
  var EmptyList_instance;
  function EmptyList_getInstance() {
    if (EmptyList_instance == null)
      new EmptyList();
    return EmptyList_instance;
  }
  function ArrayAsCollection(values, isVarargs) {
    this.values_1 = values;
    this.isVarargs_1 = isVarargs;
  }
  protoOf(ArrayAsCollection).get_size_woubt6_k$ = function () {
    return this.values_1.length;
  };
  protoOf(ArrayAsCollection).isEmpty_y1axqb_k$ = function () {
    // Inline function 'kotlin.collections.isEmpty' call
    return this.values_1.length === 0;
  };
  protoOf(ArrayAsCollection).iterator_jk1svi_k$ = function () {
    return arrayIterator(this.values_1);
  };
  function EmptyIterator() {
  }
  protoOf(EmptyIterator).hasNext_bitz1p_k$ = function () {
    return false;
  };
  protoOf(EmptyIterator).next_20eer_k$ = function () {
    throw NoSuchElementException_init_$Create$();
  };
  var EmptyIterator_instance;
  function EmptyIterator_getInstance() {
    return EmptyIterator_instance;
  }
  function get_lastIndex_0(_this__u8e3s4) {
    return _this__u8e3s4.get_size_woubt6_k$() - 1 | 0;
  }
  function optimizeReadOnlyList(_this__u8e3s4) {
    switch (_this__u8e3s4.get_size_woubt6_k$()) {
      case 0:
        return emptyList();
      case 1:
        return listOf(_this__u8e3s4.get_c1px32_k$(0));
      default:
        return _this__u8e3s4;
    }
  }
  function collectionSizeOrDefault(_this__u8e3s4, default_0) {
    var tmp;
    if (isInterface(_this__u8e3s4, Collection)) {
      tmp = _this__u8e3s4.get_size_woubt6_k$();
    } else {
      tmp = default_0;
    }
    return tmp;
  }
  function emptySet() {
    return EmptySet_getInstance();
  }
  function optimizeReadOnlySet(_this__u8e3s4) {
    switch (_this__u8e3s4.get_size_woubt6_k$()) {
      case 0:
        return emptySet();
      case 1:
        return setOf(_this__u8e3s4.iterator_jk1svi_k$().next_20eer_k$());
      default:
        return _this__u8e3s4;
    }
  }
  function hashSetOf(elements) {
    return toCollection(elements, HashSet_init_$Create$_0(mapCapacity(elements.length)));
  }
  function EmptySet() {
    EmptySet_instance = this;
    this.serialVersionUID_1 = new Long(1993859828, 793161749);
  }
  protoOf(EmptySet).equals = function (other) {
    var tmp;
    if (!(other == null) ? isInterface(other, KtSet) : false) {
      tmp = other.isEmpty_y1axqb_k$();
    } else {
      tmp = false;
    }
    return tmp;
  };
  protoOf(EmptySet).hashCode = function () {
    return 0;
  };
  protoOf(EmptySet).toString = function () {
    return '[]';
  };
  protoOf(EmptySet).get_size_woubt6_k$ = function () {
    return 0;
  };
  protoOf(EmptySet).isEmpty_y1axqb_k$ = function () {
    return true;
  };
  protoOf(EmptySet).contains_a7ux40_k$ = function (element) {
    return false;
  };
  protoOf(EmptySet).contains_aljjnj_k$ = function (element) {
    if (!false)
      return false;
    var tmp;
    if (false) {
      tmp = element;
    } else {
      tmp = THROW_CCE();
    }
    return this.contains_a7ux40_k$(tmp);
  };
  protoOf(EmptySet).containsAll_4yme17_k$ = function (elements) {
    return elements.isEmpty_y1axqb_k$();
  };
  protoOf(EmptySet).containsAll_bwkf3g_k$ = function (elements) {
    return this.containsAll_4yme17_k$(elements);
  };
  protoOf(EmptySet).iterator_jk1svi_k$ = function () {
    return EmptyIterator_instance;
  };
  var EmptySet_instance;
  function EmptySet_getInstance() {
    if (EmptySet_instance == null)
      new EmptySet();
    return EmptySet_instance;
  }
  function naturalOrder() {
    var tmp = NaturalOrderComparator_instance;
    return isInterface(tmp, Comparator) ? tmp : THROW_CCE();
  }
  function NaturalOrderComparator() {
  }
  protoOf(NaturalOrderComparator).compare_ftmrut_k$ = function (a, b) {
    return compareTo(a, b);
  };
  protoOf(NaturalOrderComparator).compare = function (a, b) {
    var tmp = (!(a == null) ? isComparable(a) : false) ? a : THROW_CCE();
    return this.compare_ftmrut_k$(tmp, (!(b == null) ? isComparable(b) : false) ? b : THROW_CCE());
  };
  var NaturalOrderComparator_instance;
  function NaturalOrderComparator_getInstance() {
    return NaturalOrderComparator_instance;
  }
  function compareValues(a, b) {
    if (a === b)
      return 0;
    if (a == null)
      return -1;
    if (b == null)
      return 1;
    return compareTo((!(a == null) ? isComparable(a) : false) ? a : THROW_CCE(), b);
  }
  function appendElement(_this__u8e3s4, element, transform) {
    if (!(transform == null))
      _this__u8e3s4.append_jgojdo_k$(transform(element));
    else {
      if (element == null ? true : isCharSequence(element))
        _this__u8e3s4.append_jgojdo_k$(element);
      else {
        if (element instanceof Char)
          _this__u8e3s4.append_58al37_k$(element.value_1);
        else {
          _this__u8e3s4.append_jgojdo_k$(toString_1(element));
        }
      }
    }
  }
  function equals_0(_this__u8e3s4, other, ignoreCase) {
    ignoreCase = ignoreCase === VOID ? false : ignoreCase;
    if (_this__u8e3s4 === other)
      return true;
    if (!ignoreCase)
      return false;
    var thisUpper = uppercaseChar(_this__u8e3s4);
    var otherUpper = uppercaseChar(other);
    var tmp;
    if (thisUpper === otherUpper) {
      tmp = true;
    } else {
      // Inline function 'kotlin.text.lowercaseChar' call
      // Inline function 'kotlin.text.lowercase' call
      // Inline function 'kotlin.js.asDynamic' call
      // Inline function 'kotlin.js.unsafeCast' call
      var tmp$ret$2 = toString(thisUpper).toLowerCase();
      var tmp_0 = charSequenceGet(tmp$ret$2, 0);
      // Inline function 'kotlin.text.lowercaseChar' call
      // Inline function 'kotlin.text.lowercase' call
      // Inline function 'kotlin.js.asDynamic' call
      // Inline function 'kotlin.js.unsafeCast' call
      var tmp$ret$6 = toString(otherUpper).toLowerCase();
      tmp = tmp_0 === charSequenceGet(tmp$ret$6, 0);
    }
    return tmp;
  }
  function regionMatchesImpl(_this__u8e3s4, thisOffset, other, otherOffset, length, ignoreCase) {
    if (otherOffset < 0 || thisOffset < 0 || thisOffset > (charSequenceLength(_this__u8e3s4) - length | 0) || otherOffset > (charSequenceLength(other) - length | 0)) {
      return false;
    }
    var inductionVariable = 0;
    if (inductionVariable < length)
      do {
        var index = inductionVariable;
        inductionVariable = inductionVariable + 1 | 0;
        if (!equals_0(charSequenceGet(_this__u8e3s4, thisOffset + index | 0), charSequenceGet(other, otherOffset + index | 0), ignoreCase))
          return false;
      }
       while (inductionVariable < length);
    return true;
  }
  function Triple(first, second, third) {
    this.first_1 = first;
    this.second_1 = second;
    this.third_1 = third;
  }
  protoOf(Triple).toString = function () {
    return '(' + toString_0(this.first_1) + ', ' + toString_0(this.second_1) + ', ' + toString_0(this.third_1) + ')';
  };
  protoOf(Triple).component1_7eebsc_k$ = function () {
    return this.first_1;
  };
  protoOf(Triple).component2_7eebsb_k$ = function () {
    return this.second_1;
  };
  protoOf(Triple).component3_7eebsa_k$ = function () {
    return this.third_1;
  };
  protoOf(Triple).hashCode = function () {
    var result = this.first_1 == null ? 0 : hashCode(this.first_1);
    result = imul(result, 31) + (this.second_1 == null ? 0 : hashCode(this.second_1)) | 0;
    result = imul(result, 31) + (this.third_1 == null ? 0 : hashCode(this.third_1)) | 0;
    return result;
  };
  protoOf(Triple).equals = function (other) {
    if (this === other)
      return true;
    if (!(other instanceof Triple))
      return false;
    var tmp0_other_with_cast = other instanceof Triple ? other : THROW_CCE();
    if (!equals(this.first_1, tmp0_other_with_cast.first_1))
      return false;
    if (!equals(this.second_1, tmp0_other_with_cast.second_1))
      return false;
    if (!equals(this.third_1, tmp0_other_with_cast.third_1))
      return false;
    return true;
  };
  function Pair(first, second) {
    this.first_1 = first;
    this.second_1 = second;
  }
  protoOf(Pair).toString = function () {
    return '(' + toString_0(this.first_1) + ', ' + toString_0(this.second_1) + ')';
  };
  protoOf(Pair).component1_7eebsc_k$ = function () {
    return this.first_1;
  };
  protoOf(Pair).component2_7eebsb_k$ = function () {
    return this.second_1;
  };
  protoOf(Pair).hashCode = function () {
    var result = this.first_1 == null ? 0 : hashCode(this.first_1);
    result = imul(result, 31) + (this.second_1 == null ? 0 : hashCode(this.second_1)) | 0;
    return result;
  };
  protoOf(Pair).equals = function (other) {
    if (this === other)
      return true;
    if (!(other instanceof Pair))
      return false;
    var tmp0_other_with_cast = other instanceof Pair ? other : THROW_CCE();
    if (!equals(this.first_1, tmp0_other_with_cast.first_1))
      return false;
    if (!equals(this.second_1, tmp0_other_with_cast.second_1))
      return false;
    return true;
  };
  function _UShort___init__impl__jigrne(data) {
    return data;
  }
  function _UShort___get_data__impl__g0245($this) {
    return $this;
  }
  var Comp_Y_instance;
  var Comp_Y2_instance;
  var Comp_U_instance;
  var Comp_V_instance;
  var Comp_C_instance;
  var Comp_R_instance;
  var Comp_G_instance;
  var Comp_B_instance;
  var Comp_entriesInitialized;
  function Comp_initEntries() {
    if (Comp_entriesInitialized)
      return Unit_instance;
    Comp_entriesInitialized = true;
    Comp_Y_instance = new Comp('Y', 0);
    Comp_Y2_instance = new Comp('Y2', 1);
    Comp_U_instance = new Comp('U', 2);
    Comp_V_instance = new Comp('V', 3);
    Comp_C_instance = new Comp('C', 4);
    Comp_R_instance = new Comp('R', 5);
    Comp_G_instance = new Comp('G', 6);
    Comp_B_instance = new Comp('B', 7);
  }
  function pd($this, name, vis, w, h, pixMs) {
    var t = pixMs * w;
    var p = 20.0 + 2.08;
    var tmp = p + 4.0 * t;
    var tmp_0 = listOf_0([new Chan(Comp_Y_getInstance(), p, t), new Chan(Comp_V_getInstance(), p + t, t), new Chan(Comp_U_getInstance(), p + 2.0 * t, t), new Chan(Comp_Y2_getInstance(), p + 3.0 * t, t)]);
    // Inline function 'kotlin.floatArrayOf' call
    var tmp$ret$0 = new Float32Array([1500.0]);
    return new SstvMode(name, vis, w, h, 2, tmp, 20.0, tmp_0, true, 0.0, listOf(new Mark(20.4, 21.8, tmp$ret$0)));
  }
  function martin($this, name, vis, s) {
    var g = 0.572;
    var st = 4.862 + g;
    return new SstvMode(name, vis, 320, 256, 1, 4.862 + 4.0 * g + 3.0 * s, 4.862, listOf_0([new Chan(Comp_G_getInstance(), st, s), new Chan(Comp_B_getInstance(), st + s + g, s), new Chan(Comp_R_getInstance(), st + 2.0 * (s + g), s)]), false, 0.0);
  }
  function scottie($this, name, vis, s) {
    var tmp = 9.0 + 3.0 * 1.5 + 3.0 * s;
    var tmp_0 = listOf_0([new Chan(Comp_G_getInstance(), -(2.0 * s + 1.5), s), new Chan(Comp_B_getInstance(), -s, s), new Chan(Comp_R_getInstance(), 10.5, s)]);
    var tmp_1 = 9.0 + 1.5 + s + 1.5 + s;
    // Inline function 'kotlin.floatArrayOf' call
    var tmp$ret$0 = new Float32Array([1500.0]);
    return new SstvMode(name, vis, 320, 256, 1, tmp, 9.0, tmp_0, false, tmp_1, listOf(new Mark(9.3, 10.3, tmp$ret$0)));
  }
  function Comp(name, ordinal) {
    Enum.call(this, name, ordinal);
  }
  function Chan(comp, startMs, durMs) {
    this.comp_1 = comp;
    this.startMs_1 = startMs;
    this.durMs_1 = durMs;
  }
  protoOf(Chan).toString = function () {
    return 'Chan(comp=' + this.comp_1.toString() + ', startMs=' + this.startMs_1 + ', durMs=' + this.durMs_1 + ')';
  };
  protoOf(Chan).hashCode = function () {
    var result = this.comp_1.hashCode();
    result = imul(result, 31) + getNumberHashCode(this.startMs_1) | 0;
    result = imul(result, 31) + getNumberHashCode(this.durMs_1) | 0;
    return result;
  };
  protoOf(Chan).equals = function (other) {
    if (this === other)
      return true;
    if (!(other instanceof Chan))
      return false;
    var tmp0_other_with_cast = other instanceof Chan ? other : THROW_CCE();
    if (!this.comp_1.equals(tmp0_other_with_cast.comp_1))
      return false;
    if (!equals(this.startMs_1, tmp0_other_with_cast.startMs_1))
      return false;
    if (!equals(this.durMs_1, tmp0_other_with_cast.durMs_1))
      return false;
    return true;
  };
  function Mark(fromMs, toMs, hz) {
    this.fromMs_1 = fromMs;
    this.toMs_1 = toMs;
    this.hz_1 = hz;
  }
  protoOf(Mark).toString = function () {
    return 'Mark(fromMs=' + this.fromMs_1 + ', toMs=' + this.toMs_1 + ', hz=' + toString_1(this.hz_1) + ')';
  };
  protoOf(Mark).hashCode = function () {
    var result = getNumberHashCode(this.fromMs_1);
    result = imul(result, 31) + getNumberHashCode(this.toMs_1) | 0;
    result = imul(result, 31) + hashCode(this.hz_1) | 0;
    return result;
  };
  protoOf(Mark).equals = function (other) {
    if (this === other)
      return true;
    if (!(other instanceof Mark))
      return false;
    var tmp0_other_with_cast = other instanceof Mark ? other : THROW_CCE();
    if (!equals(this.fromMs_1, tmp0_other_with_cast.fromMs_1))
      return false;
    if (!equals(this.toMs_1, tmp0_other_with_cast.toMs_1))
      return false;
    if (!equals(this.hz_1, tmp0_other_with_cast.hz_1))
      return false;
    return true;
  };
  function Companion_7() {
    Companion_instance_7 = this;
    var tmp = this;
    var tmp_0 = listOf_0([new Chan(Comp_Y_getInstance(), 12.0, 88.0), new Chan(Comp_C_getInstance(), 106.0, 44.0)]);
    // Inline function 'kotlin.floatArrayOf' call
    var tmp$ret$0 = new Float32Array([1500.0]);
    var tmp_1 = new Mark(9.5, 11.5, tmp$ret$0);
    // Inline function 'kotlin.floatArrayOf' call
    var tmp$ret$1 = new Float32Array([1500.0, 2300.0]);
    var tmp_2 = new SstvMode('Robot 36', 8, 320, 240, 1, 150.0, 9.0, tmp_0, true, 0.0, listOf_0([tmp_1, new Mark(100.5, 104.0, tmp$ret$1)]));
    var tmp_3 = listOf_0([new Chan(Comp_Y_getInstance(), 12.0, 138.0), new Chan(Comp_V_getInstance(), 156.0, 69.0), new Chan(Comp_U_getInstance(), 231.0, 69.0)]);
    // Inline function 'kotlin.floatArrayOf' call
    var tmp$ret$2 = new Float32Array([1500.0]);
    var tmp_4 = new Mark(9.5, 11.5, tmp$ret$2);
    // Inline function 'kotlin.floatArrayOf' call
    var tmp$ret$3 = new Float32Array([1500.0]);
    var tmp_5 = new Mark(150.5, 154.0, tmp$ret$3);
    // Inline function 'kotlin.floatArrayOf' call
    var tmp$ret$4 = new Float32Array([2300.0]);
    tmp.all_1 = listOf_0([tmp_2, new SstvMode('Robot 72', 12, 320, 240, 1, 300.0, 9.0, tmp_3, true, 0.0, listOf_0([tmp_4, tmp_5, new Mark(225.5, 229.0, tmp$ret$4)])), pd(this, 'PD 50', 93, 320, 256, 0.286), pd(this, 'PD 90', 99, 320, 256, 0.532), pd(this, 'PD 120', 95, 640, 496, 0.19), pd(this, 'PD 160', 98, 512, 400, 0.382), pd(this, 'PD 180', 96, 640, 496, 0.286), pd(this, 'PD 240', 97, 640, 496, 0.382), pd(this, 'PD 290', 94, 800, 616, 0.286), martin(this, 'Martin 1', 44, 146.432), martin(this, 'Martin 2', 40, 73.216), scottie(this, 'Scottie 1', 60, 138.24), scottie(this, 'Scottie 2', 56, 88.064), scottie(this, 'Scottie DX', 76, 345.6)]);
    var tmp_6 = this;
    // Inline function 'kotlin.collections.filter' call
    var tmp0 = this.all_1;
    // Inline function 'kotlin.collections.filterTo' call
    var destination = ArrayList_init_$Create$();
    var _iterator__ex2g4s = tmp0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var element = _iterator__ex2g4s.next_20eer_k$();
      if (element.get_isSatellite_79n6x4_k$()) {
        destination.add_utx5q5_k$(element);
      }
    }
    tmp_6.satellite_1 = destination;
  }
  var Companion_instance_7;
  function Companion_getInstance_7() {
    if (Companion_instance_7 == null)
      new Companion_7();
    return Companion_instance_7;
  }
  function Comp_Y_getInstance() {
    Comp_initEntries();
    return Comp_Y_instance;
  }
  function Comp_Y2_getInstance() {
    Comp_initEntries();
    return Comp_Y2_instance;
  }
  function Comp_U_getInstance() {
    Comp_initEntries();
    return Comp_U_instance;
  }
  function Comp_V_getInstance() {
    Comp_initEntries();
    return Comp_V_instance;
  }
  function Comp_C_getInstance() {
    Comp_initEntries();
    return Comp_C_instance;
  }
  function Comp_R_getInstance() {
    Comp_initEntries();
    return Comp_R_instance;
  }
  function Comp_G_getInstance() {
    Comp_initEntries();
    return Comp_G_instance;
  }
  function Comp_B_getInstance() {
    Comp_initEntries();
    return Comp_B_instance;
  }
  function SstvMode(name, vis, width, height, linesPerSync, periodMs, syncMs, chans, yuv, firstSyncMs, marks) {
    Companion_getInstance_7();
    marks = marks === VOID ? emptyList() : marks;
    this.name_1 = name;
    this.vis_1 = vis;
    this.width_1 = width;
    this.height_1 = height;
    this.linesPerSync_1 = linesPerSync;
    this.periodMs_1 = periodMs;
    this.syncMs_1 = syncMs;
    this.chans_1 = chans;
    this.yuv_1 = yuv;
    this.firstSyncMs_1 = firstSyncMs;
    this.marks_1 = marks;
  }
  protoOf(SstvMode).get_syncCount_g9hpqj_k$ = function () {
    return this.height_1 / this.linesPerSync_1 | 0;
  };
  protoOf(SstvMode).get_isSatellite_79n6x4_k$ = function () {
    return startsWith(this.name_1, 'Robot') || startsWith(this.name_1, 'PD');
  };
  protoOf(SstvMode).toString = function () {
    return 'SstvMode(name=' + this.name_1 + ', vis=' + this.vis_1 + ', width=' + this.width_1 + ', height=' + this.height_1 + ', linesPerSync=' + this.linesPerSync_1 + ', periodMs=' + this.periodMs_1 + ', syncMs=' + this.syncMs_1 + ', chans=' + toString_1(this.chans_1) + ', yuv=' + this.yuv_1 + ', firstSyncMs=' + this.firstSyncMs_1 + ', marks=' + toString_1(this.marks_1) + ')';
  };
  protoOf(SstvMode).hashCode = function () {
    var result = getStringHashCode(this.name_1);
    result = imul(result, 31) + this.vis_1 | 0;
    result = imul(result, 31) + this.width_1 | 0;
    result = imul(result, 31) + this.height_1 | 0;
    result = imul(result, 31) + this.linesPerSync_1 | 0;
    result = imul(result, 31) + getNumberHashCode(this.periodMs_1) | 0;
    result = imul(result, 31) + getNumberHashCode(this.syncMs_1) | 0;
    result = imul(result, 31) + hashCode(this.chans_1) | 0;
    result = imul(result, 31) + getBooleanHashCode(this.yuv_1) | 0;
    result = imul(result, 31) + getNumberHashCode(this.firstSyncMs_1) | 0;
    result = imul(result, 31) + hashCode(this.marks_1) | 0;
    return result;
  };
  protoOf(SstvMode).equals = function (other) {
    if (this === other)
      return true;
    if (!(other instanceof SstvMode))
      return false;
    var tmp0_other_with_cast = other instanceof SstvMode ? other : THROW_CCE();
    if (!(this.name_1 === tmp0_other_with_cast.name_1))
      return false;
    if (!(this.vis_1 === tmp0_other_with_cast.vis_1))
      return false;
    if (!(this.width_1 === tmp0_other_with_cast.width_1))
      return false;
    if (!(this.height_1 === tmp0_other_with_cast.height_1))
      return false;
    if (!(this.linesPerSync_1 === tmp0_other_with_cast.linesPerSync_1))
      return false;
    if (!equals(this.periodMs_1, tmp0_other_with_cast.periodMs_1))
      return false;
    if (!equals(this.syncMs_1, tmp0_other_with_cast.syncMs_1))
      return false;
    if (!equals(this.chans_1, tmp0_other_with_cast.chans_1))
      return false;
    if (!(this.yuv_1 === tmp0_other_with_cast.yuv_1))
      return false;
    if (!equals(this.firstSyncMs_1, tmp0_other_with_cast.firstSyncMs_1))
      return false;
    if (!equals(this.marks_1, tmp0_other_with_cast.marks_1))
      return false;
    return true;
  };
  function SstvImage(mode, rgba, lines, received, rows, fromVis, topKnown, startSample, done, endSample, endAligned, heardStartSample, heardEndSample) {
    lines = lines === VOID ? 0 : lines;
    received = received === VOID ? 0 : received;
    rows = rows === VOID ? booleanArray(mode.height_1) : rows;
    fromVis = fromVis === VOID ? true : fromVis;
    topKnown = topKnown === VOID ? true : topKnown;
    startSample = startSample === VOID ? 0 : startSample;
    done = done === VOID ? false : done;
    endSample = endSample === VOID ? 0 : endSample;
    endAligned = endAligned === VOID ? false : endAligned;
    heardStartSample = heardStartSample === VOID ? 0 : heardStartSample;
    heardEndSample = heardEndSample === VOID ? 0 : heardEndSample;
    this.mode_1 = mode;
    this.rgba_1 = rgba;
    this.lines_1 = lines;
    this.received_1 = received;
    this.rows_1 = rows;
    this.fromVis_1 = fromVis;
    this.topKnown_1 = topKnown;
    this.startSample_1 = startSample;
    this.done_1 = done;
    this.endSample_1 = endSample;
    this.endAligned_1 = endAligned;
    this.heardStartSample_1 = heardStartSample;
    this.heardEndSample_1 = heardEndSample;
  }
  function yuvToRgb$clamp(x) {
    // Inline function 'kotlin.math.min' call
    var b = roundToInt(x / 256.0);
    // Inline function 'kotlin.math.max' call
    var b_0 = Math.min(255, b);
    return Math.max(0, b_0);
  }
  function _get_produced__7406h3($this) {
    return $this.base_1 + $this.fLen_1 | 0;
  }
  function Pulse(start, end, hz) {
    this.start_1 = start;
    this.end_1 = end;
    this.hz_1 = hz;
  }
  protoOf(Pulse).toString = function () {
    return 'Pulse(start=' + this.start_1 + ', end=' + this.end_1 + ', hz=' + this.hz_1 + ')';
  };
  protoOf(Pulse).hashCode = function () {
    var result = this.start_1;
    result = imul(result, 31) + this.end_1 | 0;
    result = imul(result, 31) + getNumberHashCode(this.hz_1) | 0;
    return result;
  };
  protoOf(Pulse).equals = function (other) {
    if (this === other)
      return true;
    if (!(other instanceof Pulse))
      return false;
    var tmp0_other_with_cast = other instanceof Pulse ? other : THROW_CCE();
    if (!(this.start_1 === tmp0_other_with_cast.start_1))
      return false;
    if (!(this.end_1 === tmp0_other_with_cast.end_1))
      return false;
    if (!equals(this.hz_1, tmp0_other_with_cast.hz_1))
      return false;
    return true;
  };
  function Anchor(k, t) {
    this.k_1 = k;
    this.t_1 = t;
  }
  protoOf(Anchor).toString = function () {
    return 'Anchor(k=' + this.k_1 + ', t=' + this.t_1 + ')';
  };
  protoOf(Anchor).hashCode = function () {
    var result = this.k_1;
    result = imul(result, 31) + getNumberHashCode(this.t_1) | 0;
    return result;
  };
  protoOf(Anchor).equals = function (other) {
    if (this === other)
      return true;
    if (!(other instanceof Anchor))
      return false;
    var tmp0_other_with_cast = other instanceof Anchor ? other : THROW_CCE();
    if (!(this.k_1 === tmp0_other_with_cast.k_1))
      return false;
    if (!equals(this.t_1, tmp0_other_with_cast.t_1))
      return false;
    return true;
  };
  function Run(k, idx) {
    this.k_1 = k;
    this.idx_1 = idx;
  }
  protoOf(Run).toString = function () {
    return 'Run(k=' + this.k_1 + ', idx=' + toString_1(this.idx_1) + ')';
  };
  protoOf(Run).hashCode = function () {
    var result = this.k_1;
    result = imul(result, 31) + hashCode(this.idx_1) | 0;
    return result;
  };
  protoOf(Run).equals = function (other) {
    if (this === other)
      return true;
    if (!(other instanceof Run))
      return false;
    var tmp0_other_with_cast = other instanceof Run ? other : THROW_CCE();
    if (!(this.k_1 === tmp0_other_with_cast.k_1))
      return false;
    if (!equals(this.idx_1, tmp0_other_with_cast.idx_1))
      return false;
    return true;
  };
  function ms($this, v) {
    return v * $this.sampleRate_1 / 1000.0 / $this.r_1;
  }
  function ms_0($this, v, rr) {
    return v * $this.sampleRate_1 / 1000.0 / rr;
  }
  function ensureCapacity_1($this, extra) {
    var needed = $this.fLen_1 + extra | 0;
    if (needed <= $this.fBuf_1.length)
      return Unit_instance;
    var newCap = $this.fBuf_1.length;
    while (newCap < needed)
      newCap = imul(newCap, 2);
    $this.fBuf_1 = copyOf($this.fBuf_1, newCap);
    $this.okBuf_1 = copyOf_0($this.okBuf_1, newCap);
    $this.wtBuf_1 = copyOf($this.wtBuf_1, newCap);
  }
  function at($this, t) {
    // Inline function 'kotlin.math.floor' call
    var tmp$ret$0 = Math.floor(t);
    var i = numberToInt(tmp$ret$0) - $this.base_1 | 0;
    if (i < 0)
      return $this.fLen_1 > 0 ? $this.fBuf_1[0] : 1900.0;
    if ((i + 1 | 0) >= $this.fLen_1)
      return $this.fLen_1 > 0 ? $this.fBuf_1[$this.fLen_1 - 1 | 0] : 1900.0;
    var w = t - (i + $this.base_1 | 0);
    return $this.fBuf_1[i] * (1.0 - w) + $this.fBuf_1[i + 1 | 0] * w;
  }
  function mean($this, t0, t1) {
    var tmp0 = roundToInt(t0);
    // Inline function 'kotlin.math.max' call
    var b = $this.base_1;
    var i0 = Math.max(tmp0, b);
    var tmp2 = roundToInt(t1);
    // Inline function 'kotlin.math.min' call
    var b_0 = _get_produced__7406h3($this);
    var i1 = Math.min(tmp2, b_0);
    if (i1 <= i0)
      return at($this, t0);
    var s = 0.0;
    var inductionVariable = i0;
    if (inductionVariable < i1)
      do {
        var i = inductionVariable;
        inductionVariable = inductionVariable + 1 | 0;
        s = s + $this.fBuf_1[i - $this.base_1 | 0];
      }
       while (inductionVariable < i1);
    return s / (i1 - i0 | 0);
  }
  function present($this, t0, t1) {
    var a = roundToInt(t0);
    var z = roundToInt(t1);
    if (z <= a) {
      var i = a - $this.base_1 | 0;
      return (0 <= i ? i < $this.fLen_1 : false) && $this.okBuf_1[i] ? 1.0 : 0.0;
    }
    var n = 0;
    // Inline function 'kotlin.math.max' call
    var b = $this.base_1;
    var lo = Math.max(a, b);
    // Inline function 'kotlin.math.min' call
    var b_0 = _get_produced__7406h3($this);
    // Inline function 'kotlin.math.max' call
    var b_1 = Math.min(z, b_0);
    var hi = Math.max(lo, b_1);
    var inductionVariable = lo;
    if (inductionVariable < hi)
      do {
        var i_0 = inductionVariable;
        inductionVariable = inductionVariable + 1 | 0;
        if ($this.okBuf_1[i_0 - $this.base_1 | 0]) {
          n = n + 1 | 0;
        }
      }
       while (inductionVariable < hi);
    return n / (z - a | 0);
  }
  function inband($this, t0, t1, rr) {
    var tmp0 = roundToInt(t0);
    // Inline function 'kotlin.math.max' call
    var b = $this.base_1;
    var i0 = Math.max(tmp0, b);
    var tmp2 = roundToInt(t1);
    // Inline function 'kotlin.math.min' call
    var b_0 = _get_produced__7406h3($this);
    var i1 = Math.min(tmp2, b_0);
    var lo = 1400.0 * rr;
    var hi = 2400.0 * rr;
    var n = 0;
    var k = 0;
    var inductionVariable = i0;
    // Inline function 'kotlin.math.max' call
    var last = Math.max(i0, i1);
    if (inductionVariable < last)
      do {
        var i = inductionVariable;
        inductionVariable = inductionVariable + 1 | 0;
        if ($this.okBuf_1[i - $this.base_1 | 0]) {
          n = n + 1 | 0;
          var v = $this.fBuf_1[i - $this.base_1 | 0];
          if (lo <= v ? v <= hi : false) {
            k = k + 1 | 0;
          }
        }
      }
       while (inductionVariable < last);
    return n > 0 ? k / n : 0.0;
  }
  function pixel($this, t0, t1, tc) {
    var tmp0 = roundToInt(t0);
    // Inline function 'kotlin.math.max' call
    var b = $this.base_1;
    var i0 = Math.max(tmp0, b);
    var tmp2 = roundToInt(t1);
    // Inline function 'kotlin.math.min' call
    var b_0 = _get_produced__7406h3($this);
    var i1 = Math.min(tmp2, b_0);
    if ((i1 - i0 | 0) < 2) {
      var i = roundToInt(tc) - $this.base_1 | 0;
      if (!(0 <= i ? i < $this.fLen_1 : false) || !$this.okBuf_1[i])
        return -1;
      return toShort(level($this, at($this, tc)));
    }
    var s = 0.0;
    var sw = 0.0;
    var n = 0;
    var inductionVariable = i0;
    if (inductionVariable < i1)
      do {
        var i_0 = inductionVariable;
        inductionVariable = inductionVariable + 1 | 0;
        if ($this.okBuf_1[i_0 - $this.base_1 | 0]) {
          var w = $this.enhance_1 ? $this.wtBuf_1[i_0 - $this.base_1 | 0] : 1.0;
          s = s + $this.fBuf_1[i_0 - $this.base_1 | 0] * w;
          sw = sw + w;
          n = n + 1 | 0;
        }
      }
       while (inductionVariable < i1);
    if (imul(n, 2) < (i1 - i0 | 0) || sw <= 0.0)
      return -1;
    return toShort(level($this, s / sw));
  }
  function level($this, hz) {
    var v = (hz / $this.r_1 - 1500.0) / 800.0 * 255.0;
    // Inline function 'kotlin.math.min' call
    var b = roundToInt(v);
    // Inline function 'kotlin.math.max' call
    var b_0 = Math.min(255, b);
    return Math.max(0, b_0);
  }
  function detect($this) {
    while (($this.smAt_1 + $this.half_1 | 0) < _get_produced__7406h3($this)) {
      if ($this.smAt_1 === 0) {
        var sum = 0.0;
        var inductionVariable = 0;
        var last = $this.half_1;
        if (inductionVariable < last)
          do {
            var j = inductionVariable;
            inductionVariable = inductionVariable + 1 | 0;
            sum = sum + $this.fBuf_1[j - $this.base_1 | 0];
          }
           while (inductionVariable < last);
        $this.smSum_1 = sum;
      }
      if (($this.smAt_1 & 65535) === 0 && $this.smAt_1 > $this.half_1) {
        $this.smSum_1 = 0.0;
        var inductionVariable_0 = ($this.smAt_1 - $this.half_1 | 0) - 1 | 0;
        var last_0 = $this.smAt_1 + $this.half_1 | 0;
        if (inductionVariable_0 < last_0)
          do {
            var j_0 = inductionVariable_0;
            inductionVariable_0 = inductionVariable_0 + 1 | 0;
            $this.smSum_1 = $this.smSum_1 + $this.fBuf_1[j_0 - $this.base_1 | 0];
          }
           while (inductionVariable_0 < last_0);
      }
      $this.smSum_1 = $this.smSum_1 + $this.fBuf_1[($this.smAt_1 + $this.half_1 | 0) - $this.base_1 | 0];
      if ((($this.smAt_1 - $this.half_1 | 0) - 1 | 0) >= 0)
        $this.smSum_1 = $this.smSum_1 - $this.fBuf_1[(($this.smAt_1 - $this.half_1 | 0) - 1 | 0) - $this.base_1 | 0];
      var tmp = $this.smSum_1;
      var tmp0 = $this.smAt_1;
      // Inline function 'kotlin.math.min' call
      var b = $this.half_1;
      var v = tmp / ((Math.min(tmp0, b) + $this.half_1 | 0) + 1 | 0);
      var t = $this.smAt_1;
      var here = $this.okBuf_1[t - $this.base_1 | 0];
      $this.smAt_1 = $this.smAt_1 + 1 | 0;
      $l$loop: while (true) {
        var tmp_0;
        // Inline function 'kotlin.collections.isNotEmpty' call
        if (!$this.visCand_1.isEmpty_y1axqb_k$()) {
          tmp_0 = ($this.visCand_1.first_1m0hio_k$() + numberToInt($this.sampleRate_1 * 0.31) | 0) < t;
        } else {
          tmp_0 = false;
        }
        if (!tmp_0) {
          break $l$loop;
        }
        var c = $this.visCand_1.removeFirst_58pi0k_k$();
        var res = tryVis($this, c);
        if (!(res == null)) {
          var m = res.component1_7eebsc_k$();
          var rr = res.component2_7eebsb_k$();
          var end = res.component3_7eebsa_k$();
          startImage($this, m, rr, end + m.firstSyncMs_1 * $this.sampleRate_1 / 1000.0 / rr, true, true);
        }
      }
      if (here && v > 1780.0 && v < 2020.0) {
        $this.leaderRun_1 = $this.leaderRun_1 + 1 | 0;
        $this.leaderEnd_1 = t;
        if ($this.leaderRun_1 === numberToInt($this.sampleRate_1 * 0.01)) {
          checkPreamble($this, (t - $this.leaderRun_1 | 0) + 1 | 0);
        }
      } else {
        if ($this.leaderRun_1 > 0)
          $this.leaderLen_1 = here ? $this.leaderRun_1 : 0;
        $this.leaderRun_1 = 0;
        if (!here)
          $this.leaderLen_1 = 0;
        if (here && v < 1550.0 && $this.leaderLen_1 > numberToInt($this.sampleRate_1 * 0.08) && (t - $this.leaderEnd_1 | 0) < numberToInt($this.sampleRate_1 * 0.003)) {
          $this.visCand_1.addLast_gaaijb_k$(t);
          $this.leaderLen_1 = 0;
        }
      }
      if (here && v < 1350.0) {
        if (!$this.inSync_1) {
          $this.inSync_1 = true;
          $this.syncStart_1 = t;
        }
      } else if ($this.inSync_1) {
        $this.inSync_1 = false;
        if (here) {
          gotPulse($this, $this.syncStart_1, t);
        }
      }
    }
  }
  function tryVis($this, c) {
    var s = $this.sampleRate_1 / 1000.0;
    var t = c;
    if (present($this, t - 100.0 * s, t + 300.0 * s) <= 0.9)
      return null;
    var lead = mean($this, t - 100.0 * s, t - 10.0 * s);
    // Inline function 'kotlin.math.abs' call
    var x = lead - 1900.0;
    if (Math.abs(x) >= 80.0)
      return null;
    var rr = lead / 1900.0;
    var tmp;
    // Inline function 'kotlin.math.abs' call
    var x_0 = tryVis$win($this, t, s, rr, 5.0, 25.0) - 1200.0;
    if (Math.abs(x_0) >= 70.0) {
      tmp = true;
    } else {
      // Inline function 'kotlin.math.abs' call
      var x_1 = tryVis$win($this, t, s, rr, 275.0, 295.0) - 1200.0;
      tmp = Math.abs(x_1) >= 80.0;
    }
    if (tmp)
      return null;
    var code = 0;
    var ones = 0;
    var inductionVariable = 0;
    if (inductionVariable < 8)
      do {
        var i = inductionVariable;
        inductionVariable = inductionVariable + 1 | 0;
        var x_2 = tryVis$win($this, t, s, rr, 30.0 * (i + 1 | 0) + 5.0, 30.0 * (i + 1 | 0) + 25.0);
        if (x_2 <= 1020.0 || x_2 >= 1380.0)
          return null;
        if (x_2 < 1200.0) {
          ones = ones + 1 | 0;
          if (i < 7)
            code = code | 1 << i;
        }
      }
       while (inductionVariable < 8);
    if (!((ones % 2 | 0) === 0))
      return null;
    var tmp3 = $this.modes_1;
    var tmp$ret$4;
    $l$block: {
      // Inline function 'kotlin.collections.firstOrNull' call
      var _iterator__ex2g4s = tmp3.iterator_jk1svi_k$();
      while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
        var element = _iterator__ex2g4s.next_20eer_k$();
        if (element.vis_1 === code) {
          tmp$ret$4 = element;
          break $l$block;
        }
      }
      tmp$ret$4 = null;
    }
    var tmp0_elvis_lhs = tmp$ret$4;
    var tmp_0;
    if (tmp0_elvis_lhs == null) {
      return null;
    } else {
      tmp_0 = tmp0_elvis_lhs;
    }
    var m = tmp_0;
    return new Triple(m, rr, c + roundToInt(300.0 * s / rr) | 0);
  }
  function checkPreamble($this, ls) {
    // Inline function 'kotlin.floatArrayOf' call
    var tones = new Float32Array([1900.0, 1500.0, 1900.0, 1500.0, 2300.0, 1500.0, 2300.0, 1500.0]);
    var s = $this.sampleRate_1 / 1000.0;
    var ratio = 0.0;
    var inductionVariable = 0;
    var last = tones.length - 1 | 0;
    if (inductionVariable <= last)
      do {
        var i = inductionVariable;
        inductionVariable = inductionVariable + 1 | 0;
        var a = ls - 800.0 * s + (i * 100.0 + 15.0) * s;
        var z = a + 70.0 * s;
        if (a < $this.base_1 || present($this, a, z) <= 0.9)
          return Unit_instance;
        var m = mean($this, a, z);
        // Inline function 'kotlin.math.abs' call
        var x = m - tones[i];
        if (Math.abs(x) >= 90.0)
          return Unit_instance;
        ratio = ratio + m / tones[i];
      }
       while (inductionVariable <= last);
    // Inline function 'kotlin.math.max' call
    var b = ratio / 8.0;
    // Inline function 'kotlin.math.min' call
    var b_0 = Math.max(0.97, b);
    var rr = Math.min(1.03, b_0);
    if (!($this.mode_1 == null)) {
      finalizeImage($this);
    }
    $this.hdrT_1 = ls + 910.0 * s / rr;
    $this.hdrR_1 = rr;
    $this.lastR_1 = rr;
  }
  function fits($this, p, m, rr) {
    var len = (p.end_1 - p.start_1 | 0) / ms_0($this, 1.0, rr);
    var tmp;
    if (len > m.syncMs_1 * 0.65 && len < m.syncMs_1 * 1.5) {
      // Inline function 'kotlin.math.abs' call
      var x = p.hz_1 / rr - 1200.0;
      tmp = Math.abs(x) < 80.0;
    } else {
      tmp = false;
    }
    return tmp;
  }
  function strong($this, p, m, rr) {
    var len = (p.end_1 - p.start_1 | 0) / ms_0($this, 1.0, rr);
    var tmp;
    if (len > m.syncMs_1 * 0.8 && len < m.syncMs_1 * 1.25) {
      // Inline function 'kotlin.math.abs' call
      var x = p.hz_1 / rr - 1200.0;
      tmp = Math.abs(x) < 50.0;
    } else {
      tmp = false;
    }
    return tmp;
  }
  function TemplateRes(bad, n, err) {
    this.bad_1 = bad;
    this.n_1 = n;
    this.err_1 = err;
  }
  protoOf(TemplateRes).toString = function () {
    return 'TemplateRes(bad=' + this.bad_1 + ', n=' + this.n_1 + ', err=' + this.err_1 + ')';
  };
  protoOf(TemplateRes).hashCode = function () {
    var result = this.bad_1;
    result = imul(result, 31) + this.n_1 | 0;
    result = imul(result, 31) + getNumberHashCode(this.err_1) | 0;
    return result;
  };
  protoOf(TemplateRes).equals = function (other) {
    if (this === other)
      return true;
    if (!(other instanceof TemplateRes))
      return false;
    var tmp0_other_with_cast = other instanceof TemplateRes ? other : THROW_CCE();
    if (!(this.bad_1 === tmp0_other_with_cast.bad_1))
      return false;
    if (!(this.n_1 === tmp0_other_with_cast.n_1))
      return false;
    if (!equals(this.err_1, tmp0_other_with_cast.err_1))
      return false;
    return true;
  };
  function template($this, m, ts, rr) {
    var bad = 0;
    var n = 0;
    var err = 0.0;
    var _iterator__ex2g4s = m.marks_1.iterator_jk1svi_k$();
    $l$loop: while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var mk = _iterator__ex2g4s.next_20eer_k$();
      var a = ts + ms_0($this, mk.fromMs_1, rr);
      var z = ts + ms_0($this, mk.toMs_1, rr);
      if (numberToInt(z) >= _get_produced__7406h3($this) || numberToInt(a) < $this.base_1 || present($this, a, z) < 0.8)
        continue $l$loop;
      var hz = mean($this, a, z) / rr;
      var d = 1.7976931348623157E308;
      var indexedObject = mk.hz_1;
      var inductionVariable = 0;
      var last = indexedObject.length;
      while (inductionVariable < last) {
        var h = indexedObject[inductionVariable];
        inductionVariable = inductionVariable + 1 | 0;
        var tmp1 = d;
        // Inline function 'kotlin.math.abs' call
        var x = hz - h;
        // Inline function 'kotlin.math.min' call
        var b = Math.abs(x);
        d = Math.min(tmp1, b);
      }
      n = n + 1 | 0;
      err = err + d;
      if (d > 150.0) {
        bad = bad + 1 | 0;
      }
    }
    return new TemplateRes(bad, n, n > 0 ? err / n : 0.0);
  }
  function gotPulse($this, start, end) {
    if ((start - numberToInt($this.sampleRate_1 * 0.002) | 0) < $this.base_1)
      return Unit_instance;
    if (present($this, start - $this.sampleRate_1 * 0.002, end + $this.half_1 | 0) < 1.0)
      return Unit_instance;
    var s = 0.0;
    var inductionVariable = start;
    if (inductionVariable < end)
      do {
        var i = inductionVariable;
        inductionVariable = inductionVariable + 1 | 0;
        s = s + $this.fBuf_1[i - $this.base_1 | 0];
      }
       while (inductionVariable < end);
    var p = new Pulse(start, end, s / (end - start | 0));
    // Inline function 'kotlin.math.abs' call
    var x = p.hz_1 - 1200.0;
    if (Math.abs(x) >= 120.0)
      return Unit_instance;
    $this.pulses_1.add_utx5q5_k$(p);
    if ($this.pulses_1.get_size_woubt6_k$() > 3000) {
      $this.pulses_1.subList_xle3r2_k$(0, $this.pulses_1.get_size_woubt6_k$() - 3000 | 0).clear_j9egeb_k$();
    }
    var m = $this.mode_1;
    if (!(m == null)) {
      if (fits($this, p, m, $this.r_1)) {
        $this.queue_1.addLast_gaaijb_k$(p);
      }
    } else {
      identify($this, p);
    }
  }
  function identify($this, p) {
    if (p.start_1 < $this.lookFrom_1)
      return Unit_instance;
    var ht = $this.hdrT_1;
    if (!(ht == null) && _get_produced__7406h3($this) - ht > 300.0 * $this.sampleRate_1)
      $this.hdrT_1 = null;
    var activeHt = $this.hdrT_1;
    if (!(activeHt == null)) {
      var bestM = null;
      var bestN = 0;
      var bestErr = 1.7976931348623157E308;
      var _iterator__ex2g4s = $this.modes_1.iterator_jk1svi_k$();
      $l$loop_2: while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
        var m = _iterator__ex2g4s.next_20eer_k$();
        var t0 = activeHt + ms_0($this, m.firstSyncMs_1, $this.hdrR_1);
        var period = ms_0($this, m.periodMs_1, $this.hdrR_1);
        var n = 0;
        var err = 0.0;
        var tn = 0;
        var _iterator__ex2g4s_0 = $this.pulses_1.iterator_jk1svi_k$();
        $l$loop_1: while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
          var q = _iterator__ex2g4s_0.next_20eer_k$();
          if (q.end_1 <= t0 || !fits($this, q, m, $this.hdrR_1))
            continue $l$loop_1;
          var ts = q.end_1 - ms_0($this, m.syncMs_1, $this.hdrR_1);
          var x = (ts - t0) / period;
          var k = round(x);
          var tmp;
          if (k < 0.0 || k >= m.get_syncCount_g9hpqj_k$()) {
            tmp = true;
          } else {
            // Inline function 'kotlin.math.abs' call
            var x_0 = x - k;
            tmp = Math.abs(x_0) * period > ms_0($this, 3.0, $this.hdrR_1) + 0.004 * (ts - t0);
          }
          if (tmp)
            continue $l$loop_1;
          var tp = template($this, m, ts, $this.hdrR_1);
          if (tp.bad_1 > 0)
            continue $l$loop_1;
          n = n + 1 | 0;
          err = err + tp.err_1;
          tn = tn + tp.n_1 | 0;
        }
        if (n < 2)
          continue $l$loop_2;
        var e = tn > 0 ? err / n : 0.0;
        if (bestM == null || n > bestN || (n === bestN && e < bestErr)) {
          bestM = m;
          bestN = n;
          bestErr = e;
        }
      }
      if (!(bestM == null)) {
        startImage($this, bestM, $this.hdrR_1, activeHt + ms_0($this, bestM.firstSyncMs_1, $this.hdrR_1), false, true);
        return Unit_instance;
      }
    }
    var rr = !($this.hdrT_1 == null) ? $this.hdrR_1 : $this.lastR_1;
    var bestM_0 = null;
    var bestErr_0 = 1.7976931348623157E308;
    var bestChain = null;
    var _iterator__ex2g4s_1 = $this.modes_1.iterator_jk1svi_k$();
    $l$loop_9: while (_iterator__ex2g4s_1.hasNext_bitz1p_k$()) {
      var m_0 = _iterator__ex2g4s_1.next_20eer_k$();
      if (!fits($this, p, m_0, rr))
        continue $l$loop_9;
      var period_0 = ms_0($this, m_0.periodMs_1, rr);
      var tol = ms_0($this, 3.0, rr);
      var tmp0_elvis_lhs = identify$prev($this, m_0, rr, period_0, tol, p);
      var tmp_0;
      if (tmp0_elvis_lhs == null) {
        continue $l$loop_9;
      } else {
        tmp_0 = tmp0_elvis_lhs;
      }
      var q1 = tmp_0;
      var tmp1_elvis_lhs = identify$prev($this, m_0, rr, period_0, tol, q1);
      var tmp_1;
      if (tmp1_elvis_lhs == null) {
        continue $l$loop_9;
      } else {
        tmp_1 = tmp1_elvis_lhs;
      }
      var q2 = tmp_1;
      var chain = mutableListOf([q2, q1, p]);
      if (m_0.marks_1.isEmpty_y1axqb_k$()) {
        var tmp2_elvis_lhs = identify$prev($this, m_0, rr, period_0, tol, q2);
        var tmp_2;
        if (tmp2_elvis_lhs == null) {
          continue $l$loop_9;
        } else {
          tmp_2 = tmp2_elvis_lhs;
        }
        var q3 = tmp_2;
        chain.add_dl6gt3_k$(0, q3);
      }
      if (inband($this, chain.get_c1px32_k$(0).start_1, p.end_1, rr) < 0.75)
        continue $l$loop_9;
      var on = 0;
      var off = 0;
      var _iterator__ex2g4s_2 = $this.pulses_1.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_2.hasNext_bitz1p_k$()) {
        var q_0 = _iterator__ex2g4s_2.next_20eer_k$();
        if (q_0.end_1 >= chain.get_c1px32_k$(0).start_1 && q_0.end_1 <= p.end_1 && q_0.start_1 >= $this.lookFrom_1 && fits($this, q_0, m_0, rr)) {
          var d = p.end_1 - q_0.end_1 | 0;
          var n_0 = round(d / period_0);
          // Inline function 'kotlin.math.abs' call
          var x_1 = d - n_0 * period_0;
          if (Math.abs(x_1) <= tol + 0.002 * d) {
            on = on + 1 | 0;
          } else {
            off = off + 1 | 0;
          }
        }
      }
      var tmp_3 = off;
      // Inline function 'kotlin.math.max' call
      var b = on / 2 | 0;
      if (tmp_3 > Math.max(1, b))
        continue $l$loop_9;
      var err_0 = 0.0;
      var tn_0 = 0;
      var bad = 0;
      var _iterator__ex2g4s_3 = chain.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_3.hasNext_bitz1p_k$()) {
        var q_1 = _iterator__ex2g4s_3.next_20eer_k$();
        var tp_0 = template($this, m_0, q_1.end_1 - ms_0($this, m_0.syncMs_1, rr), rr);
        bad = bad + tp_0.bad_1 | 0;
        err_0 = err_0 + tp_0.err_1 * tp_0.n_1;
        tn_0 = tn_0 + tp_0.n_1 | 0;
      }
      if (bad > 0)
        continue $l$loop_9;
      var e_0 = tn_0 > 0 ? err_0 / tn_0 : 0.0;
      if (bestM_0 == null || e_0 < bestErr_0) {
        bestM_0 = m_0;
        bestErr_0 = e_0;
        bestChain = chain;
      }
    }
    var tmp3_elvis_lhs = bestM_0;
    var tmp_4;
    if (tmp3_elvis_lhs == null) {
      return Unit_instance;
    } else {
      tmp_4 = tmp3_elvis_lhs;
    }
    var foundM = tmp_4;
    var tmp4_elvis_lhs = bestChain;
    var tmp_5;
    if (tmp4_elvis_lhs == null) {
      return Unit_instance;
    } else {
      tmp_5 = tmp4_elvis_lhs;
    }
    var foundChain = tmp_5;
    var ht2 = $this.hdrT_1;
    if (!(ht2 == null) && p.end_1 - ht2 < foundM.get_syncCount_g9hpqj_k$() * ms_0($this, foundM.periodMs_1, $this.hdrR_1)) {
      startImage($this, foundM, $this.hdrR_1, ht2 + ms_0($this, foundM.firstSyncMs_1, $this.hdrR_1), false, true);
      return Unit_instance;
    }
    startImage($this, foundM, rr, lookBack($this, foundChain, foundM, rr).end_1 - ms_0($this, foundM.syncMs_1, rr), false, false);
  }
  function lookBack($this, chain, m, rr) {
    var p0 = ms_0($this, m.periodMs_1, rr);
    var n0 = round((last(chain).end_1 - first(chain).end_1 | 0) / p0);
    var tmp;
    if (n0 >= 2.0) {
      var tmp2 = p0 * 1.02;
      var tmp0 = p0 * 0.98;
      // Inline function 'kotlin.math.max' call
      var b = (last(chain).end_1 - first(chain).end_1 | 0) / n0;
      // Inline function 'kotlin.math.min' call
      var b_0 = Math.max(tmp0, b);
      tmp = Math.min(tmp2, b_0);
    } else {
      tmp = p0;
    }
    var period = tmp;
    // Inline function 'kotlin.math.floor' call
    var x = 4.0 * $this.sampleRate_1 / period;
    // Inline function 'kotlin.math.max' call
    var b_1 = Math.floor(x);
    var maxN = Math.max(2.0, b_1);
    var first_0 = first(chain);
    while (true) {
      var hit = null;
      var inductionVariable = $this.pulses_1.get_size_woubt6_k$() - 1 | 0;
      if (0 <= inductionVariable)
        $l$loop_3: do {
          var idx = inductionVariable;
          inductionVariable = inductionVariable + -1 | 0;
          var q = $this.pulses_1.get_c1px32_k$(idx);
          if (q.end_1 >= (first_0.end_1 - numberToInt(2.0 * ms_0($this, m.syncMs_1, rr)) | 0))
            continue $l$loop_3;
          var d = first_0.end_1 - q.end_1 | 0;
          if (d > (maxN + 0.5) * period)
            break $l$loop_3;
          if (q.start_1 < $this.lookFrom_1 || !fits($this, q, m, rr))
            continue $l$loop_3;
          var n = round(d / period);
          var tmp_0;
          if (n < 1.0) {
            tmp_0 = true;
          } else {
            // Inline function 'kotlin.math.abs' call
            var x_0 = d - n * period;
            tmp_0 = Math.abs(x_0) > ms_0($this, 3.0, rr) + 0.002 * d;
          }
          if (tmp_0)
            continue $l$loop_3;
          var ts = q.end_1 - ms_0($this, m.syncMs_1, rr);
          if (!(template($this, m, ts, rr).bad_1 === 0) || inband($this, q.end_1, ts + period, rr) < 0.65)
            continue $l$loop_3;
          hit = q;
          break $l$loop_3;
        }
         while (0 <= inductionVariable);
      if (hit == null)
        return first_0;
      first_0 = hit;
    }
  }
  function startImage($this, m, rr, t0, vis, top) {
    if (!($this.mode_1 == null)) {
      finalizeImage($this);
    }
    $this.mode_1 = m;
    $this.r_1 = rr;
    $this.lastR_1 = rr;
    $this.fromVis_1 = vis;
    $this.topKnown_1 = top;
    $this.bNom_1 = ms($this, m.periodMs_1);
    $this.b_1 = $this.bNom_1;
    $this.anchors_1.clear_j9egeb_k$();
    $this.anchors_1.add_utx5q5_k$(new Anchor(0, t0));
    $this.segs_1.clear_j9egeb_k$();
    $this.segs_1.add_utx5q5_k$(0);
    refit($this);
    $this.slipCand_1 = null;
    $this.hdrT_1 = null;
    $this.queue_1.clear_j9egeb_k$();
    var _iterator__ex2g4s = $this.pulses_1.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var p = _iterator__ex2g4s.next_20eer_k$();
      if (p.end_1 - ms($this, m.syncMs_1) > t0 + ms($this, m.syncMs_1) && fits($this, p, m, rr)) {
        $this.queue_1.addLast_gaaijb_k$(p);
      }
    }
    $this.nextK_1 = 0;
    $this.kCap_1 = top ? m.get_syncCount_g9hpqj_k$() : m.get_syncCount_g9hpqj_k$() + (m.get_syncCount_g9hpqj_k$() / 2 | 0) | 0;
    clearLines($this, m);
    $this.imgStart_1 = numberToInt(t0);
    var rgba = new Int8Array(imul(imul(m.width_1, m.height_1), 4));
    var i = 3;
    while (i < rgba.length) {
      rgba[i] = -1;
      i = i + 4 | 0;
    }
    $this.current_1 = new SstvImage(m, rgba, 0, 0, booleanArray(m.height_1), vis, top, $this.imgStart_1, false);
    processQueue($this, false);
  }
  function clearLines($this, m) {
    $this.planes_1.clear_j9egeb_k$();
    var _iterator__ex2g4s = m.chans_1.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var c = _iterator__ex2g4s.next_20eer_k$();
      var tmp1 = $this.planes_1;
      var tmp2 = c.comp_1;
      // Inline function 'kotlin.arrayOfNulls' call
      var size = $this.kCap_1;
      // Inline function 'kotlin.collections.set' call
      var value = Array(size);
      tmp1.put_4fpzoq_k$(tmp2, value);
    }
    $this.rowOK_1 = booleanArray($this.kCap_1);
    $this.valid_1 = booleanArray(imul(m.width_1, m.height_1));
    $this.rowNoise_1 = new Float32Array($this.kCap_1);
    var tmp = $this;
    // Inline function 'kotlin.arrayOfNulls' call
    var size_0 = $this.kCap_1;
    tmp.chromaIsV_1 = Array(size_0);
  }
  function processQueue($this, all) {
    var tmp0_elvis_lhs = $this.mode_1;
    var tmp;
    if (tmp0_elvis_lhs == null) {
      // Inline function 'kotlin.run' call
      $this.queue_1.clear_j9egeb_k$();
      return Unit_instance;
    } else {
      tmp = tmp0_elvis_lhs;
    }
    var m = tmp;
    var tmp2 = m.marks_1;
    var tmp$ret$1;
    $l$block: {
      // Inline function 'kotlin.collections.maxOfOrNull' call
      var iterator = tmp2.iterator_jk1svi_k$();
      if (!iterator.hasNext_bitz1p_k$()) {
        tmp$ret$1 = null;
        break $l$block;
      }
      var maxValue = iterator.next_20eer_k$().toMs_1;
      while (iterator.hasNext_bitz1p_k$()) {
        var v = iterator.next_20eer_k$().toMs_1;
        // Inline function 'kotlin.comparisons.maxOf' call
        var a = maxValue;
        maxValue = Math.max(a, v);
      }
      tmp$ret$1 = maxValue;
    }
    var tmp1_elvis_lhs = tmp$ret$1;
    var maxMarkTo = tmp1_elvis_lhs == null ? m.syncMs_1 : tmp1_elvis_lhs;
    var wait = ms($this, maxMarkTo + 2.0) - ms($this, m.syncMs_1);
    $l$loop: while (true) {
      var tmp_0;
      // Inline function 'kotlin.collections.isNotEmpty' call
      if (!$this.queue_1.isEmpty_y1axqb_k$()) {
        tmp_0 = all || $this.queue_1.first_1m0hio_k$().end_1 + wait < _get_produced__7406h3($this);
      } else {
        tmp_0 = false;
      }
      if (!tmp_0) {
        break $l$loop;
      }
      anchor($this, $this.queue_1.removeFirst_58pi0k_k$(), m);
    }
  }
  function anchor($this, p, m) {
    var ts = p.end_1 - ms($this, m.syncMs_1);
    var tmp0_elvis_lhs = lastOrNull($this.anchors_1);
    var tmp;
    if (tmp0_elvis_lhs == null) {
      return Unit_instance;
    } else {
      tmp = tmp0_elvis_lhs;
    }
    var last = tmp;
    var dt = ts - last.t_1;
    if (dt <= 2.0 * ms($this, m.syncMs_1))
      return Unit_instance;
    // Inline function 'kotlin.math.ceil' call
    var x = dt / $this.b_1 - 0.15;
    var tmp$ret$0 = Math.ceil(x);
    // Inline function 'kotlin.math.max' call
    var b = numberToInt(tmp$ret$0);
    var n = Math.max(1, b);
    var k = last.k_1 + n | 0;
    if (k >= $this.kCap_1)
      return Unit_instance;
    var res = dt - n * $this.b_1;
    // Inline function 'kotlin.math.abs' call
    if (Math.abs(res) <= ms($this, 3.0) + 0.004 * dt) {
      $this.slipCand_1 = null;
      $this.anchors_1.add_utx5q5_k$(new Anchor(k, ts));
      refit($this);
      return Unit_instance;
    }
    if (!strong($this, p, m, $this.r_1))
      return Unit_instance;
    var tp = template($this, m, ts, $this.r_1);
    var tmp_0;
    var tmp_1;
    // Inline function 'kotlin.collections.isNotEmpty' call
    if (!m.marks_1.isEmpty_y1axqb_k$()) {
      tmp_1 = tp.n_1 > 0;
    } else {
      tmp_1 = false;
    }
    if (tmp_1) {
      tmp_0 = tp.bad_1 > 0;
    } else {
      tmp_0 = false;
    }
    if (tmp_0)
      return Unit_instance;
    var c = $this.slipCand_1;
    if (!(c == null)) {
      var d = ts - c;
      var nn = round(d / $this.b_1);
      var dc = c - last.t_1;
      // Inline function 'kotlin.math.ceil' call
      var x_0 = dc / $this.b_1 - 0.15;
      var tmp$ret$4 = Math.ceil(x_0);
      // Inline function 'kotlin.math.max' call
      var b_0 = numberToInt(tmp$ret$4);
      var nc = Math.max(1, b_0);
      var tmp_2;
      var tmp_3;
      var tmp_4;
      if (1.0 <= nn ? nn <= 3.0 : false) {
        // Inline function 'kotlin.math.abs' call
        var x_1 = d - nn * $this.b_1;
        tmp_4 = Math.abs(x_1) <= ms($this, 3.0);
      } else {
        tmp_4 = false;
      }
      if (tmp_4) {
        tmp_3 = dc > 2.0 * ms($this, m.syncMs_1);
      } else {
        tmp_3 = false;
      }
      if (tmp_3) {
        tmp_2 = ((last.k_1 + nc | 0) + numberToInt(nn) | 0) < $this.kCap_1;
      } else {
        tmp_2 = false;
      }
      if (tmp_2) {
        $this.segs_1.add_utx5q5_k$($this.anchors_1.get_size_woubt6_k$());
        $this.anchors_1.add_utx5q5_k$(new Anchor(last.k_1 + nc | 0, c));
        $this.anchors_1.add_utx5q5_k$(new Anchor((last.k_1 + nc | 0) + numberToInt(nn) | 0, ts));
        refit($this);
        $this.slipCand_1 = null;
        return Unit_instance;
      }
    }
    $this.slipCand_1 = ts;
  }
  function lineStart($this, k) {
    return lineAt($this, k).first_1;
  }
  function lineAt($this, k) {
    var j = 0;
    var inductionVariable = $this.runs_1.get_size_woubt6_k$() - 1 | 0;
    if (0 <= inductionVariable)
      $l$loop: do {
        var i = inductionVariable;
        inductionVariable = inductionVariable + -1 | 0;
        if ($this.runs_1.get_c1px32_k$(i).k_1 <= k) {
          j = i;
          break $l$loop;
        }
      }
       while (0 <= inductionVariable);
    var idx = $this.runs_1.get_c1px32_k$(j).idx_1;
    if (idx.get_size_woubt6_k$() < 2)
      return new Pair($this.anchors_1.get_c1px32_k$(idx.get_c1px32_k$(0)).t_1 + $this.b_1 * (k - $this.anchors_1.get_c1px32_k$(idx.get_c1px32_k$(0)).k_1 | 0), $this.b_1);
    var w = 12;
    // Inline function 'kotlin.collections.filter' call
    // Inline function 'kotlin.collections.filterTo' call
    var destination = ArrayList_init_$Create$();
    var _iterator__ex2g4s = idx.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var element = _iterator__ex2g4s.next_20eer_k$();
      if (abs($this.anchors_1.get_c1px32_k$(element).k_1 - k | 0) <= w) {
        destination.add_utx5q5_k$(element);
      }
    }
    var pts = destination;
    if (pts.get_size_woubt6_k$() < 4) {
      // Inline function 'kotlin.collections.sortedBy' call
      // Inline function 'kotlin.comparisons.compareBy' call
      var tmp = SstvDecoder$lineAt$lambda($this, k);
      var tmp$ret$3 = new sam$kotlin_Comparator$0(tmp);
      var tmp$ret$4 = sortedWith(idx, tmp$ret$3);
      pts = take(tmp$ret$4, 4);
    }
    var n = pts.get_size_woubt6_k$();
    // Inline function 'kotlin.collections.sumOf' call
    var sum = 0;
    var _iterator__ex2g4s_0 = pts.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
      var element_0 = _iterator__ex2g4s_0.next_20eer_k$();
      var tmp_0 = sum;
      sum = tmp_0 + $this.anchors_1.get_c1px32_k$(element_0).k_1;
    }
    var mk = sum / n;
    // Inline function 'kotlin.collections.sumOf' call
    var sum_0 = 0;
    var _iterator__ex2g4s_1 = pts.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_1.hasNext_bitz1p_k$()) {
      var element_1 = _iterator__ex2g4s_1.next_20eer_k$();
      var tmp_1 = sum_0;
      sum_0 = tmp_1 + $this.anchors_1.get_c1px32_k$(element_1).t_1;
    }
    var mt = sum_0 / n;
    var sxy = 0.0;
    var sxx = 0.0;
    var kMin = 2147483647;
    var kMax = -2147483648;
    var _iterator__ex2g4s_2 = pts.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_2.hasNext_bitz1p_k$()) {
      var i_0 = _iterator__ex2g4s_2.next_20eer_k$();
      var ak = $this.anchors_1.get_c1px32_k$(i_0).k_1;
      if (ak < kMin)
        kMin = ak;
      if (ak > kMax)
        kMax = ak;
      var dk = ak - mk;
      sxy = sxy + dk * ($this.anchors_1.get_c1px32_k$(i_0).t_1 - mt);
      sxx = sxx + dk * dk;
    }
    var tmp_2;
    if ((kMax - kMin | 0) >= 6 && sxx > 0.0) {
      var tmp11 = $this.bNom_1 * 1.02;
      var tmp9 = $this.bNom_1 * 0.98;
      // Inline function 'kotlin.math.max' call
      var b = sxy / sxx;
      // Inline function 'kotlin.math.min' call
      var b_0 = Math.max(tmp9, b);
      tmp_2 = Math.min(tmp11, b_0);
    } else {
      tmp_2 = $this.b_1;
    }
    var bb = tmp_2;
    return new Pair(mt + bb * (k - mk), bb);
  }
  function refit($this) {
    var aList = $this.anchors_1;
    var iv = ArrayList_init_$Create$();
    var inductionVariable = 1;
    var last_0 = aList.get_size_woubt6_k$();
    if (inductionVariable < last_0)
      do {
        var i = inductionVariable;
        inductionVariable = inductionVariable + 1 | 0;
        var dk = aList.get_c1px32_k$(i).k_1 - aList.get_c1px32_k$(i - 1 | 0).k_1 | 0;
        if (1 <= dk ? dk <= 2 : false) {
          iv.add_utx5q5_k$((aList.get_c1px32_k$(i).t_1 - aList.get_c1px32_k$(i - 1 | 0).t_1) / dk);
        }
      }
       while (inductionVariable < last_0);
    var bb = {_v: $this.b_1};
    if (iv.get_size_woubt6_k$() >= 5) {
      sort(iv);
      var tmp2 = $this.bNom_1 * 1.02;
      var tmp0 = $this.bNom_1 * 0.98;
      // Inline function 'kotlin.math.max' call
      var b = iv.get_c1px32_k$(iv.get_size_woubt6_k$() / 2 | 0);
      // Inline function 'kotlin.math.min' call
      var b_0 = Math.max(tmp0, b);
      bb._v = Math.min(tmp2, b_0);
    }
    var forced = toSet($this.segs_1);
    var groups = ArrayList_init_$Create$();
    var cur = ArrayList_init_$Create$();
    var inductionVariable_0 = 0;
    var last_1 = aList.get_size_woubt6_k$() - 1 | 0;
    if (inductionVariable_0 <= last_1)
      $l$loop_2: do {
        var i_0 = inductionVariable_0;
        inductionVariable_0 = inductionVariable_0 + 1 | 0;
        if (cur.isEmpty_y1axqb_k$() || forced.contains_aljjnj_k$(i_0)) {
          // Inline function 'kotlin.collections.isNotEmpty' call
          if (!cur.isEmpty_y1axqb_k$()) {
            groups.add_utx5q5_k$(cur);
          }
          cur = arrayListOf([i_0]);
          continue $l$loop_2;
        }
        var p = last(cur);
        if (refit$near($this, aList, bb, p, i_0)) {
          cur.add_utx5q5_k$(i_0);
          continue $l$loop_2;
        }
        if ((i_0 + 1 | 0) < aList.get_size_woubt6_k$() && !forced.contains_aljjnj_k$(i_0 + 1 | 0)) {
          if (refit$near($this, aList, bb, p, i_0 + 1 | 0))
            continue $l$loop_2;
          if (!refit$near($this, aList, bb, i_0, i_0 + 1 | 0))
            continue $l$loop_2;
        }
        groups.add_utx5q5_k$(cur);
        cur = arrayListOf([i_0]);
      }
       while (inductionVariable_0 <= last_1);
    // Inline function 'kotlin.collections.isNotEmpty' call
    if (!cur.isEmpty_y1axqb_k$()) {
      groups.add_utx5q5_k$(cur);
    }
    var sxy = 0.0;
    var sxx = 0.0;
    var span = 0;
    var _iterator__ex2g4s = groups.iterator_jk1svi_k$();
    $l$loop_3: while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var g = _iterator__ex2g4s.next_20eer_k$();
      if (g.get_size_woubt6_k$() < 2)
        continue $l$loop_3;
      var n = g.get_size_woubt6_k$();
      // Inline function 'kotlin.collections.sumOf' call
      var sum = 0;
      var _iterator__ex2g4s_0 = g.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
        var element = _iterator__ex2g4s_0.next_20eer_k$();
        var tmp = sum;
        sum = tmp + aList.get_c1px32_k$(element).k_1;
      }
      var mk = sum / n;
      // Inline function 'kotlin.collections.sumOf' call
      var sum_0 = 0;
      var _iterator__ex2g4s_1 = g.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_1.hasNext_bitz1p_k$()) {
        var element_0 = _iterator__ex2g4s_1.next_20eer_k$();
        var tmp_0 = sum_0;
        sum_0 = tmp_0 + aList.get_c1px32_k$(element_0).t_1;
      }
      var mt = sum_0 / n;
      var _iterator__ex2g4s_2 = g.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_2.hasNext_bitz1p_k$()) {
        var j = _iterator__ex2g4s_2.next_20eer_k$();
        var dk_0 = aList.get_c1px32_k$(j).k_1 - mk;
        sxy = sxy + dk_0 * (aList.get_c1px32_k$(j).t_1 - mt);
        sxx = sxx + dk_0 * dk_0;
      }
      span = span + (aList.get_c1px32_k$(last(g)).k_1 - aList.get_c1px32_k$(first(g)).k_1 | 0) | 0;
    }
    if (span >= 8 && sxx > 0.0) {
      var tmp12 = $this.bNom_1 * 1.02;
      var tmp10 = $this.bNom_1 * 0.98;
      // Inline function 'kotlin.math.max' call
      var b_1 = sxy / sxx;
      // Inline function 'kotlin.math.min' call
      var b_2 = Math.max(tmp10, b_1);
      bb._v = Math.min(tmp12, b_2);
    }
    $this.b_1 = bb._v;
    var tmp_1 = $this;
    // Inline function 'kotlin.collections.map' call
    // Inline function 'kotlin.collections.mapTo' call
    var destination = ArrayList_init_$Create$_0(collectionSizeOrDefault(groups, 10));
    var _iterator__ex2g4s_3 = groups.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_3.hasNext_bitz1p_k$()) {
      var item = _iterator__ex2g4s_3.next_20eer_k$();
      var tmp$ret$10 = new Run(aList.get_c1px32_k$(first(item)).k_1, item);
      destination.add_utx5q5_k$(tmp$ret$10);
    }
    tmp_1.runs_1 = toMutableList(destination);
  }
  function render($this, upTo) {
    var tmp0_elvis_lhs = $this.mode_1;
    var tmp;
    if (tmp0_elvis_lhs == null) {
      return Unit_instance;
    } else {
      tmp = tmp0_elvis_lhs;
    }
    var m = tmp;
    var tmp1_elvis_lhs = $this.current_1;
    var tmp_0;
    if (tmp1_elvis_lhs == null) {
      return Unit_instance;
    } else {
      tmp_0 = tmp1_elvis_lhs;
    }
    var cur = tmp_0;
    // Inline function 'kotlin.collections.maxOf' call
    var iterator = m.chans_1.iterator_jk1svi_k$();
    if (!iterator.hasNext_bitz1p_k$())
      throw NoSuchElementException_init_$Create$();
    var it = iterator.next_20eer_k$();
    var maxValue = it.startMs_1 + it.durMs_1;
    while (iterator.hasNext_bitz1p_k$()) {
      var it_0 = iterator.next_20eer_k$();
      var v = it_0.startMs_1 + it_0.durMs_1;
      // Inline function 'kotlin.comparisons.maxOf' call
      var a = maxValue;
      maxValue = Math.max(a, v);
    }
    var lastEnd = maxValue + 3.0;
    var changed = false;
    while (!render$over($this, m) && lineStart($this, $this.nextK_1) + ms($this, lastEnd) < upTo) {
      sampleLine($this, m, $this.nextK_1);
      if ($this.nextK_1 < m.get_syncCount_g9hpqj_k$()) {
        composeLine($this, m, $this.nextK_1);
      }
      $this.nextK_1 = $this.nextK_1 + 1 | 0;
      changed = true;
    }
    if (changed) {
      var tmp3 = $this.nextK_1;
      // Inline function 'kotlin.math.min' call
      var b = m.get_syncCount_g9hpqj_k$();
      var n = Math.min(tmp3, b);
      cur.lines_1 = imul(n, m.linesPerSync_1);
      var okCnt = 0;
      var inductionVariable = 0;
      if (inductionVariable < n)
        do {
          var i = inductionVariable;
          inductionVariable = inductionVariable + 1 | 0;
          if ($this.rowOK_1[i]) {
            okCnt = okCnt + 1 | 0;
          }
        }
         while (inductionVariable < n);
      cur.received_1 = imul(okCnt, m.linesPerSync_1);
      var tmp2_safe_receiver = $this.onUpdate_1;
      if (tmp2_safe_receiver == null)
        null;
      else
        tmp2_safe_receiver(cur);
    }
    if (render$over($this, m)) {
      finalizeImage($this);
    }
  }
  function quietLines($this, m) {
    // Inline function 'kotlin.math.ceil' call
    var x = 3000.0 / m.periodMs_1;
    var tmp$ret$0 = Math.ceil(x);
    // Inline function 'kotlin.math.max' call
    var b = numberToInt(tmp$ret$0);
    return Math.max(4, b);
  }
  function good($this, k) {
    return $this.rowOK_1[k] && $this.rowNoise_1[k] < 0.2;
  }
  function signalEnded($this, m) {
    var q = quietLines($this, m);
    if ($this.nextK_1 < q)
      return false;
    var inductionVariable = $this.nextK_1 - q | 0;
    var last = $this.nextK_1;
    if (inductionVariable < last)
      do {
        var i = inductionVariable;
        inductionVariable = inductionVariable + 1 | 0;
        if (good($this, i))
          return false;
      }
       while (inductionVariable < last);
    return true;
  }
  function alignShift($this, m) {
    var tmp0 = $this.nextK_1;
    // Inline function 'kotlin.math.min' call
    var b = $this.kCap_1;
    var n = Math.min(tmp0, b);
    var last = -1;
    var _iterator__ex2g4s = $this.anchors_1.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var a = _iterator__ex2g4s.next_20eer_k$();
      if (alignShift$solid(n, $this, a.k_1) && a.k_1 > last)
        last = a.k_1;
    }
    if (last < 0)
      return 0;
    if (last >= m.get_syncCount_g9hpqj_k$())
      return last - (m.get_syncCount_g9hpqj_k$() - 1 | 0) | 0;
    if (((n - 1 | 0) - last | 0) < quietLines($this, m))
      return 0;
    // Inline function 'kotlin.math.max' call
    var b_0 = last - 7 | 0;
    var lo = Math.max(0, b_0);
    var gCnt = 0;
    var nSum = 0.0;
    var span = (last - lo | 0) + 1 | 0;
    var inductionVariable = lo;
    var last_0 = last;
    if (inductionVariable <= last_0)
      do {
        var j = inductionVariable;
        inductionVariable = inductionVariable + 1 | 0;
        if (good($this, j)) {
          gCnt = gCnt + 1 | 0;
        }
        nSum = nSum + $this.rowNoise_1[j];
      }
       while (!(j === last_0));
    if (gCnt < 6 || nSum / span > 0.1)
      return 0;
    return last - (m.get_syncCount_g9hpqj_k$() - 1 | 0) | 0;
  }
  function sampleLine($this, m, k) {
    var _destruct__k2r9zo = lineAt($this, k);
    var t0 = _destruct__k2r9zo.component1_7eebsc_k$();
    var bk = _destruct__k2r9zo.component2_7eebsb_k$();
    var spm = bk / m.periodMs_1;
    var iterator = m.chans_1.iterator_jk1svi_k$();
    var index = 0;
    while (iterator.hasNext_bitz1p_k$()) {
      var ci = index;
      index = index + 1 | 0;
      var c = iterator.next_20eer_k$();
      var st = t0 + c.startMs_1 * spm;
      var pw = c.durMs_1 * spm / m.width_1;
      var tmp0 = 0.5 * spm;
      // Inline function 'kotlin.math.min' call
      var b = c.durMs_1 * spm * 0.02;
      var g = Math.min(tmp0, b);
      var lo = st + g;
      var hi = st + c.durMs_1 * spm - g;
      var tmp = 0;
      var tmp_0 = m.width_1;
      var tmp_1 = new Int16Array(tmp_0);
      while (tmp < tmp_0) {
        tmp_1[tmp] = -1;
        tmp = tmp + 1 | 0;
      }
      var row = tmp_1;
      var got = 0;
      var inb = ci === 0 ? inband($this, st, st + c.durMs_1 * spm, $this.r_1) : 1.0;
      var clean = inb >= 0.65;
      if (ci === 0) {
        $this.rowNoise_1[k] = 1.0 - inb;
      }
      var inductionVariable = 0;
      var last = m.width_1;
      if (inductionVariable < last)
        do {
          var x = inductionVariable;
          inductionVariable = inductionVariable + 1 | 0;
          // Inline function 'kotlin.math.max' call
          var b_0 = st + (x + 0.5) * pw;
          // Inline function 'kotlin.math.min' call
          var b_1 = Math.max(lo, b_0);
          var tc = Math.min(hi, b_1);
          var v = pw > 1.5 ? pixel($this, tc - pw / 2.0, tc + pw / 2.0, tc) : pixel($this, tc, tc, tc);
          row[x] = v;
          if (v >= 0) {
            got = got + 1 | 0;
          }
        }
         while (inductionVariable < last);
      var tmp0_safe_receiver = $this.planes_1.get_wei43m_k$(c.comp_1);
      if (tmp0_safe_receiver == null)
        null;
      else {
        tmp0_safe_receiver[k] = row;
      }
      if (ci === 0) {
        $this.rowOK_1[k] = (imul(got, 2) >= m.width_1 && clean);
      }
    }
    var tmp6 = m.chans_1;
    var tmp$ret$4;
    $l$block_0: {
      // Inline function 'kotlin.collections.any' call
      var tmp_2;
      if (isInterface(tmp6, Collection)) {
        tmp_2 = tmp6.isEmpty_y1axqb_k$();
      } else {
        tmp_2 = false;
      }
      if (tmp_2) {
        tmp$ret$4 = false;
        break $l$block_0;
      }
      var _iterator__ex2g4s = tmp6.iterator_jk1svi_k$();
      while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
        var element = _iterator__ex2g4s.next_20eer_k$();
        if (element.comp_1.equals(Comp_C_getInstance())) {
          tmp$ret$4 = true;
          break $l$block_0;
        }
      }
      tmp$ret$4 = false;
    }
    if (tmp$ret$4) {
      var a = t0 + 100.5 * spm;
      var z = t0 + 104.0 * spm;
      $this.chromaIsV_1[k] = present($this, a, z) >= 0.8 ? mean($this, a, z) / $this.r_1 < 1900.0 : null;
    }
  }
  function composeLine($this, m, k) {
    var tmp0_elvis_lhs = $this.current_1;
    var tmp;
    if (tmp0_elvis_lhs == null) {
      return Unit_instance;
    } else {
      tmp = tmp0_elvis_lhs;
    }
    var cur = tmp;
    var w = m.width_1;
    if (!m.yuv_1) {
      var tmp1_elvis_lhs = composeLine$row(m, $this, Comp_R_getInstance(), k);
      var tmp_0;
      if (tmp1_elvis_lhs == null) {
        return Unit_instance;
      } else {
        tmp_0 = tmp1_elvis_lhs;
      }
      var rr = tmp_0;
      var tmp2_elvis_lhs = composeLine$row(m, $this, Comp_G_getInstance(), k);
      var tmp_1;
      if (tmp2_elvis_lhs == null) {
        return Unit_instance;
      } else {
        tmp_1 = tmp2_elvis_lhs;
      }
      var gg = tmp_1;
      var tmp3_elvis_lhs = composeLine$row(m, $this, Comp_B_getInstance(), k);
      var tmp_2;
      if (tmp3_elvis_lhs == null) {
        return Unit_instance;
      } else {
        tmp_2 = tmp3_elvis_lhs;
      }
      var bb = tmp_2;
      composeLine$put(m, w, cur, $this, k, k, SstvDecoder$composeLine$lambda(gg, rr, bb));
      return Unit_instance;
    }
    if (m.linesPerSync_1 === 2) {
      var tmp4_elvis_lhs = composeLine$row(m, $this, Comp_Y_getInstance(), k);
      var tmp_3;
      if (tmp4_elvis_lhs == null) {
        return Unit_instance;
      } else {
        tmp_3 = tmp4_elvis_lhs;
      }
      var y1 = tmp_3;
      var tmp5_elvis_lhs = composeLine$row(m, $this, Comp_Y2_getInstance(), k);
      var tmp_4;
      if (tmp5_elvis_lhs == null) {
        return Unit_instance;
      } else {
        tmp_4 = tmp5_elvis_lhs;
      }
      var y2 = tmp_4;
      var tmp6_elvis_lhs = composeLine$row(m, $this, Comp_V_getInstance(), k);
      var tmp_5;
      if (tmp6_elvis_lhs == null) {
        return Unit_instance;
      } else {
        tmp_5 = tmp6_elvis_lhs;
      }
      var v = tmp_5;
      var tmp7_elvis_lhs = composeLine$row(m, $this, Comp_U_getInstance(), k);
      var tmp_6;
      if (tmp7_elvis_lhs == null) {
        return Unit_instance;
      } else {
        tmp_6 = tmp7_elvis_lhs;
      }
      var u = tmp_6;
      var tmp_7 = imul(2, k);
      composeLine$put(m, w, cur, $this, tmp_7, k, SstvDecoder$composeLine$lambda_0(y1, u, v));
      var tmp_8 = imul(2, k) + 1 | 0;
      composeLine$put(m, w, cur, $this, tmp_8, k, SstvDecoder$composeLine$lambda_1(y2, u, v));
      return Unit_instance;
    }
    var u72 = composeLine$row(m, $this, Comp_U_getInstance(), k);
    var v72 = composeLine$row(m, $this, Comp_V_getInstance(), k);
    var y72 = composeLine$row(m, $this, Comp_Y_getInstance(), k);
    if (!(u72 == null) && !(v72 == null) && !(y72 == null)) {
      composeLine$put(m, w, cur, $this, k, k, SstvDecoder$composeLine$lambda_2(y72, u72, v72));
      return Unit_instance;
    }
    var tmp_9 = 0;
    var tmp_10 = new Int16Array(w);
    while (tmp_9 < w) {
      tmp_10[tmp_9] = -1;
      tmp_9 = tmp_9 + 1 | 0;
    }
    var none = tmp_10;
    // Inline function 'kotlin.intArrayOf' call
    var indexedObject = new Int32Array([k, k ^ 1]);
    var inductionVariable = 0;
    var last = indexedObject.length;
    $l$loop_1: while (inductionVariable < last) {
      var kk = indexedObject[inductionVariable];
      inductionVariable = inductionVariable + 1 | 0;
      if (kk >= m.get_syncCount_g9hpqj_k$())
        continue $l$loop_1;
      var tmp8_elvis_lhs = composeLine$row(m, $this, Comp_Y_getInstance(), kk);
      var tmp_11;
      if (tmp8_elvis_lhs == null) {
        continue $l$loop_1;
      } else {
        tmp_11 = tmp8_elvis_lhs;
      }
      var y = tmp_11;
      var tmp9_elvis_lhs = composeLine$row(m, $this, Comp_C_getInstance(), kk);
      var tmp_12;
      if (tmp9_elvis_lhs == null) {
        continue $l$loop_1;
      } else {
        tmp_12 = tmp9_elvis_lhs;
      }
      var c0 = tmp_12;
      var tmp10_elvis_lhs = composeLine$row(m, $this, Comp_C_getInstance(), kk ^ 1);
      var mate = tmp10_elvis_lhs == null ? none : tmp10_elvis_lhs;
      var tmp11_elvis_lhs = $this.chromaIsV_1[kk];
      var isV = tmp11_elvis_lhs == null ? (kk % 2 | 0) === 0 : tmp11_elvis_lhs;
      var v_0 = isV ? c0 : mate;
      var u_0 = isV ? mate : c0;
      composeLine$put(m, w, cur, $this, kk, kk, SstvDecoder$composeLine$lambda_3(y, u_0, v_0));
    }
  }
  function inpaint($this, m, lines) {
    var tmp0_elvis_lhs = $this.current_1;
    var tmp;
    if (tmp0_elvis_lhs == null) {
      return Unit_instance;
    } else {
      tmp = tmp0_elvis_lhs;
    }
    var cur = tmp;
    var w = m.width_1;
    var inductionVariable = 0;
    if (inductionVariable < w)
      do {
        var x = inductionVariable;
        inductionVariable = inductionVariable + 1 | 0;
        var y = 0;
        $l$loop: while (y < lines) {
          if ($this.valid_1[imul(y, w) + x | 0]) {
            y = y + 1 | 0;
            continue $l$loop;
          }
          var e = y;
          while (e < lines && !$this.valid_1[imul(e, w) + x | 0]) {
            e = e + 1 | 0;
          }
          var a = y - 1 | 0;
          var bLine = e;
          if (a >= 0 && bLine < lines && ((bLine - a | 0) - 1 | 0) <= 3) {
            var inductionVariable_0 = y;
            var last = e;
            if (inductionVariable_0 < last)
              do {
                var yy = inductionVariable_0;
                inductionVariable_0 = inductionVariable_0 + 1 | 0;
                var t = (yy - a | 0) / (bLine - a | 0);
                var inductionVariable_1 = 0;
                if (inductionVariable_1 < 3)
                  do {
                    var c = inductionVariable_1;
                    inductionVariable_1 = inductionVariable_1 + 1 | 0;
                    var pa = cur.rgba_1[imul(imul(a, w) + x | 0, 4) + c | 0] & 255;
                    var pb = cur.rgba_1[imul(imul(bLine, w) + x | 0, 4) + c | 0] & 255;
                    cur.rgba_1[imul(imul(yy, w) + x | 0, 4) + c | 0] = toByte(roundToInt(pa + (pb - pa) * t));
                  }
                   while (inductionVariable_1 < 3);
              }
               while (inductionVariable_0 < last);
          }
          y = e;
        }
      }
       while (inductionVariable < w);
  }
  function finalizeImage($this) {
    var tmp0_elvis_lhs = $this.mode_1;
    var tmp;
    if (tmp0_elvis_lhs == null) {
      // Inline function 'kotlin.run' call
      reset($this);
      return Unit_instance;
    } else {
      tmp = tmp0_elvis_lhs;
    }
    var m = tmp;
    var tmp1_elvis_lhs = $this.current_1;
    var tmp_0;
    if (tmp1_elvis_lhs == null) {
      // Inline function 'kotlin.run' call
      reset($this);
      return Unit_instance;
    } else {
      tmp_0 = tmp1_elvis_lhs;
    }
    var cur = tmp_0;
    processQueue($this, true);
    if (!$this.topKnown_1) {
      var sh = alignShift($this, m);
      if (!(sh === 0)) {
        var _iterator__ex2g4s = $this.anchors_1.iterator_jk1svi_k$();
        while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
          var a = _iterator__ex2g4s.next_20eer_k$();
          a.k_1 = a.k_1 - sh | 0;
        }
        var _iterator__ex2g4s_0 = $this.runs_1.iterator_jk1svi_k$();
        while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
          var rn = _iterator__ex2g4s_0.next_20eer_k$();
          rn.k_1 = rn.k_1 - sh | 0;
        }
        clearLines($this, m);
        var i = 0;
        while (i < cur.rgba_1.length) {
          cur.rgba_1[i] = 40;
          cur.rgba_1[i + 1 | 0] = 40;
          cur.rgba_1[i + 2 | 0] = 40;
          i = i + 4 | 0;
        }
        $this.nextK_1 = m.get_syncCount_g9hpqj_k$();
        cur.endAligned_1 = true;
      }
    }
    var tmp4 = $this.nextK_1;
    // Inline function 'kotlin.math.min' call
    var b = m.get_syncCount_g9hpqj_k$();
    var n = Math.min(tmp4, b);
    var inductionVariable = 0;
    if (inductionVariable < n)
      do {
        var k = inductionVariable;
        inductionVariable = inductionVariable + 1 | 0;
        sampleLine($this, m, k);
      }
       while (inductionVariable < n);
    var inductionVariable_0 = 0;
    if (inductionVariable_0 < n)
      do {
        var k_0 = inductionVariable_0;
        inductionVariable_0 = inductionVariable_0 + 1 | 0;
        composeLine($this, m, k_0);
      }
       while (inductionVariable_0 < n);
    var tmp_1 = cur;
    var tmp6 = m.height_1;
    // Inline function 'kotlin.math.min' call
    var b_0 = imul(n, m.linesPerSync_1);
    tmp_1.lines_1 = Math.min(tmp6, b_0);
    if ($this.enhance_1) {
      inpaint($this, m, cur.lines_1);
    }
    var okCnt = 0;
    var firstGot = -1;
    var lastGot = -1;
    var inductionVariable_1 = 0;
    if (inductionVariable_1 < n)
      do {
        var k_1 = inductionVariable_1;
        inductionVariable_1 = inductionVariable_1 + 1 | 0;
        if ($this.rowOK_1[k_1]) {
          okCnt = okCnt + 1 | 0;
          if (firstGot < 0)
            firstGot = k_1;
          lastGot = k_1;
        }
      }
       while (inductionVariable_1 < n);
    cur.received_1 = imul(okCnt, m.linesPerSync_1);
    cur.done_1 = true;
    cur.startSample_1 = roundToInt(lineStart($this, 0));
    cur.endSample_1 = roundToInt(lineStart($this, m.get_syncCount_g9hpqj_k$()));
    cur.heardStartSample_1 = roundToInt(lineStart($this, firstGot >= 0 ? firstGot : 0));
    var tmp_2 = cur;
    var tmp_3;
    if (lastGot >= 0) {
      tmp_3 = lastGot;
    } else {
      // Inline function 'kotlin.math.max' call
      var b_1 = n - 1 | 0;
      tmp_3 = Math.max(0, b_1);
    }
    tmp_2.heardEndSample_1 = roundToInt(lineStart($this, tmp_3 + 1 | 0));
    var finished = cur;
    reset($this);
    if (Companion_instance_8.keepable_9gadu_k$(finished)) {
      var tmp2_safe_receiver = $this.onFinish_1;
      if (tmp2_safe_receiver == null)
        null;
      else
        tmp2_safe_receiver(finished);
    }
  }
  function reset($this) {
    $this.mode_1 = null;
    $this.current_1 = null;
    $this.planes_1.clear_j9egeb_k$();
    $this.anchors_1.clear_j9egeb_k$();
    $this.segs_1.clear_j9egeb_k$();
    $this.segs_1.add_utx5q5_k$(0);
    $this.runs_1.clear_j9egeb_k$();
    $this.queue_1.clear_j9egeb_k$();
    $this.slipCand_1 = null;
    $this.nextK_1 = 0;
    $this.rowOK_1 = booleanArray(0);
    $this.pulses_1.clear_j9egeb_k$();
    $this.lookFrom_1 = _get_produced__7406h3($this);
  }
  function trim($this) {
    var keepFrom = _get_produced__7406h3($this) - numberToInt($this.sampleRate_1 * ($this.mode_1 == null ? 130.0 : 2.0)) | 0;
    var m = $this.mode_1;
    if (!(m == null)) {
      var tmp0 = keepFrom;
      // Inline function 'kotlin.math.min' call
      var b = numberToInt(lineStart($this, 0) - ms($this, m.periodMs_1) * 2.0);
      keepFrom = Math.min(tmp0, b);
    }
    var tmp2 = keepFrom;
    // Inline function 'kotlin.math.min' call
    var b_0 = ($this.smAt_1 - $this.half_1 | 0) - 2 | 0;
    keepFrom = Math.min(tmp2, b_0);
    // Inline function 'kotlin.collections.isNotEmpty' call
    if (!$this.visCand_1.isEmpty_y1axqb_k$()) {
      var tmp5 = keepFrom;
      // Inline function 'kotlin.math.min' call
      var b_1 = $this.visCand_1.first_1m0hio_k$() - numberToInt($this.sampleRate_1 * 0.12) | 0;
      keepFrom = Math.min(tmp5, b_1);
    }
    var ht = $this.hdrT_1;
    if (!(ht == null)) {
      var tmp7 = keepFrom;
      // Inline function 'kotlin.math.min' call
      var b_2 = numberToInt(ht - $this.sampleRate_1 * 2.0);
      keepFrom = Math.min(tmp7, b_2);
    }
    var drop = keepFrom - $this.base_1 | 0;
    if (drop > numberToInt($this.sampleRate_1 * 5.0) && drop < $this.fLen_1) {
      var remain = $this.fLen_1 - drop | 0;
      var tmp9 = $this.fBuf_1;
      var tmp10 = $this.fBuf_1;
      // Inline function 'kotlin.collections.copyInto' call
      var endIndex = drop + remain | 0;
      // Inline function 'kotlin.js.unsafeCast' call
      // Inline function 'kotlin.js.asDynamic' call
      var tmp = tmp9;
      // Inline function 'kotlin.js.unsafeCast' call
      // Inline function 'kotlin.js.asDynamic' call
      arrayCopy(tmp, tmp10, 0, drop, endIndex);
      var tmp14 = $this.okBuf_1;
      var tmp15 = $this.okBuf_1;
      // Inline function 'kotlin.collections.copyInto' call
      var endIndex_0 = drop + remain | 0;
      // Inline function 'kotlin.js.unsafeCast' call
      // Inline function 'kotlin.js.asDynamic' call
      var tmp_0 = tmp14;
      // Inline function 'kotlin.js.unsafeCast' call
      // Inline function 'kotlin.js.asDynamic' call
      arrayCopy(tmp_0, tmp15, 0, drop, endIndex_0);
      var tmp19 = $this.wtBuf_1;
      var tmp20 = $this.wtBuf_1;
      // Inline function 'kotlin.collections.copyInto' call
      var endIndex_1 = drop + remain | 0;
      // Inline function 'kotlin.js.unsafeCast' call
      // Inline function 'kotlin.js.asDynamic' call
      var tmp_1 = tmp19;
      // Inline function 'kotlin.js.unsafeCast' call
      // Inline function 'kotlin.js.asDynamic' call
      arrayCopy(tmp_1, tmp20, 0, drop, endIndex_1);
      $this.fLen_1 = remain;
      $this.base_1 = $this.base_1 + drop | 0;
      var cut = $this.base_1 + numberToInt($this.sampleRate_1 * 0.002) | 0;
      var tmp24 = $this.pulses_1;
      var tmp$ret$21;
      $l$block: {
        // Inline function 'kotlin.collections.indexOfFirst' call
        var index = 0;
        var _iterator__ex2g4s = tmp24.iterator_jk1svi_k$();
        while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
          var item = _iterator__ex2g4s.next_20eer_k$();
          if (item.start_1 >= cut) {
            tmp$ret$21 = index;
            break $l$block;
          }
          index = index + 1 | 0;
        }
        tmp$ret$21 = -1;
      }
      var idx = tmp$ret$21;
      if (idx > 0) {
        $this.pulses_1.subList_xle3r2_k$(0, idx).clear_j9egeb_k$();
      } else if (idx < 0) {
        $this.pulses_1.clear_j9egeb_k$();
      }
    }
  }
  function Companion_8() {
    this.FLOOR_ABS_1 = 60.0;
    this.FLOOR_REL_1 = 0.06;
    this.MISSING_GRAY_1 = 40;
  }
  protoOf(Companion_8).keepable_9gadu_k$ = function (img) {
    var tmp = img.received_1;
    // Inline function 'kotlin.math.max' call
    var b = img.mode_1.height_1 / 60 | 0;
    return tmp >= Math.max(4, b);
  };
  protoOf(Companion_8).smooth_2xcasy_k$ = function (r, radius) {
    // Inline function 'kotlin.collections.copyOf' call
    // Inline function 'kotlin.js.asDynamic' call
    var o = r.slice();
    var inductionVariable = 0;
    var last = r.length - 1 | 0;
    if (inductionVariable <= last)
      $l$loop: do {
        var x = inductionVariable;
        inductionVariable = inductionVariable + 1 | 0;
        if (r[x] < 0)
          continue $l$loop;
        var s = 0;
        var n = 0;
        var inductionVariable_0 = -radius | 0;
        if (inductionVariable_0 <= radius)
          $l$loop_0: do {
            var d = inductionVariable_0;
            inductionVariable_0 = inductionVariable_0 + 1 | 0;
            var i = x + d | 0;
            if (!(0 <= i ? i <= (r.length - 1 | 0) : false) || r[i] < 0)
              continue $l$loop_0;
            var w = radius === 1 && d === 0 ? 2 : 1;
            s = s + (w * r[i] | 0) | 0;
            n = n + w | 0;
          }
           while (!(d === radius));
        o[x] = toShort((s + (n / 2 | 0) | 0) / n | 0);
      }
       while (inductionVariable <= last);
    return o;
  };
  protoOf(Companion_8).median3_6kobv5_k$ = function (r) {
    // Inline function 'kotlin.collections.copyOf' call
    // Inline function 'kotlin.js.asDynamic' call
    var o = r.slice();
    var inductionVariable = 1;
    // Inline function 'kotlin.math.max' call
    var b = r.length - 1 | 0;
    var last = Math.max(1, b);
    if (inductionVariable < last)
      do {
        var x = inductionVariable;
        inductionVariable = inductionVariable + 1 | 0;
        if (r[x] >= 0 && r[x - 1 | 0] >= 0 && r[x + 1 | 0] >= 0) {
          var a = r[x - 1 | 0];
          var b_0 = r[x];
          var c = r[x + 1 | 0];
          // Inline function 'kotlin.math.min' call
          var tmp9 = Math.min(a, b_0);
          // Inline function 'kotlin.math.max' call
          // Inline function 'kotlin.math.min' call
          var a_0 = Math.max(a, b_0);
          // Inline function 'kotlin.math.max' call
          var b_1 = Math.min(a_0, c);
          var tmp$ret$6 = Math.max(tmp9, b_1);
          o[x] = toShort(tmp$ret$6);
        }
      }
       while (inductionVariable < last);
    return o;
  };
  protoOf(Companion_8).yuvToRgb_nzp2yo_k$ = function (y, u, v) {
    var yy = 298.082 * (y - 16 | 0);
    var uu = u - 128 | 0;
    var vv = v - 128 | 0;
    return new Triple(yuvToRgb$clamp(yy + 408.583 * vv), yuvToRgb$clamp(yy - 100.291 * uu - 208.12 * vv), yuvToRgb$clamp(yy + 516.411 * uu));
  };
  var Companion_instance_8;
  function Companion_getInstance_8() {
    return Companion_instance_8;
  }
  function sam$kotlin_Comparator$0(function_0) {
    this.function_1 = function_0;
  }
  protoOf(sam$kotlin_Comparator$0).compare_bczr_k$ = function (a, b) {
    return this.function_1(a, b);
  };
  protoOf(sam$kotlin_Comparator$0).compare = function (a, b) {
    return this.compare_bczr_k$(a, b);
  };
  protoOf(sam$kotlin_Comparator$0).getFunctionDelegate_jtodtf_k$ = function () {
    return this.function_1;
  };
  protoOf(sam$kotlin_Comparator$0).equals = function (other) {
    var tmp;
    if (!(other == null) ? isInterface(other, Comparator) : false) {
      var tmp_0;
      if (!(other == null) ? isInterface(other, FunctionAdapter) : false) {
        tmp_0 = equals(this.getFunctionDelegate_jtodtf_k$(), other.getFunctionDelegate_jtodtf_k$());
      } else {
        tmp_0 = false;
      }
      tmp = tmp_0;
    } else {
      tmp = false;
    }
    return tmp;
  };
  protoOf(sam$kotlin_Comparator$0).hashCode = function () {
    return hashCode(this.getFunctionDelegate_jtodtf_k$());
  };
  function tryVis$win(this$0, t, s, rr, a, b) {
    return mean(this$0, t + a * s / rr, t + b * s / rr) / rr;
  }
  function identify$prev(this$0, m, rr, period, tol, x) {
    var inductionVariable = this$0.pulses_1.get_size_woubt6_k$() - 1 | 0;
    if (0 <= inductionVariable)
      $l$loop_1: do {
        var idx = inductionVariable;
        inductionVariable = inductionVariable + -1 | 0;
        var q = this$0.pulses_1.get_c1px32_k$(idx);
        if (q.end_1 >= (x.end_1 - numberToInt(2.0 * ms_0(this$0, m.syncMs_1, rr)) | 0))
          continue $l$loop_1;
        var d = x.end_1 - q.end_1 | 0;
        if (d > 4.2 * period)
          break $l$loop_1;
        if (q.start_1 < this$0.lookFrom_1 || !fits(this$0, q, m, rr))
          continue $l$loop_1;
        var n = round(d / period);
        var tmp;
        if (n >= 1.0) {
          // Inline function 'kotlin.math.abs' call
          var x_0 = d - n * period;
          tmp = Math.abs(x_0) <= tol;
        } else {
          tmp = false;
        }
        if (tmp)
          return q;
      }
       while (0 <= inductionVariable);
    return null;
  }
  function refit$dev(aList, bb, i, j) {
    // Inline function 'kotlin.math.abs' call
    var x = aList.get_c1px32_k$(j).t_1 - aList.get_c1px32_k$(i).t_1 - (aList.get_c1px32_k$(j).k_1 - aList.get_c1px32_k$(i).k_1 | 0) * bb._v;
    return Math.abs(x);
  }
  function refit$near(this$0, aList, bb, i, j) {
    var tmp = refit$dev(aList, bb, i, j);
    var tmp_0 = ms(this$0, 1.2);
    // Inline function 'kotlin.math.abs' call
    var x = aList.get_c1px32_k$(j).t_1 - aList.get_c1px32_k$(i).t_1;
    return tmp <= tmp_0 + 5.0E-4 * Math.abs(x);
  }
  function render$over(this$0, m) {
    return this$0.nextK_1 >= m.get_syncCount_g9hpqj_k$() && (this$0.topKnown_1 || this$0.nextK_1 >= this$0.kCap_1 || signalEnded(this$0, m));
  }
  function alignShift$solid(n, this$0, k) {
    if (!(0 <= k ? k < n : false) || !good(this$0, k))
      return false;
    var cnt = 0;
    // Inline function 'kotlin.math.max' call
    var b = k - 4 | 0;
    var inductionVariable = Math.max(0, b);
    if (inductionVariable <= k)
      do {
        var j = inductionVariable;
        inductionVariable = inductionVariable + 1 | 0;
        if (good(this$0, j)) {
          cnt = cnt + 1 | 0;
        }
      }
       while (!(j === k));
    return cnt >= 3;
  }
  function composeLine$put($m, w, cur, this$0, line, src, rgbAt) {
    if (line >= $m.height_1)
      return Unit_instance;
    var inductionVariable = 0;
    if (inductionVariable < w)
      do {
        var x = inductionVariable;
        inductionVariable = inductionVariable + 1 | 0;
        var packed = rgbAt(x);
        var o = imul(imul(line, w) + x | 0, 4);
        if (packed === -1) {
          cur.rgba_1[o] = 40;
          cur.rgba_1[o + 1 | 0] = 40;
          cur.rgba_1[o + 2 | 0] = 40;
          this$0.valid_1[imul(line, w) + x | 0] = false;
        } else {
          cur.rgba_1[o] = toByte((packed >>> 16 | 0) & 255);
          cur.rgba_1[o + 1 | 0] = toByte((packed >>> 8 | 0) & 255);
          cur.rgba_1[o + 2 | 0] = toByte(packed & 255);
          this$0.valid_1[imul(line, w) + x | 0] = !((packed & 16777216) === 0);
        }
      }
       while (inductionVariable < w);
    cur.rows_1[line] = this$0.rowOK_1[src];
  }
  function composeLine$row($m, this$0, c, kk) {
    if (!(0 <= kk ? kk < $m.get_syncCount_g9hpqj_k$() : false))
      return null;
    var tmp0_safe_receiver = this$0.planes_1.get_wei43m_k$(c);
    var tmp1_elvis_lhs = tmp0_safe_receiver == null ? null : tmp0_safe_receiver[kk];
    var tmp;
    if (tmp1_elvis_lhs == null) {
      return null;
    } else {
      tmp = tmp1_elvis_lhs;
    }
    var raw = tmp;
    if (!this$0.enhance_1)
      return raw;
    var q = this$0.rowNoise_1[kk];
    var noisy = q > 0.06;
    if (c.equals(Comp_U_getInstance()) || c.equals(Comp_V_getInstance()) || c.equals(Comp_C_getInstance())) {
      if (!noisy)
        return Companion_instance_8.smooth_2xcasy_k$(raw, 1);
      // Inline function 'kotlin.math.min' call
      var b = 1.0 - (q - 0.06) / 0.14;
      // Inline function 'kotlin.math.max' call
      var b_0 = Math.min(1.0, b);
      var g = Math.max(0.0, b_0);
      var sm = Companion_instance_8.smooth_2xcasy_k$(raw, 3);
      var inductionVariable = 0;
      var last = sm.length - 1 | 0;
      if (inductionVariable <= last)
        do {
          var i = inductionVariable;
          inductionVariable = inductionVariable + 1 | 0;
          if (sm[i] >= 0) {
            // Inline function 'kotlin.math.roundToInt' call
            var this_0 = 128.0 + (sm[i] - 128.0) * g;
            var tmp$ret$2 = roundToInt(this_0);
            sm[i] = toShort(tmp$ret$2);
          }
        }
         while (inductionVariable <= last);
      return sm;
    }
    return noisy ? Companion_instance_8.median3_6kobv5_k$(raw) : raw;
  }
  function composeLine$ch(v) {
    return v < 0 ? 128 : v;
  }
  function composeLine$packRgb(r, g, b, ok) {
    return (ok ? 16777216 : 0) | (r & 255) << 16 | (g & 255) << 8 | b & 255;
  }
  function composeLine$yuvPx(y, u, v) {
    if (y < 0)
      return -1;
    var _destruct__k2r9zo = Companion_instance_8.yuvToRgb_nzp2yo_k$(y, composeLine$ch(u), composeLine$ch(v));
    var rVal = _destruct__k2r9zo.component1_7eebsc_k$();
    var gVal = _destruct__k2r9zo.component2_7eebsb_k$();
    var bVal = _destruct__k2r9zo.component3_7eebsa_k$();
    return composeLine$packRgb(rVal, gVal, bVal, u >= 0 && v >= 0);
  }
  function SstvDecoder$lineAt$lambda(this$0, $k) {
    return function (a, b) {
      // Inline function 'kotlin.comparisons.compareValuesBy' call
      var tmp = abs(this$0.anchors_1.get_c1px32_k$(a).k_1 - $k | 0);
      var tmp$ret$1 = abs(this$0.anchors_1.get_c1px32_k$(b).k_1 - $k | 0);
      return compareValues(tmp, tmp$ret$1);
    };
  }
  function SstvDecoder$composeLine$lambda($gg, $rr, $bb) {
    return function (x) {
      var tmp;
      if ($gg[x] < 0) {
        tmp = -1;
      } else {
        var g = $gg[x];
        var rVal = $rr[x] < 0 ? g : $rr[x];
        var bVal = $bb[x] < 0 ? g : $bb[x];
        tmp = composeLine$packRgb(rVal, g, bVal, $rr[x] >= 0 && $bb[x] >= 0);
      }
      return tmp;
    };
  }
  function SstvDecoder$composeLine$lambda_0($y1, $u, $v) {
    return function (it) {
      return composeLine$yuvPx($y1[it], $u[it], $v[it]);
    };
  }
  function SstvDecoder$composeLine$lambda_1($y2, $u, $v) {
    return function (it) {
      return composeLine$yuvPx($y2[it], $u[it], $v[it]);
    };
  }
  function SstvDecoder$composeLine$lambda_2($y72, $u72, $v72) {
    return function (it) {
      return composeLine$yuvPx($y72[it], $u72[it], $v72[it]);
    };
  }
  function SstvDecoder$composeLine$lambda_3($y, $u, $v) {
    return function (it) {
      return composeLine$yuvPx($y[it], $u[it], $v[it]);
    };
  }
  function SstvDecoder(sampleRate, modes) {
    sampleRate = sampleRate === VOID ? 8000.8 : sampleRate;
    modes = modes === VOID ? Companion_getInstance_7().all_1 : modes;
    this.sampleRate_1 = sampleRate;
    var tmp = this;
    // Inline function 'kotlin.collections.ifEmpty' call
    var tmp_0;
    if (modes.isEmpty_y1axqb_k$()) {
      tmp_0 = Companion_getInstance_7().all_1;
    } else {
      tmp_0 = modes;
    }
    tmp.modes_1 = tmp_0;
    this.onUpdate_1 = null;
    this.onFinish_1 = null;
    this.current_1 = null;
    this.enhance_1 = true;
    this.dph_1 = 2.0 * 3.141592653589793 * 1900.0 / this.sampleRate_1;
    this.rp_1 = 0;
    this.pI_1 = 1.0;
    this.pQ_1 = 0.0;
    this.fBuf_1 = new Float32Array(16384);
    this.okBuf_1 = booleanArray(16384);
    this.wtBuf_1 = new Float32Array(16384);
    this.fLen_1 = 0;
    this.base_1 = 0;
    this.env_1 = 0.0;
    this.envSlow_1 = 0.0;
    this.envMid_1 = 0.0;
    this.peak_1 = 0.0;
    var tmp_1 = this;
    // Inline function 'kotlin.math.exp' call
    var x = -1.0 / (this.sampleRate_1 * 0.002);
    tmp_1.envA_1 = 1.0 - Math.exp(x);
    var tmp_2 = this;
    // Inline function 'kotlin.math.exp' call
    var x_0 = -1.0 / (this.sampleRate_1 * 0.02);
    tmp_2.slowA_1 = 1.0 - Math.exp(x_0);
    var tmp_3 = this;
    // Inline function 'kotlin.math.exp' call
    var x_1 = -1.0 / (this.sampleRate_1 * 0.15);
    tmp_3.midA_1 = 1.0 - Math.exp(x_1);
    var tmp_4 = this;
    // Inline function 'kotlin.math.exp' call
    var x_2 = -1.0 / (this.sampleRate_1 * 30.0);
    tmp_4.peakDecay_1 = Math.exp(x_2);
    var tmp_5 = this;
    // Inline function 'kotlin.math.max' call
    var b = numberToInt(this.sampleRate_1 * 0.001);
    tmp_5.half_1 = Math.max(1, b);
    this.smSum_1 = 0.0;
    this.smAt_1 = 0;
    this.leaderRun_1 = 0;
    this.leaderLen_1 = 0;
    this.leaderEnd_1 = 0;
    this.inSync_1 = false;
    this.syncStart_1 = 0;
    this.visCand_1 = ArrayDeque_init_$Create$();
    this.pulses_1 = ArrayList_init_$Create$();
    this.lookFrom_1 = 0;
    this.lastR_1 = 1.0;
    this.hdrT_1 = null;
    this.hdrR_1 = 1.0;
    this.mode_1 = null;
    this.r_1 = 1.0;
    this.b_1 = 0.0;
    this.bNom_1 = 0.0;
    this.anchors_1 = ArrayList_init_$Create$();
    this.segs_1 = ArrayList_init_$Create$();
    var tmp_6 = this;
    // Inline function 'kotlin.collections.mutableListOf' call
    tmp_6.runs_1 = ArrayList_init_$Create$();
    this.queue_1 = ArrayDeque_init_$Create$();
    this.slipCand_1 = null;
    this.nextK_1 = 0;
    this.planes_1 = HashMap_init_$Create$();
    this.rowOK_1 = booleanArray(0);
    this.valid_1 = booleanArray(0);
    this.rowNoise_1 = new Float32Array(0);
    var tmp_7 = this;
    // Inline function 'kotlin.arrayOfNulls' call
    tmp_7.chromaIsV_1 = Array(0);
    this.fromVis_1 = true;
    this.topKnown_1 = true;
    this.imgStart_1 = 0;
    this.kCap_1 = 0;
    this.cI_1 = 1.0;
    this.cQ_1 = 0.0;
    var tmp_8 = this;
    // Inline function 'kotlin.math.cos' call
    var x_3 = this.dph_1;
    tmp_8.rotC_1 = Math.cos(x_3);
    var tmp_9 = this;
    // Inline function 'kotlin.math.sin' call
    var x_4 = this.dph_1;
    tmp_9.rotS_1 = Math.sin(x_4);
    this.renorm_1 = 0;
    var n = {_v: numberToInt(this.sampleRate_1 * 0.003) | 1};
    // Inline function 'kotlin.math.max' call
    var a = n._v;
    n._v = Math.max(a, 11);
    var fc = 1000.0 / this.sampleRate_1;
    var m = (n._v - 1 | 0) / 2.0;
    var tmp_10 = 0;
    var tmp_11 = n._v;
    var tmp_12 = new Float64Array(tmp_11);
    while (tmp_10 < tmp_11) {
      var tmp_13 = tmp_10;
      var x_5 = tmp_13 - m;
      var tmp_14;
      if (x_5 === 0.0) {
        tmp_14 = 2.0 * fc;
      } else {
        // Inline function 'kotlin.math.sin' call
        var x_6 = 2.0 * 3.141592653589793 * fc * x_5;
        tmp_14 = Math.sin(x_6) / (3.141592653589793 * x_5);
      }
      var s = tmp_14;
      // Inline function 'kotlin.math.cos' call
      var x_7 = 2.0 * 3.141592653589793 * tmp_13 / (n._v - 1 | 0);
      var tmp_15 = 0.42 - 0.5 * Math.cos(x_7);
      // Inline function 'kotlin.math.cos' call
      var x_8 = 4.0 * 3.141592653589793 * tmp_13 / (n._v - 1 | 0);
      var w = tmp_15 + 0.08 * Math.cos(x_8);
      tmp_12[tmp_13] = s * w;
      tmp_10 = tmp_10 + 1 | 0;
    }
    var h = tmp_12;
    var sum_0 = sum(h);
    var tmp_16 = this;
    var tmp_17 = 0;
    var tmp_18 = n._v;
    var tmp_19 = new Float32Array(tmp_18);
    while (tmp_17 < tmp_18) {
      var tmp_20 = tmp_17;
      tmp_19[tmp_20] = h[tmp_20] / sum_0;
      tmp_17 = tmp_17 + 1 | 0;
    }
    tmp_16.taps_1 = tmp_19;
    this.ringI_1 = new Float32Array(n._v);
    this.ringQ_1 = new Float32Array(n._v);
    this.segs_1.add_utx5q5_k$(0);
  }
  protoOf(SstvDecoder).feed_kjin7u_k$ = function (x) {
    // Inline function 'kotlin.collections.isEmpty' call
    if (x.length === 0)
      return Unit_instance;
    ensureCapacity_1(this, x.length);
    var n = this.taps_1.length;
    var inductionVariable = 0;
    var last = x.length;
    while (inductionVariable < last) {
      var v = x[inductionVariable];
      inductionVariable = inductionVariable + 1 | 0;
      var s = v;
      this.ringI_1[this.rp_1] = s * this.cI_1;
      this.ringQ_1[this.rp_1] = -s * this.cQ_1;
      var nI = this.cI_1 * this.rotC_1 - this.cQ_1 * this.rotS_1;
      var nQ = this.cI_1 * this.rotS_1 + this.cQ_1 * this.rotC_1;
      this.cI_1 = nI;
      this.cQ_1 = nQ;
      this.renorm_1 = this.renorm_1 + 1 | 0;
      if (this.renorm_1 === 4096) {
        this.renorm_1 = 0;
        // Inline function 'kotlin.math.sqrt' call
        var x_0 = this.cI_1 * this.cI_1 + this.cQ_1 * this.cQ_1;
        var mag = Math.sqrt(x_0);
        this.cI_1 = this.cI_1 / mag;
        this.cQ_1 = this.cQ_1 / mag;
      }
      var i = 0.0;
      var q = 0.0;
      var k = this.rp_1;
      var inductionVariable_0 = 0;
      if (inductionVariable_0 < n)
        do {
          var t = inductionVariable_0;
          inductionVariable_0 = inductionVariable_0 + 1 | 0;
          i = i + this.taps_1[t] * this.ringI_1[k];
          q = q + this.taps_1[t] * this.ringQ_1[k];
          k = k === 0 ? n - 1 | 0 : k - 1 | 0;
        }
         while (inductionVariable_0 < n);
      this.rp_1 = (this.rp_1 + 1 | 0) === n ? 0 : this.rp_1 + 1 | 0;
      var tmp2 = q * this.pI_1 - i * this.pQ_1;
      // Inline function 'kotlin.math.atan2' call
      var x_1 = i * this.pI_1 + q * this.pQ_1;
      var d = Math.atan2(tmp2, x_1);
      this.pI_1 = i;
      this.pQ_1 = q;
      var hz = 1900.0 + d * this.sampleRate_1 / (2.0 * 3.141592653589793);
      var tmp = this.fBuf_1;
      var tmp_0 = this.fLen_1;
      // Inline function 'kotlin.math.max' call
      // Inline function 'kotlin.math.min' call
      var b = Math.max(900.0, hz);
      tmp[tmp_0] = Math.min(2900.0, b);
      var mag2 = i * i + q * q;
      // Inline function 'kotlin.math.sqrt' call
      var mag_0 = Math.sqrt(mag2);
      this.env_1 = this.env_1 + (mag_0 - this.env_1) * this.envA_1;
      this.envSlow_1 = this.envSlow_1 + (mag_0 - this.envSlow_1) * this.slowA_1;
      this.envMid_1 = this.envMid_1 + (mag_0 - this.envMid_1) * this.midA_1;
      var tmp_1 = this;
      var tmp9 = this.envSlow_1;
      // Inline function 'kotlin.math.max' call
      var b_0 = this.peak_1 * this.peakDecay_1;
      tmp_1.peak_1 = Math.max(tmp9, b_0);
      var tmp_2 = this.okBuf_1;
      var tmp_3 = this.fLen_1;
      var tmp_4;
      var tmp_5 = this.env_1;
      // Inline function 'kotlin.math.max' call
      var b_1 = this.peak_1 * 0.06;
      if (tmp_5 > Math.max(60.0, b_1)) {
        tmp_4 = !this.enhance_1 || mag_0 > this.envMid_1 * 0.15;
      } else {
        tmp_4 = false;
      }
      tmp_2[tmp_3] = tmp_4;
      this.wtBuf_1[this.fLen_1] = mag2;
      this.fLen_1 = this.fLen_1 + 1 | 0;
    }
    detect(this);
    processQueue(this, false);
    render(this, _get_produced__7406h3(this));
    trim(this);
  };
  protoOf(SstvDecoder).finish_mh2air_k$ = function () {
    processQueue(this, true);
    render(this, _get_produced__7406h3(this) + numberToInt(this.sampleRate_1 * 0.006) | 0);
    if (!(this.mode_1 == null)) {
      finalizeImage(this);
    }
  };
  function deliver($this, image, done) {
    var m = image.mode_1;
    $this.last_1 = done ? -16 : image.lines_1;
    $this.report(m.name_1, m.width_1, m.height_1, image.lines_1, image.received_1, image.rgba_1, done);
  }
  function PhoneDecoder$lambda(this$0) {
    return function (image) {
      var tmp;
      if ((image.lines_1 - this$0.last_1 | 0) >= 8 || image.lines_1 < this$0.last_1) {
        deliver(this$0, image, false);
        tmp = Unit_instance;
      }
      return Unit_instance;
    };
  }
  function PhoneDecoder$lambda_0(this$0) {
    return function (image) {
      deliver(this$0, image, true);
      return Unit_instance;
    };
  }
  function PhoneDecoder(report, satellite) {
    this.report = report;
    this.decoder_1 = new SstvDecoder(8000.0, satellite ? Companion_getInstance_7().satellite_1 : Companion_getInstance_7().all_1);
    this.last_1 = -16;
    var tmp = this.decoder_1;
    tmp.onUpdate_1 = PhoneDecoder$lambda(this);
    var tmp_0 = this.decoder_1;
    tmp_0.onFinish_1 = PhoneDecoder$lambda_0(this);
  }
  protoOf(PhoneDecoder).get_report_iye43h_k$ = function () {
    return this.report;
  };
  protoOf(PhoneDecoder).feed = function (samples) {
    return this.decoder_1.feed_kjin7u_k$(samples);
  };
  protoOf(PhoneDecoder).finish = function () {
    return this.decoder_1.finish_mh2air_k$();
  };
  //region block: post-declaration
  protoOf(InternalHashMap).containsAllEntries_m9iqdx_k$ = containsAllEntries;
  //endregion
  //region block: init
  Companion_instance = new Companion();
  Unit_instance = new Unit();
  _stableSortingIsSupported = null;
  Companion_instance_2 = new Companion_2();
  Companion_instance_3 = new Companion_3();
  Companion_instance_4 = new Companion_4();
  Companion_instance_5 = new Companion_5();
  EmptyIterator_instance = new EmptyIterator();
  NaturalOrderComparator_instance = new NaturalOrderComparator();
  Companion_instance_8 = new Companion_8();
  //endregion
  //region block: exports
  function $jsExportAll$(_) {
    _.PhoneDecoder = PhoneDecoder;
  }
  $jsExportAll$(_);
  //endregion
  return _;
}(typeof sstv === 'undefined' ? {} : sstv);
