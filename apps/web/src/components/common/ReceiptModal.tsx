'use client';

import React, { useRef } from 'react';
import { useAppStore } from '@/lib/store';
import { receiptWhatsAppMessage, whatsappUrl } from '@/lib/whatsapp';

export interface ReceiptData {
  type: 'SALE' | 'SWAP' | 'TRANSFER' | 'PURCHASE';
  referenceNumber: string;
  date: string;
  storeName: string;
  storeAddress: string;
  storePhone: string;
  cashierName: string;
  customerName?: string;
  customerPhone?: string;
  items: Array<{
    name: string;
    imei?: string;
    price: number;
    condition?: string;
  }>;
  tradeInItem?: {
    name: string;
    imei: string;
    valuation: number;
    condition?: string;
  };
  subtotal: number;
  tradeInValuation?: number;
  processingFee?: number;
  totalAmount: number;
  amountPaid: number;
  balanceDue: number;
  paymentMethod: string;
  notes?: string;
}

interface ReceiptModalProps {
  receipt: ReceiptData | null;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ receipt, onClose }) => {
  const printRef = useRef<HTMLDivElement>(null);
  const whatsapp = useAppStore((s) => s.whatsapp);

  if (!receipt) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
      {/* Container */}
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-md-fade-in my-8 border border-brand-gray-200">
        {/* Header Action Bar */}
        <div className="flex items-center justify-between pb-3 border-b border-brand-gray-100 print:hidden">
          <div className="flex items-center gap-2">
            <span className="material-symbols-rounded text-brand-blue text-xl">receipt_long</span>
            <span className="font-bold text-sm text-brand-charcoal">
              {receipt.type === 'SWAP' ? 'Swap Deal Receipt' : 'Thermal Sales Receipt'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="md-btn-primary py-1.5 px-3 text-xs"
            >
              <span className="material-symbols-rounded text-sm">print</span>
              Print (80mm)
            </button>
            {receipt.customerPhone && whatsapp.enabled && whatsapp.sendReceipts && (
              <a
                href={whatsappUrl(
                  receipt.customerPhone,
                  receiptWhatsAppMessage({
                    type: receipt.type,
                    referenceNumber: receipt.referenceNumber,
                    customerName: receipt.customerName,
                    totalAmount: receipt.totalAmount,
                    amountPaid: receipt.amountPaid,
                    balanceDue: receipt.balanceDue,
                    storeName: receipt.storeName,
                  })
                )}
                target="_blank"
                rel="noreferrer"
                className="md-btn-tonal py-1.5 px-3 text-xs"
              >
                <span className="material-symbols-rounded text-sm">chat</span>
                WhatsApp
              </a>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl hover:bg-brand-gray-100 text-brand-gray-400"
            >
              <span className="material-symbols-rounded">close</span>
            </button>
          </div>
        </div>

        {/* Printable 80mm Receipt Body */}
        <div
          ref={printRef}
          className="p-4 bg-white font-mono text-xs text-black leading-relaxed rounded-xl border border-brand-gray-200 print:border-none print:p-0 print:m-0 print:w-[80mm]"
          id="printable-receipt"
        >
          {/* Brand Header */}
          <div className="text-center pb-3 border-b border-dashed border-gray-400 space-y-1">
            <p className="font-extrabold text-sm uppercase tracking-wider">ABU TWINS SOFTSKILLS</p>
            <p className="text-[10px]">Enterprise Operations Platform</p>
            <p className="text-[10px] text-gray-600">{receipt.storeName}</p>
            <p className="text-[10px] text-gray-500">{receipt.storeAddress}</p>
            <p className="text-[10px] text-gray-500">Tel: {receipt.storePhone}</p>
          </div>

          {/* Transaction Meta */}
          <div className="py-2 border-b border-dashed border-gray-400 space-y-0.5 text-[11px]">
            <div className="flex justify-between">
              <span>Ref:</span>
              <span className="font-bold">{receipt.referenceNumber}</span>
            </div>
            <div className="flex justify-between">
              <span>Date:</span>
              <span>{receipt.date}</span>
            </div>
            <div className="flex justify-between">
              <span>Cashier:</span>
              <span>{receipt.cashierName}</span>
            </div>
            {receipt.customerName && (
              <div className="flex justify-between">
                <span>Customer:</span>
                <span className="font-semibold">{receipt.customerName}</span>
              </div>
            )}
            {receipt.customerPhone && (
              <div className="flex justify-between">
                <span>Phone:</span>
                <span>{receipt.customerPhone}</span>
              </div>
            )}
          </div>

          {/* Trade-In Phone Section if Swap */}
          {receipt.tradeInItem && (
            <div className="py-2 border-b border-dashed border-gray-400 space-y-1 bg-gray-50 p-2 my-1 rounded">
              <p className="font-bold uppercase text-[10px] text-gray-700">INCOMING TRADE-IN</p>
              <p className="font-bold">{receipt.tradeInItem.name}</p>
              <p className="text-[10px]">IMEI: {receipt.tradeInItem.imei}</p>
              <div className="flex justify-between font-bold pt-1 border-t border-gray-200">
                <span>Valuation:</span>
                <span>- ₦{receipt.tradeInItem.valuation.toLocaleString()}</span>
              </div>
            </div>
          )}

          {/* Outgoing Purchased Items */}
          <div className="py-2 border-b border-dashed border-gray-400 space-y-2">
            <p className="font-bold uppercase text-[10px] text-gray-700">
              {receipt.tradeInItem ? 'OUTGOING DEVICE' : 'PURCHASED ITEMS'}
            </p>
            {receipt.items.map((item, idx) => (
              <div key={idx} className="space-y-0.5">
                <div className="flex justify-between font-bold">
                  <span>{item.name}</span>
                  <span>₦{item.price.toLocaleString()}</span>
                </div>
                {item.imei && (
                  <p className="text-[10px] text-gray-600">IMEI: {item.imei}</p>
                )}
                {item.condition && (
                  <p className="text-[9px] text-gray-500">Grade: {item.condition}</p>
                )}
              </div>
            ))}
          </div>

          {/* Calculations */}
          <div className="py-2 border-b border-dashed border-gray-400 space-y-1 text-xs">
            <div className="flex justify-between">
              <span>Subtotal:</span>
              <span>₦{receipt.subtotal.toLocaleString()}</span>
            </div>
            {receipt.tradeInValuation !== undefined && (
              <div className="flex justify-between text-amber-900">
                <span>Less Trade-In:</span>
                <span>- ₦{receipt.tradeInValuation.toLocaleString()}</span>
              </div>
            )}
            {receipt.processingFee !== undefined && receipt.processingFee > 0 && (
              <div className="flex justify-between">
                <span>Swap Fee:</span>
                <span>+ ₦{receipt.processingFee.toLocaleString()}</span>
              </div>
            )}
            <div className="flex justify-between font-extrabold text-sm pt-1 border-t border-black">
              <span>TOTAL DUE:</span>
              <span>₦{receipt.totalAmount.toLocaleString()}</span>
            </div>
            <div className="flex justify-between font-semibold">
              <span>Amount Paid ({receipt.paymentMethod}):</span>
              <span>₦{receipt.amountPaid.toLocaleString()}</span>
            </div>
            {receipt.balanceDue > 0 && (
              <div className="flex justify-between font-bold text-red-700">
                <span>DEBT BALANCE DUE:</span>
                <span>₦{receipt.balanceDue.toLocaleString()}</span>
              </div>
            )}
          </div>

          {/* Receipt Footer */}
          <div className="pt-3 text-center space-y-1 text-[10px]">
            <p className="font-bold">THANK YOU FOR YOUR BUSINESS!</p>
            <p className="text-gray-500">Please inspect your device & IMEI before departure.</p>
            <p className="text-gray-400">Generated by Abu Twins ATEOP OS</p>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex justify-end pt-2">
          <button
            onClick={onClose}
            className="md-btn-tonal text-xs py-2 px-4"
          >
            Close Receipt
          </button>
        </div>
      </div>

      {/* CSS for print mode */}
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-receipt, #printable-receipt * {
            visibility: visible;
          }
          #printable-receipt {
            position: absolute;
            left: 0;
            top: 0;
            width: 80mm;
          }
        }
      `}</style>
    </div>
  );
};
