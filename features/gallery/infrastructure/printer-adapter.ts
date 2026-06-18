import { PrintJobRecord } from '../../templates/infrastructure/database';

export interface PrinterInfo {
  id: string;
  name: string;
  isOnline: boolean;
}

export interface PrinterStatus {
  status: 'idle' | 'printing' | 'error' | 'offline';
  message?: string;
}

export interface PrintResult {
  success: boolean;
  jobId: string;
  error?: string;
}

export interface PrinterAdapter {
  listPrinters(): Promise<PrinterInfo[]>;
  getStatus(printerId: string): Promise<PrinterStatus>;
  print(job: PrintJobRecord): Promise<PrintResult>;
}

export class BrowserPrinterAdapter implements PrinterAdapter {
  async listPrinters(): Promise<PrinterInfo[]> {
    return [
      {
        id: 'browser-default',
        name: 'Máy in hệ thống (Trình duyệt)',
        isOnline: true,
      }
    ];
  }

  async getStatus(printerId: string): Promise<PrinterStatus> {
    return { status: 'idle' };
  }

  async print(job: PrintJobRecord): Promise<PrintResult> {
    // In browser, we just call window.print().
    // The print dialog is synchronous and blocks the thread, but we can't get actual success/failure from it easily.
    return new Promise((resolve) => {
      setTimeout(() => {
        window.print();
        resolve({ success: true, jobId: job.id });
      }, 500);
    });
  }
}

export class MockPrinterAdapter implements PrinterAdapter {
  async listPrinters(): Promise<PrinterInfo[]> {
    return [
      {
        id: 'mock-selphy-1300',
        name: 'Canon SELPHY CP1300 (Mock)',
        isOnline: true,
      },
      {
        id: 'mock-dnp-ds620',
        name: 'DNP DS620A (Mock)',
        isOnline: false,
      }
    ];
  }

  async getStatus(printerId: string): Promise<PrinterStatus> {
    if (printerId === 'mock-dnp-ds620') {
      return { status: 'offline', message: 'Printer is turned off' };
    }
    return { status: 'idle' };
  }

  async print(job: PrintJobRecord): Promise<PrintResult> {
    // Simulate a 3 second printing process
    return new Promise((resolve) => {
      setTimeout(() => {
        // Randomly fail 10% of the time to test error handling
        if (Math.random() < 0.1) {
          resolve({ success: false, jobId: job.id, error: 'Kẹt giấy (Mock)' });
        } else {
          resolve({ success: true, jobId: job.id });
        }
      }, 3000);
    });
  }
}

// Factory to get the right adapter
export function getPrinterAdapter(): PrinterAdapter {
  // If we're in development or testing mock features
  if (process.env.NEXT_PUBLIC_ENABLE_MOCK_SHARING === 'true') {
    return new MockPrinterAdapter();
  }
  
  // Default to browser
  return new BrowserPrinterAdapter();
}
