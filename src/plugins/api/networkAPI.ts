/**
 * 插件网络 API
 * 提供网络请求功能，支持 HTTP/HTTPS 请求
 */

import { EventEmitter } from 'events';
import https from 'https';
import http from 'http';

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  headers?: Record<string, string>;
  body?: any;
  timeout?: number;
}

export interface Response {
  statusCode: number;
  headers: Record<string, string>;
  data: any;
}

export class NetworkAPI extends EventEmitter {
  /**
   * 发起 HTTP/HTTPS 请求
   */
  async request(url: string, options: RequestOptions = {}): Promise<Response> {
    return new Promise((resolve, reject) => {
      const { method = 'GET', headers = {}, body, timeout = 30000 } = options;

      const parsedUrl = new URL(url);
      const protocol = parsedUrl.protocol === 'https:' ? https : http;

      const requestOptions = {
        hostname: parsedUrl.hostname,
        port: parsedUrl.port ? parseInt(parsedUrl.port) : (protocol === https ? 443 : 80),
        path: parsedUrl.pathname + parsedUrl.search,
        method,
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        timeout,
      };

      const req = protocol.request(requestOptions, (res) => {
        let data = '';

        res.on('data', (chunk) => {
          data += chunk;
        });

        res.on('end', () => {
          try {
            const parsedData = data ? JSON.parse(data) : data;
            resolve({
              statusCode: res.statusCode || 200,
              headers: res.headers as Record<string, string>,
              data: parsedData,
            });
          } catch (error) {
            resolve({
              statusCode: res.statusCode || 200,
              headers: res.headers as Record<string, string>,
              data,
            });
          }
        });
      });

      req.on('error', (error) => {
        this.emit('requestError', url, error);
        reject(error);
      });

      req.on('timeout', () => {
        req.destroy();
        this.emit('requestTimeout', url);
        reject(new Error(`Request timeout: ${url}`));
      });

      if (body) {
        req.write(JSON.stringify(body));
      }

      req.end();
    });
  }

  /**
   * GET 请求
   */
  async get(url: string, headers?: Record<string, string>): Promise<Response> {
    return this.request(url, { method: 'GET', headers });
  }

  /**
   * POST 请求
   */
  async post(url: string, body: any, headers?: Record<string, string>): Promise<Response> {
    return this.request(url, { method: 'POST', body, headers });
  }

  /**
   * PUT 请求
   */
  async put(url: string, body: any, headers?: Record<string, string>): Promise<Response> {
    return this.request(url, { method: 'PUT', body, headers });
  }

  /**
   * DELETE 请求
   */
  async delete(url: string, headers?: Record<string, string>): Promise<Response> {
    return this.request(url, { method: 'DELETE', headers });
  }

  /**
   * PATCH 请求
   */
  async patch(url: string, body: any, headers?: Record<string, string>): Promise<Response> {
    return this.request(url, { method: 'PATCH', body, headers });
  }
}
