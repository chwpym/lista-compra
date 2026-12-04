/** Escapa caracteres especiais (`\`, `%`, `_`) para uso seguro em `ILIKE ... ESCAPE '\'`. */
export function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}
