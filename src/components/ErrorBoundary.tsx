import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'Fallo crítico en el núcleo del Oráculo.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error in ErrorBoundary:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#08040f] text-[#f3e8ff] flex items-center justify-center p-6 font-cyber">
          <div className="max-w-lg w-full border-2 border-[#ef4444] bg-[#16071c] p-6 space-y-4">
            <div className="text-xs tracking-widest text-[#ef4444] font-bold uppercase">
              ALERTA DE SISTEMA // EXCEPCIÓN DETECTADA
            </div>
            <p className="text-xs text-[#fca5a5] break-words bg-[#09030e] p-3 border border-[#ef4444]/40">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, errorMessage: '' })}
              className="px-4 py-2 bg-[#f5c518] text-[#08040f] font-bold text-xs tracking-widest uppercase cursor-pointer"
            >
              REINICIAR INTERFAZ
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
