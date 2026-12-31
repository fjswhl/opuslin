import { useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { facets, type Dimension, type Selections } from '../../../catalog/discovery';
import { t } from '../../i18n';
import type { MessageKey } from '../../i18n/catalog';
import { Button } from '../ui/button';
import { Select, SelectOption } from '../ui/select';

const labels = {
  period: '音乐时期',
  genre: '体裁',
  level: '参考难度',
  duration: '参考时长',
  key: '调性',
  meter: '起始拍号',
  setting: '编制',
} as const;
const advanced = ['level', 'duration', 'key', 'meter', 'setting'] as const;
const dates: Record<string, string> = {
  baroque: '≈ 1600–1750',
  classical: '≈ 1750–1820',
  romantic: '≈ 1820–1900',
  modern: '1900–',
};
export function facetLabel(d: Dimension, value?: string) {
  const label = Object.entries(facets[d]).find(([key]) => key === value)?.[1];
  return label ? t(label) : '';
}

interface MenuProps {
  label: MessageKey;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; text: string }[];
  id?: string;
  disabled?: boolean;
  retry?: () => void;
}
export function CatalogField({ label, value, onChange, options, id, disabled, retry }: MenuProps) {
  const selectId = id ?? `catalog-${label}`;
  return (
    <div className="catalog-field">
      <label htmlFor={selectId}>
        <span>{t(label)}</span>
        <Select
          id={selectId}
          aria-label={t(label)}
          value={value}
          onValueChange={onChange}
          disabled={disabled}
          wrapperClassName="w-full"
        >
          <SelectOption value="">{t('全部')}</SelectOption>
          {options.map((o) => (
            <SelectOption key={o.value} value={o.value}>
              {o.text}
            </SelectOption>
          ))}
        </Select>
      </label>
      {retry && (
        <Button size="sm" variant="link" onClick={retry}>
          {t('重试')}
        </Button>
      )}
    </div>
  );
}

interface FilterProps {
  selected: Selections;
  select: (d: Dimension, value: string) => void;
  clear: () => void;
  filtered: boolean;
  composer: MenuProps;
  collection?: MenuProps;
}
export function CatalogFilters({
  selected,
  select,
  clear,
  filtered,
  composer,
  collection,
}: FilterProps) {
  const [expanded, setExpanded] = useState(false);
  const active = advanced.filter((d) => selected[d]);
  function field(d: keyof typeof labels) {
    const options = Object.entries(facets[d]).map(([value, label]) => ({
      value,
      text: d === 'period' && dates[value] ? t(label) + ' · ' + dates[value] : t(label),
    }));
    return (
      <CatalogField
        key={d}
        label={labels[d]}
        value={selected[d] ?? ''}
        onChange={(v) => select(d, v)}
        options={options}
      />
    );
  }
  return (
    <section className="catalog-filters" aria-label={t('筛选曲谱')}>
      <div className="catalog-toolbar">
        <CatalogField {...composer} />
        {collection && <CatalogField {...collection} />}
        {field('period')}
        {field('genre')}
        <div className="catalog-actions">
          <Button
            variant="ghost"
            className="catalog-more"
            aria-label={t('更多筛选')}
            aria-expanded={expanded}
            aria-controls="catalog-advanced"
            onClick={() => setExpanded(!expanded)}
          >
            <SlidersHorizontal aria-hidden="true" />
            {t('更多筛选')}
            {active.length > 0 && <b>{active.length}</b>}
          </Button>
          {filtered && (
            <Button size="sm" variant="link" onClick={clear}>
              {t('清除筛选')}
            </Button>
          )}
        </div>
      </div>
      <div id="catalog-advanced" hidden={!expanded} className="catalog-advanced">
        {expanded && advanced.map(field)}
      </div>
      {!expanded && active.length > 0 && (
        <div className="catalog-applied">
          {active.map((d) => (
            <Button
              variant="secondary"
              size="sm"
              key={d}
              aria-label={t('移除筛选：{0}', facetLabel(d, selected[d]))}
              onClick={() => select(d, '')}
            >
              {facetLabel(d, selected[d])}
              <X aria-hidden="true" />
            </Button>
          ))}
        </div>
      )}
    </section>
  );
}
