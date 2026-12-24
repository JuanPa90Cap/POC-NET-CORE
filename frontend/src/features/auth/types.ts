export interface Credentials {
  email: string
  password: string
}

/** Token payload returned by `POST /api/auth/login` and `POST /api/auth/register`. */
export interface AuthResponse {
  accessToken: string
  tokenType: 'Bearer'
  expiresAtUtc: string
}

/** Payload returned by `GET /api/auth/me`. */
export interface CurrentUser {
  userId: string
  email: string
}
