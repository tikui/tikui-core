interface Folded<Err, Value, To> {
  error: (error: Err) => To;
  success: (value: Value) => To;
}

const toError = (thrown: unknown): Error => thrown instanceof Error ? thrown : new Error(String(thrown));

export abstract class Result<Err, Value> {
  static error<Err, Value>(error: Err): Result<Err, Value> {
    return new Failure(error);
  }

  static success<Err, Value>(value: Value): Result<Err, Value> {
    return new Success(value);
  }

  static attempt<Value>(action: () => Value): Result<Error, Value> {
    try {
      return Result.success(action());
    } catch (thrown: unknown) {
      return Result.error(toError(thrown));
    }
  }

  abstract fold<To>(folded: Folded<Err, Value, To>): To;
  abstract map<To>(transform: (value: Value) => To): Result<Err, To>;
  abstract mapError<To>(transform: (error: Err) => To): Result<To, Value>;
  abstract flatMap<To>(transform: (value: Value) => Result<Err, To>): Result<Err, To>;
  abstract orThrow(): Value;
  abstract isError(): boolean;
  abstract isSuccess(): boolean;
}

class Failure<Err, Value> extends Result<Err, Value> {
  readonly #error: Err;

  constructor(error: Err) {
    super();
    this.#error = error;
  }

  fold<To>(folded: Folded<Err, Value, To>): To {
    return folded.error(this.#error);
  }

  map<To>(): Result<Err, To> {
    return Result.error(this.#error);
  }

  mapError<To>(transform: (error: Err) => To): Result<To, Value> {
    return Result.error(transform(this.#error));
  }

  flatMap<To>(): Result<Err, To> {
    return Result.error(this.#error);
  }

  orThrow(): Value {
    throw this.#error;
  }

  isError(): boolean {
    return true;
  }

  isSuccess(): boolean {
    return false;
  }
}

class Success<Err, Value> extends Result<Err, Value> {
  readonly #value: Value;

  constructor(value: Value) {
    super();
    this.#value = value;
  }

  fold<To>(folded: Folded<Err, Value, To>): To {
    return folded.success(this.#value);
  }

  map<To>(transform: (value: Value) => To): Result<Err, To> {
    return Result.success(transform(this.#value));
  }

  mapError<To>(): Result<To, Value> {
    return Result.success(this.#value);
  }

  flatMap<To>(transform: (value: Value) => Result<Err, To>): Result<Err, To> {
    return transform(this.#value);
  }

  orThrow(): Value {
    return this.#value;
  }

  isError(): boolean {
    return false;
  }

  isSuccess(): boolean {
    return true;
  }
}
