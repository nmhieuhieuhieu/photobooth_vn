import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Printer } from 'lucide-react';
import { PrinterAdapter, getPrinterAdapter } from '../infrastructure/printer-adapter';
import { GalleryAssetRecord } from '../../templates/infrastructure/database';
import { sequenceStorage } from '../../templates/infrastructure/sequence-storage';
import { v4 as uuidv4 } from 'uuid';

interface PrintPanelProps {
  assets: GalleryAssetRecord[];
}

export function PrintPanel({ assets }: PrintPanelProps) {
  const [adapter, setAdapter] = useState<PrinterAdapter | null>(null);
  const [printers, setPrinters] = useState<{id: string, name: string, isOnline: boolean}[]>([]);
  const [selectedPrinterId, setSelectedPrinterId] = useState<string>('');
  const [copies, setCopies] = useState(1);
  const [isPrinting, setIsPrinting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>('');

  useEffect(() => {
    const pAdapter = getPrinterAdapter();
    setAdapter(pAdapter);
    pAdapter.listPrinters().then(list => {
      setPrinters(list);
      if (list.length > 0) {
        setSelectedPrinterId(list[0].id);
      }
    });
  }, []);

  const handlePrint = async () => {
    if (!adapter || assets.length === 0) return;
    if (copies < 1) return;

    setIsPrinting(true);
    setStatusMessage('Đang chuẩn bị lệnh in...');

    const job = {
      id: uuidv4(),
      assetIds: assets.map(a => a.id),
      printerId: selectedPrinterId,
      paperSize: '4x6',
      copies,
      status: 'pending' as const,
      retryCount: 0,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };

    // Save initial job
    await sequenceStorage.db.printJobs.add(job);

    setStatusMessage('Đang gửi đến máy in...');
    const result = await adapter.print(job);

    if (result.success) {
      setStatusMessage('Đã gửi lệnh in thành công!');
      // Update job
      await sequenceStorage.db.printJobs.update(job.id, {
        status: 'completed',
        completedAt: Date.now(),
        updatedAt: Date.now()
      });

      // Update assets print count
      for (const asset of assets) {
        await sequenceStorage.db.galleryAssets.update(asset.id, {
          printCount: asset.printCount + 1
        });
      }
    } else {
      setStatusMessage(`Lỗi: ${result.error || 'Không xác định'}`);
      await sequenceStorage.db.printJobs.update(job.id, {
        status: 'failed',
        error: result.error,
        updatedAt: Date.now()
      });
    }

    setIsPrinting(false);
    setTimeout(() => setStatusMessage(''), 3000);
  };

  const selectedPrinter = printers.find(p => p.id === selectedPrinterId);

  return (
    <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Printer className="w-5 h-5 text-purple-600" />
          <h3 className="font-semibold text-slate-800">In ảnh</h3>
        </div>
        {selectedPrinter ? (
          <div className="flex items-center gap-1 text-xs">
            <div className={`w-2 h-2 rounded-full ${selectedPrinter.isOnline ? 'bg-green-500' : 'bg-red-500'}`} />
            <span className="text-slate-600 max-w-[120px] truncate" title={selectedPrinter.name}>{selectedPrinter.name}</span>
          </div>
        ) : (
          <span className="text-xs text-slate-400">Đang tìm máy in...</span>
        )}
      </div>

      <div className="flex gap-4 mb-4">
        <div className="flex-1">
          <label className="text-xs text-slate-500 mb-1 block">Số lượng</label>
          <div className="flex items-center bg-white border border-slate-200 rounded-lg overflow-hidden h-10">
            <button 
              className="px-3 hover:bg-slate-50 disabled:opacity-50" 
              onClick={() => setCopies(c => Math.max(1, c - 1))}
              disabled={isPrinting || copies <= 1}
            >
              -
            </button>
            <div className="flex-1 text-center font-medium text-slate-800">{copies}</div>
            <button 
              className="px-3 hover:bg-slate-50 disabled:opacity-50"
              onClick={() => setCopies(c => c + 1)}
              disabled={isPrinting}
            >
              +
            </button>
          </div>
        </div>
        <div className="flex-[2]">
           <label className="text-xs text-slate-500 mb-1 block">Kích thước giấy</label>
           <div className="bg-white border border-slate-200 rounded-lg h-10 flex items-center px-3 text-sm text-slate-800">
              4x6 inch (10x15 cm)
           </div>
        </div>
      </div>

      <Button 
        className="w-full bg-purple-600 hover:bg-purple-700 text-white disabled:opacity-50"
        onClick={handlePrint}
        disabled={isPrinting || !selectedPrinter || !selectedPrinter.isOnline || assets.length === 0}
      >
        {isPrinting ? 'Đang in...' : 'In ngay'}
      </Button>
      {statusMessage && (
        <div className="mt-2 text-center text-xs text-slate-600">
          {statusMessage}
        </div>
      )}
    </div>
  );
}
