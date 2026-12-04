export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public details: any = null
  ) {
    super(message);
    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace(this, this.constructor);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Unauthorized Access') {
    super(401, message);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Forbidden Resource') {
    super(403, message);
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Resource Not Found') {
    super(404, message);
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details: any = null) {
    super(400, message, details);
  }
}
