'use client';

interface MobileProductCardProps {
  product: any;
  onEdit: (product: any) => void;
}

export default function MobileProductCard({ product, onEdit }: MobileProductCardProps) {
  const formatPrice = (amount: number) => `£${Number(amount).toFixed(2)}`;

  const getStockStatus = (quantity: number) => {
    if (quantity === 0) return { text: 'Out of Stock', color: 'text-red-600 bg-red-50' };
    if (quantity <= 10) return { text: 'Low Stock', color: 'text-orange-600 bg-orange-50' };
    return { text: 'In Stock', color: 'text-green-600 bg-green-50' };
  };

  const stockStatus = getStockStatus(product.stock || 0);

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 active:bg-gray-50 transition-colors">
      <div className="flex gap-4">
        {product.image_url && (
          <div className="w-20 h-20 flex-shrink-0 bg-gray-100 rounded-lg overflow-hidden">
            <img
              src={product.image_url}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-gray-900 truncate mb-1">{product.name}</h3>

          <div className="flex items-center gap-2 mb-2">
            <span className="text-lg font-bold text-gray-900">
              {formatPrice(product.base_price)}
            </span>
            {product.override_price && (
              <span className="text-sm text-blue-600 font-medium">
                {formatPrice(product.override_price)}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between">
            <span className={`text-xs px-2 py-1 rounded-full font-medium ${stockStatus.color}`}>
              {stockStatus.text} ({product.stock || 0})
            </span>

            <button
              onClick={() => onEdit(product)}
              className="px-3 py-1.5 text-sm font-medium text-blue-600 hover:bg-blue-50 rounded-lg transition-colors active:scale-95"
            >
              Edit
            </button>
          </div>
        </div>
      </div>

      {product.sku && (
        <div className="mt-3 pt-3 border-t border-gray-100">
          <p className="text-xs text-gray-500">SKU: {product.sku}</p>
        </div>
      )}
    </div>
  );
}
