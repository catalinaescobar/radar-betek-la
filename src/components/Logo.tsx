import { Link } from 'react-router-dom';
import logoWhite from '@/assets/logo-betek-white.png';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  linkTo?: string;
  className?: string;
  showRadar?: boolean;
}

const heights = { sm: 'h-6', md: 'h-8', lg: 'h-10' };

export function Logo({ size = 'sm', linkTo = '/', className = '', showRadar = true }: LogoProps) {
  const content = (
    <span className="inline-flex items-center gap-2">
      <img src={logoWhite} alt="BeTek by Makaia" className={`${heights[size]} w-auto ${className}`} />
      {showRadar && (
        <span className="font-heading font-bold text-accent text-sm tracking-wide">Radar IA</span>
      )}
    </span>
  );

  if (linkTo) {
    return <Link to={linkTo} className="hover:opacity-80 transition-opacity">{content}</Link>;
  }
  return content;
}
