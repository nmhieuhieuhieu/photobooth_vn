import React from 'react';
import { Search, Calendar, ArrowUpDown } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useGalleryStore } from '../hooks/use-gallery-store';

export function GalleryToolbar() {
  const store = useGalleryStore();

  return (
    <div className="mb-6 flex flex-col gap-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Tim theo ma phien chup, ten file..."
            className="h-10 w-full pl-9"
            value={store.searchQuery}
            onChange={(e) => store.setSearchQuery(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="relative">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
            <select
              className="h-10 w-[180px] rounded-lg border border-gray-200 bg-white pl-9 pr-8 text-sm text-gray-900 outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
              value={store.dateFilter}
              onChange={(e) => store.setDateFilter(e.target.value)}
            >
              <option value="all">Tat ca thoi gian</option>
              <option value="today">Hom nay</option>
              <option value="7days">7 ngay gan nhat</option>
              <option value="30days">30 ngay gan nhat</option>
            </select>
          </label>

          <label className="relative">
            <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
            <select
              className="h-10 w-[150px] rounded-lg border border-gray-200 bg-white pl-9 pr-8 text-sm text-gray-900 outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
              value={store.sortOrder}
              onChange={(e) => store.setSortOrder(e.target.value)}
            >
              <option value="newest">Moi nhat</option>
              <option value="oldest">Cu nhat</option>
              <option value="filename">Ten file</option>
            </select>
          </label>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <FilterChip
          label="Tat ca"
          active={store.statusFilter === 'all'}
          onClick={() => store.setStatusFilter('all')}
          color="purple"
        />
        <FilterChip
          label="Chua in"
          active={store.statusFilter === 'unprinted'}
          onClick={() => store.setStatusFilter('unprinted')}
          color="yellow"
        />
        <FilterChip
          label="Da in"
          active={store.statusFilter === 'printed'}
          onClick={() => store.setStatusFilter('printed')}
          color="green"
        />
        <FilterChip
          label="Da gui email"
          active={store.statusFilter === 'emailed'}
          onClick={() => store.setStatusFilter('emailed')}
          color="blue"
        />
      </div>
    </div>
  );
}

function FilterChip({
  label,
  active,
  onClick,
  color,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  color: 'purple' | 'yellow' | 'green' | 'blue';
}) {
  const colorStyles = {
    purple: active ? 'bg-purple-100 text-purple-700 border-purple-200' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50',
    yellow: active ? 'bg-yellow-100 text-yellow-700 border-yellow-200' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50',
    green: active ? 'bg-green-100 text-green-700 border-green-200' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50',
    blue: active ? 'bg-blue-100 text-blue-700 border-blue-200' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50',
  };

  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${colorStyles[color]}`}
    >
      <div
        className={`h-2 w-2 rounded-full ${
          color === 'purple'
            ? 'bg-purple-500'
            : color === 'yellow'
              ? 'bg-yellow-500'
              : color === 'green'
                ? 'bg-green-500'
                : 'bg-blue-500'
        }`}
      />
      {label}
    </button>
  );
}
