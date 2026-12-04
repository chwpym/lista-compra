export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  /** Campos adicionais devolvidos no corpo da resposta de erro (ex.: ID de registro duplicado). */
  public readonly extra?: Record<string, unknown>;

  constructor(
    statusCode: number,
    message: string,
    code = 'APP_ERROR',
    extra?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.extra = extra;
  }
}
