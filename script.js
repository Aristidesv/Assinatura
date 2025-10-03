let pdfDoc = null;
let pdfBytes = null;
let signatureEl = document.getElementById("signature");
let pdfCanvas = document.getElementById("pdfCanvas");
let signaturePos = {x: 50, y: 50};
let scale = 1;

// Carregar PDF e renderizar primeira página
document.getElementById("pdfFile").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  pdfBytes = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({data: pdfBytes});
  pdfDoc = await loadingTask.promise;
  const page = await pdfDoc.getPage(1);
  scale = 1.2;
  const viewport = page.getViewport({scale});
  const context = pdfCanvas.getContext("2d");
  pdfCanvas.width = viewport.width;
  pdfCanvas.height = viewport.height;
  await page.render({canvasContext: context, viewport: viewport}).promise;
});

// Criar assinatura
function placeSignature() {
  const text = document.getElementById("signatureText").value;
  const fontSize = document.getElementById("fontSize").value;
  if (!text) {
    alert("Digite sua assinatura!");
    return;
  }
  signatureEl.textContent = text;
  signatureEl.style.fontSize = fontSize + "px";
  signatureEl.style.display = "block";
  signatureEl.style.left = "50px";
  signatureEl.style.top = "50px";
}

// Arrastar assinatura (desktop + mobile)
let offsetX, offsetY;
function startDrag(e) {
  e.preventDefault();
  const rect = signatureEl.getBoundingClientRect();
  offsetX = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left;
  offsetY = (e.touches ? e.touches[0].clientY : e.clientY) - rect.top;
  document.addEventListener("mousemove", onDrag);
  document.addEventListener("touchmove", onDrag, {passive: false});
  document.addEventListener("mouseup", endDrag);
  document.addEventListener("touchend", endDrag);
}

function onDrag(e) {
  e.preventDefault();
  const rect = pdfCanvas.getBoundingClientRect();
  const x = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left - offsetX;
  const y = (e.touches ? e.touches[0].clientY : e.clientY) - rect.top - offsetY;
  signatureEl.style.left = x + "px";
  signatureEl.style.top = y + "px";
  signaturePos.x = x / scale;
  signaturePos.y = (pdfCanvas.height - y - 20) / scale;
}

function endDrag() {
  document.removeEventListener("mousemove", onDrag);
  document.removeEventListener("touchmove", onDrag);
  document.removeEventListener("mouseup", endDrag);
  document.removeEventListener("touchend", endDrag);
}

signatureEl.addEventListener("mousedown", startDrag);
signatureEl.addEventListener("touchstart", startDrag);

// Gerar PDF assinado
async function generateSignedPDF() {
  if (!pdfBytes || signatureEl.style.display === "none") {
    alert("Selecione um PDF e adicione a assinatura!");
    return;
  }

  const pdfDocLib = await PDFLib.PDFDocument.load(pdfBytes);
  const pages = pdfDocLib.getPages();
  const firstPage = pages[0];

  const fontName = document.getElementById("fontSelector").value;
  const fontSize = parseInt(document.getElementById("fontSize").value);
  const font = await pdfDocLib.embedFont(PDFLib.StandardFonts[fontName]);
  firstPage.drawText(signatureEl.textContent, {
    x: signaturePos.x,
    y: signaturePos.y,
    size: fontSize,
    font: font,
    color: PDFLib.rgb(0, 0, 0),
  });

  const signedPdfBytes = await pdfDocLib.save();
  const blob = new Blob([signedPdfBytes], {type: "application/pdf"});
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "assinado.pdf";
  link.click();
}