// D-CRASH-1: without this, an error while drawing any screen leaves the whole app blank. It shows a short message
// and opens the app again. It touches no saved data.
import { Component, type ReactNode } from 'react';
import { Button } from './Button';

export class ErrorScreen extends Component<{ children: ReactNode; onReload?: () => void }, { broken: boolean }> {
  override state = { broken: false };

  static getDerivedStateFromError() {
    return { broken: true };
  }

  override render() {
    if (!this.state.broken) return this.props.children;
    const reload = this.props.onReload ?? (() => window.location.reload());
    return (
      <div className="app-error" role="alert">
        <h1 className="title">حدث خطأ</h1>
        <p className="note">توقّفت هذه الصفحة. ما حفظته باقٍ على هاتفك.</p>
        <Button kind="primary" onClick={reload}>أعد فتح التطبيق</Button>
      </div>
    );
  }
}
