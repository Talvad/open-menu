import { z } from 'zod';
import { errorResponse, HttpError, parseBody } from './http';

const schema = z.object({ name: z.string().min(1) });

describe('parseBody', () => {
  it('parses a valid JSON body', () => {
    expect(
      parseBody({ body: JSON.stringify({ name: 'Coffee' }) }, schema),
    ).toEqual({ name: 'Coffee' });
  });

  it('decodes a base64-encoded body', () => {
    const body = Buffer.from(JSON.stringify({ name: 'Tea' })).toString('base64');
    expect(parseBody({ body, isBase64Encoded: true }, schema)).toEqual({
      name: 'Tea',
    });
  });

  it('rejects malformed JSON with a 400', () => {
    try {
      parseBody({ body: '{' }, schema);
      throw new Error('expected parseBody to throw');
    } catch (error) {
      expect(error).toBeInstanceOf(HttpError);
      expect((error as HttpError).status).toBe(400);
    }
  });

  it('rejects schema violations with the field path in the message', () => {
    expect(() =>
      parseBody({ body: JSON.stringify({ name: '' }) }, schema),
    ).toThrow(/name/);
  });
});

describe('errorResponse', () => {
  it('maps an HttpError to a JSON response', () => {
    const response = errorResponse(new HttpError(404, 'Not found'));

    expect(response.statusCode).toBe(404);
    expect(response.headers['content-type']).toBe('application/json');
    expect(JSON.parse(response.body)).toEqual({ message: 'Not found' });
  });
});
