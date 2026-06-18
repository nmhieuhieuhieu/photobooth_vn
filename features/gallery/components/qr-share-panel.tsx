import React, { useState, useEffect } from 'react';
import { QrCode, Copy, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { QRCodeSVG } from 'qrcode.react';
import { GalleryAssetRecord } from '../../templates/infrastructure/database';
import { sequenceStorage } from '../../templates/infrastructure/sequence-storage';
import { v4 as uuidv4 } from 'uuid';

interface QrSharePanelProps {
  assets: GalleryAssetRecord[];
}

export function QrSharePanel({ assets }: QrSharePanelProps) {
  const [token, setToken] = useState<string | null>(null);
  const [publicUrl, setPublicUrl] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  
  const isMockEnabled = process.env.NEXT_PUBLIC_ENABLE_MOCK_SHARING === 'true';

  useEffect(() => {
    // Reset when assets change
    setToken(null);
    setPublicUrl(null);
  }, [assets]);

  const generateQr = async () => {
    if (assets.length === 0) return;
    
    if (!isMockEnabled) {
      alert("Tính năng tạo QR thật đang bảo trì. Vui lòng bật Mock Mode.");
      return;
    }

    setIsGenerating(true);

    // Mock API call
    setTimeout(async () => {
      const generatedToken = Math.random().toString(36).substring(2, 10).toUpperCase();
      const mockPublicUrl = `https://photobooth.app/share/${generatedToken}`;
      
      const linkRecord = {
        id: uuidv4(),
        assetIds: assets.map(a => a.id),
        token: generatedToken,
        publicUrl: mockPublicUrl,
        expiresAt: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
        retryCount: 0,
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      await sequenceStorage.db.shareLinks.add(linkRecord);

      setToken(generatedToken);
      setPublicUrl(mockPublicUrl);
      setIsGenerating(false);
    }, 1500);
  };

  const copyLink = () => {
    if (publicUrl) {
      navigator.clipboard.writeText(publicUrl);
    }
  };

  return (
    <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
      <div className="flex items-center gap-2 mb-4">
        <QrCode className="w-5 h-5 text-indigo-600" />
        <h3 className="font-semibold text-slate-800">Nhận ảnh bằng QR Code</h3>
      </div>

      {!publicUrl ? (
        <div className="flex flex-col items-center py-4">
          <p className="text-sm text-slate-500 mb-4 text-center">
            Tạo mã QR để khách có thể quét và tải ảnh về điện thoại của họ.
          </p>
          <Button 
            className="bg-indigo-600 hover:bg-indigo-700 text-white w-full"
            onClick={generateQr}
            disabled={isGenerating || assets.length === 0}
          >
            {isGenerating ? 'Đang tạo mã...' : 'Tạo mã QR'}
          </Button>
        </div>
      ) : (
        <div className="flex gap-4">
          <div className="bg-white p-2 rounded-lg border border-slate-200 shrink-0">
            <QRCodeSVG value={publicUrl} size={100} />
          </div>
          
          <div className="flex flex-col justify-center flex-1 min-w-0">
            <div className="text-xs text-slate-500 mb-1">Quét mã để tải ảnh</div>
            <div className="flex items-center gap-2 mb-2">
              <div className="bg-white border border-slate-200 rounded px-2 py-1.5 font-mono text-sm tracking-widest text-slate-800 flex-1 truncate">
                {token}
              </div>
              <button 
                className="text-slate-400 hover:text-indigo-600 p-1.5 bg-white border border-slate-200 rounded shrink-0"
                onClick={copyLink}
                title="Sao chép link"
              >
                <Copy className="w-4 h-4" />
              </button>
            </div>
            <div className="text-[10px] text-slate-400 flex items-center justify-between">
              <span>Mã có hiệu lực trong 24 giờ.</span>
              <button onClick={generateQr} className="text-indigo-600 hover:underline flex items-center gap-1">
                <RefreshCw className="w-3 h-3" />
                Tạo lại
              </button>
            </div>
          </div>
        </div>
      )}
      
      {publicUrl && isMockEnabled && (
         <div className="mt-3 text-center text-[10px] text-red-500 font-medium bg-red-50 rounded py-1">
            ⚠️ QR Mô phỏng: Không thể truy cập từ thiết bị khác
         </div>
      )}
    </div>
  );
}
