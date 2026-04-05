'use client';

import { useState, useEffect } from 'react';
import { StoreSettingsService, StoreSettings } from '@/lib/services/storeSettingsService';
import { TitleFormattingService, ProductTitleData } from '@/lib/services/titleFormattingService';

interface StoreSettingsPanelProps {
  storeId: string;
  onSave?: () => void;
}

export default function StoreSettingsPanel({ storeId, onSave }: StoreSettingsPanelProps) {
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'title' | 'display' | 'regional'>('title');

  const [titleFormat, setTitleFormat] = useState('');
  const [previewTitle, setPreviewTitle] = useState('');
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  const [sampleProduct, setSampleProduct] = useState<ProductTitleData>({
    brand: 'Double Horse',
    product_name: 'Matta Rice',
    variant: 'Premium',
    quantity: 5,
    unit: 'kg',
  });

  useEffect(() => {
    loadSettings();
  }, [storeId]);

  useEffect(() => {
    if (titleFormat) {
      updatePreview();
      validateFormat();
    }
  }, [titleFormat, sampleProduct]);

  const loadSettings = async () => {
    setLoading(true);
    const { data } = await StoreSettingsService.getStoreSettings(storeId);

    if (data) {
      setSettings(data);
      setTitleFormat(data.title_format);
    } else {
      const defaultSettings = StoreSettingsService.getDefaultSettings(storeId);
      setSettings(defaultSettings);
      setTitleFormat(defaultSettings.title_format);
    }

    setLoading(false);
  };

  const updatePreview = () => {
    const preview = TitleFormattingService.generatePreview(titleFormat, sampleProduct);
    setPreviewTitle(preview);
  };

  const validateFormat = () => {
    const validation = TitleFormattingService.validateTemplate(titleFormat);
    setValidationErrors(validation.errors);
  };

  const handleSave = async () => {
    setSaving(true);

    const updatedSettings: Partial<StoreSettings> = {
      store_id: storeId,
      title_format: titleFormat,
      ...settings,
    };

    const { error } = await StoreSettingsService.upsertStoreSettings(updatedSettings);

    if (!error) {
      onSave?.();
      loadSettings();
    }

    setSaving(false);
  };

  const handleApplyPreset = (preset: string) => {
    setTitleFormat(preset);
  };

  const handleRefreshTitles = async () => {
    if (!confirm('This will update all product titles in this store based on the current format. Continue?')) {
      return;
    }

    setSaving(true);
    const result = await StoreSettingsService.refreshProductTitles(storeId);

    if (result.success) {
      alert(`Successfully updated ${result.count} product titles`);
    } else {
      alert('Error updating product titles');
    }

    setSaving(false);
  };

  if (loading) {
    return (
      <div className="bg-slate-900/50 backdrop-blur-xl rounded-2xl border border-slate-800/50 p-6">
        <div className="animate-pulse">Loading settings...</div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-slate-900/50 backdrop-blur-xl rounded-2xl border border-slate-800/50 p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-xl font-semibold text-slate-100">Store Settings</h3>
            <p className="text-sm text-slate-400 mt-1">Configure store-level preferences and display settings</p>
          </div>
          <button
            onClick={handleSave}
            disabled={saving || validationErrors.length > 0}
            className="px-6 py-2 bg-blue-500 hover:bg-blue-600 disabled:bg-slate-700 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-all"
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>

        <div className="flex gap-2 mb-6 border-b border-slate-700">
          <button
            onClick={() => setActiveTab('title')}
            className={`px-4 py-2 font-medium transition-all border-b-2 ${
              activeTab === 'title'
                ? 'text-blue-400 border-blue-400'
                : 'text-slate-400 border-transparent hover:text-slate-300'
            }`}
          >
            Title Formatting
          </button>
          <button
            onClick={() => setActiveTab('display')}
            className={`px-4 py-2 font-medium transition-all border-b-2 ${
              activeTab === 'display'
                ? 'text-blue-400 border-blue-400'
                : 'text-slate-400 border-transparent hover:text-slate-300'
            }`}
          >
            Display Settings
          </button>
          <button
            onClick={() => setActiveTab('regional')}
            className={`px-4 py-2 font-medium transition-all border-b-2 ${
              activeTab === 'regional'
                ? 'text-blue-400 border-blue-400'
                : 'text-slate-400 border-transparent hover:text-slate-300'
            }`}
          >
            Regional Settings
          </button>
        </div>

        {activeTab === 'title' && (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Title Format Template
              </label>
              <input
                type="text"
                value={titleFormat}
                onChange={(e) => setTitleFormat(e.target.value)}
                className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-slate-100 font-mono"
                placeholder="{brand} {product_name} {quantity}{unit}"
              />
              {validationErrors.length > 0 && (
                <div className="mt-2 space-y-1">
                  {validationErrors.map((error, index) => (
                    <div key={index} className="text-red-400 text-sm">
                      {error}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700">
              <div className="text-sm font-medium text-slate-300 mb-3">Live Preview</div>
              <div className="text-2xl font-bold text-slate-100 mb-4">{previewTitle}</div>

              <div className="text-sm text-slate-400 mb-2">Sample Product Data:</div>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Brand</label>
                  <input
                    type="text"
                    value={sampleProduct.brand || ''}
                    onChange={(e) => setSampleProduct({ ...sampleProduct, brand: e.target.value })}
                    className="w-full px-2 py-1 bg-slate-700 border border-slate-600 rounded text-slate-100 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Product Name</label>
                  <input
                    type="text"
                    value={sampleProduct.product_name || ''}
                    onChange={(e) => setSampleProduct({ ...sampleProduct, product_name: e.target.value })}
                    className="w-full px-2 py-1 bg-slate-700 border border-slate-600 rounded text-slate-100 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Variant</label>
                  <input
                    type="text"
                    value={sampleProduct.variant || ''}
                    onChange={(e) => setSampleProduct({ ...sampleProduct, variant: e.target.value })}
                    className="w-full px-2 py-1 bg-slate-700 border border-slate-600 rounded text-slate-100 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Quantity</label>
                  <input
                    type="number"
                    value={sampleProduct.quantity || ''}
                    onChange={(e) => setSampleProduct({ ...sampleProduct, quantity: parseFloat(e.target.value) || 0 })}
                    className="w-full px-2 py-1 bg-slate-700 border border-slate-600 rounded text-slate-100 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Unit</label>
                  <input
                    type="text"
                    value={sampleProduct.unit || ''}
                    onChange={(e) => setSampleProduct({ ...sampleProduct, unit: e.target.value })}
                    className="w-full px-2 py-1 bg-slate-700 border border-slate-600 rounded text-slate-100 text-sm"
                  />
                </div>
              </div>
            </div>

            <div>
              <div className="text-sm font-medium text-slate-300 mb-3">Available Placeholders</div>
              <div className="grid md:grid-cols-2 gap-3">
                {TitleFormattingService.AVAILABLE_PLACEHOLDERS.map((placeholder) => (
                  <div key={placeholder.placeholder} className="bg-slate-800/30 rounded-lg p-3 border border-slate-700">
                    <div className="font-mono text-blue-400 text-sm mb-1">{placeholder.placeholder}</div>
                    <div className="text-xs text-slate-400 mb-1">{placeholder.description}</div>
                    <div className="text-xs text-slate-500">Example: {placeholder.example}</div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="text-sm font-medium text-slate-300 mb-3">Preset Templates</div>
              <div className="grid md:grid-cols-2 gap-3">
                {TitleFormattingService.TEMPLATE_PRESETS.map((preset) => (
                  <button
                    key={preset.format}
                    onClick={() => handleApplyPreset(preset.format)}
                    className="text-left bg-slate-800/30 hover:bg-slate-800/50 rounded-lg p-4 border border-slate-700 hover:border-blue-500/50 transition-all"
                  >
                    <div className="font-medium text-slate-200 mb-2">{preset.description}</div>
                    <div className="font-mono text-xs text-slate-400 mb-2">{preset.format}</div>
                    <div className="text-sm text-slate-300">{preset.example}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <div className="text-2xl">⚠️</div>
                <div className="flex-1">
                  <div className="font-medium text-yellow-300 mb-2">Update Existing Products</div>
                  <p className="text-sm text-yellow-200/80 mb-3">
                    After changing the title format, you can apply it to all existing products in this store.
                    This will overwrite current product names.
                  </p>
                  <button
                    onClick={handleRefreshTitles}
                    disabled={saving}
                    className="px-4 py-2 bg-yellow-500 hover:bg-yellow-600 text-slate-900 rounded-lg font-medium transition-all text-sm"
                  >
                    Apply to All Products
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'display' && settings && (
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-slate-800/30 rounded-lg border border-slate-700">
              <div>
                <div className="font-medium text-slate-200">Show Stock Levels</div>
                <div className="text-sm text-slate-400">Display available stock to customers</div>
              </div>
              <input
                type="checkbox"
                checked={settings.show_stock_levels}
                onChange={(e) => setSettings({ ...settings, show_stock_levels: e.target.checked })}
                className="w-5 h-5"
              />
            </div>

            <div className="flex items-center justify-between p-4 bg-slate-800/30 rounded-lg border border-slate-700">
              <div>
                <div className="font-medium text-slate-200">Show Price Per Unit</div>
                <div className="text-sm text-slate-400">Display price per kg/L for comparison</div>
              </div>
              <input
                type="checkbox"
                checked={settings.show_price_per_unit}
                onChange={(e) => setSettings({ ...settings, show_price_per_unit: e.target.checked })}
                className="w-5 h-5"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Low Stock Message</label>
              <input
                type="text"
                value={settings.low_stock_message}
                onChange={(e) => setSettings({ ...settings, low_stock_message: e.target.value })}
                className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-100"
                placeholder="Only {stock} left in stock"
              />
              <div className="text-xs text-slate-500 mt-1">Use {'{stock}'} as placeholder for stock count</div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Out of Stock Message</label>
              <input
                type="text"
                value={settings.out_of_stock_message}
                onChange={(e) => setSettings({ ...settings, out_of_stock_message: e.target.value })}
                className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-100"
                placeholder="Out of stock"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Decimal Places</label>
              <select
                value={settings.decimal_places}
                onChange={(e) => setSettings({ ...settings, decimal_places: parseInt(e.target.value) })}
                className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-100"
              >
                <option value={0}>0 (10)</option>
                <option value={1}>1 (10.5)</option>
                <option value={2}>2 (10.50)</option>
                <option value={3}>3 (10.500)</option>
              </select>
            </div>
          </div>
        )}

        {activeTab === 'regional' && settings && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Default Currency</label>
              <select
                value={settings.default_currency}
                onChange={(e) => setSettings({ ...settings, default_currency: e.target.value })}
                className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-100"
              >
                {StoreSettingsService.getSupportedCurrencies().map((currency) => (
                  <option key={currency.code} value={currency.code}>
                    {currency.symbol} {currency.name} ({currency.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Timezone</label>
              <select
                value={settings.timezone}
                onChange={(e) => setSettings({ ...settings, timezone: e.target.value })}
                className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-100"
              >
                {StoreSettingsService.getSupportedTimezones().map((tz) => (
                  <option key={tz.value} value={tz.value}>
                    {tz.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Date Format</label>
              <select
                value={settings.date_format}
                onChange={(e) => setSettings({ ...settings, date_format: e.target.value })}
                className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-100"
              >
                {StoreSettingsService.getDateFormats().map((format) => (
                  <option key={format.value} value={format.value}>
                    {format.label} - e.g., {format.example}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Time Format</label>
              <select
                value={settings.time_format}
                onChange={(e) => setSettings({ ...settings, time_format: e.target.value })}
                className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-100"
              >
                <option value="12h">12-hour (3:00 PM)</option>
                <option value="24h">24-hour (15:00)</option>
              </select>
            </div>

            <div className="flex items-center justify-between p-4 bg-slate-800/30 rounded-lg border border-slate-700">
              <div>
                <div className="font-medium text-slate-200">Tax Inclusive Pricing</div>
                <div className="text-sm text-slate-400">Display prices including tax</div>
              </div>
              <input
                type="checkbox"
                checked={settings.tax_inclusive}
                onChange={(e) => setSettings({ ...settings, tax_inclusive: e.target.checked })}
                className="w-5 h-5"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
