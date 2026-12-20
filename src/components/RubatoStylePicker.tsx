import { LoaderCircle, RotateCcw } from 'lucide-react';
import { naturalStyle, type Interpretation } from '../engine/performance/interpretation';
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

function SlurPhraseIcon({ size = 15 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3.2 7.8C6.4 3.4 13.6 3.4 16.8 7.8" />
      <ellipse
        cx="6.1"
        cy="14.3"
        rx="2.15"
        ry="1.55"
        transform="rotate(-18 6.1 14.3)"
        fill="currentColor"
        stroke="none"
      />
      <path d="M8 13.8V7.8" />
      <ellipse
        cx="13.4"
        cy="12.8"
        rx="2.15"
        ry="1.55"
        transform="rotate(-18 13.4 12.8)"
        fill="currentColor"
        stroke="none"
      />
      <path d="M15.3 12.3V6.8" />
    </svg>
  );
}

const QUICK_EXPRESSION_DIALS = [
  ['rubato', '呼吸弹性', '规整', '自由吟唱'],
  ['lhSoftness', '左手轻柔度', '饱满清晰', '轻柔托底'],
  ['pedal', '踏板润度', '干脆清透', '浓郁丰润'],
] as const;

interface RubatoStylePickerProps {
  idPrefix: string;
  value: RubatoStyleId;
  onChange: (styleId: RubatoStyleId) => void;
  variant?: 'strip' | 'panel' | 'sidebar';
  disabled?: boolean;
  switchingStyleId?: RubatoStyleId | null;
  switchingPct?: number;
  error?: boolean;
  onRetry?: () => void;
  suggestPop?: boolean;
  showIntensity?: boolean;
  cfgScale?: number;
  onCfgScaleChange?: (cfg: number) => void;
  expression?: Interpretation;
  onExpressionChange?: (next: Interpretation) => void;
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
  expression,
  onExpressionChange,
}: RubatoStylePickerProps) {
  const active = getRubatoStyle(value);
  const switching = switchingStyleId !== null ? getRubatoStyle(switchingStyleId) : null;
  const isMoreSelected = !active.featured;
  const moreSelectId = `${idPrefix}-more-style`;
  const cfgSliderId = `${idPrefix}-cfg`;
  const controlsDisabled = disabled || switching !== null;
  const isSidebar = variant === 'sidebar';
  const expr = expression ?? naturalStyle;
  const exprDirty = Boolean(
    expression &&
      ((expression.rubato ?? 0) !== 0 ||
        (expression.lhSoftness ?? 0) !== 0 ||
        (expression.pedal ?? 0) !== 0),
  );

  return (
    <section
      className={`rubato-picker rubato-picker--${variant}`}
      aria-label={t('演奏气质')}
    >
      <div className="rubato-head">
        <h3 className="rubato-title">
          <SlurPhraseIcon size={isSidebar ? 15 : 16} />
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
            className={isSidebar ? 'w-full justify-center' : undefined}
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
          wrapperClassName={isSidebar ? 'rubato-more-wrap w-full' : 'rubato-more-wrap'}
          className={isSidebar ? 'rubato-more-trigger w-full justify-center' : 'rubato-more-trigger'}
          data-active={isMoreSelected}
          value={isMoreSelected ? String(value) : 'more'}
          valueLabel={
            isMoreSelected
              ? t(active.labelKey)
              : isSidebar
                ? t('更多风格')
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

      {expression && onExpressionChange && (
        <div className="rubato-fine" role="group" aria-label={t('演绎微调')}>
          <div className="rubato-fine-head">
            <span className="rubato-fine-title">{t('演绎微调')}</span>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="rubato-fine-reset"
              disabled={controlsDisabled || !exprDirty}
              onClick={() =>
                onExpressionChange({
                  ...expr,
                  rubato: 0,
                  lhSoftness: 0,
                  pedal: 0,
                })
              }
            >
              <RotateCcw aria-hidden="true" />
              <span>{t('恢复默认')}</span>
            </Button>
          </div>
          <div className="rubato-fine-list">
            {QUICK_EXPRESSION_DIALS.map(([key, label, lowLabel, highLabel]) => {
              const dialId = `${idPrefix}-expr-${key}`;
              const val = expr[key] ?? 0;
              const readout = val === 0 ? t('自然') : `${val > 0 ? '+' : ''}${val}`;
              const spoken =
                val === 0
                  ? t('自然')
                  : `${t(val > 0 ? highLabel : lowLabel)} ${Math.abs(val)}`;
              return (
                <div key={key} className="rubato-fine-dial">
                  <div className="rubato-fine-row">
                    <label htmlFor={dialId}>{t(label)}</label>
                    <output htmlFor={dialId} className="whitespace-nowrap" data-active={val !== 0}>
                      {readout}
                    </output>
                  </div>
                  <Slider
                    id={dialId}
                    min={-100}
                    max={100}
                    step={5}
                    value={val}
                    disabled={controlsDisabled}
                    aria-valuetext={spoken}
                    onChange={(e) =>
                      onExpressionChange({
                        ...expr,
                        [key]: Number(e.target.value),
                      })
                    }
                  />
                  <div className="rubato-fine-scale" aria-hidden="true">
                    <span>{t(lowLabel)}</span>
                    <span>{t(highLabel)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
