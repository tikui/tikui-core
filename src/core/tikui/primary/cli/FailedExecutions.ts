import { CloseEvent } from 'concurrently';
import { Optional } from '#generic/functional/Optional';

type Execution = Readonly<{ command: Readonly<{ name: string }>; exitCode: CloseEvent['exitCode']; killed: boolean }>;

const isErrorCode = (code: string | number): code is number => typeof code === 'number' && code > 0;

export class FailedExecutions {
  readonly #executions: readonly Execution[];

  constructor(executions: readonly Execution[]) {
    this.#executions = executions;
  }

  static of(executions: readonly Execution[]): FailedExecutions {
    return new FailedExecutions(executions);
  }

  exitCode(): number {
    return Optional.ofUndefinable(this.#executions.map(({ exitCode }) => exitCode).find(isErrorCode)).orElse(1);
  }

  describe(): string {
    return this.#causes()
      .map(({ command, exitCode }) => `${command.name} exited with code ${exitCode}`)
      .join(', ');
  }

  #causes(): readonly Execution[] {
    const failures = this.#executions.filter(({ exitCode }) => exitCode !== 0);
    const causes = failures.filter(({ killed }) => !killed);
    if (causes.length === 0) {
      return failures;
    }

    return causes;
  }
}
