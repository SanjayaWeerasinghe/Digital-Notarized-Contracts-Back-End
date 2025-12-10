import jwt from 'jsonwebtoken';
import { IUser } from '../models/User.model';

export interface JWTPayload {
  userId: string;
  email: string;
  isVerified: boolean;
  iat?: number;
  exp?: number;
}

export class JWTUtils {
  private static readonly ACCESS_TOKEN_SECRET = process.env.JWT_ACCESS_SECRET || 'your-access-secret-key';
  private static readonly REFRESH_TOKEN_SECRET = process.env.JWT_REFRESH_SECRET || 'your-refresh-secret-key';
  private static readonly ACCESS_TOKEN_EXPIRES_IN = process.env.JWT_ACCESS_EXPIRES_IN || '15m';
  private static readonly REFRESH_TOKEN_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || '7d';

  // Generate access token
  static generateAccessToken(user: IUser): string {
    const payload: JWTPayload = {
      userId: (user._id as any).toString(),
      email: user.email,
      isVerified: user.isVerified
    };

    return jwt.sign(payload, this.ACCESS_TOKEN_SECRET, {
      expiresIn: this.ACCESS_TOKEN_EXPIRES_IN,
      issuer: 'digital-contracts-app',
      audience: 'digital-contracts-users'
    } as jwt.SignOptions);
  }

  // Generate refresh token
  static generateRefreshToken(user: IUser): string {
    const payload = {
      userId: (user._id as any).toString(),
      email: user.email
    };

    return jwt.sign(payload, this.REFRESH_TOKEN_SECRET, {
      expiresIn: this.REFRESH_TOKEN_EXPIRES_IN,
      issuer: 'digital-contracts-app',
      audience: 'digital-contracts-users'
    } as jwt.SignOptions);
  }

  // Verify access token
  static verifyAccessToken(token: string): JWTPayload {
    try {
      return jwt.verify(token, this.ACCESS_TOKEN_SECRET, {
        issuer: 'digital-contracts-app',
        audience: 'digital-contracts-users'
      } as jwt.VerifyOptions) as JWTPayload;
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError) {
        throw new Error('Invalid access token');
      } else if (error instanceof jwt.TokenExpiredError) {
        throw new Error('Access token expired');
      } else {
        throw new Error('Token verification failed');
      }
    }
  }

  // Verify refresh token
  static verifyRefreshToken(token: string): JWTPayload {
    try {
      return jwt.verify(token, this.REFRESH_TOKEN_SECRET, {
        issuer: 'digital-contracts-app',
        audience: 'digital-contracts-users'
      } as jwt.VerifyOptions) as JWTPayload;
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError) {
        throw new Error('Invalid refresh token');
      } else if (error instanceof jwt.TokenExpiredError) {
        throw new Error('Refresh token expired');
      } else {
        throw new Error('Token verification failed');
      }
    }
  }

  // Generate both tokens
  static generateTokens(user: IUser): { accessToken: string; refreshToken: string } {
    return {
      accessToken: this.generateAccessToken(user),
      refreshToken: this.generateRefreshToken(user)
    };
  }

  // Extract token from authorization header
  static extractTokenFromHeader(authHeader?: string): string | null {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }
    return authHeader.substring(7); // Remove 'Bearer ' prefix
  }

  // Decode token without verification (for debugging)
  static decodeToken(token: string): any {
    return jwt.decode(token);
  }
}