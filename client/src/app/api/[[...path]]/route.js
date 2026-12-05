export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const backendUrl = () => {
  const bindingUrl = process.env.BACKEND_URL;
  if (!bindingUrl) {
    throw new Error('BACKEND_URL service binding is missing. Run this app with `vercel dev` or deploy the Vercel services configuration.');
  }
  return new URL(bindingUrl);
};

async function proxyApiRequest(request) {
  try {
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
    const targetUrl = new URL(`${incomingUrl.pathname}${incomingUrl.search}`, backendUrl());
    const upstream = await fetch(targetUrl, {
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
  } catch (error) {
    const bindingMissing = !process.env.BACKEND_URL;
    console.error('EstateHub backend proxy failed', error);
    return Response.json({
      message: bindingMissing
        ? 'Backend service binding is missing. Deploy from the repository root and verify the client service binding to backend.'
        : 'The backend service could not be reached. Check the backend service deployment and runtime logs.',
    }, { status: bindingMissing ? 503 : 502 });
  }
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
