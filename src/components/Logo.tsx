import { Link } from 'react-router-dom';
import logoWhite from '@/assets/logo-betek-white.png';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  linkTo?: string;
  className?: string;
}

const heights = { sm: 'h-6', md: 'h-8', lg: 'h-10' };

export function Logo({ size = 'sm', linkTo = '/', className = '' }: LogoProps) {
  const img = <img src={logoWhite} alt="BeTek by Makaia" className={`${heights[size]} w-auto ${className}`} />;

  if (linkTo) {
    return <Link to={linkTo} className="hover:opacity-80 transition-opacity">{img}</Link>;
  }
  return img;
}
