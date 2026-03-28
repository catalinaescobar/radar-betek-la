import { useState, useRef, useCallback, useEffect } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { trackEvento } from '@/lib/tracking';
import { getPlan } from '@/data/planes';

interface InvitePanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  empresaId: string;
  empresaNombre: string;
  plan: string;
  existingAreas: string[];
  usedDiagCount: number;
  onInviteSent: () => void;
}

interface ParsedEmail {
  email: string;
  valid: boolean;
  duplicate: boolean;
  duplicateDate?: string;
  nombre?: string;
  cargo?: string;
}

interface CsvRow {
  correo: string;
  nombre?: string;
  area?: string;
  cargo?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function InvitePanel({
  open, onOpenChange, empresaId, empresaNombre, plan, existingAreas, usedDiagCount, onInviteSent,
}: InvitePanelProps) {
  const [tab, setTab] = useState('paste');
  const [emailText, setEmailText] = useState('');
  const [area, setArea] = useState('');
  const [newArea, setNewArea] = useState('');
  const [showNewArea, setShowNewArea] = useState(false);
  const [existingTokens, setExistingTokens] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [parsedEmails, setParsedEmails] = useState<ParsedEmail[]>([]);
  // CSV state
  const [csvRows, setCsvRows] = useState<CsvRow[]>([]);
  const [csvErrors, setCsvErrors] = useState<string[]>([]);
  const [csvDuplicates, setCsvDuplicates] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const planInfo = getPlan(plan);
  const diagLimit = planInfo.diagnosticos_ind;
  const isUnlimited = diagLimit === Infinity;

  // Load existing invitations for duplicate detection
  useEffect(() => {
    if (!open || !empresaId) return;
    supabase.from('invitaciones').select('email, created_at').eq('empresa_id', empresaId).then(({ data }) => {
      const map: Record<string, string> = {};
      data?.forEach(i => { map[i.email.toLowerCase()] = i.created_at; });
      setExistingTokens(map);
    });
  }, [open, empresaId]);

  // Parse pasted emails
  useEffect(() => {
    const raw = emailText
      .split(/[\n,;]+/)
      .map(e => e.trim().toLowerCase())
      .filter(Boolean);
    const seen = new Set<string>();
    const parsed: ParsedEmail[] = raw.map(email => {
      const valid = EMAIL_REGEX.test(email);
      const duplicate = email in existingTokens;
      const duplicateDate = existingTokens[email];
      const isDuplInBatch = seen.has(email);
      seen.add(email);
      return { email, valid: valid && !isDuplInBatch, duplicate, duplicateDate };
    });
    setParsedEmails(parsed);
  }, [emailText, existingTokens]);

  const validEmails = parsedEmails.filter(e => e.valid && !e.duplicate);
  const invalidEmails = parsedEmails.filter(e => !e.valid);
  const duplicateEmails = parsedEmails.filter(e => e.duplicate);

  // CSV parsing
  const handleCsvUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
      if (lines.length < 2) { setCsvErrors(['El archivo está vacío o no tiene datos']); return; }
      const header = lines[0].toLowerCase().split(',').map(h => h.trim());
      const emailIdx = header.findIndex(h => h === 'correo' || h === 'email');
      if (emailIdx === -1) { setCsvErrors(['No se encontró la columna "correo" en el CSV']); return; }
      const nombreIdx = header.findIndex(h => h === 'nombre');
      const areaIdx = header.findIndex(h => h === 'area' || h === 'área');
      const cargoIdx = header.findIndex(h => h === 'cargo');
      const rows: CsvRow[] = [];
      const errors: string[] = [];
      const dupes: string[] = [];
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(',').map(c => c.trim());
        const correo = cols[emailIdx]?.toLowerCase();
        if (!correo) continue;
        if (!EMAIL_REGEX.test(correo)) { errors.push(correo); continue; }
        if (correo in existingTokens) { dupes.push(correo); continue; }
        rows.push({
          correo,
          nombre: nombreIdx >= 0 ? cols[nombreIdx] : undefined,
          area: areaIdx >= 0 ? cols[areaIdx] : undefined,
          cargo: cargoIdx >= 0 ? cols[cargoIdx] : undefined,
        });
      }
      setCsvRows(rows);
      setCsvErrors(errors);
      setCsvDuplicates(dupes);
    };
    reader.readAsText(file);
  };

  const downloadTemplate = () => {
    const csv = 'correo,nombre,area,cargo\nmaria@empresa.co,María García,Tecnología,Desarrolladora\ncarlos@empresa.co,Carlos Ruiz,Comercial,Ejecutivo de ventas\n';
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'plantilla_invitaciones_betek.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  const getInviteCount = () => tab === 'paste' ? validEmails.length : csvRows.length;
  const selectedArea = showNewArea ? newArea : area;

  const handleConfirm = async () => {
    setSending(true);
    try {
      const rows = tab === 'paste'
        ? validEmails.map(e => ({
            empresa_id: empresaId,
            email: e.email,
            area: selectedArea || null,
            nombre: null,
            cargo: null,
          }))
        : csvRows.map(r => ({
            empresa_id: empresaId,
            email: r.correo,
            area: r.area || selectedArea || null,
            nombre: r.nombre || null,
            cargo: r.cargo || null,
          }));

      const { error } = await supabase.from('invitaciones').insert(rows as any);
      if (error) throw error;

      trackEvento('invitaciones_enviadas', { metadata: { count: rows.length, empresa_id: empresaId } });
      toast({ title: `✅ ${rows.length} invitaciones enviadas` });
      onInviteSent();
      onOpenChange(false);
      // Reset
      setEmailText(''); setCsvRows([]); setCsvErrors([]); setCsvDuplicates([]);
      setShowConfirm(false); setArea(''); setNewArea(''); setShowNewArea(false);
    } catch (err) {
      toast({ title: 'Error al enviar invitaciones', variant: 'destructive' });
    }
    setSending(false);
  };

  const afterCount = usedDiagCount + getInviteCount();

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto bg-card border-border">
        <SheetHeader>
          <SheetTitle className="font-heading text-foreground">Invitar colaboradores</SheetTitle>
        </SheetHeader>

        {!showConfirm ? (
          <div className="mt-6 space-y-6">
            {/* Shareable link — always visible */}
            <div className="rounded-lg border border-border bg-background p-4">
              <p className="text-sm font-medium text-foreground mb-2">O comparte el link directamente</p>
              <div className="flex gap-2 items-center">
                <code className="flex-1 text-xs bg-muted px-3 py-2 rounded-md text-muted-foreground truncate">
                  {window.location.origin}/diagnostico-individual?token={empresaId}
                </code>
                <Button variant="outline" size="sm" onClick={() => {
                  navigator.clipboard.writeText(`${window.location.origin}/diagnostico-individual?token=${empresaId}`);
                  toast({ title: '✅ Link copiado' });
                }}>
                  📋 Copiar
                </Button>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Ideal para compartir por WhatsApp o en reuniones de equipo.
              </p>
            </div>

            <Tabs value={tab} onValueChange={setTab}>
              <TabsList className="w-full">
                <TabsTrigger value="paste" className="flex-1 text-xs">✉ Pegar correos</TabsTrigger>
                <TabsTrigger value="csv" className="flex-1 text-xs">📄 Subir CSV</TabsTrigger>
              </TabsList>

              <TabsContent value="paste" className="space-y-4 mt-4">
                <div>
                  <label className="text-sm text-muted-foreground block mb-1">
                    Pega los correos de tus colaboradores (uno por línea o separados por coma)
                  </label>
                  <textarea
                    className="w-full h-32 rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
                    placeholder="maria@empresa.co&#10;carlos@empresa.co&#10;ana.gomez@empresa.co"
                    value={emailText}
                    onChange={e => setEmailText(e.target.value)}
                  />
                </div>

                {parsedEmails.length > 0 && (
                  <div className="text-sm space-y-1">
                    <p className="text-muted-foreground">
                      {parsedEmails.length} correos detectados · <span className="text-success">{validEmails.length} válidos</span>
                      {invalidEmails.length > 0 && <> · <span className="text-destructive">{invalidEmails.length} con error</span></>}
                      {duplicateEmails.length > 0 && <> · <span className="text-warning">{duplicateEmails.length} duplicados</span></>}
                    </p>
                    {invalidEmails.map(e => (
                      <p key={e.email} className="text-xs text-destructive">✗ {e.email} — formato no válido</p>
                    ))}
                    {duplicateEmails.map(e => (
                      <p key={e.email} className="text-xs text-warning">
                        ⚠ {e.email} — ya invitado el {e.duplicateDate ? new Date(e.duplicateDate).toLocaleDateString('es-CO') : ''}
                      </p>
                    ))}
                  </div>
                )}

                {/* Area selector */}
                <div>
                  <label className="text-sm text-muted-foreground block mb-1">Área (opcional)</label>
                  {!showNewArea ? (
                    <Select value={area} onValueChange={v => { if (v === '__new') { setShowNewArea(true); } else setArea(v); }}>
                      <SelectTrigger><SelectValue placeholder="Seleccionar área" /></SelectTrigger>
                      <SelectContent>
                        {existingAreas.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}
                        <SelectItem value="__new">+ Nueva área...</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : (
                    <div className="flex gap-2">
                      <Input placeholder="Nombre del área" value={newArea} onChange={e => setNewArea(e.target.value)} />
                      <Button variant="ghost" size="sm" onClick={() => { setShowNewArea(false); setNewArea(''); }}>✕</Button>
                    </div>
                  )}
                </div>

                <Button
                  className="w-full"
                  disabled={validEmails.length === 0}
                  onClick={() => setShowConfirm(true)}
                >
                  Enviar invitaciones ›
                </Button>
              </TabsContent>

              <TabsContent value="csv" className="space-y-4 mt-4">
                <div
                  className="border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer hover:border-primary/50 transition-colors"
                  onClick={() => fileRef.current?.click()}
                  onDragOver={e => e.preventDefault()}
                  onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) handleCsvUpload(f); }}
                >
                  <span className="text-3xl block mb-2">📄</span>
                  <p className="text-sm text-muted-foreground">Arrastra tu CSV aquí</p>
                  <p className="text-xs text-muted-foreground mt-1">o <span className="text-primary underline">seleccionar archivo</span></p>
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".csv"
                    className="hidden"
                    onChange={e => { const f = e.target.files?.[0]; if (f) handleCsvUpload(f); }}
                  />
                </div>

                <Button variant="outline" size="sm" className="w-full text-xs" onClick={downloadTemplate}>
                  ⬇ Descargar plantilla CSV
                </Button>

                {csvRows.length > 0 && (
                  <div className="text-sm space-y-1">
                    <p className="text-success">✅ {csvRows.length} colaboradores detectados</p>
                    {csvErrors.length > 0 && <p className="text-destructive">⚠️ {csvErrors.length} correos con error</p>}
                    {csvDuplicates.length > 0 && <p className="text-warning">🔁 {csvDuplicates.length} ya fueron invitados</p>}
                  </div>
                )}

                {/* Area selector for CSV too */}
                {csvRows.length > 0 && !csvRows.some(r => r.area) && (
                  <div>
                    <label className="text-sm text-muted-foreground block mb-1">Área para todos (si no viene en CSV)</label>
                    {!showNewArea ? (
                      <Select value={area} onValueChange={v => { if (v === '__new') { setShowNewArea(true); } else setArea(v); }}>
                        <SelectTrigger><SelectValue placeholder="Seleccionar área" /></SelectTrigger>
                        <SelectContent>
                          {existingAreas.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}
                          <SelectItem value="__new">+ Nueva área...</SelectItem>
                        </SelectContent>
                      </Select>
                    ) : (
                      <div className="flex gap-2">
                        <Input placeholder="Nombre del área" value={newArea} onChange={e => setNewArea(e.target.value)} />
                        <Button variant="ghost" size="sm" onClick={() => { setShowNewArea(false); setNewArea(''); }}>✕</Button>
                      </div>
                    )}
                  </div>
                )}

                <Button
                  className="w-full"
                  disabled={csvRows.length === 0}
                  onClick={() => setShowConfirm(true)}
                >
                  Continuar con los {csvRows.length} válidos ›
                </Button>
              </TabsContent>
            </Tabs>
          </div>
        ) : (
          /* Confirmation screen */
          <div className="mt-6 space-y-6">
            <h3 className="font-heading text-lg font-bold text-foreground">Resumen de envío</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Colaboradores a invitar:</span>
                <span className="font-bold text-foreground">{getInviteCount()}</span>
              </div>
              {selectedArea && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Área asignada:</span>
                  <span className="text-foreground">{selectedArea}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted-foreground">Plan actual:</span>
                <span className="text-foreground">{planInfo.nombre} ({isUnlimited ? '∞' : diagLimit} diagnósticos{isUnlimited ? '' : '/plan'})</span>
              </div>
              {!isUnlimited && (
                <>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Diagnósticos usados:</span>
                    <span className="text-foreground">{usedDiagCount} / {diagLimit}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Después de este envío:</span>
                    <span className={`font-bold ${afterCount > diagLimit ? 'text-destructive' : 'text-foreground'}`}>
                      {afterCount} / {diagLimit}
                    </span>
                  </div>
                </>
              )}
            </div>

            <div className="rounded-lg border border-warning/20 bg-warning/5 p-3 text-xs text-muted-foreground">
              ⚠️ Recuerda: cada colaborador que complete el diagnóstico usa 1 cupo de tu plan.
            </div>

            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => setShowConfirm(false)}>Cancelar</Button>
              <Button className="flex-1" onClick={handleConfirm} disabled={sending}>
                {sending ? 'Enviando...' : 'Confirmar y enviar ›'}
              </Button>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
