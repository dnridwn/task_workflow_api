export class DomainError extends Error {
  constructor(public message: string) {
    super(message);
    this.name = "DomainError";
  }
}
export class InvalidTransitionError extends DomainError {}
export class UnauthorizedError extends DomainError {}
export class ValidationError extends DomainError {}
export class VersionConflictError extends DomainError {}
