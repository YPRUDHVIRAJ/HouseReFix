CREATE TABLE IF NOT EXISTS admin_bills (
  id UUID PRIMARY KEY,
  invoice_number VARCHAR(80) NOT NULL UNIQUE,
  invoice_date DATE NOT NULL,
  customer_name VARCHAR(200) NOT NULL,
  customer_phone VARCHAR(50) NOT NULL DEFAULT '',
  area_location VARCHAR(500) NOT NULL DEFAULT '',
  services JSONB NOT NULL CHECK (jsonb_typeof(services) = 'array'),
  subtotal NUMERIC(12, 2) NOT NULL CHECK (subtotal >= 0),
  discount NUMERIC(12, 2) NOT NULL CHECK (discount >= 0),
  final_amount NUMERIC(12, 2) NOT NULL CHECK (final_amount >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS admin_bills_invoice_date_idx
  ON admin_bills (invoice_date DESC, created_at DESC);
