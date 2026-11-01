import React, { useRef } from 'react';
import { X, Printer, Download } from 'lucide-react';
import { format } from 'date-fns';
import { safeHtml2Canvas } from '../../utils/html2canvasUtil';
import { jsPDF } from 'jspdf';
import { toast } from 'sonner';
import GatePassDocument from './GatePassDocument';
import api from '../../services/api';

const GatePassPreviewModal = ({ gatePass, onClose }) => {
  const documentRef = useRef(null);

  const handlePrint = () => {
    if (gatePass?._id) {
      window.open(`/documents/gate-pass/${gatePass._id}/print?autoprint=true`, '_blank');
    } else {
      window.print();
    }
  };

  const handleDownloadPDF = async () => {
    try {
      toast.loading('Generating Gate Pass PDF...', { id: 'pdf-toast' });
      
      const container = documentRef.current;
      if (!container) {
        toast.error('Document reference not ready.', { id: 'pdf-toast' });
        return;
      }

      // Directly target the standard document page component
      const targetElement = container.querySelector('.gate-pass-document-page') || container;

      // Compute full document dimensions
      const targetWidth = targetElement.offsetWidth || 794;
      const targetHeight = Math.max(targetElement.offsetHeight, targetElement.scrollHeight, 1123);

      const canvas = await safeHtml2Canvas(targetElement, {
        scale: 2.5,
        useCORS: true,
        allowTaint: true,
        logging: false,
        backgroundColor: '#ffffff',
        width: targetWidth,
        height: targetHeight,
        windowWidth: targetWidth,
        windowHeight: targetHeight + 100,
        scrollX: 0,
        scrollY: 0,
        onclone: (clonedDoc, clonedEl) => {
          let p = clonedEl;
          while (p && p !== clonedDoc.body) {
            if (p.style) {
              p.style.overflow = 'visible';
              p.style.maxHeight = 'none';
              p.style.height = 'auto';
              p.style.position = 'static';
              p.style.transform = 'none';
            }
            p = p.parentElement;
          }
          if (clonedDoc.body) {
            clonedDoc.body.style.overflow = 'visible';
            clonedDoc.body.style.maxHeight = 'none';
            clonedDoc.body.style.height = 'auto';
          }
          clonedEl.style.overflow = 'visible';
          clonedEl.style.maxHeight = 'none';
          clonedEl.style.boxShadow = 'none';
        }
      });
      
      const imgData = canvas.toDataURL('image/png', 1.0);
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
        compress: true
      });

      const pdfPageWidth = 210;
      const pdfPageHeight = 297;
      const imgHeightMM = (canvas.height * pdfPageWidth) / canvas.width;

      if (imgHeightMM <= pdfPageHeight) {
        // Fits perfectly on single A4 page
        pdf.addImage(imgData, 'PNG', 0, 0, pdfPageWidth, imgHeightMM, undefined, 'FAST');
      } else if (imgHeightMM <= 315) {
        // Fits on single page with slight scale so signature footer is 100% visible
        const scale = pdfPageHeight / imgHeightMM;
        const scaledWidth = pdfPageWidth * scale;
        const xOffset = (pdfPageWidth - scaledWidth) / 2;
        pdf.addImage(imgData, 'PNG', xOffset, 0, scaledWidth, pdfPageHeight, undefined, 'FAST');
      } else {
        // Multi-page document
        let heightLeft = imgHeightMM;