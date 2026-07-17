import React from 'react';
import { Printer, X, CheckCircle2 } from 'lucide-react';
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const PaymentReceiptModal = ({ payment, isOpen, onClose }) => {
  if (!payment) return null;

  const handlePrint = () => {
    window.print();
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('fr-FR').format(amount) + ' XOF';
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[600px] p-0 overflow-hidden bg-secondary/30">
        <div className="print:hidden flex items-center justify-between p-4 bg-white border-b border-border">
          <DialogTitle className="text-lg font-bold text-primary">Reçu de paiement</DialogTitle>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handlePrint} className="gap-2">
              <Printer size={16} /> Imprimer
            </Button>
          </div>
        </div>

        {/* Printable Area */}
        <div className="p-8 bg-white m-4 rounded-xl shadow-sm border border-border print:m-0 print:shadow-none print:border-none print:p-0" id="receipt-content">
          
          {/* Header */}
          <div className="flex justify-between items-start mb-8 border-b border-border pb-8">
            <div>
              <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center text-primary-foreground font-bold text-xl mb-4">
                CPI
              </div>
              <h2 className="text-xl font-bold text-foreground">CPI Immobilier</h2>
              <p className="text-sm text-muted-foreground">Programme CHUES</p>
              <p className="text-sm text-muted-foreground">Dakar, Sénégal</p>
            </div>
            <div className="text-right">
              <h1 className="text-3xl font-bold text-primary mb-2 uppercase tracking-wider">Reçu</h1>
              <p className="text-sm font-medium text-foreground">N° {payment.receiptNumber || 'En attente'}</p>
              <p className="text-sm text-muted-foreground">Date: {formatDate(payment.paymentDate)}</p>
            </div>
          </div>

          {/* Client Info */}
          <div className="mb-8 bg-secondary/50 p-4 rounded-lg border border-border">
            <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-2">Reçu de</h3>
            <p className="text-lg font-bold text-foreground">{payment.clientName}</p>
            <p className="text-sm text-foreground mt-1">Programme: <span className="font-medium">{payment.programName}</span></p>
          </div>

          {/* Payment Details */}
          <table className="w-full mb-8">
            <thead>
              <tr className="border-b-2 border-border">
                <th className="text-left py-3 text-sm font-bold text-muted-foreground uppercase tracking-wider">Description</th>
                <th className="text-right py-3 text-sm font-bold text-muted-foreground uppercase tracking-wider">Montant</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-border">
                <td className="py-4">
                  <p className="font-medium text-foreground">Versement pour acquisition immobilière</p>
                  <p className="text-sm text-muted-foreground mt-1">Mode: {payment.paymentMode}</p>
                  {payment.reference && (
                    <p className="text-sm text-muted-foreground">Réf: {payment.reference}</p>
                  )}
                </td>
                <td className="py-4 text-right font-bold text-lg text-foreground">
                  {formatCurrency(payment.amount)}
                </td>
              </tr>
            </tbody>
            <tfoot>
              <tr>
                <td className="py-4 text-right font-bold text-lg text-foreground">Total Payé</td>
                <td className="py-4 text-right font-bold text-2xl text-primary">
                  {formatCurrency(payment.amount)}
                </td>
              </tr>
            </tfoot>
          </table>

          {/* Footer */}
          <div className="flex items-center justify-between mt-12 pt-8 border-t border-border">
            <div className="flex items-center gap-2 text-success">
              <CheckCircle2 size={20} />
              <span className="font-medium">Paiement {payment.status === 'Valide' ? 'Validé' : payment.status}</span>
            </div>
            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-8">Signature / Cachet</p>
              <div className="w-32 border-b border-border mx-auto"></div>
            </div>
          </div>

          {payment.notes && (
            <div className="mt-8 text-sm text-muted-foreground">
              <p className="font-medium text-foreground mb-1">Notes:</p>
              <p>{payment.notes}</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PaymentReceiptModal;