import React from 'react';
import { pongThemes } from '@/lib/themes';
import { useTranslation } from 'react-i18next';

interface LoadingAnimationProps {
  size?: 'small' | 'medium' | 'large';
  className?: string;
}

export function LoadingAnimation({ size = 'medium', className = '' }: LoadingAnimationProps) {
  const theme = pongThemes[0]; // Default theme
  const { t } = useTranslation();
  
  const sizeStyles = {
    small: { fontSize: '20px' },
    medium: { fontSize: '28px' },
    large: { fontSize: '36px' }
  };

  return (
    <div 
      className={`inline-flex items-center justify-center font-bold ${className}`}
      style={{
        ...sizeStyles[size],
        color: theme.colors.text
      }}
    >
      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
        .loading-pulse {
          animation: pulse 1.5s ease-in-out infinite;
        }
      `}</style>
      
      <span className="loading-pulse">
        {t('common.loading', 'Loading')}...
      </span>
    </div>
  );
}

export default LoadingAnimation;