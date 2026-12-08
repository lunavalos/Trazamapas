'use client';

import { useId, useState } from 'react';
import { Eye, EyeOff, Shield, Trash2, UserPlus, Users as UsersIcon } from 'lucide-react';
import { type AdminUser, cmsFetch } from './types';
import { ConfirmDialog } from './ConfirmDialog';

interface UsersManagerProps {
  users: AdminUser[];
  currentUser: AdminUser;
  onRefresh: () => Promise<void>;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

export function UsersManager({
  users,
  currentUser,
  onRefresh,
  onNotify,
}: UsersManagerProps) {
  const nameId = useId();
  const emailId = useId();
  const passwordId = useId();
  const roleId = useId();

  const isAdmin = currentUser.role !== 'user';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'admin' | 'user'>('admin');
  const [showPassword, setShowPassword] = useState(false);
  const [creating, setCreating] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<AdminUser | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleCreate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setCreating(true);

    const res = await cmsFetch('users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: name.trim(),
        email: email.trim(),
        password,
        role,
      }),
    });

    setCreating(false);

    if (!res.ok) {
      onNotify(res.errorMessage || 'No se pudo crear el usuario.', 'error');
      return;
    }

    setName('');
    setEmail('');
    setPassword('');
    setRole('admin');
    await onRefresh();
    onNotify('Usuario creado correctamente.');
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await cmsFetch(`users/${deleteTarget.id}`, { method: 'DELETE' });
    setDeleting(false);

    if (!res.ok) {
      onNotify(res.errorMessage || 'No se pudo eliminar el usuario.', 'error');
      setDeleteTarget(null);
      return;
    }

    setDeleteTarget(null);
    await onRefresh();
    onNotify('Usuario eliminado.');
  };

  return (
    <div className="space-y-[24px]">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-widest text-[#8e6300]">
          CONFIGURACIÓN
        </p>
        <h1 className="mt-[4px] text-2xl font-bold tracking-tight text-[#2C0054] sm:text-3xl">
          Usuarios del Panel
        </h1>
        <p className="mt-[4px] text-sm text-[#5a5a72]">
          Administra los accesos de administradores y editores de TrazaMapas.
        </p>
      </div>

      <div className="grid gap-[24px] lg:grid-cols-12">
        <div className="space-y-[12px] lg:col-span-7">
          {users.map((user) => {
            const isSelf = String(user.id) === String(currentUser.id);
            return (
              <div
                key={String(user.id)}
                className="flex items-center justify-between gap-[14px] rounded-[16px] border border-[#2C0054]/10 bg-white p-[16px] shadow-xs"
              >
                <div className="flex min-w-0 items-center gap-[14px]">
                  <span className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full bg-[#2C0054] text-sm font-bold text-[#F4B92A]">
                    {(user.name || user.email || 'A').slice(0, 2).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-[8px]">
                      <p className="truncate text-sm font-bold text-[#2C0054]">
                        {user.name || 'Usuario'}
                      </p>
                      {isSelf && (
                        <span className="rounded-full bg-[#F4B92A]/25 px-[8px] py-[2px] text-[10px] font-bold text-[#7c5600]">
                          Tu sesión
                        </span>
                      )}
                      {user.role && (
                        <span className="inline-flex items-center gap-[4px] rounded-full bg-[#2C0054]/8 px-[8px] py-[2px] text-[10px] font-semibold text-[#2C0054]">
                          <Shield aria-hidden="true" className="h-[10px] w-[10px]" />
                          {user.role === 'admin' ? 'Administrador' : 'Editor'}
                        </span>
                      )}
                    </div>
                    <p className="truncate text-xs text-[#5a5a72]">{user.email}</p>
                  </div>
                </div>

                {isAdmin && !isSelf && (
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(user)}
                    className="inline-flex cursor-pointer items-center gap-[4px] rounded-[10px] px-[12px] py-[8px] text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    <Trash2 aria-hidden="true" className="h-[14px] w-[14px]" />
                    Eliminar
                  </button>
                )}
              </div>
            );
          })}

          {users.length === 0 && (
            <div className="rounded-[16px] border border-[#2C0054]/10 bg-white py-[44px] text-center text-sm text-[#5a5a72]">
              <UsersIcon aria-hidden="true" className="mx-auto h-[32px] w-[32px] opacity-40" />
              <p className="mt-[8px]">No se encontraron usuarios.</p>
            </div>
          )}
        </div>

        {isAdmin && (
          <div className="lg:col-span-5">
            <div className="rounded-[18px] border border-[#2C0054]/12 bg-white p-[22px] shadow-xs">
              <div className="flex items-center gap-[10px]">
                <span className="inline-flex h-[36px] w-[36px] items-center justify-center rounded-[10px] bg-[#F4B92A]/25 text-[#2C0054]">
                  <UserPlus aria-hidden="true" className="h-[16px] w-[16px]" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-[#2C0054]">Nuevo usuario</h2>
                  <p className="text-xs text-[#5a5a72]">Crea una nueva cuenta de acceso.</p>
                </div>
              </div>

              <form onSubmit={handleCreate} className="mt-[18px] space-y-[14px]" method="POST">
                <div>
                  <label htmlFor={nameId} className="block text-xs font-semibold text-[#2C0054]">
                    Nombre completo *
                  </label>
                  <input
                    id={nameId}
                    type="text"
                    required
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="ej. Ana López"
                    className="mt-[4px] min-h-[44px] w-full rounded-[10px] border border-[#2C0054]/15 bg-[#f7f5f8] px-[12px] text-sm"
                  />
                </div>

                <div>
                  <label htmlFor={emailId} className="block text-xs font-semibold text-[#2C0054]">
                    Correo electrónico *
                  </label>
                  <input
                    id={emailId}
                    type="email"
                    required
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nombre@trazamapas.com.mx"
                    className="mt-[4px] min-h-[44px] w-full rounded-[10px] border border-[#2C0054]/15 bg-[#f7f5f8] px-[12px] text-sm"
                  />
                </div>

                <div>
                  <label htmlFor={roleId} className="block text-xs font-semibold text-[#2C0054]">
                    Rol *
                  </label>
                  <select
                    id={roleId}
                    value={role}
                    onChange={(e) => setRole(e.target.value === 'user' ? 'user' : 'admin')}
                    className="mt-[4px] min-h-[44px] w-full rounded-[10px] border border-[#2C0054]/15 bg-[#f7f5f8] px-[12px] text-sm"
                  >
                    <option value="admin">Administrador (Acceso total)</option>
                    <option value="user">Editor (Solo contenido)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor={passwordId} className="block text-xs font-semibold text-[#2C0054]">
                    Contraseña *
                  </label>
                  <div className="relative mt-[4px]">
                    <input
                      id={passwordId}
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mínimo 8 caracteres"
                      className="min-h-[44px] w-full rounded-[10px] border border-[#2C0054]/15 bg-[#f7f5f8] pl-[12px] pr-[42px] text-sm"
                    />
                    <button
                      type="button"
                      aria-pressed={showPassword}
                      aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-[6px] top-1/2 inline-flex h-[32px] w-[32px] -translate-y-1/2 cursor-pointer items-center justify-center rounded-[8px] text-[#5a5a72] hover:bg-[#2C0054]/8"
                    >
                      {showPassword ? (
                        <EyeOff aria-hidden="true" className="h-[15px] w-[15px]" />
                      ) : (
                        <Eye aria-hidden="true" className="h-[15px] w-[15px]" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={creating}
                  className="min-h-[44px] w-full cursor-pointer rounded-[12px] bg-[#F4B92A] text-sm font-bold text-[#2C0054] hover:bg-[#e5a817] disabled:opacity-60"
                >
                  {creating ? 'Creando usuario...' : 'Crear usuario'}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="¿Eliminar este usuario?"
        description={`"${deleteTarget?.name || deleteTarget?.email || ''}" perderá acceso al panel.`}
        confirmLabel="Sí, eliminar"
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
