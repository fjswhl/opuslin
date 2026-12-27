import { Component, type ReactNode } from 'react';
import { t } from '../i18n';
import { Button } from './ui/button';
import { Card } from './ui/card';

type Props = {
  level?: 'root' | 'route' | 'stand';
  onClose?: () => void;
  children: ReactNode;
};

export class ErrorBoundary extends Component<Props, { err: boolean }> {
  state = { err: false };
  static getDerivedStateFromError() {
    return { err: true };
  }
  render() {
    if (!this.state.err) return this.props.children;
    const { level, onClose } = this.props;
    const root = level === 'root';
    const card = (
      <Card className="studio-empty grid items-center text-center" role="alert">
        <h1>{t(root ? '应用遇到意外错误' : '页面出现意外错误')}</h1>
        <p>
          {t(
            root
              ? '请重新加载页面，或返回发现页继续使用。'
              : '你可以重试当前页面，或返回发现页继续使用。',
          )}
        </p>
        <div className="studio-empty-actions">
          <Button onClick={() => (root ? location.reload() : this.setState({ err: false }))}>
            {t(root ? '重新加载页面' : '重试')}
          </Button>
          {level === 'stand' && onClose ? (
            <Button variant="outline" onClick={onClose}>
              {t('返回')}
            </Button>
          ) : (
            <Button asChild variant="outline">
              <a href="/">{t('返回发现')}</a>
            </Button>
          )}
        </div>
      </Card>
    );
    return root ? (
      <div style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', padding: 24 }}>
        {card}
      </div>
    ) : level === 'stand' ? (
      <main id="stand-main" tabIndex={-1} className="stand-status">
        {card}
      </main>
    ) : (
      card
    );
  }
}
