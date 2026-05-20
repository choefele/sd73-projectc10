export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export const badRequest = (message: string) => new HttpError(400, message);
export const unauthorized = (message = "User not authenticated") => new HttpError(401, message);
export const forbidden = (message = "Authenticated user is not linked to a local user") =>
  new HttpError(403, message);
export const notFound = (message = "Resource not found") => new HttpError(404, message);
export const conflict = (message: string) => new HttpError(409, message);
