
import React from 'react';
import { AlertCircle, RefreshCw, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    // Ignore Google Translate / browser extension DOM errors silently
    if (
      error?.message?.includes('removeChild') ||
      error?.message?.includes('insertBefore') ||
      error?.message?.includes('NotFoundError')
    ) {
      // Log but don't crash the whole app for DOM mutation errors
      console.warn('[ErrorBoundary] DOM mutation error (likely browser extension):', error.message);
      return { hasError: false, error: null, errorInfo: null };
    }
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    // Don't setState for DOM errors — getDerivedStateFromError already handled it
    if (
      error?.message?.includes('removeChild') ||
      error?.message?.includes('insertBefore') ||
      error?.message?.includes('NotFoundError')
    ) {
      return;
    }
    console.error('[ErrorBoundary] caught:', error, errorInfo);
    this.setState({ errorInfo });
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  render() {
    if (this.state.hasError) {
      const isDev = import.meta.env?.DEV;
      return (
        <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center">
          <div className="w-20 h-20 bg-destructive/10 rounded-full flex items-center justify-center mb-6">
            <AlertCircle className="w-10 h-10 text-destructive" />
          </div>
          <h1 className="text-3xl font-bold text-foreground mb-4">Une erreur inattendue est survenue</h1>
          <p className="text-muted-foreground max-w-lg mb-8">
            L'application a rencontré un problème. Vous pouvez essayer de recharger la page ou retourner à l'accueil.
          </p>

          {isDev && this.state.error && (
            <div className="bg-muted p-4 rounded-lg text-left max-w-2xl w-full overflow-auto mb-8">
              <p className="font-mono text-sm text-destructive font-semibold">
                {this.state.error.toString()}
              </p>
            </div>
          )}

          <div className="flex gap-4">
            <Button onClick={this.handleReset} variant="outline" size="lg" className="gap-2">
              <RefreshCw size={18} />
              Réessayer
            </Button>
            <Button onClick={() => { this.handleReset(); window.location.href = '/'; }} size="lg" className="gap-2">
              <Home size={18} />
              Retour à l'accueil
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
