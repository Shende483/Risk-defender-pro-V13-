import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Socket } from 'socket.io';

@Injectable()
export class WsAuthGuard implements CanActivate {
  constructor(private jwtService: JwtService) {}

async canActivate(context: ExecutionContext): Promise<boolean> {
  const client: Socket = context.switchToWs().getClient();

  try {
    const token = client.handshake.auth.token?.split(' ')[1]; // Extract token
    if (!token) {
      throw new UnauthorizedException('Token is required');
    }

    const decoded = await this.jwtService.verifyAsync(token);
    if (!decoded) {
      throw new UnauthorizedException('Invalid token payload');
    }

    console.log('✅ Socket Authenticated - Decoded Token:', decoded);
    client.data.user = {
      userId: decoded.id,
      email: decoded.email,
      mobile: decoded.mobile,
    };
    client.emit('authenticationResponse', { message: 'Authenticated successfully' });
    return true;
  } catch (error) {
    console.error('❌ Authentication Error:', error.message);
    client.emit('error', { message: `Authentication Error: ${error.message}` });
    client.disconnect();
    return false;
  }
}
}
