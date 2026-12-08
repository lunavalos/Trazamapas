'use client';

import { useId, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Eye, EyeOff, Lock } from 'lucide-react';
import { type AdminUser, cmsFetch } from './types';

interface AdminLoginProps {
  onSuccess: (user: AdminUser) => void;
}

export function AdminLogin({ onSuccess }: AdminLoginProps) {
  const emailId = useId();
  const passwordId = useId();
  const errorId = useId();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    const res = await cmsFetch<{ user?: AdminUser }>('users/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim(), password }),
    });

    setSubmitting(false);

    if (!res.ok || !res.data?.user) {
      setError(
        res.status === 401
          ? 'Correo o contraseña incorrectos. Verifica tus datos e intenta de nuevo.'
          : res.errorMessage || 'No se pudo iniciar sesión.',
      );
      return;
    }

    onSuccess(res.data.user);
  };

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-[#2C0054] px-[16px] py-[48px] text-[#060000]">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 22%, rgba(244, 185, 42, 0.22) 0%, rgba(44, 0, 84, 0) 60%)',
        }}
      />

      <div className="relative z-10 w-full max-w-[440px]">
        <div className="mb-[28px] flex flex-col items-center text-center">
          <img
            src="/images/trazamapas logo.webp"
            alt="TrazaMapas"
            className="h-[52px] w-auto object-contain brightness-0 invert"
          />
          <span className="mt-[12px] inline-flex items-center gap-[6px] rounded-full border border-[#F4B92A]/40 bg-[#F4B92A]/15 px-[12px] py-[5px] text-[11px] font-bold tracking-wider text-[#F4B92A]">
            <Lock aria-hidden="true" className="h-[12px] w-[12px]" />
            PANEL DE ADMINISTRACIÓN
          </span>
        </div>

        <div className="rounded-[24px] border border-white/10 bg-white p-[28px] shadow-2xl sm:p-[32px]">
          <h1 className="text-2xl font-bold tracking-tight text-[#2C0054]">
            Iniciar sesión
          </h1>
          <p className="mt-[4px] text-sm text-[#5a5a72]">
            Accede para administrar viajes, artículos del blog, documentos RNT e imágenes.
          </p>

          <form onSubmit={handleSubmit} className="mt-[24px] space-y-[18px]" method="POST">
            <div>
              <label htmlFor={emailId} className="block text-sm font-semibold text-[#2C0054]">
                Correo electrónico <span aria-hidden="true" className="text-[#c58c00]">*</span>
              </label>
              <input
                id={emailId}
                name="email"
                type="email"
                required
                autoComplete="username"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="next"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="correo@trazamapas.com.mx"
                className="mt-[6px] min-h-[48px] w-full rounded-[12px] border border-[#2C0054]/20 bg-[#f7f5f8] px-[14px] text-base text-[#060000] focus-visible:outline-2 focus-visible:outline-[#2C0054]"
              />
            </div>

            <div>
              <label htmlFor={passwordId} className="block text-sm font-semibold text-[#2C0054]">
                Contraseña <span aria-hidden="true" className="text-[#c58c00]">*</span>
              </label>
              <div className="relative mt-[6px]">
                <input
                  id={passwordId}
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  enterKeyHint="done"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="••••••••••••"
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? errorId : undefined}
                  className="min-h-[48px] w-full rounded-[12px] border border-[#2C0054]/20 bg-[#f7f5f8] pl-[14px] pr-[48px] text-base text-[#060000] focus-visible:outline-2 focus-visible:outline-[#2C0054]"
                />
                <button
                  type="button"
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-[8px] top-1/2 inline-flex h-[36px] w-[36px] -translate-y-1/2 cursor-pointer items-center justify-center rounded-[8px] text-[#5a5a72] transition-colors hover:bg-[#2C0054]/8 hover:text-[#2C0054]"
                >
                  {showPassword ? (
                    <EyeOff aria-hidden="true" className="h-[16px] w-[16px]" />
                  ) : (
                    <Eye aria-hidden="true" className="h-[16px] w-[16px]" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div
                id={errorId}
                role="alert"
                className="rounded-[12px] border border-red-200 bg-red-50 px-[14px] py-[10px] text-sm font-medium text-red-700"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="min-h-[48px] w-full cursor-pointer rounded-[12px] bg-[#F4B92A] px-[20px] text-base font-bold text-[#2C0054] shadow-sm transition-colors hover:bg-[#e5a817] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4B92A] disabled:opacity-60"
            >
              {submitting ? 'Ingresando...' : 'Entrar al panel'}
            </button>
          </form>
        </div>

        <div className="mt-[24px] text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-[6px] text-sm font-medium text-white/75 transition-colors hover:text-[#F4B92A]"
          >
            <ArrowLeft aria-hidden="true" className="h-[16px] w-[16px]" />
            Volver a TrazaMapas
          </Link>
        </div>
      </div>
    </div>
  );
}
