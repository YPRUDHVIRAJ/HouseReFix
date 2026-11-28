const services = [
  { id: 'tank', name: 'Water Tank Cleaning', unitLabel: 'tank' },
  { id: 'sump', name: 'Sump Cleaning', unitLabel: 'sump' },
  {
    id: 'bedroom-package',
    name: 'Bedroom Deep Cleaning',
    unitLabel: 'bedroom',
    description: 'Includes all rooms: kitchen, bathrooms, hall, windows, fans, doors, and deep floor cleaning.'
  },
  {
    id: 'new-house-cleaning',
    name: 'New House Deep Cleaning',
    unitLabel: 'house',
    description: 'Includes complete A to Z deep cleaning.'
  },
  { id: 'washroom', name: 'Washroom Cleaning', unitLabel: 'washroom' },
  { id: 'fans', name: 'Fans Cleaning', unitLabel: 'fan' },
  { id: 'kitchen', name: 'Kitchen Cleaning', unitLabel: 'kitchen' },
  { id: 'windows', name: 'Windows Cleaning', unitLabel: 'window' },
  { id: 'sofa', name: 'Sofa Cleaning', unitLabel: 'sofa' },
  { id: 'balcony', name: 'Balcony Cleaning', unitLabel: 'balcony' }
];

const serviceList = document.getElementById('serviceList');
const selectedServices = document.getElementById('selectedServices');
const totalAmountEl = document.getElementById('totalAmount');
const discountAmountEl = document.getElementById('discountAmount');
const discountRowEl = document.getElementById('discountRow');
const finalAmountEl = document.getElementById('finalAmount');
const summaryCustomerEl = document.getElementById('summaryCustomer');
const summaryMobileEl = document.getElementById('summaryMobile');
const summaryLocationEl = document.getElementById('summaryLocation');
const invoiceNumberEl = document.getElementById('invoiceNumber');
const invoiceDateEl = document.getElementById('invoiceDate');
const invoiceCustomerPreviewEl = document.getElementById('invoiceCustomerPreview');
const invoicePhonePreviewEl = document.getElementById('invoicePhonePreview');
const invoiceLocationPreviewEl = document.getElementById('invoiceLocationPreview');
const invoiceNoPreviewEl = document.getElementById('invoiceNoPreview');
const invoiceDatePreviewEl = document.getElementById('invoiceDatePreview');
const invoiceItemsPreviewEl = document.getElementById('invoiceItemsPreview');
const invoiceTotalPreviewEl = document.getElementById('invoiceTotalPreview');
const invoiceDiscountPreviewEl = document.getElementById('invoiceDiscountPreview');
const invoiceFinalPreviewEl = document.getElementById('invoiceFinalPreview');
const invoicePreviewEl = document.getElementById('invoicePreview');
const customerNameEl = document.getElementById('customerName');
const mobileNumberEl = document.getElementById('mobileNumber');
const areaLocationEl = document.getElementById('areaLocation');
const generateBillBtn = document.getElementById('generateBillBtn');
const downloadPdfBtn = document.getElementById('downloadPdfBtn');
const printBillBtn = document.getElementById('printBillBtn');
const discountInputEl = document.getElementById('discountInput');
const saveBillBtn = document.getElementById('saveBillBtn');
const newBillBtn = document.getElementById('newBillBtn');
const refreshBillsBtn = document.getElementById('refreshBillsBtn');
const savedBillsListEl = document.getElementById('savedBillsList');
const savedBillsStatusEl = document.getElementById('savedBillsStatus');
const billActionStatusEl = document.getElementById('billActionStatus');

let editingBillId = '';
let currentInvoiceDate = '';

