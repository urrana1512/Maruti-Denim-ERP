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
        let position = 0;
        pdf.addImage(imgData, 'PNG', 0, position, pdfPageWidth, imgHeightMM, undefined, 'FAST');
        heightLeft -= pdfPageHeight;

        while (heightLeft > 0) {
          position -= pdfPageHeight;
          pdf.addPage();
          pdf.addImage(imgData, 'PNG', 0, position, pdfPageWidth, imgHeightMM, undefined, 'FAST');
          heightLeft -= pdfPageHeight;
        }
      }

      const passNo = gatePass?.gatePassNumber || gatePass?.passNumber || gatePass?.passNo || 'GP';
      pdf.save(`MarutiDenim_GatePass_${passNo}.pdf`);
      toast.success('PDF downloaded successfully.', { id: 'pdf-toast' });
    } catch (error) {
      console.error('PDF Generation Error:', error);
      toast.error(`Failed to generate PDF: ${error.message || 'Unknown error'}`, { id: 'pdf-toast' });
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-2 sm:p-6 print:bg-transparent print:p-0 overflow-y-auto">
      <div className="bg-white w-full max-w-4xl max-h-[92vh] rounded-xl shadow-2xl flex flex-col print:rounded-none print:shadow-none min-w-0">
        {/* Modal Header (Hidden in print) */}
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-between px-3 sm:px-6 py-3 border-b border-gray-200 print:hidden gap-2">
          <h3 className="text-sm sm:text-lg font-bold text-brand-navy truncate">Gate Pass Preview</h3>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center px-2 sm:px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
            >
              <Printer size={15} className="mr-1 sm:mr-2" /> Print
            </button>
            <button
              onClick={handleDownloadPDF}
              className="flex items-center px-2 sm:px-3 py-1.5 text-xs sm:text-sm font-medium text-white bg-brand-denim hover:bg-brand-navy rounded-md whitespace-nowrap"
            >
              <Download size={15} className="mr-1 sm:mr-2" /> Download PDF
            </button>
            <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 rounded-md ml-1">
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Modal Body / Scrollable Area */}
        <div className="flex-1 overflow-auto p-2 sm:p-6 bg-slate-100 print:p-0 print:bg-white flex justify-center max-w-full">
          {/* Document Container */}
          <div className="bg-white shadow-sm print:shadow-none max-w-full overflow-x-auto rounded" ref={documentRef}>
             <GatePassDocument gatePass={gatePass} />
          </div>
        </div>
      </div>
      
      {/* Global Print Styles to isolate the document */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .fixed.inset-0 {
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            margin: 0;
            padding: 0;
          }
          .fixed.inset-0 *, .fixed.inset-0 {
             background: white !important;
          }
          .print\\:hidden {
            display: none !important;
          }
          div[ref] *, div[ref] {
             visibility: visible;
          }
          /* Specific targeting */
          .bg-white.shadow-sm.print\\:shadow-none {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
          .bg-white.shadow-sm.print\\:shadow-none * {
            visibility: visible;
          }
        }
      `}</style>
    </div>
  );
};

export default GatePassPreviewModal;
