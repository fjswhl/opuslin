import { useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import { formatTakeModelLabel } from '../engine/performance/rubatoStyles';
import { naturalStyle, type Interpretation } from '../engine/performance/interpretation';
import { t } from '../i18n';
import { useStudioStore } from '../store/useStudioStore';
import { Slider } from './ui/slider';
import { Button } from './ui/button';
import './virtuosoStyle.css';

const controls = [
  ['speed', '演奏速度', '较慢', '较快'],
  ['freedom', '演奏自由度', '忠于谱面', '更自由'],
  ['rubato', '呼吸弹性', '规整', '自由吟唱'],
  ['lhSoftness', '左手轻柔度', '饱满清晰', '轻柔托底'],
  ['pedal', '踏板润度', '干脆清透', '浓郁丰润'],
  ['touch', '触键', '轻柔', '有力'],
  ['melody', '声部平衡', '突出伴奏', '突出旋律'],
  ['legato', '连奏程度', '短促', '连贯'],
  ['ornaments', '装饰音', '克制', '华丽'],
] as const;

const presets = [
  ['歌唱', { rubato: 35, lhSoftness: 35, melody: 24, legato: 25, touch: -10, ornaments: 15 }],
  [
    '明晰',
    {
      freedom: -22,
      rubato: -38,
      lhSoftness: -15,
      touch: 10,
      legato: -28,
      pedal: -42,
      ornaments: 20,
    },
  ],
  ['静谧', { touch: -45, lhSoftness: 40, rubato: 12, legato: 18, pedal: 15, ornaments: -45 }],
] as const;

const primaryKeys = new Set<string>(['speed', 'rubato', 'lhSoftness', 'pedal', 'touch']);

export function VirtuosoStyle({
  live = false,
  compact = false,
}: {
  live?: boolean;
  compact?: boolean;
}) {
  const take = useStudioStore((s) =>
    live ? s.takes.find((t) => t.id === s.activeTakeId) : undefined,
  );
  const initial = useStudioStore((s) => s.virtuosoStyle);
  const disabled = useStudioStore((s) => s.busy || s.exportingWav);
  const [saved, setSaved] = useState<Interpretation>();
  const [saving, setSaving] = useState(false);
  const style = take?.virtuoso?.style ?? initial;
  const change = (value: Interpretation) => useStudioStore.getState().setVirtuosoStyle(value, live);
  const dirty = Object.values(style).some(Boolean);
  async function save() {
    setSaving(true);
    try {
      await useStudioStore.getState().saveInterpretation();
      if (!useStudioStore.getState().historyWarning) setSaved(style);
    } finally {
      setSaving(false);
    }
  }
  const primary = compact ? controls.filter(([k]) => primaryKeys.has(k)) : controls;
  const extra = compact ? controls.filter(([k]) => !primaryKeys.has(k)) : [];
  const renderDial = ([key, label, min, upper]: (typeof controls)[number]) => {
    const rate = key === 'speed';
    const rubato = key === 'rubato' && (!live || !!take?.virtuoso?.original.tempo);
    const max = key === 'rubato' && !rubato ? '舒展' : upper;
    const v = (style[key] ?? 0) + (rate ? 100 : 0);
    const id = (live ? 'vn-studio-' : 'vn-editor-') + key;
    return (
      <div key={key} className="vn-dial">
        <div className="vn-line">
          <label htmlFor={id}>{t(label)}</label>
          <output htmlFor={id} className="whitespace-nowrap">
            {rate ? `${v}%` : v === 0 ? t('自然') : `${v > 0 ? '+' : ''}${v}`}
          </output>
        </div>
        <Slider
          id={id}
          min={rate ? 50 : -100}
          max={rate ? 150 : 100}
          step={1}
          value={v}
          disabled={disabled}
          aria-valuetext={
            rate
              ? `${v}%`
              : v
                ? t(v > 0 ? max : min) + ' ' + Math.abs(v)
                : t(rubato ? '自然' : '原始演奏')
          }
          onChange={(e) => change({ ...style, [key]: Number(e.target.value) - (rate ? 100 : 0) })}
        />
        <div className="vn-line vn-scale" aria-hidden="true">
          <span>
            {t(min)}
            {rate && ' 50%'}
          </span>
          {rate && <span>100%</span>}
          {rubato && <span>{t('自然')}</span>}
          <span>
            {t(max)}
            {rate && ' 150%'}
          </span>
        </div>
      </div>
    );
  };
  return (
    <section
      className={compact ? 'vn-style vn-style-compact' : 'vn-style'}
      aria-label={t('演绎微调')}
    >
      <div className="vn-line">
        <h2>{compact ? t('演绎微调') : t('演奏风格')}</h2>
        <Button
          variant="ghost"
          size="sm"
          disabled={disabled || !dirty}
          onClick={() => change(naturalStyle)}
        >
          <RotateCcw />
          {t('恢复原演奏')}
        </Button>
      </div>
      <p>{live ? t('边听边调，只改变当前版本。') : t('在原始演奏基础上调整，生成后仍可微调。')}</p>
      <div className="vn-presets">
        {presets.map(([name, settings]) => {
          const preset = { ...naturalStyle, ...settings, speed: style.speed ?? 0 };
          return (
            <Button
              key={name}
              size="sm"
              variant="toggle"
              disabled={disabled}
              aria-pressed={controls.every(([key]) => (style[key] ?? 0) === preset[key])}
              onClick={() => change(preset)}
            >
              {t(name)}
            </Button>
          );
        })}
      </div>
      <div className="vn-grid">{primary.map(renderDial)}</div>
      {extra.length > 0 && (
        <details className="vn-more">
          <summary>{t('更多演绎维度')}</summary>
          <div className="vn-grid">{extra.map(renderDial)}</div>
        </details>
      )}
      {live && (
        <>
          <div className="vn-line vn-save">
            <span>
              {take ? formatTakeModelLabel(take.model, take.rubatoStyleId, t) : t('表现力演奏')}
            </span>
            <Button
              size="sm"
              variant="outline"
              onClick={save}
              disabled={disabled || saving || saved === style}
            >
              {saved === style ? (
                <>
                  <Check />
                  {t('已存入演奏记录')}
                </>
              ) : (
                t('保存到演奏记录')
              )}
            </Button>
          </div>
          {take?.seed !== undefined && (
            <details className="vn-more">
              <summary>{t('技术参数')}</summary>
              <div className="vn-line vn-scale">
                <span>{t('变体编号')}</span>
                <span className="whitespace-nowrap">{take.seed}</span>
              </div>
            </details>
          )}
        </>
      )}
    </section>
  );
}
