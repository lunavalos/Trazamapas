'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  DollarSign,
  ExternalLink,
  RefreshCw,
  Save,
} from 'lucide-react';
import { cmsFetch } from './types';
import type { ExchangeRateMode, ExchangeRatesPayload } from '@/lib/exchangeRates';

interface ExchangeRatesManagerProps {
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

export function ExchangeRatesManager({ onNotify }: ExchangeRatesManagerProps) {
  const [loading, setLoading] = useState(true);
  const [refreshingLive, setRefreshingLive] = useState(false);
  const [saving, setSaving] = useState(false);

  const [payloadData, setPayloadData] = useState<ExchangeRatesPayload | null>(null);

  const [megaMode, setMegaMode] = useState<ExchangeRateMode>('auto');
  const [megaRate, setMegaRate] = useState<string>('');
  const [megaVisible, setMegaVisible] = useState(true);

  const [nefMode, setNefMode] = useState<ExchangeRateMode>('auto');
  const [nefRate, setNefRate] = useState<string>('');
  const [nefVisible, setNefVisible] = useState(true);

  const loadRates = useCallback(async (fresh = false) => {
    if (fresh) {
      setRefreshingLive(true);
    } else {
      setLoading(true);
    }

    try {
      const res = await fetch(`/api/exchange-rates${fresh ? '?fresh=1' : ''}`, {
        cache: 'no-store',
      });
      if (!res.ok) throw new Error('No se pudieron consultar los tipos de cambio.');
      const data = (await res.json()) as ExchangeRatesPayload;
      setPayloadData(data);

      if (!fresh) {
        setMegaMode(data.megaTravel.mode);
        setMegaRate(
          data.megaTravel.manualRate !== null ? data.megaTravel.manualRate.toFixed(2) : '',
        );
        setMegaVisible(data.megaTravel.visible);

        setNefMode(data.nefertari.mode);
        setNefRate(
          data.nefertari.manualRate !== null ? data.nefertari.manualRate.toFixed(2) : '',
        );
        setNefVisible(data.nefertari.visible);
      } else {
        onNotify('Tipos de cambio consultados en vivo desde los sitios oficiales.');
      }
    } catch (err: any) {
      onNotify(err?.message || 'No se pudieron consultar los tipos de cambio.', 'error');
    } finally {
      setLoading(false);
      setRefreshingLive(false);
    }
  }, [onNotify]);

  useEffect(() => {
    loadRates(false);
  }, [loadRates]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    const parsedMega = megaRate.trim() ? Number(megaRate) : null;
    const parsedNef = nefRate.trim() ? Number(nefRate) : null;

    if (megaMode === 'manual' && (!parsedMega || !Number.isFinite(parsedMega) || parsedMega <= 0)) {
      onNotify('Ingresa un tipo de cambio válido para MEGA Travel en modo Manual.', 'error');
      return;
    }
    if (nefMode === 'manual' && (!parsedNef || !Number.isFinite(parsedNef) || parsedNef <= 0)) {
      onNotify('Ingresa un tipo de cambio válido para Nefertari en modo Manual.', 'error');
      return;
    }

    setSaving(true);
    const res = await cmsFetch('globals/exchange-rates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        megaTravelMode: megaMode,
        megaTravelRate: parsedMega,
        megaTravelVisible: megaVisible,
        nefertariMode: nefMode,
        nefertariRate: parsedNef,
        nefertariVisible: nefVisible,
      }),
    });
    setSaving(false);

    if (!res.ok) {
      onNotify(
        res.errorMessage ||
          'No se pudo guardar en Payload. Verifica que el backend esté actualizado.',
        'error',
      );
      return;
    }

    onNotify('Tipos de cambio guardados correctamente.');
    await loadRates(false);
  };

  if (loading) {
    return (
      <div className="rounded-[20px] border border-[#2C0054]/10 bg-white p-[32px] text-center text-sm text-[#5a5a72]">
        Consultando tipos de cambio oficiales...
      </div>
    );
  }

  const operators = [
    {
      key: 'megatravel' as const,
      title: 'MEGA Travel',
      officialLabel: 'megatravel.com.mx',
      officialUrl: 'https://www.megatravel.com.mx/',
      resolved: payloadData?.megaTravel,
      mode: megaMode,
      setMode: setMegaMode,
      rate: megaRate,
      setRate: setMegaRate,
      visible: megaVisible,
      setVisible: setMegaVisible,
    },
    {
      key: 'nefertari' as const,
      title: 'Nefertari Travel',
      officialLabel: 'nefertaritravel.com.mx',
      officialUrl: 'https://nefertaritravel.com.mx/',
      resolved: payloadData?.nefertari,
      mode: nefMode,
      setMode: setNefMode,
      rate: nefRate,
      setRate: setNefRate,
      visible: nefVisible,
      setVisible: setNefVisible,
    },
  ];

  return (
    <div className="space-y-[24px]">
      <div className="flex flex-col gap-[12px] sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-[#8e6300]">
            BARRA DE NAVEGACIÓN
          </p>
          <h1 className="mt-[4px] text-2xl font-bold tracking-tight text-[#2C0054] sm:text-3xl">
            Tipos de Cambio
          </h1>
          <p className="mt-[4px] text-sm text-[#5a5a72]">
            Configura los tipos de cambio USD → MXN de MEGA Travel y Nefertari que aparecen en el menú principal.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadRates(true)}
          disabled={refreshingLive}
          className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-[8px] rounded-[12px] border border-[#2C0054]/20 bg-white px-[16px] text-xs font-bold text-[#2C0054] hover:bg-[#f7f5f8] disabled:opacity-60"
        >
          <RefreshCw
            aria-hidden="true"
            className={`h-[15px] w-[15px] ${refreshingLive ? 'animate-spin' : ''}`}
          />
          {refreshingLive ? 'Consultando...' : 'Consultar sitios oficiales'}
        </button>
      </div>

      {payloadData && !payloadData.configAvailable && (
        <div className="flex items-start gap-[12px] rounded-[16px] border border-amber-200 bg-amber-50 p-[16px] text-sm text-amber-900">
          <AlertCircle aria-hidden="true" className="mt-[2px] h-[18px] w-[18px] shrink-0 text-amber-600" />
          <div>
            <p className="font-bold">Modo automático en vivo activo</p>
            <p className="mt-[2px] text-xs leading-relaxed">
              Los tipos de cambio ya se están jalando automáticamente desde los sitios oficiales en el sitio web. Para guardar ajustes manuales desde aquí, asegúrate de redesplegar el backend de Payload con el nuevo global <code>exchange-rates</code>.
            </p>
          </div>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-[24px]">
        <div className="grid gap-[20px] lg:grid-cols-2">
          {operators.map((op) => {
            const liveRate = op.resolved?.liveRate ?? null;
            const effectiveRate =
              op.mode === 'manual'
                ? op.rate.trim()
                  ? Number(op.rate)
                  : null
                : liveRate ?? (op.rate.trim() ? Number(op.rate) : null);

            return (
              <div
                key={op.key}
                className="rounded-[20px] border border-[#2C0054]/12 bg-white p-[22px] shadow-xs space-y-[18px]"
              >
                <div className="flex items-start justify-between gap-[12px]">
                  <div>
                    <div className="flex items-center gap-[8px]">
                      <span className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-[10px] bg-[#2C0054] text-[#F4B92A]">
                        <DollarSign aria-hidden="true" className="h-[18px] w-[18px]" />
                      </span>
                      <div>
                        <h2 className="text-lg font-bold text-[#2C0054]">{op.title}</h2>
                        <a
                          href={op.officialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-[4px] text-xs font-medium text-[#5a5a72] hover:text-[#2C0054] hover:underline"
                        >
                          <span>{op.officialLabel}</span>
                          <ExternalLink aria-hidden="true" className="h-[11px] w-[11px]" />
                        </a>
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-[#5a5a72]">
                      Mostrando en sitio
                    </span>
                    <span className="text-2xl font-bold text-[#2C0054] tabular-nums">
                      {effectiveRate && Number.isFinite(effectiveRate)
                        ? `$${effectiveRate.toFixed(2)}`
                        : '—'}
                    </span>
                    <span className="ml-[4px] text-xs font-semibold text-[#5a5a72]">MXN</span>
                  </div>
                </div>

                {/* Live Official Status Box */}
                <div className="flex items-center justify-between gap-[10px] rounded-[12px] border border-[#2C0054]/10 bg-[#f7f5f8] px-[14px] py-[10px]">
                  <div className="flex items-center gap-[8px] text-xs">
                    {liveRate !== null ? (
                      <>
                        <CheckCircle2 aria-hidden="true" className="h-[15px] w-[15px] text-emerald-600 shrink-0" />
                        <span className="text-[#2C0054]">
                          Oficial en vivo:{' '}
                          <strong className="tabular-nums">${liveRate.toFixed(2)} MXN</strong>
                        </span>
                      </>
                    ) : (
                      <>
                        <AlertCircle aria-hidden="true" className="h-[15px] w-[15px] text-amber-600 shrink-0" />
                        <span className="text-[#5a5a72]">
                          No se pudo leer en vivo (usará respaldo manual)
                        </span>
                      </>
                    )}
                  </div>
                  {liveRate !== null && (
                    <button
                      type="button"
                      onClick={() => op.setRate(liveRate.toFixed(2))}
                      className="cursor-pointer text-[11px] font-bold text-[#2C0054] underline hover:text-[#8e6300]"
                    >
                      Copiar al campo
                    </button>
                  )}
                </div>

                {/* Mode selector */}
                <div>
                  <label className="block text-xs font-semibold text-[#2C0054] mb-[6px]">
                    Origen del tipo de cambio
                  </label>
                  <div className="grid grid-cols-2 gap-[8px]">
                    <button
                      type="button"
                      onClick={() => op.setMode('auto')}
                      className={`min-h-[42px] cursor-pointer rounded-[10px] border px-[12px] text-xs font-bold transition ${
                        op.mode === 'auto'
                          ? 'border-[#2C0054] bg-[#2C0054] text-[#F4B92A]'
                          : 'border-[#2C0054]/15 bg-[#f7f5f8] text-[#5a5a72] hover:text-[#2C0054]'
                      }`}
                    >
                      Automático (Sitio oficial)
                    </button>
                    <button
                      type="button"
                      onClick={() => op.setMode('manual')}
                      className={`min-h-[42px] cursor-pointer rounded-[10px] border px-[12px] text-xs font-bold transition ${
                        op.mode === 'manual'
                          ? 'border-[#2C0054] bg-[#2C0054] text-[#F4B92A]'
                          : 'border-[#2C0054]/15 bg-[#f7f5f8] text-[#5a5a72] hover:text-[#2C0054]'
                      }`}
                    >
                      Manual (Personalizado)
                    </button>
                  </div>
                </div>

                {/* Manual / Fallback Rate input */}
                <div>
                  <label className="block text-xs font-semibold text-[#2C0054]">
                    {op.mode === 'manual'
                      ? 'Tipo de cambio manual (MXN) *'
                      : 'Tipo de cambio de respaldo (opcional, MXN)'}
                  </label>
                  <div className="relative mt-[6px]">
                    <span className="pointer-events-none absolute left-[12px] top-1/2 -translate-y-1/2 text-sm font-bold text-[#2C0054]/60">
                      $
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="1"
                      max="100"
                      required={op.mode === 'manual'}
                      value={op.rate}
                      onChange={(e) => op.setRate(e.target.value)}
                      placeholder={liveRate !== null ? liveRate.toFixed(2) : '19.50'}
                      className="min-h-[44px] w-full rounded-[10px] border border-[#2C0054]/15 bg-[#f7f5f8] pl-[28px] pr-[52px] text-sm font-semibold text-[#2C0054] tabular-nums"
                    />
                    <span className="pointer-events-none absolute right-[12px] top-1/2 -translate-y-1/2 text-xs font-bold text-[#5a5a72]">
                      MXN
                    </span>
                  </div>
                  <p className="mt-[4px] text-[11px] text-[#5a5a72]">
                    {op.mode === 'manual'
                      ? 'Este valor reemplazará el del sitio oficial y se mostrará en el navbar.'
                      : 'Si el sitio oficial no responde temporalmente, se mostrará este valor de respaldo.'}
                  </p>
                </div>

                {/* Visibility Toggle */}
                <label className="flex cursor-pointer items-center gap-[10px] pt-[4px]">
                  <input
                    type="checkbox"
                    checked={op.visible}
                    onChange={(e) => op.setVisible(e.target.checked)}
                    className="h-[16px] w-[16px] rounded border-[#2C0054]/30 accent-[#2C0054]"
                  />
                  <span className="text-xs font-semibold text-[#2C0054]">
                    Mostrar en la barra de navegación
                  </span>
                </label>
              </div>
            );
          })}
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-[8px] rounded-[12px] bg-[#F4B92A] px-[24px] text-sm font-bold text-[#2C0054] shadow-sm hover:bg-[#e5a817] disabled:opacity-60"
          >
            <Save aria-hidden="true" className="h-[16px] w-[16px]" />
            {saving ? 'Guardando...' : 'Guardar configuración'}
          </button>
        </div>
      </form>
    </div>
  );
}
