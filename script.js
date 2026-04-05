const form = document.getElementById("invoiceForm");
const lineItemsBody = document.getElementById("lineItemsBody");
const previewItemsBody = document.getElementById("previewItemsBody");
const logoInput = document.getElementById("logoInput");
const previewLogo = document.getElementById("previewLogo");
const logoThumb = document.getElementById("logoThumb");
const logoPlaceholder = document.getElementById("logoPlaceholder");
const logoStatus = document.getElementById("logoStatus");
const downloadPdfButton = document.getElementById("downloadPdf");

const textBindings = [
  ["invoiceTitle", "previewInvoiceTitle", "Invoice"],
  ["companyName", "previewCompanyName", "Your Company"],
  ["invoiceNumber", "previewInvoiceNumber", "INV-1001"],
  ["paymentTerms", "previewPaymentTerms", "Due on receipt"],
];

const dateBindings = [
  ["issueDate", "previewIssueDate"],
  ["dueDate", "previewDueDate"],
];

let logoDataUrl = "";

function todayISO() {
  return new Date().toISOString().split("T")[0];
}

function plusDaysISO(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().split("T")[0];
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function numberValue(inputId) {
  return Number.parseFloat(document.getElementById(inputId).value) || 0;
}

function formatMoney(value) {
  const currency = document.getElementById("currency").value || "USD";

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function formatDate(value) {
  if (!value) {
    return "Not set";
  }

  const parsed = new Date(`${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return parsed.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function setTextContent(targetId, value, fallback) {
  document.getElementById(targetId).textContent = value.trim() || fallback;
}

function setRichText(targetId, lines, fallback) {
  const target = document.getElementById(targetId);
  const filtered = lines.filter(Boolean);

  if (filtered.length === 0) {
    target.textContent = fallback;
    target.classList.add("muted");
    return;
  }

  target.innerHTML = filtered.map((line) => escapeHtml(line)).join("<br>");
  target.classList.remove("muted");
}

function getCompanySubline() {
  const parts = [
    document.getElementById("companyEmail").value.trim(),
    document.getElementById("companyPhone").value.trim(),
    document.getElementById("companyWebsite").value.trim(),
  ].filter(Boolean);

  return parts.length > 0
    ? parts.join("  |  ")
    : "Add your business contact details.";
}

function syncLogoPresentation() {
  if (logoDataUrl) {
    previewLogo.src = logoDataUrl;
    previewLogo.classList.remove("hidden");
    logoThumb.src = logoDataUrl;
    logoThumb.classList.remove("hidden");
    logoPlaceholder.classList.add("hidden");
    return;
  }

  previewLogo.src = "";
  previewLogo.classList.add("hidden");
  logoThumb.src = "";
  logoThumb.classList.add("hidden");
  logoPlaceholder.classList.remove("hidden");
}

function getLineItems() {
  return Array.from(lineItemsBody.querySelectorAll("tr")).map((row, index) => {
    const description =
      row.querySelector(".item-description").value.trim() || `Item ${index + 1}`;
    const quantity = Number.parseFloat(row.querySelector(".item-qty").value) || 0;
    const rate = Number.parseFloat(row.querySelector(".item-rate").value) || 0;

    return {
      description,
      quantity,
      rate,
      amount: quantity * rate,
    };
  });
}

function getInvoiceData() {
  const items = getLineItems();
  const subtotal = items.reduce((sum, item) => sum + item.amount, 0);
  const taxRate = numberValue("taxRate");
  const taxAmount = subtotal * (taxRate / 100);
  const shipping = numberValue("shipping");
  const discount = numberValue("discount");
  const total = subtotal + taxAmount + shipping - discount;

  const companyName = document.getElementById("companyName").value.trim();
  const clientName = document.getElementById("clientName").value.trim();
  const clientCompany = document.getElementById("clientCompany").value.trim();

  return {
    invoiceTitle: document.getElementById("invoiceTitle").value.trim() || "Invoice",
    invoiceNumber:
      document.getElementById("invoiceNumber").value.trim() || "INV-1001",
    poNumber: document.getElementById("poNumber").value.trim() || "Not set",
    issueDate: formatDate(document.getElementById("issueDate").value),
    dueDate: formatDate(document.getElementById("dueDate").value),
    paymentTerms:
      document.getElementById("paymentTerms").value.trim() || "Due on receipt",
    currency: document.getElementById("currency").value || "USD",
    companyName: companyName || "Your Company",
    clientName: clientName || clientCompany || "Client Name",
    fromLines: [
      document.getElementById("companyAddress").value.trim(),
      document.getElementById("companyEmail").value.trim(),
      document.getElementById("companyPhone").value.trim(),
      document.getElementById("companyWebsite").value.trim(),
      document.getElementById("companyTaxId").value.trim()
        ? `Tax ID: ${document.getElementById("companyTaxId").value.trim()}`
        : "",
    ].filter(Boolean),
    clientLines: [
      clientCompany && clientCompany !== clientName ? clientCompany : "",
      document.getElementById("clientAddress").value.trim(),
      document.getElementById("clientEmail").value.trim(),
      document.getElementById("clientPhone").value.trim(),
    ].filter(Boolean),
    notes: document.getElementById("notes").value.trim(),
    paymentInstructions:
      document.getElementById("paymentInstructions").value.trim(),
    items,
    taxRate,
    subtotal,
    taxAmount,
    shipping,
    discount,
    total,
    logoDataUrl,
  };
}

function updatePartyBlocks() {
  const data = getInvoiceData();

  setTextContent("previewFromName", data.companyName, "Your Company");
  setRichText(
    "previewFromDetails",
    data.fromLines,
    "Add your business information.",
  );
  setTextContent("previewClientName", data.clientName, "Client Name");
  setRichText(
    "previewClientDetails",
    data.clientLines,
    "Add client information.",
  );
}

function updateNotes() {
  const data = getInvoiceData();

  setRichText("previewNotes", [data.notes], "Add invoice notes.");
  setRichText(
    "previewPaymentInstructions",
    [data.paymentInstructions],
    "Add payment instructions.",
  );
}

function createLineItemRow(values = {}) {
  const row = document.createElement("tr");
  row.innerHTML = `
    <td>
      <input
        class="item-description"
        type="text"
        placeholder="Design services"
        value="${escapeHtml(values.description || "")}"
      />
    </td>
    <td>
      <input
        class="item-qty"
        type="number"
        min="0"
        step="1"
        value="${values.quantity ?? 1}"
      />
    </td>
    <td>
      <input
        class="item-rate"
        type="number"
        min="0"
        step="0.01"
        value="${values.rate ?? 0}"
      />
    </td>
    <td class="item-actions">
      <button class="remove-item" type="button" aria-label="Remove item">
        ×
      </button>
    </td>
  `;

  row.querySelectorAll("input").forEach((input) => {
    input.addEventListener("input", updatePreview);
  });

  row.querySelector(".remove-item").addEventListener("click", () => {
    row.remove();

    if (lineItemsBody.children.length === 0) {
      createLineItemRow();
    }

    updatePreview();
  });

  lineItemsBody.appendChild(row);
}

function updateLineItemsAndTotals() {
  const data = getInvoiceData();
  previewItemsBody.innerHTML = "";

  data.items.forEach((item) => {
    const previewRow = document.createElement("tr");
    previewRow.innerHTML = `
      <td>${escapeHtml(item.description)}</td>
      <td>${item.quantity}</td>
      <td>${formatMoney(item.rate)}</td>
      <td>${formatMoney(item.amount)}</td>
    `;
    previewItemsBody.appendChild(previewRow);
  });

  document.getElementById("previewSubtotal").textContent = formatMoney(
    data.subtotal,
  );
  document.getElementById("previewTax").textContent = formatMoney(data.taxAmount);
  document.getElementById("previewShipping").textContent = formatMoney(
    data.shipping,
  );
  document.getElementById("previewDiscount").textContent = `-${formatMoney(
    data.discount,
  )}`;
  document.getElementById("previewTotal").textContent = formatMoney(data.total);
}

function updatePreview() {
  textBindings.forEach(([sourceId, targetId, fallback]) => {
    setTextContent(targetId, document.getElementById(sourceId).value, fallback);
  });

  dateBindings.forEach(([sourceId, targetId]) => {
    document.getElementById(targetId).textContent = formatDate(
      document.getElementById(sourceId).value,
    );
  });

  setTextContent(
    "previewPoNumber",
    document.getElementById("poNumber").value,
    "Not set",
  );
  document.getElementById("previewCompanySubline").textContent = getCompanySubline();

  updatePartyBlocks();
  updateNotes();
  updateLineItemsAndTotals();
}

function resetInvoice() {
  form.reset();
  lineItemsBody.innerHTML = "";
  previewItemsBody.innerHTML = "";
  logoDataUrl = "";
  syncLogoPresentation();
  logoStatus.textContent = "No logo uploaded yet.";

  document.getElementById("issueDate").value = todayISO();
  document.getElementById("dueDate").value = plusDaysISO(14);
  document.getElementById("invoiceNumber").value = "INV-1001";
  document.getElementById("paymentTerms").value = "Due on receipt";
  document.getElementById("invoiceTitle").value = "Invoice";
  document.getElementById("currency").value = "USD";
  document.getElementById("taxRate").value = "0";
  document.getElementById("shipping").value = "0";
  document.getElementById("discount").value = "0";

  createLineItemRow({
    description: "Creative services",
    quantity: 1,
    rate: 0,
  });

  updatePreview();
}

function chunkText(text, maxLength = 90) {
  if (!text) {
    return [];
  }

  return text
    .split(/\r?\n/)
    .flatMap((line) => {
      const trimmed = line.trim();

      if (!trimmed) {
        return [""];
      }

      const words = trimmed.split(/\s+/);
      const lines = [];
      let currentLine = "";

      words.forEach((word) => {
        const nextLine = currentLine ? `${currentLine} ${word}` : word;
        if (nextLine.length > maxLength && currentLine) {
          lines.push(currentLine);
          currentLine = word;
        } else {
          currentLine = nextLine;
        }
      });

      if (currentLine) {
        lines.push(currentLine);
      }

      return lines;
    });
}

function drawMultilineText(ctx, textLines, x, y, options = {}) {
  const {
    lineHeight = 26,
    color = "#182321",
    font = "28px 'Avenir Next', 'Segoe UI', sans-serif",
    maxLines = Number.POSITIVE_INFINITY,
  } = options;

  ctx.save();
  ctx.fillStyle = color;
  ctx.font = font;

  let currentY = y;
  textLines.slice(0, maxLines).forEach((line) => {
    ctx.fillText(line || " ", x, currentY);
    currentY += lineHeight;
  });
  ctx.restore();

  return currentY;
}

function roundedRect(ctx, x, y, width, height, radius) {
  const safeRadius = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + safeRadius, y);
  ctx.arcTo(x + width, y, x + width, y + height, safeRadius);
  ctx.arcTo(x + width, y + height, x, y + height, safeRadius);
  ctx.arcTo(x, y + height, x, y, safeRadius);
  ctx.arcTo(x, y, x + width, y, safeRadius);
  ctx.closePath();
}

function estimateInvoiceCanvasHeight(data) {
  const noteLines = chunkText(data.notes, 65).length || 2;
  const paymentLines = chunkText(data.paymentInstructions, 65).length || 2;
  const fromLines = Math.max(data.fromLines.length, 3);
  const clientLines = Math.max(data.clientLines.length, 3);
  const tableRows = Math.max(data.items.length, 1);

  return Math.max(
    1700,
    860 +
      tableRows * 54 +
      (noteLines + paymentLines + fromLines + clientLines) * 24,
  );
}

function loadImage(source) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Unable to load image."));
    image.src = source;
  });
}

async function normalizeLogoDataUrl() {
  if (!logoDataUrl) {
    return "";
  }

  const image = await loadImage(logoDataUrl);
  const canvas = document.createElement("canvas");
  const size = 220;
  canvas.width = size;
  canvas.height = size;

  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, size, size);

  const scale = Math.min(size / image.width, size / image.height);
  const drawWidth = image.width * scale;
  const drawHeight = image.height * scale;
  const x = (size - drawWidth) / 2;
  const y = (size - drawHeight) / 2;

  ctx.drawImage(image, x, y, drawWidth, drawHeight);
  return canvas.toDataURL("image/jpeg", 0.92);
}

async function renderInvoiceCanvas(data) {
  const width = 1275;
  const height = estimateInvoiceCanvasHeight(data);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "#0f6c5b";
  ctx.fillRect(0, 0, width, 18);

  const margin = 72;
  let currentY = 84;

  const safeLogoDataUrl = data.logoDataUrl ? await normalizeLogoDataUrl() : "";
  if (safeLogoDataUrl) {
    const logo = await loadImage(safeLogoDataUrl);
    roundedRect(ctx, margin, currentY, 110, 110, 26);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = "#f7f3ed";
    ctx.fillRect(margin, currentY, 110, 110);
    ctx.drawImage(logo, margin, currentY, 110, 110);
    ctx.restore();
  }

  const titleX = safeLogoDataUrl ? margin + 138 : margin;
  ctx.fillStyle = "#0f6c5b";
  ctx.font = "600 18px 'Avenir Next', 'Segoe UI', sans-serif";
  ctx.fillText(data.invoiceTitle.toUpperCase(), titleX, currentY + 26);

  ctx.fillStyle = "#182321";
  ctx.font = "700 40px 'Iowan Old Style', 'Palatino Linotype', serif";
  ctx.fillText(data.companyName, titleX, currentY + 74);

  roundedRect(ctx, width - margin - 280, currentY - 4, 280, 170, 28);
  ctx.fillStyle = "#f6f1e8";
  ctx.fill();
  ctx.strokeStyle = "#e3dbcf";
  ctx.stroke();

  const metaX = width - margin - 248;
  let metaY = currentY + 28;
  [
    ["Invoice #", data.invoiceNumber],
    ["Issue Date", data.issueDate],
    ["Due Date", data.dueDate],
    ["PO Number", data.poNumber],
    ["Terms", data.paymentTerms],
  ].forEach(([label, value]) => {
    ctx.fillStyle = "#6b736f";
    ctx.font = "600 14px 'Avenir Next', 'Segoe UI', sans-serif";
    ctx.fillText(label, metaX, metaY);
    ctx.fillStyle = "#182321";
    ctx.font = "700 16px 'Avenir Next', 'Segoe UI', sans-serif";
    ctx.fillText(value, metaX + 110, metaY);
    metaY += 28;
  });

  currentY += 182;
  ctx.strokeStyle = "#e7e0d7";
  ctx.beginPath();
  ctx.moveTo(margin, currentY);
  ctx.lineTo(width - margin, currentY);
  ctx.stroke();

  currentY += 44;
  const columnGap = 44;
  const sectionWidth = (width - margin * 2 - columnGap) / 2;

  roundedRect(ctx, margin, currentY, sectionWidth, 170, 24);
  ctx.fillStyle = "#faf7f1";
  ctx.fill();
  ctx.strokeStyle = "#eee6da";
  ctx.stroke();

  roundedRect(ctx, margin + sectionWidth + columnGap, currentY, sectionWidth, 170, 24);
  ctx.fillStyle = "#faf7f1";
  ctx.fill();
  ctx.strokeStyle = "#eee6da";
  ctx.stroke();

  ctx.fillStyle = "#6b736f";
  ctx.font = "600 15px 'Avenir Next', 'Segoe UI', sans-serif";
  ctx.fillText("FROM", margin + 24, currentY + 32);
  ctx.fillText("BILL TO", margin + sectionWidth + columnGap + 24, currentY + 32);

  ctx.fillStyle = "#182321";
  ctx.font = "700 26px 'Iowan Old Style', 'Palatino Linotype', serif";
  ctx.fillText(data.companyName, margin + 24, currentY + 68);
  ctx.fillText(data.clientName, margin + sectionWidth + columnGap + 24, currentY + 68);

  drawMultilineText(ctx, data.fromLines, margin + 24, currentY + 102, {
    font: "16px 'Avenir Next', 'Segoe UI', sans-serif",
    lineHeight: 24,
    color: "#42504b",
    maxLines: 4,
  });
  drawMultilineText(
    ctx,
    data.clientLines,
    margin + sectionWidth + columnGap + 24,
    currentY + 102,
    {
      font: "16px 'Avenir Next', 'Segoe UI', sans-serif",
      lineHeight: 24,
      color: "#42504b",
      maxLines: 4,
    },
  );

  currentY += 214;

  const tableX = margin;
  const tableWidth = width - margin * 2;
  const headerHeight = 44;
  const rowHeight = 44;
  const descriptionWidth = tableWidth * 0.48;
  const quantityWidth = tableWidth * 0.12;
  const rateWidth = tableWidth * 0.18;
  const amountWidth = tableWidth - descriptionWidth - quantityWidth - rateWidth;

  roundedRect(ctx, tableX, currentY, tableWidth, headerHeight, 18);
  ctx.fillStyle = "#f6f1e8";
  ctx.fill();

  ctx.fillStyle = "#6b736f";
  ctx.font = "700 13px 'Avenir Next', 'Segoe UI', sans-serif";
  ctx.fillText("DESCRIPTION", tableX + 22, currentY + 28);
  ctx.fillText("QTY", tableX + descriptionWidth + 18, currentY + 28);
  ctx.fillText(
    "RATE",
    tableX + descriptionWidth + quantityWidth + 18,
    currentY + 28,
  );
  ctx.fillText(
    "AMOUNT",
    tableX + descriptionWidth + quantityWidth + rateWidth + 18,
    currentY + 28,
  );

  currentY += headerHeight + 8;
  ctx.font = "16px 'Avenir Next', 'Segoe UI', sans-serif";
  data.items.forEach((item) => {
    roundedRect(ctx, tableX, currentY, tableWidth, rowHeight, 14);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.strokeStyle = "#eee6da";
    ctx.stroke();

    ctx.fillStyle = "#182321";
    ctx.fillText(item.description, tableX + 22, currentY + 28);
    ctx.fillText(`${item.quantity}`, tableX + descriptionWidth + 18, currentY + 28);
    ctx.fillText(
      formatMoney(item.rate),
      tableX + descriptionWidth + quantityWidth + 18,
      currentY + 28,
    );
    ctx.fillText(
      formatMoney(item.amount),
      tableX + descriptionWidth + quantityWidth + rateWidth + 18,
      currentY + 28,
    );

    currentY += rowHeight + 8;
  });

  currentY += 24;
  const notesWidth = tableWidth * 0.58;
  const totalsWidth = tableWidth - notesWidth - 26;
  const notesX = margin;
  const totalsX = margin + notesWidth + 26;
  const notesHeight = Math.max(
    170,
    118 +
      chunkText(data.notes, 62).length * 20 +
      chunkText(data.paymentInstructions, 62).length * 20,
  );

  roundedRect(ctx, notesX, currentY, notesWidth, notesHeight, 24);
  ctx.fillStyle = "#faf7f1";
  ctx.fill();
  ctx.strokeStyle = "#eee6da";
  ctx.stroke();

  roundedRect(ctx, totalsX, currentY, totalsWidth, 228, 24);
  ctx.fillStyle = "#f6f1e8";
  ctx.fill();
  ctx.strokeStyle = "#e7dfd2";
  ctx.stroke();

  ctx.fillStyle = "#6b736f";
  ctx.font = "700 14px 'Avenir Next', 'Segoe UI', sans-serif";
  ctx.fillText("NOTES", notesX + 24, currentY + 30);
  ctx.fillText("PAYMENT INSTRUCTIONS", notesX + 24, currentY + 112);

  drawMultilineText(ctx, chunkText(data.notes, 62), notesX + 24, currentY + 58, {
    font: "15px 'Avenir Next', 'Segoe UI', sans-serif",
    lineHeight: 20,
    color: "#42504b",
  });

  drawMultilineText(
    ctx,
    chunkText(data.paymentInstructions, 62),
    notesX + 24,
    currentY + 140,
    {
      font: "15px 'Avenir Next', 'Segoe UI', sans-serif",
      lineHeight: 20,
      color: "#42504b",
    },
  );

  let totalsY = currentY + 38;
  [
    ["Subtotal", formatMoney(data.subtotal)],
    [`Tax (${data.taxRate}%)`, formatMoney(data.taxAmount)],
    ["Shipping", formatMoney(data.shipping)],
    ["Discount", `-${formatMoney(data.discount)}`],
  ].forEach(([label, value]) => {
    ctx.fillStyle = "#6b736f";
    ctx.font = "600 16px 'Avenir Next', 'Segoe UI', sans-serif";
    ctx.fillText(label, totalsX + 24, totalsY);
    ctx.fillStyle = "#182321";
    ctx.font = "700 18px 'Avenir Next', 'Segoe UI', sans-serif";
    ctx.fillText(value, totalsX + totalsWidth - 24 - ctx.measureText(value).width, totalsY);
    totalsY += 34;
  });

  ctx.strokeStyle = "#d9cfbf";
  ctx.beginPath();
  ctx.moveTo(totalsX + 24, totalsY + 8);
  ctx.lineTo(totalsX + totalsWidth - 24, totalsY + 8);
  ctx.stroke();

  totalsY += 44;
  ctx.fillStyle = "#182321";
  ctx.font = "700 26px 'Iowan Old Style', 'Palatino Linotype', serif";
  ctx.fillText("Total", totalsX + 24, totalsY);
  const totalText = formatMoney(data.total);
  ctx.fillText(
    totalText,
    totalsX + totalsWidth - 24 - ctx.measureText(totalText).width,
    totalsY,
  );

  ctx.fillStyle = "#6b736f";
  ctx.font = "600 13px 'Avenir Next', 'Segoe UI', sans-serif";
  ctx.fillText(
    "Generated by Invoice Generator",
    margin,
    canvas.height - 28,
  );

  return canvas;
}

function sliceCanvasToLetterPages(canvas) {
  const pageWidth = 1275;
  const pageHeight = 1650;
  const pages = [];

  for (let offsetY = 0; offsetY < canvas.height; offsetY += pageHeight) {
    const sliceHeight = Math.min(pageHeight, canvas.height - offsetY);
    const pageCanvas = document.createElement("canvas");
    pageCanvas.width = pageWidth;
    pageCanvas.height = pageHeight;

    const ctx = pageCanvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, pageWidth, pageHeight);
    ctx.drawImage(
      canvas,
      0,
      offsetY,
      pageWidth,
      sliceHeight,
      0,
      0,
      pageWidth,
      sliceHeight,
    );

    pages.push(pageCanvas.toDataURL("image/jpeg", 0.92));
  }

  return pages;
}

function dataUrlToUint8Array(dataUrl) {
  const base64 = dataUrl.split(",")[1];
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return bytes;
}

function concatPdfParts(parts) {
  const totalLength = parts.reduce((sum, part) => sum + part.length, 0);
  const combined = new Uint8Array(totalLength);

  let offset = 0;
  parts.forEach((part) => {
    combined.set(part, offset);
    offset += part.length;
  });

  return combined;
}

function buildPdfFromJpegs(jpegDataUrls) {
  const encoder = new TextEncoder();
  const objects = [];
  const pageEntries = [];
  const pageObjectNumbers = [];

  const imageObjects = jpegDataUrls.map((dataUrl) => dataUrlToUint8Array(dataUrl));
  const pageCount = imageObjects.length;

  const catalogObject = 1;
  const pagesObject = 2;
  const firstPageObject = 3;

  objects[catalogObject] = encoder.encode(
    `<< /Type /Catalog /Pages ${pagesObject} 0 R >>`,
  );

  imageObjects.forEach((imageBytes, pageIndex) => {
    const pageObjectNumber = firstPageObject + pageIndex * 3;
    const contentObjectNumber = pageObjectNumber + 1;
    const imageObjectNumber = pageObjectNumber + 2;
    const imageName = `/Im${pageIndex + 1}`;

    pageObjectNumbers.push(pageObjectNumber);

    objects[pageObjectNumber] = encoder.encode(
      `<< /Type /Page /Parent ${pagesObject} 0 R /MediaBox [0 0 612 792] /Resources << /XObject << ${imageName} ${imageObjectNumber} 0 R >> >> /Contents ${contentObjectNumber} 0 R >>`,
    );

    const contentStream = `q\n540 0 0 720 36 36 cm\n${imageName} Do\nQ`;
    objects[contentObjectNumber] = encoder.encode(
      `<< /Length ${contentStream.length} >>\nstream\n${contentStream}\nendstream`,
    );

    const imageHeader = encoder.encode(
      `<< /Type /XObject /Subtype /Image /Width 1275 /Height 1650 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imageBytes.length} >>\nstream\n`,
    );
    const imageFooter = encoder.encode(`\nendstream`);
    objects[imageObjectNumber] = concatPdfParts([imageHeader, imageBytes, imageFooter]);
  });

  pageEntries.push(...pageObjectNumbers.map((objectNumber) => `${objectNumber} 0 R`));
  objects[pagesObject] = encoder.encode(
    `<< /Type /Pages /Kids [${pageEntries.join(" ")}] /Count ${pageCount} >>`,
  );

  const parts = [encoder.encode("%PDF-1.4\n%\xFF\xFF\xFF\xFF\n")];
  const offsets = [0];
  let currentOffset = parts[0].length;

  for (let objectNumber = 1; objectNumber < objects.length; objectNumber += 1) {
    const objectBytes = objects[objectNumber];
    if (!objectBytes) {
      continue;
    }

    offsets[objectNumber] = currentOffset;
    const prefix = encoder.encode(`${objectNumber} 0 obj\n`);
    const suffix = encoder.encode(`\nendobj\n`);
    parts.push(prefix, objectBytes, suffix);
    currentOffset += prefix.length + objectBytes.length + suffix.length;
  }

  const xrefOffset = currentOffset;
  let xref = `xref\n0 ${objects.length}\n0000000000 65535 f \n`;

  for (let objectNumber = 1; objectNumber < objects.length; objectNumber += 1) {
    const offset = offsets[objectNumber] || 0;
    xref += `${String(offset).padStart(10, "0")} 00000 n \n`;
  }

  const trailer =
    `${xref}trailer\n<< /Size ${objects.length} /Root ${catalogObject} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  parts.push(encoder.encode(trailer));

  return new Blob(parts, { type: "application/pdf" });
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

async function downloadInvoicePdf() {
  const originalLabel = downloadPdfButton.textContent;
  downloadPdfButton.disabled = true;
  downloadPdfButton.textContent = "Generating PDF...";

  try {
    const data = getInvoiceData();
    const invoiceCanvas = await renderInvoiceCanvas(data);
    const pageImages = sliceCanvasToLetterPages(invoiceCanvas);
    const pdfBlob = buildPdfFromJpegs(pageImages);
    const fileSafeInvoiceNumber = data.invoiceNumber.replace(/[^a-z0-9_-]+/gi, "-");
    downloadBlob(pdfBlob, `${fileSafeInvoiceNumber || "invoice"}.pdf`);
    downloadPdfButton.textContent = "PDF Downloaded";
  } catch (error) {
    console.error(error);
    downloadPdfButton.textContent = "Download Failed";
  } finally {
    window.setTimeout(() => {
      downloadPdfButton.disabled = false;
      downloadPdfButton.textContent = originalLabel;
    }, 1400);
  }
}

logoInput.addEventListener("change", (event) => {
  const [file] = event.target.files || [];

  if (!file) {
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    logoDataUrl = reader.result;
    syncLogoPresentation();
    logoStatus.textContent = `Loaded: ${file.name}`;
  };
  reader.readAsDataURL(file);
});

document.getElementById("removeLogo").addEventListener("click", () => {
  logoDataUrl = "";
  logoInput.value = "";
  syncLogoPresentation();
  logoStatus.textContent = "No logo uploaded yet.";
});

document.getElementById("addItem").addEventListener("click", () => {
  createLineItemRow({
    description: "",
    quantity: 1,
    rate: 0,
  });
  updatePreview();
});

downloadPdfButton.addEventListener("click", () => {
  downloadInvoicePdf();
});

document.getElementById("resetInvoice").addEventListener("click", resetInvoice);

form.addEventListener("input", updatePreview);
form.addEventListener("change", updatePreview);

resetInvoice();
