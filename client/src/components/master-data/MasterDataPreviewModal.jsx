import React, { useRef } from 'react';
import { X, Printer, Download } from 'lucide-react';
import { safeHtml2Canvas } from '../../utils/html2canvasUtil';
import { jsPDF } from 'jspdf';
import { toast } from 'sonner';
import api from '../../services/api';
import MasterDataDocument from '../documents/MasterDataDocument';

const MasterDataPreviewModal = ({
  type = 'items',
  title = 'Master Data Report',
  records = [],
  filterInfo = {},
  onClose
}) => {
  const documentRef = useRef(null);

  const handlePrint = () => {
    const queryParams = new URLSearchParams({
      type,
      search: filterInfo.search || '',
      status: filterInfo.status || 'ALL',
      autoprint: 'true'
    });
    window.open(`/documents/master-data/print?${queryParams.toString()}`, '_blank');
  };

  const handleDownloadPDF = async () => {
    try {
      toast.loading('Generating Master Data PDF...', { id: 'master-pdf-toast' });

      const container = documentRef.current;
      if (!container) return;

      const targetElement = container.querySelector('.master-data-document') || container;
      const targetWidth = targetElement.offsetWidth || 794;
      const targetHeight = Math.max(targetElement.offsetHeight, targetElement.scrollHeight, 1123);

      // Dynamic safe scale so canvas never exceeds browser max limits (16384px height)
      const maxCanvasHeight = 16000;
      let calculatedScale = 2.0;
      if (targetHeight * calculatedScale > maxCanvasHeight) {
        calculatedScale = Math.max(0.4, maxCanvasHeight / targetHeight);
      }

      const canvas = await safeHtml2Canvas(targetElement, {
        scale: calculatedScale,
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
        pdf.addImage(imgData, 'PNG', 0, 0, pdfPageWidth, imgHeightMM, undefined, 'FAST');
      } else {
        let heightLeft = imgHeightMM;
        let position = 0;

        pdf.addImage(imgData, 'PNG', 0, position, pdfPageWidth, imgHeightMM, undefined, 'FAST');
        heightLeft -= pdfPageHeight;

        while (heightLeft > 0) {
          position -= pdfPageHeight;
          pdf.addPage();
          pdf.addImage(imgData, 'PNG', 0, position, pdfPageWidth, imgHeightMM, undefined, 'FAST');