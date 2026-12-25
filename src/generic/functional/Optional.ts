export abstract class Optional<Value> {
  static empty<Value>(): Optional<Value> {
    return new EmptyOptional();
  }

  static of<Value>(value: Value): Optional<Value> {
    return new ValuatedOptional(value);
  }

  static ofUndefinable<Value>(value: Value | undefined): Optional<Value> {
    return value === undefined ? Optional.empty() : Optional.of(value);
  }

  abstract map<Output>(mapper: (value: Value) => Output): Optional<Output>;
  abstract flatMap<Output>(mapper: (value: Value) => Optional<Output>): Optional<Output>;
  abstract filter(predicate: (value: Value) => boolean): Optional<Value>;
  abstract orElse(value: Value): Value;
  abstract orElseGet(factory: () => Value): Value;
  abstract isPresent(): boolean;
  abstract isEmpty(): boolean;
  abstract ifPresent(consumer: (value: Value) => void): void;
  abstract ifAbsent(consumer: () => void): void;
}

class EmptyOptional<Value> extends Optional<Value> {
  map<Output>(): Optional<Output> {
    return Optional.empty();
  }

  flatMap<Output>(): Optional<Output> {
    return Optional.empty();
  }

  filter(): Optional<Value> {
    return this;
  }

  orElse(value: Value): Value {
    return value;
  }

  orElseGet(factory: () => Value): Value {
    return factory();
  }

  isPresent(): boolean {
    return false;
  }

  isEmpty(): boolean {
    return true;
  }

  ifPresent(): void {
  }

  ifAbsent(consumer: () => void): void {
    consumer();
  }
}

class ValuatedOptional<Value> extends Optional<Value> {
  readonly #value: Value;

  constructor(value: Value) {
    super();
    this.#value = value;
  }

  map<Output>(mapper: (value: Value) => Output): Optional<Output> {
    return Optional.of(mapper(this.#value));
  }

  flatMap<Output>(mapper: (value: Value) => Optional<Output>): Optional<Output> {
    return mapper(this.#value);
  }

  filter(predicate: (value: Value) => boolean): Optional<Value> {
    return predicate(this.#value) ? this : Optional.empty();
  }

  orElse(): Value {
    return this.#value;
  }

  orElseGet(): Value {
    return this.#value;
  }

  isPresent(): boolean {
    return true;
  }

  isEmpty(): boolean {
    return false;
  }

  ifPresent(consumer: (value: Value) => void): void {
    consumer(this.#value);
  }

  ifAbsent(): void {
  }
}
