import { randomUUID } from 'node:crypto'
import { neon } from '@neondatabase/serverless'
import type { AdminHandler, AdminRequest } from './admin-auth.js'
import { hasAdminSession, hasSameOrigin, readRequestBody, sendJson } from './admin-auth.js'

const serviceNames = new Map([
  ['tank', 'Water Tank Cleaning'],
  ['sump', 'Sump Cleaning'],
  ['bedroom-package', 'Bedroom Deep Cleaning'],
  ['new-house-cleaning', 'New House Deep Cleaning'],
  ['washroom', 'Washroom Cleaning'],
  ['fans', 'Fans Cleaning'],
  ['kitchen', 'Kitchen Cleaning'],
  ['windows', 'Windows Cleaning'],
  ['sofa', 'Sofa Cleaning'],
  ['balcony', 'Balcony Cleaning'],
])

type BillPayload = {
  invoiceNumber: string
  invoiceDate: string
  customerName: string
  customerPhone: string
  areaLocation: string
  discount: number
  services: Array<{ id: string; name: string; quantity: number; unitPrice: number; lineTotal: number }>
  subtotal: number
  finalAmount: number
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isValidInvoiceDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00.000Z`)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

function parseBillPayload(value: unknown): BillPayload | null {
  if (!isRecord(value)) return null
  const { invoiceNumber, invoiceDate, customerName, customerPhone, areaLocation, discount, services } = value
  if (
    typeof invoiceNumber !== 'string' || invoiceNumber.length < 1 || invoiceNumber.length > 80
    || typeof invoiceDate !== 'string' || !isValidInvoiceDate(invoiceDate)
    || typeof customerName !== 'string' || customerName.trim().length < 1 || customerName.length > 200
    || typeof customerPhone !== 'string' || customerPhone.length > 50
    || typeof areaLocation !== 'string' || areaLocation.length > 500
    || typeof discount !== 'number' || !Number.isFinite(discount) || discount < 0
    || !Array.isArray(services) || services.length < 1 || services.length > 20
  ) return null

  const items: BillPayload['services'] = []
  for (const service of services) {
    if (!isRecord(service) || typeof service.id !== 'string') return null
    const name = serviceNames.get(service.id)
    const quantity = service.quantity
    const unitPrice = service.unitPrice
    if (
      !name
      || typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity < 1 || quantity > 99
      || typeof unitPrice !== 'number' || !Number.isFinite(unitPrice) || unitPrice <= 0 || unitPrice > 100000000
    ) return null

    const lineTotal = service.id === 'bedroom-package' || service.id === 'new-house-cleaning'
      ? unitPrice
      : unitPrice * quantity
    if (!Number.isFinite(lineTotal) || lineTotal > 9999999999) return null
    items.push({ id: service.id, name, quantity, unitPrice, lineTotal })
  }

  const subtotal = items.reduce((total, item) => total + item.lineTotal, 0)
  if (subtotal > 9999999999 || discount > subtotal) return null
  return {
    invoiceNumber,
    invoiceDate,
    customerName: customerName.trim(),
    customerPhone: customerPhone.trim(),
    areaLocation: areaLocation.trim(),
    discount,
    services: items,
    subtotal,
    finalAmount: Math.max(subtotal - discount, 0),
  }
}

function getBillId(request: AdminRequest) {
  const url = new URL(request.url ?? '/', 'http://localhost')
  const id = url.searchParams.get('id')
  return id && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id) ? id : ''
}

function databaseClient() {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) return null
  return neon(connectionString)
}

function handleDatabaseError(response: Parameters<AdminHandler>[1], error: unknown) {
  const code = isRecord(error) && typeof error.code === 'string' ? error.code : 'unknown'
  console.error(`[admin-bills] Database request failed (code: ${code}).`)
  return sendJson(response, 500, { error: 'Unable to access saved bills. Please try again.' })
}

async function readPayload(request: AdminRequest, response: Parameters<AdminHandler>[1]) {
  if (!request.headers['content-type']?.toLowerCase().startsWith('application/json')) {
    sendJson(response, 415, { error: 'Expected a JSON request.' })
    return null
  }
  try {
    const body = await readRequestBody(request)
    if (body === null) {
      sendJson(response, 400, { error: 'Invalid bill data.' })
      return null
    }
    return body
  } catch {
    sendJson(response, 400, { error: 'Invalid bill data.' })
    return null
  }
}

export const handleAdminBills: AdminHandler = async (request, response) => {
  if (!hasAdminSession(request)) return sendJson(response, 401, { error: 'Sign in to manage saved bills.' })
  const method = request.method
  if (!method || !['GET', 'POST', 'PUT', 'DELETE'].includes(method)) {
    response.setHeader('Allow', 'GET, POST, PUT, DELETE')
    return sendJson(response, 405, { error: 'Method not allowed.' })
  }
  if (method !== 'GET' && !hasSameOrigin(request)) {
    return sendJson(response, 403, { error: 'Bill request was rejected.' })
  }

  let sql
  try {
    sql = databaseClient()
  } catch {
    console.error('[admin-bills] DATABASE_URL is invalid.')
    return sendJson(response, 503, { error: 'Bill storage is not configured correctly.' })
  }
  if (!sql) {
    console.error('[admin-bills] DATABASE_URL is not configured.')
    return sendJson(response, 503, { error: 'Bill storage is not configured yet.' })
  }

  if (method === 'GET') {
    try {
      const rows = await sql`
        SELECT id, invoice_number, TO_CHAR(invoice_date, 'YYYY-MM-DD') AS invoice_date,
               customer_name, customer_phone, area_location, services,
               subtotal, discount, final_amount
        FROM admin_bills
        ORDER BY invoice_date DESC, created_at DESC
      `
      return sendJson(response, 200, {
        bills: rows.map((row) => ({
          id: row.id,
          invoiceNumber: row.invoice_number,
          invoiceDate: row.invoice_date,
          customerName: row.customer_name,
          customerPhone: row.customer_phone,
          areaLocation: row.area_location,
          services: row.services,
          subtotal: row.subtotal,
          discount: row.discount,
          finalAmount: row.final_amount,
        })),
      })
    } catch (error) {
      return handleDatabaseError(response, error)
    }
  }

  if (method === 'POST' || method === 'PUT') {
    const rawPayload = await readPayload(request, response)
    if (rawPayload === null) return
    const bill = parseBillPayload(rawPayload)
    if (!bill) return sendJson(response, 400, { error: 'Check the bill details and try again.' })
    const id = method === 'POST' ? randomUUID() : getBillId(request)
    if (!id) return sendJson(response, 400, { error: 'A valid bill ID is required.' })

    try {
      if (method === 'POST') {
        await sql`
          INSERT INTO admin_bills (
            id, invoice_number, invoice_date, customer_name, customer_phone,
            area_location, services, subtotal, discount, final_amount
          ) VALUES (
            ${id}::uuid, ${bill.invoiceNumber}, ${bill.invoiceDate}::date, ${bill.customerName},
            ${bill.customerPhone}, ${bill.areaLocation}, ${JSON.stringify(bill.services)}::jsonb,
            ${bill.subtotal}, ${bill.discount}, ${bill.finalAmount}
          )
        `
      } else {
        const updated = await sql`
          UPDATE admin_bills
          SET invoice_number = ${bill.invoiceNumber},
              invoice_date = ${bill.invoiceDate}::date,
              customer_name = ${bill.customerName},
              customer_phone = ${bill.customerPhone},
              area_location = ${bill.areaLocation},
              services = ${JSON.stringify(bill.services)}::jsonb,
              subtotal = ${bill.subtotal},
              discount = ${bill.discount},
              final_amount = ${bill.finalAmount},
              updated_at = NOW()
          WHERE id = ${id}::uuid
          RETURNING id
        `
        if (updated.length === 0) return sendJson(response, 404, { error: 'This bill no longer exists.' })
      }
      return sendJson(response, method === 'POST' ? 201 : 200, { id })
    } catch (error) {
      if (isRecord(error) && error.code === '23505') {
        return sendJson(response, 409, { error: 'That invoice number is already in use.' })
      }
      return handleDatabaseError(response, error)
    }
  }

  const id = getBillId(request)
  if (!id) return sendJson(response, 400, { error: 'A valid bill ID is required.' })
  try {
    const deleted = await sql`DELETE FROM admin_bills WHERE id = ${id}::uuid RETURNING id`
    if (deleted.length === 0) return sendJson(response, 404, { error: 'This bill no longer exists.' })
    return sendJson(response, 200, { deleted: true })
  } catch (error) {
    return handleDatabaseError(response, error)
  }
}
