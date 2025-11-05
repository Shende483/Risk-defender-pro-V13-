import io from 'socket.io-client';
import axios from 'axios';

export interface SocketResponse<T> {
  success: any;
  message: string;
  data: T;
  status: string;
  statusCode: number;
  subscriptionId?: string;
}

export default class BaseSocketService {
  private static accessToken = localStorage.getItem('accessToken');

  private static userId: string = localStorage.getItem('appUser') || '';

  private static clientIp: string = ''; // Placeholder for IP address

  private static socket = io(import.meta.env.VITE_BACKEND_URL || `http://${import.meta.env.VITE_BACKEND_IP}:${import.meta.env.VITE_BACKEND_PORT}`, {
    auth: {
      token: `Bearer ${this.accessToken}`,
    },
    autoConnect: false,
  });

  // Static initializer block to set up socket and fetch IP
  private static initialize() {
    // Connect socket
    this.socket.connect();

    // Socket connection handler
    this.socket.on('connect', () => {
      console.log('✅ Connected to Socket.IO server');
      // Update token in case it changed
      const currentToken = localStorage.getItem('accessToken');
      this.socket.auth = { token: `Bearer ${currentToken || ''}` };
    });

    // Socket error handler (e.g., token expiration)
    this.socket.on('error', async (error: any) => {
      console.error('Socket Error:', error.message);
      if (error.message?.includes('jwt expired')) {
        console.log('Token expired, attempting to refresh...');
        try {
          const refreshToken = localStorage.getItem('refreshToken');
          if (!refreshToken) {
            console.error('No refresh token found');
            return;
          }

          // Call refresh token endpoint
          const refreshResponse = await axios.post(
            `${import.meta.env.VITE_BACKEND_URL || `http://${import.meta.env.VITE_BACKEND_IP}:${import.meta.env.VITE_BACKEND_PORT}`}/auth/refresh`,
            { refreshToken },
          );

          const newAccessToken = refreshResponse.data.access_token;
          if (!newAccessToken) {
            console.error('No new access token received');
            return;
          }

          // Update localStorage and socket auth
          localStorage.setItem('accessToken', newAccessToken);
          console.log('Token refreshed, new token:', newAccessToken);
          this.socket.auth = { token: `Bearer ${newAccessToken}` };
          this.socket.disconnect().connect(); // Reconnect with new token
        } catch (refreshError) {
          console.error('Token refresh failed:', refreshError);
        }
      }
    });

    // Socket disconnect handler
    this.socket.on('disconnect', () => {
      console.log('🟡 Socket Disconnected');
    });

    // Fetch client IP
    this.fetchClientIp();
  }

  // Method to fetch client IP
  private static async fetchClientIp() {
    try {
      const response = await axios.get('https://api.ipify.org?format=json');
      this.clientIp = response.data.ip || 'unknown';
    } catch (error) {
      console.error('Failed to fetch client IP:', error);
      this.clientIp = 'unknown'; // Fallback value
    }
  }

  // Call initialize statically
  static {
    this.initialize();
  }

  static getSocket() {
    return this.socket;
  }

  static getUserId() {
    return this.userId;
  }

  // Handle Socket.IO event emission and response
  protected static async handleEvent<T>(
    event: string,
    data?: object,
  ): Promise<SocketResponse<T>> {
    return new Promise((resolve, reject) => {
      const timestamp = new Date().toISOString();
      const payload = {
        ...data,
        timestamp,
        clientIp: this.clientIp,
      };

      console.log(`Emitting event ${event}:`, payload);

      this.socket.emit(event, payload, (response: SocketResponse<T>) => {
        console.log(`Socket Response for ${event}:`, {
          status: response.statusCode,
          data: response.data,
        });

        if (response.statusCode >= 200 && response.statusCode < 600) {
          resolve(response);
        } else {
          const error = new Error(response.message || `Socket event ${event} failed`);
          console.error('Socket Error:', {
            event,
            status: response.statusCode,
            data: response.data,
            message: response.message,
          });
          reject(error);
        }
      });
    });
  }

  // Subscribe to an event and listen for responses
  public static subscribe<T>(
    event: string,
    callback: (data: T) => void,
    responseEvent: string,
  ) {
    this.socket.on(responseEvent, (data: T) => {
      console.log(`Received ${responseEvent}:`, data);
      callback(data);
    });
  }

  // Emit subscribeKline event (no payload for all symbols/intervals)
  public static subscribeKline() {
    return this.handleEvent<null>('subscribeKline');
  }

  // Subscribe to klineData event
  public static onKlineData(callback: (data: any) => void) {
    this.subscribe('klineData', callback, 'klineData');
  }


  
}