const POLICY_URL = 'https://hola.betek.la/politica-de-tratamiento-de-datos-betek';

export function AppFooter() {
  return (
    <footer className="border-t border-border px-6 py-4 text-center">
      <p className="text-xs text-muted-foreground">
        BeTek Radar IA — Un producto de{' '}
        <a href="https://betek.la" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">BeTek</a>
        {' '}• Grupo Makaia
      </p>
      <a
        href={POLICY_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="text-xs text-muted-foreground/70 hover:text-muted-foreground transition-colors mt-1 inline-block"
      >
        Política de tratamiento de datos
      </a>
    </footer>
  );
}

export function PolicyNotice() {
  return (
    <p className="text-xs text-muted-foreground text-center mt-3">
      Al continuar aceptas nuestra{' '}
      <a href={POLICY_URL} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
        Política de tratamiento de datos
      </a>
    </p>
  );
}
