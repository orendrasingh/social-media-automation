import crypto from 'crypto';

export class TwitterClient {
  constructor(private credentials: {
    apiKey: string;
    apiSecret: string;
    accessToken: string;
    accessTokenSecret: string;
  }) {}

  private generateOAuthSignature(
    method: string,
    url: string,
    params: Record<string, string>
  ): string {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const nonce = crypto.randomBytes(32).toString('base64');

    const oauthParams: Record<string, string> = {
      oauth_consumer_key: this.credentials.apiKey,
      oauth_nonce: nonce,
      oauth_signature_method: 'HMAC-SHA1',
      oauth_timestamp: timestamp,
      oauth_token: this.credentials.accessToken,
      oauth_version: '1.0',
      ...params,
    };

    const sortedParams = Object.keys(oauthParams)
      .sort()
      .map((key) => `${encodeURIComponent(key)}=${encodeURIComponent(oauthParams[key])}`)
      .join('&');

    const signatureBase = `${method}&${encodeURIComponent(url)}&${encodeURIComponent(sortedParams)}`;
    const signingKey = `${encodeURIComponent(this.credentials.apiSecret)}&${encodeURIComponent(this.credentials.accessTokenSecret)}`;
    const signature = crypto.createHmac('sha1', signingKey).update(signatureBase).digest('base64');

    return `OAuth ${Object.entries({
      oauth_consumer_key: this.credentials.apiKey,
      oauth_nonce: nonce,
      oauth_signature: signature,
      oauth_signature_method: 'HMAC-SHA1',
      oauth_timestamp: timestamp,
      oauth_token: this.credentials.accessToken,
      oauth_version: '1.0',
    })
      .map(([key, value]) => `${encodeURIComponent(key)}="${encodeURIComponent(value)}"`)
      .join(', ')}`;
  }

  async uploadMedia(buffer: Buffer, mimeType: string): Promise<string> {
    const url = 'https://upload.twitter.com/1.1/media/upload.json';
    
    // Create multipart/form-data manually
    const boundary = `----FormBoundary${Math.random().toString(36)}`;
    const formDataParts: Buffer[] = [];
    
    // Add media field
    formDataParts.push(Buffer.from(
      `--${boundary}\r\n` +
      `Content-Disposition: form-data; name="media"; filename="media"\r\n` +
      `Content-Type: ${mimeType}\r\n\r\n`
    ));
    formDataParts.push(buffer);
    formDataParts.push(Buffer.from(`\r\n--${boundary}--\r\n`));
    
    const formDataBuffer = Buffer.concat(formDataParts);
    const authHeader = this.generateOAuthSignature('POST', url, {});

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': authHeader,
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
        'Content-Length': formDataBuffer.length.toString(),
      },
      body: formDataBuffer,
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Media upload failed: ${response.status} - ${error}`);
    }

    const data = await response.json();
    return data.media_id_string;
  }

  async tweet(text: string, mediaIds?: string[]): Promise<any> {
    const url = 'https://api.twitter.com/2/tweets';
    const body: any = { text };
    if (mediaIds && mediaIds.length > 0) {
      body.media = { media_ids: mediaIds };
    }

    const authHeader = this.generateOAuthSignature('POST', url, {});

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Tweet failed: ${response.status} - ${error}`);
    }

    return await response.json();
  }
}
