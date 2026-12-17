'use client';

import { useCallback, useEffect, useId, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Compass,
  DollarSign,
  ExternalLink,
  FileText,
  FolderKanban,
  Image as ImageIcon,
  LogOut,
  MapPin,
  Menu,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users as UsersIcon,
  X,
} from 'lucide-react';
import {
  type AdminBlogCategory,
  type AdminDocument,
  type AdminMedia,
  type AdminPost,
  type AdminTrip,
  type AdminTripCategory,
  type AdminTripOperator,
  type AdminUser,
  cmsFetch,
  extractId,
  resolveMediaUrl,
} from './types';
import { AdminLogin } from './AdminLogin';
import { TripEditor } from './TripEditor';
import { PostEditor } from './PostEditor';
import { CatalogsManager } from './CatalogsManager';
import { MediaManager } from './MediaManager';
import { DocumentsManager } from './DocumentsManager';
import { UsersManager } from './UsersManager';
import { ExchangeRatesManager } from './ExchangeRatesManager';
import { ConfirmDialog } from './ConfirmDialog';

type Section =
  | 'trips'
  | 'posts'
  | 'catalogs'
  | 'media'
  | 'documents'
  | 'exchange-rates'
  | 'users';

export function AdminDashboard() {
  const tripSearchId = useId();
  const postSearchId = useId();

  const [authLoading, setAuthLoading] = useState(true);
  const [user, setUser] = useState<AdminUser | null>(null);
  const [backendOffline, setBackendOffline] = useState(false);

  const [section, setSection] = useState<Section>('trips');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [trips, setTrips] = useState<AdminTrip[]>([]);
  const [posts, setPosts] = useState<AdminPost[]>([]);
  const [tripCategories, setTripCategories] = useState<AdminTripCategory[]>([]);
  const [tripOperators, setTripOperators] = useState<AdminTripOperator[]>([]);
  const [blogCategories, setBlogCategories] = useState<AdminBlogCategory[]>([]);
  const [mediaList, setMediaList] = useState<AdminMedia[]>([]);
  const [documents, setDocuments] = useState<AdminDocument[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [dataLoading, setDataLoading] = useState(false);

  // Trips view state
  const [tripQuery, setTripQuery] = useState('');
  const [tripCategoryFilter, setTripCategoryFilter] = useState<string>('all');
  const [tripMode, setTripMode] = useState<'list' | 'create' | 'edit'>('list');
  const [editingTrip, setEditingTrip] = useState<AdminTrip | null>(null);

  // Posts view state
  const [postQuery, setPostQuery] = useState('');
  const [postMode, setPostMode] = useState<'list' | 'create' | 'edit'>('list');
  const [editingPost, setEditingPost] = useState<AdminPost | null>(null);

  // Delete dialog
  const [deleteTarget, setDeleteTarget] = useState<{
    endpoint: string;
    title: string;
    description: string;
    afterDelete: () => Promise<void>;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [toast, setToast] = useState<{
    message: string;
    tone: 'success' | 'error';
  } | null>(null);

  const showToast = useCallback(
    (message: string, tone: 'success' | 'error' = 'success') => {
      setToast({ message, tone });
    },
    [],
  );

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const loadTrips = useCallback(async () => {
    const res = await cmsFetch<{ docs?: AdminTrip[] }>(
      'trips?depth=1&limit=100&sort=-updatedAt',
    );
    if (res.ok && Array.isArray(res.data?.docs)) setTrips(res.data.docs);
  }, []);

  const loadPosts = useCallback(async () => {
    const res = await cmsFetch<{ docs?: AdminPost[] }>(
      'posts?depth=1&limit=100&draft=true&sort=-updatedAt',
    );
    if (res.ok && Array.isArray(res.data?.docs)) setPosts(res.data.docs);
  }, []);

  const loadCatalogs = useCallback(async () => {
    const [tcRes, opRes, bcRes] = await Promise.all([
      cmsFetch<{ docs?: AdminTripCategory[] }>('trip-categories?depth=1&limit=100&sort=title'),
      cmsFetch<{ docs?: AdminTripOperator[] }>('trip-operators?depth=1&limit=100&sort=title'),
      cmsFetch<{ docs?: AdminBlogCategory[] }>('categories?limit=100&sort=name'),
    ]);
    if (tcRes.ok && Array.isArray(tcRes.data?.docs)) setTripCategories(tcRes.data.docs);
    if (opRes.ok && Array.isArray(opRes.data?.docs)) setTripOperators(opRes.data.docs);
    if (bcRes.ok && Array.isArray(bcRes.data?.docs)) setBlogCategories(bcRes.data.docs);
  }, []);

  const loadMedia = useCallback(async () => {
    const res = await cmsFetch<{ docs?: AdminMedia[] }>('media?limit=250&sort=-createdAt');
    if (res.ok && Array.isArray(res.data?.docs)) setMediaList(res.data.docs);
  }, []);

  const loadDocuments = useCallback(async () => {
    const res = await cmsFetch<{ docs?: AdminDocument[] }>('documents?limit=50&sort=-updatedAt');
    if (res.ok && Array.isArray(res.data?.docs)) setDocuments(res.data.docs);
  }, []);

  const loadUsers = useCallback(async () => {
    const res = await cmsFetch<{ docs?: AdminUser[] }>('users?limit=100&sort=createdAt');
    if (res.ok && Array.isArray(res.data?.docs)) setUsers(res.data.docs);
  }, []);

  const loadAll = useCallback(async () => {
    setDataLoading(true);
    await Promise.all([
      loadTrips(),
      loadPosts(),
      loadCatalogs(),
      loadMedia(),
      loadDocuments(),
      loadUsers(),
    ]);
    setDataLoading(false);
  }, [loadTrips, loadPosts, loadCatalogs, loadMedia, loadDocuments, loadUsers]);

  useEffect(() => {
    let mounted = true;
    async function checkSession() {
      const res = await cmsFetch<{ user?: AdminUser | null }>('users/me');
      if (!mounted) return;
      if (res.status === 503) {
        setBackendOffline(true);
      } else if (res.ok && res.data?.user) {
        setUser(res.data.user);
      }
      setAuthLoading(false);
    }
    checkSession();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (user) {
      loadAll();
    }
  }, [user, loadAll]);

  const handleLogout = async () => {
    await cmsFetch('users/logout', { method: 'POST' });
    setUser(null);
    setTripMode('list');
    setPostMode('list');
  };

  const switchSection = (next: Section) => {
    setSection(next);
    setTripMode('list');
    setEditingTrip(null);
    setPostMode('list');
    setEditingPost(null);
    setSidebarOpen(false);
  };

  const filteredTrips = useMemo(() => {
    const q = tripQuery.trim().toLowerCase();
    return trips.filter((trip) => {
      if (tripCategoryFilter !== 'all') {
        const hasCat = (trip.categories || []).some(
          (c) => String(extractId(c)) === tripCategoryFilter,
        );
        if (!hasCat) return false;
      }
      if (!q) return true;
      return (
        trip.title.toLowerCase().includes(q) ||
        trip.location?.toLowerCase().includes(q) ||
        trip.slug?.toLowerCase().includes(q)
      );
    });
  }, [trips, tripQuery, tripCategoryFilter]);

  const filteredPosts = useMemo(() => {
    const q = postQuery.trim().toLowerCase();
    if (!q) return posts;
    return posts.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.excerpt?.toLowerCase().includes(q) ||
        p.slug?.toLowerCase().includes(q),
    );
  }, [posts, postQuery]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await cmsFetch(deleteTarget.endpoint, { method: 'DELETE' });
    setDeleting(false);
    if (!res.ok) {
      showToast(res.errorMessage || 'No se pudo eliminar.', 'error');
      setDeleteTarget(null);
      return;
    }
    const after = deleteTarget.afterDelete;
    setDeleteTarget(null);
    await after();
    showToast('Elemento eliminado correctamente.');
  };

  if (authLoading) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[#2C0054] text-white">
        <img
          src="/images/favicon.png"
          alt="TrazaMapas"
          className="h-[56px] w-[56px] animate-pulse object-contain"
        />
        <p className="mt-[14px] text-xs font-bold uppercase tracking-widest text-[#F4B92A]">
          Cargando panel TrazaMapas...
        </p>
      </div>
    );
  }

  if (backendOffline) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#2C0054] px-[16px]">
        <div className="max-w-[420px] rounded-[24px] bg-white p-[32px] text-center shadow-2xl">
          <AlertCircle aria-hidden="true" className="mx-auto h-[40px] w-[40px] text-amber-600" />
          <h1 className="mt-[12px] text-xl font-bold text-[#2C0054]">Backend desconectado</h1>
          <p className="mt-[8px] text-sm text-[#5a5a72]">
            No se pudo conectar con Payload CMS. Verifica que el servidor del backend esté activo y recarga esta página.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-[20px] min-h-[44px] cursor-pointer rounded-[12px] bg-[#F4B92A] px-[20px] text-sm font-bold text-[#2C0054] hover:bg-[#e5a817]"
          >
            Reintentar conexión
          </button>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AdminLogin onSuccess={(u) => setUser(u)} />;
  }

  const navItems: Array<{
    id: Section;
    label: string;
    count: number;
    Icon: typeof Compass;
  }> = [
    { id: 'trips', label: 'Viajes', count: trips.length, Icon: Compass },
    { id: 'posts', label: 'Blog / Consejos', count: posts.length, Icon: BookOpen },
    {
      id: 'catalogs',
      label: 'Catálogos',
      count: tripCategories.length + tripOperators.length + blogCategories.length,
      Icon: FolderKanban,
    },
    { id: 'media', label: 'Imágenes', count: mediaList.length, Icon: ImageIcon },
    { id: 'documents', label: 'Documentos RNT', count: documents.length, Icon: FileText },
    { id: 'exchange-rates', label: 'Tipos de Cambio', count: 2, Icon: DollarSign },
    { id: 'users', label: 'Usuarios', count: users.length, Icon: UsersIcon },
  ];

  return (
    <div className="flex min-h-dvh bg-[#f7f5f8] text-[#060000]">
      {sidebarOpen && (
        <div
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-[#2C0054]/60 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Left Purple Brand Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[280px] shrink-0 flex-col border-r border-white/10 bg-[#2C0054] text-white transition-transform duration-200 lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/12 px-[20px] py-[20px]">
          <button
            type="button"
            onClick={() => switchSection('trips')}
            className="flex cursor-pointer items-center gap-[10px] text-left"
          >
            <img
              src="/images/trazamapas logo.webp"
              alt="TrazaMapas"
              className="h-[34px] w-auto object-contain brightness-0 invert"
            />
          </button>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Cerrar menú lateral"
            className="inline-flex h-[36px] w-[36px] cursor-pointer items-center justify-center rounded-[10px] text-white/70 hover:bg-white/10 lg:hidden"
          >
            <X aria-hidden="true" className="h-[20px] w-[20px]" />
          </button>
        </div>

        <nav aria-label="Menú del panel" className="flex-1 space-y-[6px] overflow-y-auto p-[16px]">
          <p className="px-[12px] pb-[6px] text-[10px] font-bold uppercase tracking-widest text-white/45">
            ADMINISTRAR
          </p>
          {navItems.map(({ id, label, count, Icon }) => {
            const isActive = section === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => switchSection(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex min-h-[46px] w-full cursor-pointer items-center justify-between rounded-[12px] px-[14px] text-sm font-semibold transition-colors ${
                  isActive
                    ? 'bg-white/14 text-white ring-1 ring-[#F4B92A]/60'
                    : 'text-white/75 hover:bg-white/8 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-[12px]">
                  <Icon
                    aria-hidden="true"
                    className={`h-[17px] w-[17px] ${isActive ? 'text-[#F4B92A]' : 'text-white/55'}`}
                  />
                  <span>{label}</span>
                </span>
                <span
                  className={`rounded-full px-[8px] py-[2px] text-[11px] font-bold ${
                    isActive ? 'bg-[#F4B92A] text-[#2C0054]' : 'bg-white/12 text-white/75'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}

          <div className="pt-[18px]">
            <p className="px-[12px] pb-[6px] text-[10px] font-bold uppercase tracking-widest text-white/45">
              ACCESOS DIRECTOS
            </p>
            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[44px] items-center justify-between rounded-[12px] border border-white/15 bg-white/6 px-[14px] text-sm font-semibold text-white/90 transition-colors hover:border-[#F4B92A]/60 hover:text-[#F4B92A]"
            >
              <span>Ver sitio web</span>
              <ExternalLink aria-hidden="true" className="h-[15px] w-[15px]" />
            </Link>
          </div>
        </nav>

        <div className="border-t border-white/12 p-[16px] space-y-[12px]">
          <div className="flex items-center gap-[10px] px-[4px]">
            <span className="inline-flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-full bg-[#F4B92A] text-xs font-bold text-[#2C0054]">
              {(user.name || user.email).slice(0, 2).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">
                {user.name || 'Administrador'}
              </p>
              <p className="truncate text-xs text-white/60">{user.email}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-[8px] rounded-[12px] border border-red-300/35 bg-red-500/15 px-[14px] text-sm font-semibold text-red-200 transition-colors hover:bg-red-500/25 hover:text-white"
          >
            <LogOut aria-hidden="true" className="h-[16px] w-[16px]" />
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Header */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-[#2C0054]/10 bg-white px-[16px] py-[12px] lg:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Abrir menú lateral"
            className="inline-flex h-[40px] w-[40px] cursor-pointer items-center justify-center rounded-[10px] border border-[#2C0054]/15 text-[#2C0054]"
          >
            <Menu aria-hidden="true" className="h-[20px] w-[20px]" />
          </button>
          <img
            src="/images/trazamapas logo.webp"
            alt="TrazaMapas"
            className="h-[26px] w-auto object-contain"
          />
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Ver sitio web"
            className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-[10px] border border-[#2C0054]/15 text-[#2C0054]"
          >
            <ExternalLink aria-hidden="true" className="h-[16px] w-[16px]" />
          </Link>
        </header>

        <main className="mx-auto w-full max-w-[1160px] flex-1 px-[16px] py-[24px] sm:px-[32px] sm:py-[32px]">
          {/* SECTION 1: TRIPS */}
          {section === 'trips' && tripMode === 'list' && (
            <div className="space-y-[24px]">
              <div className="flex flex-wrap items-end justify-between gap-[16px]">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-[#8e6300]">
                    CATÁLOGO DE VIAJES
                  </p>
                  <h1 className="mt-[4px] text-2xl font-bold tracking-tight text-[#2C0054] sm:text-3xl">
                    Paquetes y Destinos
                  </h1>
                  <p className="mt-[4px] text-sm text-[#5a5a72]">
                    Administra los viajes disponibles en el sitio web. Al guardar, se publican al instante.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setEditingTrip(null);
                    setTripMode('create');
                  }}
                  className="inline-flex min-h-[46px] cursor-pointer items-center gap-[8px] rounded-[12px] bg-[#F4B92A] px-[20px] text-sm font-bold text-[#2C0054] shadow-xs transition-colors hover:bg-[#e5a817]"
                >
                  <Plus aria-hidden="true" className="h-[17px] w-[17px]" />
                  Nuevo viaje
                </button>
              </div>

              {/* Search + Category filter */}
              <div className="flex flex-col gap-[12px] sm:flex-row sm:items-center">
                <search className="w-full sm:max-w-[340px]">
                  <label htmlFor={tripSearchId} className="sr-only">
                    Buscar viajes
                  </label>
                  <div className="relative">
                    <Search
                      aria-hidden="true"
                      className="pointer-events-none absolute left-[14px] top-1/2 h-[16px] w-[16px] -translate-y-1/2 text-[#5a5a72]"
                    />
                    <input
                      id={tripSearchId}
                      type="search"
                      value={tripQuery}
                      onChange={(e) => setTripQuery(e.target.value)}
                      placeholder="Buscar por nombre o destino..."
                      className="min-h-[44px] w-full rounded-[12px] border border-[#2C0054]/15 bg-white pl-[40px] pr-[14px] text-sm"
                    />
                  </div>
                </search>

                <select
                  aria-label="Filtrar por categoría"
                  value={tripCategoryFilter}
                  onChange={(e) => setTripCategoryFilter(e.target.value)}
                  className="min-h-[44px] rounded-[12px] border border-[#2C0054]/15 bg-white px-[14px] text-sm font-medium text-[#2C0054]"
                >
                  <option value="all">Todas las categorías ({trips.length})</option>
                  {tripCategories.map((cat) => (
                    <option key={String(cat.id)} value={String(cat.id)}>
                      {cat.title}
                    </option>
                  ))}
                </select>
              </div>

              {dataLoading ? (
                <div className="space-y-[12px]">
                  {[1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className="h-[96px] animate-pulse rounded-[16px] border border-[#2C0054]/8 bg-white"
                    />
                  ))}
                </div>
              ) : filteredTrips.length === 0 ? (
                <div className="rounded-[18px] border border-dashed border-[#2C0054]/18 bg-white py-[56px] text-center">
                  <Compass aria-hidden="true" className="mx-auto h-[40px] w-[40px] text-[#5a5a72]/40" />
                  <p className="mt-[12px] text-sm text-[#5a5a72]">
                    No se encontraron viajes con esos criterios.
                  </p>
                </div>
              ) : (
                <div className="space-y-[12px]">
                  {filteredTrips.map((trip) => {
                    const coverUrl = resolveMediaUrl(trip.featuredImage, mediaList);
                    const opObj =
                      trip.operator && typeof trip.operator === 'object'
                        ? trip.operator
                        : tripOperators.find(
                            (o) => String(o.id) === String(extractId(trip.operator)),
                          );

                    return (
                      <article
                        key={String(trip.id)}
                        className="flex flex-col gap-[16px] rounded-[16px] border border-[#2C0054]/10 bg-white p-[16px] shadow-xs transition-colors hover:border-[#2C0054]/35 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex min-w-0 items-center gap-[16px]">
                          <div className="h-[76px] w-[108px] shrink-0 overflow-hidden rounded-[12px] border border-[#2C0054]/10 bg-[#ece8f1]">
                            {coverUrl ? (
                              <img
                                src={coverUrl}
                                alt={trip.title}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center text-[#5a5a72]/40">
                                <ImageIcon aria-hidden="true" className="h-[20px] w-[20px]" />
                              </div>
                            )}
                          </div>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-[8px]">
                              <h2 className="truncate text-base font-bold text-[#2C0054]">
                                {trip.title}
                              </h2>
                              {opObj && (
                                <span className="rounded-full bg-[#2C0054]/8 px-[9px] py-[2px] text-[10px] font-bold text-[#2C0054]">
                                  {opObj.title}
                                </span>
                              )}
                            </div>
                            <p className="mt-[4px] flex flex-wrap items-center gap-[10px] text-xs text-[#5a5a72]">
                              <span className="inline-flex items-center gap-[4px]">
                                <MapPin aria-hidden="true" className="h-[12px] w-[12px] text-[#c58c00]" />
                                {trip.location}
                              </span>
                              <span>· {trip.duration}</span>
                              {trip.price && (
                                <span className="font-semibold text-[#2C0054]">
                                  · {trip.price}
                                </span>
                              )}
                            </p>
                            <p className="mt-[4px] line-clamp-1 text-xs text-[#5a5a72]/85">
                              {trip.shortDesc}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-[8px] sm:justify-end">
                          <a
                            href={`/viajes/${trip.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[38px] items-center gap-[6px] rounded-[10px] border border-[#2C0054]/15 px-[12px] text-xs font-semibold text-[#5a5a72] hover:border-[#2C0054] hover:text-[#2C0054]"
                          >
                            <span>Ver</span>
                            <ExternalLink aria-hidden="true" className="h-[13px] w-[13px]" />
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTrip(trip);
                              setTripMode('edit');
                            }}
                            className="inline-flex min-h-[38px] cursor-pointer items-center gap-[6px] rounded-[10px] bg-[#2C0054] px-[14px] text-xs font-bold text-white transition-colors hover:bg-[#3f0973]"
                          >
                            <Pencil aria-hidden="true" className="h-[13px] w-[13px]" />
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({
                                endpoint: `trips/${trip.id}`,
                                title: '¿Eliminar este viaje?',
                                description: `Se eliminará "${trip.title}" de forma permanente del catálogo.`,
                                afterDelete: loadTrips,
                              })
                            }
                            aria-label={`Eliminar ${trip.title}`}
                            className="inline-flex h-[38px] w-[38px] cursor-pointer items-center justify-center rounded-[10px] text-red-600 hover:bg-red-50"
                          >
                            <Trash2 aria-hidden="true" className="h-[15px] w-[15px]" />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {section === 'trips' && tripMode !== 'list' && (
            <TripEditor
              key={editingTrip ? String(editingTrip.id) : 'new-trip'}
              trip={editingTrip}
              tripCategories={tripCategories}
              tripOperators={tripOperators}
              mediaList={mediaList}
              onMediaUploaded={(m) => setMediaList((prev) => [m, ...prev])}
              onSaved={async (savedDoc) => {
                await loadTrips();
                setEditingTrip(savedDoc);
                setTripMode('edit');
              }}
              onCancel={() => {
                setTripMode('list');
                setEditingTrip(null);
              }}
              onNotify={showToast}
            />
          )}

          {/* SECTION 2: BLOG POSTS */}
          {section === 'posts' && postMode === 'list' && (
            <div className="space-y-[24px]">
              <div className="flex flex-wrap items-end justify-between gap-[16px]">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-[#8e6300]">
                    CONSEJOS DE VIAJE
                  </p>
                  <h1 className="mt-[4px] text-2xl font-bold tracking-tight text-[#2C0054] sm:text-3xl">
                    Artículos del Blog
                  </h1>
                  <p className="mt-[4px] text-sm text-[#5a5a72]">
                    Redacta guías, tips y consejos con bloques visuales de fotos, citas y botones.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setEditingPost(null);
                    setPostMode('create');
                  }}
                  className="inline-flex min-h-[46px] cursor-pointer items-center gap-[8px] rounded-[12px] bg-[#F4B92A] px-[20px] text-sm font-bold text-[#2C0054] shadow-xs transition-colors hover:bg-[#e5a817]"
                >
                  <Plus aria-hidden="true" className="h-[17px] w-[17px]" />
                  Nuevo artículo
                </button>
              </div>

              <search className="max-w-[360px]">
                <label htmlFor={postSearchId} className="sr-only">
                  Buscar artículos
                </label>
                <div className="relative">
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute left-[14px] top-1/2 h-[16px] w-[16px] -translate-y-1/2 text-[#5a5a72]"
                  />
                  <input
                    id={postSearchId}
                    type="search"
                    value={postQuery}
                    onChange={(e) => setPostQuery(e.target.value)}
                    placeholder="Buscar por título o resumen..."
                    className="min-h-[44px] w-full rounded-[12px] border border-[#2C0054]/15 bg-white pl-[40px] pr-[14px] text-sm"
                  />
                </div>
              </search>

              {filteredPosts.length === 0 ? (
                <div className="rounded-[18px] border border-dashed border-[#2C0054]/18 bg-white py-[56px] text-center">
                  <BookOpen aria-hidden="true" className="mx-auto h-[40px] w-[40px] text-[#5a5a72]/40" />
                  <p className="mt-[12px] text-sm text-[#5a5a72]">
                    No hay artículos del blog para mostrar.
                  </p>
                </div>
              ) : (
                <div className="space-y-[12px]">
                  {filteredPosts.map((post) => {
                    const coverUrl = resolveMediaUrl(post.featuredImage, mediaList);
                    const catObj =
                      post.category && typeof post.category === 'object'
                        ? post.category
                        : blogCategories.find(
                            (c) => String(c.id) === String(extractId(post.category)),
                          );

                    return (
                      <article
                        key={String(post.id)}
                        className="flex flex-col gap-[16px] rounded-[16px] border border-[#2C0054]/10 bg-white p-[16px] shadow-xs transition-colors hover:border-[#2C0054]/35 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex min-w-0 items-center gap-[16px]">
                          <div className="h-[72px] w-[104px] shrink-0 overflow-hidden rounded-[12px] border border-[#2C0054]/10 bg-[#ece8f1]">
                            {coverUrl ? (
                              <img
                                src={coverUrl}
                                alt={post.title}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center text-[#5a5a72]/40">
                                <ImageIcon aria-hidden="true" className="h-[20px] w-[20px]" />
                              </div>
                            )}
                          </div>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-[8px]">
                              <h2 className="truncate text-base font-bold text-[#2C0054]">
                                {post.title}
                              </h2>
                              <span
                                className={`rounded-full px-[8px] py-[2px] text-[10px] font-bold ${
                                  post._status === 'draft'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-emerald-100 text-emerald-800'
                                }`}
                              >
                                {post._status === 'draft' ? 'Borrador' : 'Publicado'}
                              </span>
                              {catObj && (
                                <span className="rounded-full bg-[#f7f5f8] px-[8px] py-[2px] text-[10px] font-semibold text-[#5a5a72]">
                                  {catObj.name}
                                </span>
                              )}
                            </div>
                            <p className="mt-[4px] line-clamp-1 text-xs text-[#5a5a72]">
                              {post.excerpt || 'Sin extracto'}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-[8px] sm:justify-end">
                          {post.slug && (
                            <a
                              href={`/consejos/${post.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-[38px] items-center gap-[6px] rounded-[10px] border border-[#2C0054]/15 px-[12px] text-xs font-semibold text-[#5a5a72] hover:border-[#2C0054] hover:text-[#2C0054]"
                            >
                              <span>Ver</span>
                              <ExternalLink aria-hidden="true" className="h-[13px] w-[13px]" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPost(post);
                              setPostMode('edit');
                            }}
                            className="inline-flex min-h-[38px] cursor-pointer items-center gap-[6px] rounded-[10px] bg-[#2C0054] px-[14px] text-xs font-bold text-white hover:bg-[#3f0973]"
                          >
                            <Pencil aria-hidden="true" className="h-[13px] w-[13px]" />
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({
                                endpoint: `posts/${post.id}`,
                                title: '¿Eliminar este artículo?',
                                description: `Se eliminará "${post.title}" del blog permanentemente.`,
                                afterDelete: loadPosts,
                              })
                            }
                            aria-label={`Eliminar ${post.title}`}
                            className="inline-flex h-[38px] w-[38px] cursor-pointer items-center justify-center rounded-[10px] text-red-600 hover:bg-red-50"
                          >
                            <Trash2 aria-hidden="true" className="h-[15px] w-[15px]" />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {section === 'posts' && postMode !== 'list' && (
            <PostEditor
              key={editingPost ? String(editingPost.id) : 'new-post'}
              post={editingPost}
              blogCategories={blogCategories}
              users={users}
              currentUser={user}
              mediaList={mediaList}
              onMediaUploaded={(m) => setMediaList((prev) => [m, ...prev])}
              onSaved={async (savedDoc) => {
                await loadPosts();
                setEditingPost(savedDoc);
                setPostMode('edit');
              }}
              onCancel={() => {
                setPostMode('list');
                setEditingPost(null);
              }}
              onNotify={showToast}
            />
          )}

          {/* SECTION 3: CATALOGS */}
          {section === 'catalogs' && (
            <CatalogsManager
              tripCategories={tripCategories}
              tripOperators={tripOperators}
              blogCategories={blogCategories}
              mediaList={mediaList}
              onMediaUploaded={(m) => setMediaList((prev) => [m, ...prev])}
              onRefreshAll={loadCatalogs}
              onNotify={showToast}
            />
          )}

          {/* SECTION 4: MEDIA */}
          {section === 'media' && (
            <MediaManager
              mediaList={mediaList}
              onRefresh={loadMedia}
              onNotify={showToast}
            />
          )}

          {/* SECTION 5: DOCUMENTS RNT */}
          {section === 'documents' && (
            <DocumentsManager
              documents={documents}
              onRefresh={loadDocuments}
              onNotify={showToast}
            />
          )}

          {/* SECTION 6: EXCHANGE RATES */}
          {section === 'exchange-rates' && (
            <ExchangeRatesManager onNotify={showToast} />
          )}

          {/* SECTION 7: USERS */}
          {section === 'users' && (
            <UsersManager
              users={users}
              currentUser={user}
              onRefresh={loadUsers}
              onNotify={showToast}
            />
          )}
        </main>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={deleteTarget?.title || '¿Eliminar?'}
        description={deleteTarget?.description || ''}
        confirmLabel="Sí, eliminar"
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-[20px] right-[20px] z-50 flex items-center gap-[10px] rounded-[14px] border px-[16px] py-[12px] text-sm font-semibold shadow-xl ${
            toast.tone === 'error'
              ? 'border-red-200 bg-red-600 text-white'
              : 'border-[#F4B92A]/40 bg-[#2C0054] text-white'
          }`}
        >
          {toast.tone === 'error' ? (
            <AlertCircle aria-hidden="true" className="h-[16px] w-[16px] shrink-0" />
          ) : (
            <CheckCircle2 aria-hidden="true" className="h-[16px] w-[16px] shrink-0 text-[#F4B92A]" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
