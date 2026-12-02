import { toQueryError, type QueryError } from '@/services/axiosBaseQuery';

/** A failed admin request: the message, and the form field it is about when the server names one. */
export function adminError(caught: unknown): QueryError {
  return toQueryError(caught as QueryError) ?? { status: 0, message: 'Something went wrong. Please try again.' };
}

/**
 * Puts a server error under its field when the form has it ("digital.fileFormat" -> "fileFormat"),
 * otherwise returns the message for a banner.
 */
export function routeFieldError<F extends string>(
  error: QueryError,
  fields: readonly F[],
  setField: (field: F, message: string) => void,
): string | null {
  const name = error.parameter?.split('.').pop();
  const field = fields.find((f) => f === error.parameter || f === name);
  if (field) {
    setField(field, error.message);
    return null;
  }
  return error.message;
}
