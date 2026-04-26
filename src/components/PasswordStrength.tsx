interface PasswordStrengthProps {
  password: string;
}

export function getPasswordCriteria(password: string) {
  return {
    minLength: password.length >= 8,
    hasNumber: /\d/.test(password),
    hasUppercase: /[A-Z]/.test(password),
    hasSpecial: /[!@#$%^&*()_+\-=\[\]{}|;':",./<>?`~\\]/.test(password),
  };
}

export function isPasswordValid(password: string) {
  const c = getPasswordCriteria(password);
  // hasSpecial es solo sugerencia visual, no bloquea el registro
  return c.minLength && c.hasNumber && c.hasUppercase;
}

export function PasswordStrength({ password }: PasswordStrengthProps) {
  if (!password) return null;

  const criteria = getPasswordCriteria(password);
  const met = [criteria.minLength, criteria.hasNumber, criteria.hasUppercase].filter(Boolean).length;

  const level = met <= 1 ? 'weak' : met === 2 ? 'medium' : 'strong';
  const label = level === 'weak' ? 'Débil' : level === 'medium' ? 'Media' : 'Fuerte';
  const color = level === 'weak' ? 'bg-red-500' : level === 'medium' ? 'bg-[#F9B32A]' : 'bg-[#00C98D]';
  const textColor = level === 'weak' ? 'text-red-500' : level === 'medium' ? 'text-[#F9B32A]' : 'text-[#00C98D]';
  const pct = (met / 3) * 100;

  return (
    <div className="space-y-2 mt-2">
      <div className="h-2 rounded-full bg-muted overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-300 ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <div className="flex items-center justify-between text-xs">
        <span className={textColor}>
          Contraseña {label} {level === 'strong' && '✓'}
        </span>
      </div>
      <ul className="space-y-1 text-xs text-muted-foreground">
        <li className={criteria.minLength ? 'text-[#00C98D]' : ''}>
          {criteria.minLength ? '✓' : '○'} Mínimo 8 caracteres
        </li>
        <li className={criteria.hasNumber ? 'text-[#00C98D]' : ''}>
          {criteria.hasNumber ? '✓' : '○'} Al menos 1 número
        </li>
        <li className={criteria.hasUppercase ? 'text-[#00C98D]' : ''}>
          {criteria.hasUppercase ? '✓' : '○'} Al menos 1 mayúscula
        </li>
        <li className={criteria.hasSpecial ? 'text-[#00C98D]' : ''}>
          {criteria.hasSpecial ? '✓' : '○'} Un carácter especial (!@#...) — sugerido
        </li>
      </ul>
    </div>
  );
}
