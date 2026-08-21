declare global {
  namespace Express {
    interface AuthenticatedUser {
      id: string;
      email: string;
      roles: string[];
      permissions: string[];
    }
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export {};
