export type RulesConfigurationErrorCode =
  | "invalid"
  | "unavailable";

export class RulesConfigurationError extends Error {
  readonly code: RulesConfigurationErrorCode;

  constructor(
    code: RulesConfigurationErrorCode,
    message: string,
    options?: { cause?: unknown },
  ) {
    super(message, options);
    this.name = "RulesConfigurationError";
    this.code = code;
  }
}
