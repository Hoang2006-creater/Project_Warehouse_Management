import { useState } from 'react';
import { CheckSquare, FolderPlus, Square, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export function SuggestedCategories({
  suggestions = [],
  selectedNames,
  onToggleName,
  onSelectAll,
  onClearAll,
  customCategories,
  onAddCustom,
  onRemoveCustom,
  disabled = false,
}) {
  const [customName, setCustomName] = useState('');
  const [customError, setCustomError] = useState(null);

  const handleAddCustom = (e) => {
    e.preventDefault();
    const trimmed = customName.trim();
    if (!trimmed) {
      setCustomError('Vui lòng nhập tên danh mục');
      return;
    }
    const lower = trimmed.toLowerCase();
    const existsInSuggestions = suggestions.some((s) => s.name.toLowerCase() === lower);
    const existsInCustom = customCategories.some((c) => c.name.toLowerCase() === lower);
    if (existsInSuggestions || existsInCustom) {
      setCustomError('Danh mục này đã có trong danh sách');
      return;
    }

    onAddCustom({ name: trimmed, description: null });
    setCustomName('');
    setCustomError(null);
  };

  const allSelected =
    suggestions.length > 0 && suggestions.every((s) => selectedNames.includes(s.name));

  return (
    <div className="space-y-6">
      {/* Suggested Category Selection Grid */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-headline-sm text-on-surface">Danh mục gợi ý cho mô hình của bạn</h2>
            <p className="text-label-sm text-on-surface-variant">
              Chọn các nhóm sản phẩm muốn tạo sẵn (bạn có thể chỉnh sửa hoặc thêm sau).
            </p>
          </div>
          {suggestions.length > 0 && (
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled || allSelected}
                onClick={onSelectAll}
              >
                <CheckSquare className="h-4 w-4 text-primary" />
                <span>Chọn tất cả</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled || selectedNames.length === 0}
                onClick={onClearAll}
              >
                <Square className="h-4 w-4 text-outline" />
                <span>Bỏ chọn</span>
              </Button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {suggestions.map((item) => {
            const checked = selectedNames.includes(item.name);
            return (
              <label
                key={item.name}
                className={cn(
                  'flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-all',
                  checked
                    ? 'border-primary bg-primary-fixed/20 shadow-sm'
                    : 'border-outline-variant/60 bg-surface-container-lowest hover:border-primary/40'
                )}
              >
                <Checkbox
                  checked={checked}
                  disabled={disabled}
                  onCheckedChange={() => onToggleName(item.name)}
                  className="mt-0.5"
                />
                <div className="min-w-0">
                  <p className="text-title-md text-on-surface">{item.name}</p>
                  {item.description && (
                    <p className="mt-0.5 text-label-sm text-on-surface-variant">
                      {item.description}
                    </p>
                  )}
                </div>
              </label>
            );
          })}
        </div>
      </div>

      {/* Add Custom Category */}
      <div className="rounded-xl border border-outline-variant/60 bg-surface-bright p-4 sm:p-5">
        <h3 className="text-title-md text-on-surface">Thêm danh mục tùy chỉnh</h3>
        <form className="mt-3 flex flex-col gap-2.5 sm:flex-row" onSubmit={handleAddCustom}>
          <div className="flex-1">
            <Input
              value={customName}
              onChange={(e) => {
                setCustomName(e.target.value);
                if (customError) setCustomError(null);
              }}
              disabled={disabled}
              placeholder="VD: Combo sáng, Đồ mang đi, Đặc sản..."
              hasError={Boolean(customError)}
              className="h-10 bg-surface-container-lowest"
            />
            {customError && (
              <p className="mt-1 text-label-sm text-error" role="alert">
                {customError}
              </p>
            )}
          </div>
          <Button type="submit" variant="outline" disabled={disabled} className="h-10 shrink-0">
            <FolderPlus className="h-4 w-4 text-primary" />
            <span>Thêm danh mục</span>
          </Button>
        </form>

        {customCategories.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {customCategories.map((cat) => (
              <span
                key={cat.name}
                className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary-fixed/35 px-3 py-1 text-label-md font-medium text-on-primary-fixed-variant"
              >
                <span>{cat.name}</span>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onRemoveCustom(cat.name)}
                  aria-label={`Xóa danh mục ${cat.name}`}
                  className="rounded-full p-0.5 hover:bg-primary/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
