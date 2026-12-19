import { LoaderCircle, Sparkles } from 'lucide-react';
import {
  DEFAULT_RUBATO_CFG,
  FEATURED_RUBATO_STYLES,
  MORE_RUBATO_STYLES,
  getRubatoStyle,
  isRubatoStyleId,
  type RubatoStyleId,
} from '../engine/performance/rubatoStyles';
import { t } from '../i18n';
import { Button } from './ui/button';
import { Select, SelectOption } from './ui/select';
import { Slider } from './ui/slider';
import './rubatoStylePicker.css';

interface RubatoStylePickerProps {
  idPrefix: string;
  value: RubatoStyleId;
  onChange: (styleId: RubatoStyleId) => void;
  variant?: 'strip' | 'panel';
  disabled?: boolean;
  switchingStyleId?: RubatoStyleId | null;
  switchingPct?: number;
  error?: boolean;
  onRetry?: () => void;
  suggestPop?: boolean;
  showIntensity?: boolean;
  cfgScale?: number;
  onCfgScaleChange?: (cfg: number) => void;
}

export function RubatoStylePicker({
  idPrefix,
  value,
  onChange,
  variant = 'strip',
  disabled = false,
  switchingStyleId = null,
  switchingPct,
  error = false,
  onRetry,
  suggestPop = false,
  showIntensity = false,
  cfgScale = DEFAULT_RUBATO_CFG,
  onCfgScaleChange,
}: RubatoStylePickerProps) {
  const active = getRubatoStyle(value);
  const switching = switchingStyleId !== null ? getRubatoStyle(switchingStyleId) : null;
  const isMoreSelected = !active.featured;
  const moreSelectId = `${idPrefix}-more-style`;
  const cfgSliderId = `${idPrefix}-cfg`;
  const controlsDisabled = disabled || switching !== null;

  return (
    <section
      className={`rubato-picker rubato-picker--${variant}`}
      aria-label={t('演奏气质')}
    >
      <div className="rubato-head">
        <h3 className="rubato-title">
          <Sparkles size={15} aria-hidden="true" />
          <span className="rubato-title-engine">OpuslinRubato</span>
          <span>·</span>
          <span>{t('演奏气质')}</span>
        </h3>
        {switching && (
          <span className="rubato-status" role="status" aria-live="polite">
            <LoaderCircle className="spin" aria-hidden="true" />
            <span>
              {t('正在切换至「{0}」…', t(switching.labelKey))}
              {switchingPct !== undefined && switchingPct > 0 && switchingPct < 100 ? (
                <span className="whitespace-nowrap"> {switchingPct}%</span>
              ) : null}
            </span>
          </span>
        )}
      </div>

      <div className="rubato-pills" role="group" aria-label={t('演奏气质')}>
        {FEATURED_RUBATO_STYLES.map((style) => (
          <Button
            key={style.key}
            size="sm"
            variant="toggle"
            disabled={controlsDisabled}
            aria-pressed={value === style.id}
            data-rubato-style={style.key}
            onClick={() => onChange(style.id)}
          >
            {t(style.labelKey)}
          </Button>
        ))}

        <Select
          id={moreSelectId}
          aria-label={t('更多风格')}
          size="sm"
          disabled={controlsDisabled}
          wrapperClassName="rubato-more-wrap"
          className="rubato-more-trigger"
          data-active={isMoreSelected}
          value={isMoreSelected ? String(value) : 'more'}
          valueLabel={
            isMoreSelected
              ? t(active.labelKey)
              : t('更多风格（{0} 种）', MORE_RUBATO_STYLES.length)
          }
          onValueChange={(raw) => {
            const parsed = Number(raw);
            if (isRubatoStyleId(parsed)) onChange(parsed);
          }}
        >
          <SelectOption value="more" hidden>
            {t('更多风格（{0} 种）', MORE_RUBATO_STYLES.length)}
          </SelectOption>
          {MORE_RUBATO_STYLES.map((style) => (
            <SelectOption key={style.key} value={String(style.id)}>
              {t(style.labelKey)}
            </SelectOption>
          ))}
        </Select>
      </div>

      <p className="rubato-hint">{t(active.hintKey)}</p>

      {suggestPop && value !== 15 && !switching && (
        <div className="rubato-suggest" role="status">
          <span>{t('适合流行或影视曲目，推荐试试「流行抒情」')}</span>
          <Button size="sm" variant="outline" disabled={controlsDisabled} onClick={() => onChange(15)}>
            {t('切换')}
          </Button>
        </div>
      )}

      {error && (
        <div className="rubato-error" role="status">
          <span>{t('切换风格失败，请重试。')}</span>
          {onRetry && (
            <Button size="sm" variant="outline" disabled={controlsDisabled} onClick={onRetry}>
              {t('重试')}
            </Button>
          )}
        </div>
      )}

      {showIntensity && value > 0 && onCfgScaleChange && (
        <div className="rubato-intensity">
          <div className="rubato-intensity-row">
            <label htmlFor={cfgSliderId}>{t('风格浓度')}</label>
            <output htmlFor={cfgSliderId} className="whitespace-nowrap">
              {cfgScale.toFixed(2)}×
            </output>
          </div>
          <Slider
            id={cfgSliderId}
            min={1.0}
            max={1.65}
            step={0.05}
            value={cfgScale}
            disabled={controlsDisabled}
            aria-valuetext={`${cfgScale.toFixed(2)}×`}
            onChange={(e) => onCfgScaleChange(Number(e.target.value))}
          />
          <div className="rubato-intensity-scale" aria-hidden="true">
            <span>{t('含蓄自然')}</span>
            <span>{t('鲜明强烈')}</span>
          </div>
        </div>
      )}
    </section>
  );
}
