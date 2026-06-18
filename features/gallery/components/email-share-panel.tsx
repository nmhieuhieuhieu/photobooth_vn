import React, { useState } from 'react';
import { Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { GalleryAssetRecord } from '../../templates/infrastructure/database';
import { sequenceStorage } from '../../templates/infrastructure/sequence-storage';
import { v4 as uuidv4 } from 'uuid';

interface EmailSharePanelProps {
  assets: GalleryAssetRecord[];
}

export function EmailSharePanel({ assets }: EmailSharePanelProps) {
  const [emails, setEmails] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  
  const isMockEnabled = process.env.NEXT_PUBLIC_ENABLE_MOCK_SHARING === 'true';

  const handleSend = async () => {
    if (!emails.trim() || assets.length === 0) return;
    
    // Basic validation
    const recipientList = emails.split(',').map(e => e.trim()).filter(e => e.includes('@'));
    if (recipientList.length === 0) {
      setStatusMessage('Vui lòng nhập địa chỉ email hợp lệ.');
      return;
    }

    if (!isMockEnabled) {
      setStatusMessage('Tính năng gửi email thật đang bảo trì. Vui lòng bật Mock Mode.');
      return;
    }

    setIsSending(true);
    setStatusMessage('Đang gửi email (Mock)...');

    const job = {
      id: uuidv4(),
      assetIds: assets.map(a => a.id),
      recipients: recipientList,
      status: 'pending' as const,
      retryCount: 0,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };

    await sequenceStorage.db.emailShareJobs.add(job);

    // Mock API call
    setTimeout(async () => {
      // Simulate success
      await sequenceStorage.db.emailShareJobs.update(job.id, {
        status: 'sent',
        completedAt: Date.now(),
        updatedAt: Date.now()
      });

      // Update assets
      for (const asset of assets) {
        await sequenceStorage.db.galleryAssets.update(asset.id, {
          emailSentCount: asset.emailSentCount + 1
        });
      }

      setStatusMessage(`Đã gửi thành công (Mock) tới ${recipientList.length} người.`);
      setIsSending(false);
      setEmails('');
      setTimeout(() => setStatusMessage(''), 4000);
    }, 2000);
  };

  return (
    <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
      <div className="flex items-center gap-2 mb-4">
        <Mail className="w-5 h-5 text-blue-600" />
        <h3 className="font-semibold text-slate-800">Gửi qua Email {isMockEnabled && <span className="text-xs font-normal text-red-500">(Mock Mode)</span>}</h3>
      </div>

      <div className="mb-4">
        <Input 
          placeholder="Nhập email của bạn hoặc người nhận" 
          value={emails}
          onChange={(e) => setEmails(e.target.value)}
          disabled={isSending}
        />
        <p className="text-xs text-slate-500 mt-1">
          Bạn có thể nhập nhiều email, ngăn cách bằng dấu phẩy.
        </p>
      </div>

      <Button 
        className="w-full bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50"
        onClick={handleSend}
        disabled={isSending || !emails.trim() || assets.length === 0}
      >
        {isSending ? 'Đang gửi...' : 'Gửi ảnh'}
      </Button>

      {statusMessage && (
        <div className={`mt-2 text-center text-xs ${statusMessage.includes('thành công') ? 'text-green-600' : 'text-red-500'}`}>
          {statusMessage}
        </div>
      )}
    </div>
  );
}
