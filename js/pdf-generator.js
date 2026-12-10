/* ===== PDF GENERATOR MODULE - Using jsPDF ===== */
const PDFGen = {
  _loadLogo() {
    if (typeof PDF_LOGO_DATA === 'string' && PDF_LOGO_DATA.startsWith('data:image/')) {
      return Promise.resolve(PDF_LOGO_DATA);
    }
    return new Promise(resolve => {
      let settled = false;
      const finish = value => {
        if (settled) return;
        settled = true;
        resolve(value);
      };
      const timeout = setTimeout(() => finish(null), 10000);
      const visibleLogo = document.querySelector('img.brand-logo');
      if (visibleLogo && visibleLogo.complete && visibleLogo.naturalWidth > 0) {
        clearTimeout(timeout);
        finish(visibleLogo);
        return;
      }
      const img = new Image();
      img.onload = () => {
        clearTimeout(timeout);
        finish(img);
      };
      img.onerror = () => {
        clearTimeout(timeout);
        finish(null);
      };
      img.src = 'assets/logo-ronaltech-exact.png';
    });
  },

  async generateTicket(orderId) {
    const o = DB.getOrderById(orderId);
    const s = DB.getSettings();
    if (!o) return Toast.show('No se encontró la orden seleccionada', 'error');
    if (!window.jspdf || typeof window.jspdf.jsPDF !== 'function') {
      return Toast.show('No se pudo cargar el generador PDF. Revisa tu conexión e inténtalo de nuevo.', 'error');
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: [80, 200] }); // POS Ticket Format (80mm)
    const margin = 5;
    let y = 8;

    // Logo & Header
    let logo = await this._loadLogo();
    if (logo) {
      doc.setFillColor(0, 0, 0);
      doc.roundedRect(5, y - 3, 70, 19, 2, 2, 'F');
      try { doc.addImage(logo, 'PNG', 8, y - 1, 64, 17); }
      catch (error) { console.warn('Logo omitido en el ticket:', error); logo = null; }
      y += 21;
    } else {
      doc.setFillColor(10, 24, 55);
      doc.roundedRect(5, y - 3, 70, 19, 2, 2, 'F');
      doc.setTextColor(255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text(s.businessName.toUpperCase(), 40, y + 7, { align: 'center' });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(5.5);
      doc.text(s.slogan, 40, y + 14, { align: 'center' });
      y += 21;
    }
    doc.setTextColor(0);
    y += 4;

    // Order Info
    doc.setLineWidth(0.2);
    doc.line(margin, y, 75, y);
    y += 5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(`ORDEN: ${o.id}`, margin, y);
    doc.setFontSize(8);
    doc.text(Utils.formatDate(o.createdAt), 75, y, { align: 'right' });
    y += 6;

    // Client
    doc.setFont('helvetica', 'normal');
    doc.text(`CLIENTE: ${o.clientName}`, margin, y);
    y += 4;
    doc.text(`TELÉFONO: ${o.clientPhone}`, margin, y);
    y += 6;

    // Device
    doc.setFont('helvetica', 'bold');
    doc.text('EQUIPO:', margin, y);
    y += 4;
    doc.setFont('helvetica', 'normal');
    doc.text(`${o.deviceType}: ${o.brand} ${o.model}`, margin, y);
    y += 4;
    doc.text(`Fallas: ${o.problem}`, margin, y, { maxWidth: 70 });
    y += 8;

    // Accessories
    if (o.accessories?.length) {
      doc.setFont('helvetica', 'bold');
      doc.text('RECIBIMOS:', margin, y);
      y += 4;
      doc.setFont('helvetica', 'normal');
      doc.text(o.accessories.join(', '), margin, y, { maxWidth: 70 });
      y += 8;
    }

    // Costs
    doc.line(margin, y, 75, y);
    y += 6;
    doc.text('Total Estimado:', margin, y);
    doc.setFont('helvetica', 'bold');
    doc.text(Utils.formatCurrency(o.estimatedCost), 75, y, { align: 'right' });
    y += 4;
    if (o.advanceAmount > 0) {
      doc.setFont('helvetica', 'normal');
      doc.text('Anticipo:', margin, y);
      doc.text(`-${Utils.formatCurrency(o.advanceAmount)}`, 75, y, { align: 'right' });
      y += 4;
      doc.setFont('helvetica', 'bold');
      doc.text('Restante:', margin, y);
      doc.text(Utils.formatCurrency(o.estimatedCost - o.advanceAmount), 75, y, { align: 'right' });
      y += 6;
    }

    // QR Code for Tracking
    try {
      const qrData = `${window.location.origin}${window.location.pathname}?order=${o.id}`;
      const qrCanvas = document.createElement('canvas');
      await QRCode.toCanvas(qrCanvas, qrData, { margin: 1, width: 30 });
      const qrImg = qrCanvas.toDataURL('image/png');
      doc.addImage(qrImg, 'PNG', 25, y, 30, 30);
      y += 35;
      doc.setFontSize(7);
      doc.text('Escanea para consultar estado', 40, y, { align: 'center' });
      y += 6;
    } catch (e) { console.error('QR Error', e); }

    // Terms
    doc.setFontSize(6);
    doc.setFont('helvetica', 'italic');
    const terms = doc.splitTextToSize(s.terms, 70);
    doc.text(terms, margin, y);
    y += (terms.length * 3) + 5;

    doc.setFont('helvetica', 'normal');
    doc.text('Firma de Conformidad', 40, y + 10, { align: 'center' });
    doc.line(20, y + 9, 60, y + 9);

    doc.save(`Ticket_${o.id}.pdf`);
    Toast.show('Ticket generado correctamente', 'success');
  },

  async generateInvoice(orderId) {
    const o = DB.getOrderById(orderId);
    const s = DB.getSettings();
    if (!o) return Toast.show('No se encontró la orden seleccionada', 'error');
    if (!window.jspdf || typeof window.jspdf.jsPDF !== 'function') {
      return Toast.show('No se pudo cargar el generador PDF. Revisa tu conexión e inténtalo de nuevo.', 'error');
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF(); // A4 format
    let y = 10;

    // Logo & Header
    let logo = await this._loadLogo();
    doc.setFillColor(0, 0, 0);
    doc.roundedRect(15, y, 180, 30, 3, 3, 'F');
    if (logo) {
      try { doc.addImage(logo, 'PNG', 20, y + 4, 85, 23); }
      catch (error) { console.warn('Logo omitido en el recibo:', error); logo = null; }
    } else {
      doc.setTextColor(255);
      doc.setFontSize(22);
      doc.setFont('helvetica', 'bold');
      doc.text(s.businessName.toUpperCase(), 20, y + 13);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text(s.slogan, 20, y + 21);
    }

    // Invoice Meta
    doc.setTextColor(255);
    doc.setFontSize(12);
    doc.text('RECIBO DE PAGO', 190, y + 10, { align: 'right' });
    doc.setFontSize(10);
    doc.text(`Fecha: ${Utils.formatDate(new Date().toISOString())}`, 190, y + 17, { align: 'right' });
    doc.text(`Recibo No: #RCP-${orderId.split('-').pop()}`, 190, y + 23, { align: 'right' });
    y += 40;
    doc.setTextColor(0);

    // Details Grid
    doc.setFillColor(240, 242, 245);
    doc.rect(20, y, 170, 40, 'F');
    doc.setFont('helvetica', 'bold');
    doc.text('CLIENTE:', 25, y + 10);
    doc.text('EQUIPO:', 110, y + 10);
    doc.setFont('helvetica', 'normal');
    doc.text(o.clientName, 25, y + 17);
    doc.text(o.clientPhone, 25, y + 22);
    doc.text(`${o.brand} ${o.model}`, 110, y + 17);
    doc.text(`Orden: ${o.id}`, 110, y + 22);
    y += 50;

    // Table Header
    doc.setFillColor(0, 229, 255);
    doc.setTextColor(255);
    doc.rect(20, y, 170, 10, 'F');
    doc.text('Descripción del Servicio', 25, y + 7);
    doc.text('Importe', 185, y + 7, { align: 'right' });
    y += 10;

    // Table Row
    doc.setTextColor(0);
    doc.text(`Servicio de reparación: ${o.problem}`, 25, y + 10);
    doc.text(Utils.formatCurrency(o.finalCost), 185, y + 10, { align: 'right' });
    y += 20;
    doc.line(20, y, 190, y);
    y += 10;

    // Totals
    const subtotal = o.finalCost / (1 + (s.taxRate / 100));
    const tax = o.finalCost - subtotal;

    doc.text('Subtotal:', 140, y);
    doc.text(Utils.formatCurrency(subtotal), 185, y, { align: 'right' });
    y += 7;
    doc.text(`IVA (${s.taxRate}%):`, 140, y);
    doc.text(Utils.formatCurrency(tax), 185, y, { align: 'right' });
    y += 10;
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('TOTAL:', 140, y);
    doc.text(Utils.formatCurrency(o.finalCost), 185, y, { align: 'right' });

    y += 30;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('Términos de Garantía:', 20, y);
    y += 7;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    const terms = doc.splitTextToSize(`Garantía válida por ${o.warranty || s.warrantyDays} días a partir de hoy. ${s.terms}`, 170);
    doc.text(terms, 20, y);

    doc.save(`Recibo_${o.id}.pdf`);
    Toast.show('Recibo generado correctamente', 'success');
  }
};
