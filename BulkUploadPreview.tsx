'use client';

import { useState } from 'react';
import { ProductValidation } from '@/lib/services/products/bulkUploadValidationService';
import { formatCurrency } from '@/lib/utils/currency';

interface BulkUploadPreviewProps {
  validations: ProductValidation[];
  onEdit: (rowIndex: number, field: string, value: any) => void;
}

export default function BulkUploadPreview({ validations, onEdit }: BulkUploadPreviewProps) {
  const [editingCell, setEditingCell] = useState<{ row: number; field: string } | null>(null);

  const getStatusColor = (validation: ProductValidation) => {
    if (!validation.isValid) return 'text-red-400';
    if (validation.warnings.length > 0) return 'text-yellow-400';
    return 'text-emerald-400';
  };

  const getStatusIcon = (validation: ProductValidation) => {
    if (!validation.isValid) return '❌';
    if (validation.warnings.length > 0) return '⚠️';
    return '✅';
  };

  const handleCellClick = (rowIndex: number, field: string) => {
    setEditingCell({ row: rowIndex, field });
  };

  const handleCellBlur = (rowIndex: number, field: string, value: string) => {
    onEdit(rowIndex, field, value);
    setEditingCell(null);
  };

  const renderEditableCell = (rowIndex: number, field: string, value: any) => {
    const isEditing = editingCell?.row === rowIndex && editingCell?.field === field;

    if (isEditing) {
      return (
        <input
          type="text"
          defaultValue={value || ''}
          autoFocus
          onBlur={(e) => handleCellBlur(rowIndex, field, e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              handleCellBlur(rowIndex, field, (e.target as HTMLInputElement).value);
            }
          }}
          className="w-full px-2 py-1 bg-slate-700 border border-blue-500 rounded text-slate-100 text-sm"
        />
      );
    }

    return (
      <div
        onClick={() => handleCellClick(rowIndex, field)}
        className="cursor-pointer hover:bg-slate-700/50 px-2 py-1 rounded transition-all"
      >
        {value || <span className="text-slate-500">-</span>}
      </div>
    );
  };

  return (
    <div className="bg-slate-900/50 backdrop-blur-xl rounded-2xl border border-slate-800/50 overflow-hidden">
      <div className="p-4 bg-slate-800/50 border-b border-slate-700">
        <h3 className="text-lg font-semibold text-slate-100">Preview & Edit</h3>
        <p className="text-sm text-slate-400 mt-1">Click any cell to edit. Review errors and warnings before importing.</p>
      </div>

      <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
        <table className="w-full">
          <thead className="bg-slate-800/50 border-b border-slate-700 sticky top-0">
            <tr>
              <th className="text-left py-3 px-4 text-slate-300 font-semibold text-xs">#</th>
              <th className="text-left py-3 px-4 text-slate-300 font-semibold text-xs">Product Name</th>
              <th className="text-left py-3 px-4 text-slate-300 font-semibold text-xs">Brand</th>
              <th className="text-left py-3 px-4 text-slate-300 font-semibold text-xs">Category</th>
              <th className="text-right py-3 px-4 text-slate-300 font-semibold text-xs">Cost</th>
              <th className="text-right py-3 px-4 text-slate-300 font-semibold text-xs">Price</th>
              <th className="text-right py-3 px-4 text-slate-300 font-semibold text-xs">VAT%</th>
              <th className="text-right py-3 px-4 text-slate-300 font-semibold text-xs">Stock</th>
              <th className="text-center py-3 px-4 text-slate-300 font-semibold text-xs">Status</th>
            </tr>
          </thead>
          <tbody>
            {validations.map((validation) => {
              const p = validation.product;
              const hasError = validation.errors.length > 0;
              const hasWarning = validation.warnings.length > 0;

              return (
                <tr
                  key={validation.rowIndex}
                  className={`border-b border-slate-800/50 ${
                    hasError ? 'bg-red-500/5' : hasWarning ? 'bg-yellow-500/5' : ''
                  }`}
                >
                  <td className="py-2 px-4 text-slate-400 text-sm">{validation.rowIndex + 1}</td>
                  <td className="py-2 px-4 text-sm">
                    {renderEditableCell(validation.rowIndex, 'name', p.name)}
                    {validation.errors.find(e => e.field === 'name') && (
                      <div className="text-xs text-red-400 mt-1">
                        {validation.errors.find(e => e.field === 'name')?.message}
                      </div>
                    )}
                  </td>
                  <td className="py-2 px-4 text-sm text-slate-300">
                    {renderEditableCell(validation.rowIndex, 'brand', p.brand)}
                    {validation.warnings.find(e => e.field === 'brand') && (
                      <div className="text-xs text-yellow-400 mt-1">Missing</div>
                    )}
                  </td>
                  <td className="py-2 px-4 text-sm text-slate-300">
                    {renderEditableCell(validation.rowIndex, 'category', p.category)}
                    {validation.warnings.find(e => e.field === 'category') && (
                      <div className="text-xs text-yellow-400 mt-1">Missing</div>
                    )}
                  </td>
                  <td className="py-2 px-4 text-right text-sm text-slate-300">
                    {renderEditableCell(validation.rowIndex, 'cost_price', p.cost_price ? formatCurrency(parseFloat(p.cost_price), 'GBP') : '')}
                  </td>
                  <td className="py-2 px-4 text-right text-sm text-slate-300">
                    {renderEditableCell(validation.rowIndex, 'price', p.price ? formatCurrency(parseFloat(p.price), 'GBP') : '')}
                    {validation.errors.find(e => e.field === 'price') && (
                      <div className="text-xs text-red-400 mt-1">Required</div>
                    )}
                  </td>
                  <td className="py-2 px-4 text-right text-sm text-slate-300">
                    {renderEditableCell(validation.rowIndex, 'vat_rate', p.vat_rate || '0')}
                  </td>
                  <td className="py-2 px-4 text-right text-sm text-slate-300">
                    {renderEditableCell(validation.rowIndex, 'stock', p.stock || '0')}
                  </td>
                  <td className="py-2 px-4 text-center">
                    <div className="flex flex-col items-center gap-1">
                      <span className="text-lg">{getStatusIcon(validation)}</span>
                      {(validation.errors.length > 0 || validation.warnings.length > 0) && (
                        <div className="text-xs text-slate-400">
                          {validation.errors.length > 0 && `${validation.errors.length} errors`}
                          {validation.errors.length > 0 && validation.warnings.length > 0 && ', '}
                          {validation.warnings.length > 0 && `${validation.warnings.length} warnings`}
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
