const POLICY_URL = 'https://beteksolutions-my.sharepoint.com/:b:/g/personal/direccion_betek_la/IQCIhM1fk4ztTJH_BeGFeS3pAVyKV4kHI3G1kQjBXt6BTGA?e=Ph5BYj';
const WA_URL = 'https://wa.me/573003038108';
const ADDRESS_SHORT = 'Cra 43a # 34 - 155 Of. 701, Almacentro, Medellín, Colombia';
const MAPS_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ADDRESS_SHORT)}`;

export function AppFooter() {
  return (
    <footer className="border-t border-border px-6 py-6 mt-auto">
      <div className="max-w-6xl mx-auto grid gap-6 md:grid-cols-2 text-center md:text-left">
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">
            BeTek Radar IA — Un producto de{' '}
            <a href="https://betek.la" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">BeTek</a>
            {' '}• Grupo Makaia
          </p>
          <a
            href={POLICY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-muted-foreground/70 hover:text-muted-foreground transition-colors inline-block"
          >
            Política de tratamiento de datos
          </a>
        </div>
        <div className="space-y-1 text-xs text-muted-foreground md:text-right">
          <div>
            <a href="mailto:hola@betek.la" className="hover:text-foreground transition-colors">hola@betek.la</a>
            {' · '}
            <a href={WA_URL} target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors">WhatsApp</a>
          </div>
          <div>
            <a href={MAPS_URL} target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors">
              {ADDRESS_SHORT}
            </a>
          </div>
        </div>
      </div>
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