function getDiscountValue() {
  const value = Number.parseInt(discountInputEl.value, 10);
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function renderServices() {
  serviceList.innerHTML = services
    .map((service) => {
      const controlHtml = service.id === 'bedroom-package'
        ? `
          <div class="service-control">
            <label class="service-control-label" for="${service.id}-bedrooms">Bedrooms</label>
            <select data-bedroom-count-for="${service.id}" id="${service.id}-bedrooms">
              <option value="1">Single</option>
              <option value="2">Double</option>
              <option value="3">Triple</option>
              <option value="4">Four</option>
              <option value="5">Five</option>
            </select>
            <label class="owner-price-label" for="${service.id}-price">
              Total amount (₹)
              <input type="number" min="0.01" step="0.01" data-service-price="${service.id}" id="${service.id}-price" placeholder="Enter amount" />
            </label>
          </div>`
        : service.id === 'new-house-cleaning'
          ? `
          <div class="service-control">
            <label class="owner-price-label" for="${service.id}-price">
              Total amount (₹)
              <input type="number" min="0.01" step="0.01" data-service-price="${service.id}" id="${service.id}-price" placeholder="Enter amount" />
            </label>
          </div>`
          : `
          <div class="service-control">
            <label class="service-control-label" for="${service.id}">Qty</label>
            <div class="qty-group">
              <button type="button" class="qty-btn" data-qty-action="decrease" data-service-id="${service.id}" aria-label="Decrease ${service.name} quantity">−</button>
              <input type="number" min="1" max="99" value="1" data-service-control="${service.id}" id="${service.id}" />
              <button type="button" class="qty-btn" data-qty-action="increase" data-service-id="${service.id}" aria-label="Increase ${service.name} quantity">+</button>
            </div>
            <label class="owner-price-label" for="${service.id}-price">
              Amount per item (₹)
              <input type="number" min="0.01" step="0.01" data-service-price="${service.id}" id="${service.id}-price" placeholder="Enter amount" />
            </label>
          </div>`;

      return `
        <div class="service-card">
          <div class="service-main">
            <label class="service-left">
              <input type="checkbox" data-service-id="${service.id}" />
              <span class="service-name">${service.name}</span>
            </label>
            <div class="service-right">
              <div class="service-price" data-price-label-for="${service.id}">Enter amount</div>
              <div class="service-control-wrap">
                ${controlHtml}
              </div>
            </div>
          </div>
          ${service.description ? `<p class="service-description">${service.description}</p>` : ''}
          <button type="button" class="add-cart-btn" data-add-cart="${service.id}">Select</button>
        </div>
      `;
    })
    .join('');
}

function getServiceSelection(service) {
  const checkbox = serviceList.querySelector(`[data-service-id="${service.id}"]`);
  if (!checkbox || !checkbox.checked) {
    return null;
  }

  const priceInput = serviceList.querySelector(`[data-service-price="${service.id}"]`);
  const unitPrice = Number(priceInput?.value);
  if (service.id === 'bedroom-package') {
    const bedroomSelect = serviceList.querySelector(`[data-bedroom-count-for="${service.id}"]`);
    const bedroomCount = Number(bedroomSelect?.value || 1);
    const bedroomLabel = bedroomSelect?.selectedOptions[0]?.textContent.toLowerCase() || 'single';
    return {
      service,
      price: Number.isFinite(unitPrice) && unitPrice > 0 ? unitPrice : null,
      detail: `${bedroomLabel} ${bedroomCount === 1 ? 'bedroom' : 'bedrooms'}`
    };
  }

  if (service.id === 'new-house-cleaning') {
    return {
    service,
    price: Number.isFinite(unitPrice) && unitPrice > 0 ? unitPrice : null,
    detail: ''
    };
  }

  const quantityInput = serviceList.querySelector(`[data-service-control="${service.id}"]`);
  const qty = Math.max(1, Math.min(99, Number(quantityInput?.value || 1)));
  if (quantityInput) quantityInput.value = qty;
  return {
    service,
    price: Number.isFinite(unitPrice) && unitPrice > 0 ? unitPrice * qty : null,
    detail: `${qty} ${service.unitLabel}${qty > 1 ? 's' : ''}`
  };
}

function getSelectedServices() {
  return services.map(getServiceSelection).filter(Boolean);
}

function getInvoiceTotals() {
  const selected = getSelectedServices();
  const total = selected.reduce((sum, item) => sum + (Number.isFinite(item.price) ? item.price : 0), 0);
  const discountValue = getDiscountValue();
  const final = Math.max(total - discountValue, 0);
  return { selected, total, discountValue, final };
}

function updateInvoicePreview() {
  const { selected, total, discountValue, final } = getInvoiceTotals();

  invoiceCustomerPreviewEl.textContent = customerNameEl.value.trim() || '—';
  invoicePhonePreviewEl.textContent = mobileNumberEl.value.trim() || '—';
  invoiceLocationPreviewEl.textContent = areaLocationEl.value.trim() || '—';
  invoiceNoPreviewEl.textContent = invoiceNumberEl.textContent || '—';
  invoiceDatePreviewEl.textContent = invoiceDateEl.textContent || formatDate(new Date());
  invoiceTotalPreviewEl.textContent = `₹${total}`;
  invoiceDiscountPreviewEl.textContent = `₹${discountValue}`;
  invoiceFinalPreviewEl.textContent = `₹${final}`;

  if (selected.length === 0) {
    invoiceItemsPreviewEl.innerHTML = '<div class="invoice-empty">No services selected</div>';
  } else {
    invoiceItemsPreviewEl.innerHTML = selected
      .map((item, index) => {
        const detailText = item.detail ? ` (${item.detail})` : '';
        const priceText = Number.isFinite(item.price) ? `₹${item.price}` : 'Enter amount';
        return `
          <div class="invoice-table-row">
            <span>${index + 1}</span>
            <span>${item.service.name}${detailText}</span>
            <strong>${priceText}</strong>
          </div>`;
      })
      .join('');
  }
}

function updateSummary() {
  const { selected, total, discountValue, final } = getInvoiceTotals();

  summaryCustomerEl.textContent = customerNameEl.value.trim() || '—';
  summaryMobileEl.textContent = mobileNumberEl.value.trim() || '—';
  summaryLocationEl.textContent = areaLocationEl.value.trim() || '—';

  if (selected.length === 0) {
    selectedServices.innerHTML = '<span>No services selected</span>';
  } else {
    selectedServices.innerHTML = selected
      .map((item) => {
        const detailText = item.detail ? ` (${item.detail})` : '';
        const priceText = Number.isFinite(item.price) ? `₹${item.price}` : 'Enter amount';
        return `
          <div class="summary-service-row">
            <div>
              <strong>${item.service.name}</strong> — ${priceText}${detailText}
            </div>
            <button type="button" class="remove-service-btn" data-remove-service="${item.service.id}">Delete</button>
          </div>`;
      })
      .join('');
  }

  document.querySelectorAll('[data-price-label-for]').forEach((label) => {
    const serviceId = label.getAttribute('data-price-label-for');
    const priceInput = serviceList.querySelector(`[data-service-price="${serviceId}"]`);
    const quantityInput = serviceList.querySelector(`[data-service-control="${serviceId}"]`);
    const unitPrice = Number(priceInput?.value);
    const quantity = Number(quantityInput?.value || 1);
    label.textContent = Number.isFinite(unitPrice) && unitPrice > 0
      ? `₹${unitPrice * (serviceId === 'bedroom-package' ? 1 : quantity)}`
      : 'Enter amount';
  });

  totalAmountEl.textContent = `₹${total}`;
  if (discountValue > 0) {
    discountRowEl.classList.remove('hidden');
    discountAmountEl.textContent = `₹${discountValue}`;
  } else {
    discountRowEl.classList.add('hidden');
  }
  finalAmountEl.textContent = `₹${final}`;
  updateInvoicePreview();
}

function generateInvoiceNumber() {
  const date = new Date();
  const stamp = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
  const random = Math.floor(1000 + Math.random() * 9000);
  return `INV-${stamp}-${random}`;
}

function formatDate(date) {
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

function formatCurrency(value) {
  const amount = Number(value);
  return `₹${Number.isFinite(amount) ? amount.toLocaleString('en-IN') : '0'}`;
}

function getIsoDate(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function ensureInvoiceMetadata() {
  if (currentInvoiceDate) return;
  const now = new Date();
  currentInvoiceDate = getIsoDate(now);
  invoiceNumberEl.textContent = generateInvoiceNumber();
  invoiceDateEl.textContent = formatDate(now);
}

function validateCurrentBill() {
  const selected = getSelectedServices();
  if (!customerNameEl.value.trim()) {
    alert('Please enter the customer name.');
    return null;
  }

  if (selected.length === 0) {
    alert('Please select at least one service.');
    return null;
  }

  if (selected.some((item) => !Number.isFinite(item.price) || item.price <= 0)) {
    alert('Please enter an amount greater than ₹0 for each selected service.');
    return null;
  }

  return selected;
}

function generateBill() {
  const selected = validateCurrentBill();
  if (!selected) return;
  ensureInvoiceMetadata();

  updateSummary();
  alert(`Bill generated for ${customerNameEl.value.trim()} with ${selected.length} service(s).`);
}

function getBillPayload(selected) {
  const billServices = selected.map(({ service }) => {
    const priceInput = serviceList.querySelector(`[data-service-price="${service.id}"]`);
    const bedroomSelect = serviceList.querySelector(`[data-bedroom-count-for="${service.id}"]`);
    const quantityInput = serviceList.querySelector(`[data-service-control="${service.id}"]`);
    const quantity = bedroomSelect
      ? Number(bedroomSelect.value)
      : quantityInput
        ? Number(quantityInput.value)
        : 1;
    return { id: service.id, quantity, unitPrice: Number(priceInput.value) };
  });

  return {
    invoiceNumber: invoiceNumberEl.textContent,
    invoiceDate: currentInvoiceDate,
    customerName: customerNameEl.value.trim(),
    customerPhone: mobileNumberEl.value.trim(),
    areaLocation: areaLocationEl.value.trim(),
    discount: getDiscountValue(),
    services: billServices,
  };
}

function getResponseError(result, fallback) {
  return typeof result === 'object' && result !== null && typeof result.error === 'string'
    ? result.error
    : fallback;
}

async function loadSavedBills() {
  savedBillsStatusEl.textContent = 'Loading saved bills…';
  try {
    const response = await fetch('/api/admin/bills', { cache: 'no-store' });
    const result = await response.json();
    if (!response.ok) throw new Error(getResponseError(result, 'Could not load saved bills.'));
    if (!Array.isArray(result.bills)) throw new Error('The saved bills response was invalid.');
    renderSavedBills(result.bills);
    savedBillsStatusEl.textContent = `${result.bills.length} saved bill${result.bills.length === 1 ? '' : 's'}`;
  } catch (error) {
    savedBillsListEl.replaceChildren();
    savedBillsStatusEl.textContent = error instanceof Error ? error.message : 'Could not load saved bills.';
  }
}

function renderSavedBills(bills) {
  if (bills.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'saved-bills-status';
    empty.textContent = 'No bills saved yet.';
    savedBillsListEl.replaceChildren(empty);
    return;
  }

  const rows = bills.map((bill) => {
    const row = document.createElement('article');
    row.className = 'saved-bill-row';

    const info = document.createElement('div');
    info.className = 'saved-bill-info';
    const title = document.createElement('strong');
    title.textContent = `${bill.invoiceNumber} · ${bill.customerName}`;
    const details = document.createElement('span');
    details.textContent = `${formatDate(new Date(`${bill.invoiceDate}T00:00:00`))} · ${formatCurrency(bill.finalAmount)}`;
    info.append(title, details);

    const actions = document.createElement('div');
    actions.className = 'saved-bill-actions';
    const editButton = document.createElement('button');
    editButton.className = 'secondary';
    editButton.type = 'button';
    editButton.textContent = 'Edit';
    editButton.addEventListener('click', () => loadBillForEditing(bill));
    const deleteButton = document.createElement('button');
    deleteButton.className = 'danger';
    deleteButton.type = 'button';
    deleteButton.textContent = 'Delete';
    deleteButton.addEventListener('click', () => deleteSavedBill(bill));
    actions.append(editButton, deleteButton);
    row.append(info, actions);
    return row;
  });
  savedBillsListEl.replaceChildren(...rows);
}

async function saveCurrentBill() {
  const selected = validateCurrentBill();
  if (!selected) return;
  ensureInvoiceMetadata();
  updateSummary();

  saveBillBtn.disabled = true;
  billActionStatusEl.textContent = editingBillId ? 'Saving changes…' : 'Saving bill…';
  try {
    const response = await fetch(editingBillId ? `/api/admin/bills?id=${encodeURIComponent(editingBillId)}` : '/api/admin/bills', {
      method: editingBillId ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(getBillPayload(selected)),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(getResponseError(result, 'Could not save this bill.'));
    if (typeof result.id !== 'string') throw new Error('The server did not return a bill ID.');
    editingBillId = result.id;
    saveBillBtn.textContent = 'Save Changes';
    billActionStatusEl.textContent = `Bill ${invoiceNumberEl.textContent} saved.`;
    await loadSavedBills();
  } catch (error) {
    billActionStatusEl.textContent = error instanceof Error ? error.message : 'Could not save this bill.';
  } finally {
    saveBillBtn.disabled = false;
  }
}

function loadBillForEditing(bill) {
  const hasCurrentDetails = customerNameEl.value.trim() || getSelectedServices().length > 0;
  if (hasCurrentDetails && !confirm('Discard the current form and edit this saved bill?')) return;

  customerNameEl.value = bill.customerName;
  mobileNumberEl.value = bill.customerPhone;
  areaLocationEl.value = bill.areaLocation;
  discountInputEl.value = String(Number(bill.discount));
  currentInvoiceDate = bill.invoiceDate;
  invoiceNumberEl.textContent = bill.invoiceNumber;
  invoiceDateEl.textContent = formatDate(new Date(`${currentInvoiceDate}T00:00:00`));

  serviceList.querySelectorAll('input[type="checkbox"][data-service-id]').forEach((checkbox) => {
    checkbox.checked = false;
  });
  serviceList.querySelectorAll('[data-service-price]').forEach((input) => {
    input.value = '';
  });
  serviceList.querySelectorAll('[data-service-control]').forEach((input) => {
    input.value = '1';
  });
  serviceList.querySelectorAll('[data-bedroom-count-for]').forEach((select) => {
    select.value = '1';
  });

  for (const item of bill.services) {
    const checkbox = serviceList.querySelector(`input[type="checkbox"][data-service-id="${item.id}"]`);
    const priceInput = serviceList.querySelector(`[data-service-price="${item.id}"]`);
    if (!checkbox || !priceInput) continue;
    checkbox.checked = true;
    priceInput.value = String(item.unitPrice);
    const bedroomSelect = serviceList.querySelector(`[data-bedroom-count-for="${item.id}"]`);
    const quantityInput = serviceList.querySelector(`[data-service-control="${item.id}"]`);
    if (bedroomSelect) bedroomSelect.value = String(item.quantity);
    if (quantityInput) quantityInput.value = String(item.quantity);
  }

  editingBillId = bill.id;
  saveBillBtn.textContent = 'Save Changes';
  billActionStatusEl.textContent = `Editing ${bill.invoiceNumber}.`;
  updateSummary();
  customerNameEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function startNewBill() {
  const hasCurrentDetails = customerNameEl.value.trim() || getSelectedServices().length > 0;
  if (hasCurrentDetails && !confirm('Discard the current form and start a new bill?')) return;

  resetBillForm();
}

function resetBillForm() {
  editingBillId = '';
  currentInvoiceDate = '';
  customerNameEl.value = '';
  mobileNumberEl.value = '';
  areaLocationEl.value = '';
  discountInputEl.value = '';
  invoiceNumberEl.textContent = '—';
  invoiceDateEl.textContent = '—';
  serviceList.querySelectorAll('input[type="checkbox"][data-service-id]').forEach((checkbox) => {
    checkbox.checked = false;
  });
  serviceList.querySelectorAll('[data-service-price]').forEach((input) => {
    input.value = '';
  });
  serviceList.querySelectorAll('[data-service-control]').forEach((input) => {
    input.value = '1';
  });
  serviceList.querySelectorAll('[data-bedroom-count-for]').forEach((select) => {
    select.value = '1';
  });
  saveBillBtn.textContent = 'Save Bill';
  billActionStatusEl.textContent = 'New bill started.';
  updateSummary();
}

async function deleteSavedBill(bill) {
  if (!confirm(`Permanently delete invoice ${bill.invoiceNumber}? This cannot be undone.`)) return;
  billActionStatusEl.textContent = `Deleting ${bill.invoiceNumber}…`;
  try {
    const response = await fetch(`/api/admin/bills?id=${encodeURIComponent(bill.id)}`, { method: 'DELETE' });
    const result = await response.json();
    if (!response.ok) throw new Error(getResponseError(result, 'Could not delete this bill.'));
    if (editingBillId === bill.id) resetBillForm();
    billActionStatusEl.textContent = `Invoice ${bill.invoiceNumber} permanently deleted.`;
    await loadSavedBills();
  } catch (error) {
    billActionStatusEl.textContent = error instanceof Error ? error.message : 'Could not delete this bill.';
  }
}

async function downloadPdf() {
  const { selected } = getInvoiceTotals();
  if (selected.length === 0) {
    alert('Please select at least one service to generate the PDF.');
    return;
  }

  if (selected.some((item) => !Number.isFinite(item.price) || item.price <= 0)) {
    alert('Please enter an amount greater than ₹0 for each selected service.');
    return;
  }

  const pdfLibrary = window.jspdf;
  if (!pdfLibrary?.jsPDF || typeof window.html2canvas !== 'function') {
    billActionStatusEl.textContent = 'PDF tools could not load. Refresh the page or use Print Bill.';
    return;
  }

  ensureInvoiceMetadata();
  updateSummary();
  downloadPdfBtn.disabled = true;
  billActionStatusEl.textContent = 'Preparing invoice PDF…';

  try {
    if (document.fonts?.ready) await document.fonts.ready;
    const canvas = await window.html2canvas(invoicePreviewEl, {
      backgroundColor: '#ffffff',
      scale: 2,
      useCORS: true,
    });
    if (canvas.width === 0 || canvas.height === 0) throw new Error('Invoice preview is empty.');

    const pdf = new pdfLibrary.jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const margin = 10;
    const pageWidth = pdf.internal.pageSize.getWidth() - margin * 2;
    const pageHeight = pdf.internal.pageSize.getHeight() - margin * 2;
    const pixelsPerMm = canvas.width / pageWidth;
    const sliceHeight = Math.floor(pageHeight * pixelsPerMm);

    for (let offset = 0; offset < canvas.height; offset += sliceHeight) {
      const currentSliceHeight = Math.min(sliceHeight, canvas.height - offset);
      const pageCanvas = document.createElement('canvas');
      pageCanvas.width = canvas.width;
      pageCanvas.height = currentSliceHeight;
      const context = pageCanvas.getContext('2d');
      if (!context) throw new Error('Could not render the invoice PDF.');
      context.drawImage(canvas, 0, offset, canvas.width, currentSliceHeight, 0, 0, canvas.width, currentSliceHeight);

      if (offset > 0) pdf.addPage();
      pdf.addImage(
        pageCanvas.toDataURL('image/png'),
        'PNG',
        margin,
        margin,
        pageWidth,
        currentSliceHeight / pixelsPerMm,
      );
    }

    const invoiceNumber = invoiceNumberEl.textContent?.trim() || 'HouseReFix-Invoice';
    pdf.save(`${invoiceNumber.replace(/[^a-zA-Z0-9._-]/g, '-')}.pdf`);
    billActionStatusEl.textContent = 'Invoice PDF downloaded.';
  } catch {
    console.error('[admin-billing] Invoice PDF generation failed.');
    billActionStatusEl.textContent = 'Could not create the PDF. Please try again or use Print Bill.';
  } finally {
    downloadPdfBtn.disabled = false;
  }
}

[customerNameEl, mobileNumberEl, areaLocationEl, discountInputEl].forEach((element) => {
  element.addEventListener('input', updateSummary);
});

serviceList.addEventListener('change', (event) => {
  if (event.target.matches('[data-service-id], [data-service-control], [data-bedroom-count-for], [data-service-price]')) {
    updateSummary();
  }
});

serviceList.addEventListener('input', (event) => {
  if (event.target.matches('[data-service-control], [data-service-price]')) {
    updateSummary();
  }
});

serviceList.addEventListener('click', (event) => {
  const addToCartButton = event.target.closest('[data-add-cart]');
  if (addToCartButton) {
    const serviceId = addToCartButton.getAttribute('data-add-cart');
    const checkbox = serviceList.querySelector(`[data-service-id="${serviceId}"]`);
    if (checkbox) {
      checkbox.checked = !checkbox.checked;
    }
    updateSummary();
    return;
  }

  const qtyButton = event.target.closest('[data-qty-action]');
  if (qtyButton) {
    const serviceId = qtyButton.getAttribute('data-service-id');
    const action = qtyButton.getAttribute('data-qty-action');
    const input = serviceList.querySelector(`[data-service-control="${serviceId}"]`);
    if (!input) return;

    const min = Number(input.min || 1);
    const max = Number(input.max || 99);
    let value = Number(input.value || min);

    if (action === 'decrease') {
      value = Math.max(min, value - 1);
    } else if (action === 'increase') {
      value = Math.min(max, value + 1);
    }

    input.value = value;
    updateSummary();
  }
});

selectedServices.addEventListener('click', (event) => {
  const removeButton = event.target.closest('[data-remove-service]');
  if (!removeButton) return;

  const serviceId = removeButton.getAttribute('data-remove-service');
  const checkbox = serviceList.querySelector(`[data-service-id="${serviceId}"]`);
  if (checkbox) {
    checkbox.checked = false;
  }
  updateSummary();
});

generateBillBtn.addEventListener('click', generateBill);
saveBillBtn.addEventListener('click', saveCurrentBill);
newBillBtn.addEventListener('click', startNewBill);
refreshBillsBtn.addEventListener('click', loadSavedBills);
downloadPdfBtn.addEventListener('click', () => downloadPdf());
printBillBtn.addEventListener('click', () => window.print());

renderServices();
updateSummary();
loadSavedBills();
