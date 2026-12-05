export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const backendOrigin = () =>
  (process.env.BACKEND_URL || 'https://estate-hub-sxnm.vercel.app').replace(/\/+$/, '');

async function proxyApiRequest(request) {
  const incomingUrl = new URL(request.url);
  const headers = new Headers(request.headers);
  [
    'connection',
    'content-length',
    'expect',
    'host',
    'origin',
    'transfer-encoding',
  ].forEach((header) => headers.delete(header));

  const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
  const upstream = await fetch(`${backendOrigin()}${incomingUrl.pathname}${incomingUrl.search}`, {
    method: request.method,
    headers,
    ...(hasBody ? { body: request.body, duplex: 'half' } : {}),
    cache: 'no-store',
    redirect: 'manual',
  });

  const responseHeaders = new Headers(upstream.headers);
  [
    'connection',
    'content-encoding',
    'content-length',
    'keep-alive',
    'transfer-encoding',
    'upgrade',
  ].forEach((header) => responseHeaders.delete(header));

  const hasResponseBody = request.method !== 'HEAD'
    && upstream.status !== 204
    && upstream.status !== 304;
  const responseBody = hasResponseBody ? await upstream.arrayBuffer() : null;

  return new Response(responseBody, {
    status: upstream.status,
    headers: responseHeaders,
  });
}

export {
  proxyApiRequest as DELETE,
  proxyApiRequest as GET,
  proxyApiRequest as HEAD,
  proxyApiRequest as OPTIONS,
  proxyApiRequest as PATCH,
  proxyApiRequest as POST,
  proxyApiRequest as PUT,
};
