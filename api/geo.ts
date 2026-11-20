export const config = {
  runtime: 'edge',
}

export default function handler(request: Request): Response {
  if (request.method === 'OPTIONS') {
    return new Response('ok', {
      status: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Accept',
      },
    })
  }

  const url = new URL(request.url)
  const queryCountry = url.searchParams.get('country')

  const country = (
    queryCountry ||
    request.headers.get('x-vercel-ip-country') ||
    request.headers.get('cf-ipcountry') ||
    ''
  ).trim().toUpperCase()

  return new Response(
    JSON.stringify({ country }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        'Access-Control-Allow-Origin': '*',
      },
    }
  )
}
