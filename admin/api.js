export async function request(endpoint, method = 'GET', data) {
  const file = data instanceof File
  const response = await fetch('../api/cms/' + endpoint, {
    method,
    headers: { 'X-CMS-Request': '1', 'Content-Type': file ? data.type : 'application/json' },
    body: file ? data : JSON.stringify(data),
  })
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('The editor needs the GO SCRAP server. Start it with npm run dev or npm start.')
  }
  const result = await response.json()
  if (!response.ok) throw Object.assign(new Error(result.error), { status: response.status })
  return result
}
