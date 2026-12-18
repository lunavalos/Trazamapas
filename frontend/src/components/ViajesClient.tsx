'use client';

import { useState, useEffect, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  MapPin,
  Compass,
  Globe2,
  Ticket,
  Palmtree,
  Ship,
  Plane,
  CreditCard,
  FerrisWheel,
  RollerCoaster,
  Castle,
  Briefcase,
  Clock,
  Search,
  X,
  ArrowRight,
  ChevronDown,
  Calendar,
} from 'lucide-react';
import {
  PayloadTrip,
  PayloadTripCategory,
  PayloadTripOperator,
  getImageUrl,
} from '@/lib/payload';
import type { MegaTravelLiveTrip } from '@/lib/megatravel';
import type { NefertariLiveTrip } from '@/lib/nefertari';

type LiveOperatorTrip = MegaTravelLiveTrip | NefertariLiveTrip;
type CombinedTrip = PayloadTrip | LiveOperatorTrip;

function isLiveOperatorTrip(trip: CombinedTrip): trip is LiveOperatorTrip {
  const src = (trip as LiveOperatorTrip).source;
  return src === 'megatravel' || src === 'nefertari';
}

const ICONS: Record<string, any> = {
  Globe2,
  Ticket,
  Palmtree,
  Compass,
  Ship,
  Plane,
  MapPin,
  CreditCard,
  FerrisWheel,
  RollerCoaster,
  Castle,
};

const PAGE_SIZE = 18;

function ViajesContent({
  initialCategories = [],
  initialOperators = [],
  trips = [],
}: {
  initialCategories: PayloadTripCategory[];
  initialOperators?: PayloadTripOperator[];
  trips: CombinedTrip[];
}) {
  const searchParams = useSearchParams();
  const catParam = searchParams.get('categoria');
  const opParam = searchParams.get('operador');

  const categories = useMemo(
    () => [
      { id: 'todos', label: 'Todos los Viajes', icon: Globe2 },
      ...initialCategories.map((cat) => ({
        id: cat.value,
        label: cat.title,
        icon: cat.iconName && ICONS[cat.iconName] ? ICONS[cat.iconName] : Compass,
      })),
    ],
    [initialCategories],
  );

  const operators = useMemo(
    () => [
      { id: 'todos', label: 'Todos los Operadores' },
      ...initialOperators.map((op) => ({
        id: op.value,
        label: op.title,
      })),
    ],
    [initialOperators],
  );

  const resolveValidCategory = (param: string | null) => {
    if (!param) return 'todos';
    const exact = initialCategories.find((c) => c.value === param);
    if (exact) return exact.value;
    // Aliases comunes desde el mega menú (ej. cruceros -> mt-cruceros, nacionales -> mt-mexico)
    const aliases: Record<string, string[]> = {
      cruceros: ['mt-cruceros', 'cruceros'],
      nacionales: ['mt-mexico', 'nacionales', 'mexico'],
      europa: ['mt-europa', 'europa'],
      asia: ['mt-asia', 'asia'],
      caribe: ['mt-caribe', 'caribe'],
    };
    const candidates = aliases[param.toLowerCase()] || [`mt-${param.toLowerCase()}`];
    const matched = initialCategories.find((c) => candidates.includes(c.value.toLowerCase()));
    return matched ? matched.value : 'todos';
  };

  const [activeCategory, setActiveCategory] = useState(() =>
    resolveValidCategory(catParam),
  );
  const [activeOperator, setActiveOperator] = useState(opParam || 'todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    setActiveCategory(resolveValidCategory(catParam));
    setActiveOperator(opParam || 'todos');
  }, [catParam, opParam, initialCategories]);

  // Reiniciar paginación al cambiar filtros
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [activeCategory, activeOperator, searchQuery]);

  const filteredTrips = useMemo(() => {
    const q = searchQuery
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();

    return trips.filter((trip) => {
      const matchesCategory =
        activeCategory === 'todos' ||
        trip.categories?.some(
          (c: any) => (typeof c === 'object' ? c.value : c) === activeCategory,
        );

      const tripOpValue =
        typeof trip.operator === 'object' && trip.operator !== null
          ? trip.operator.value
          : trip.operator;

      const matchesOperator =
        activeOperator === 'todos' || tripOpValue === activeOperator;

      if (!matchesCategory || !matchesOperator) return false;
      if (!q) return true;

      const searchable = [
        trip.title,
        trip.location,
        trip.shortDesc,
        trip.airline,
        isLiveOperatorTrip(trip) && trip.source === 'megatravel' ? trip.mtCode : '',
        isLiveOperatorTrip(trip) && trip.source === 'nefertari' ? trip.tourCode : '',
        isLiveOperatorTrip(trip) && trip.source === 'nefertari'
          ? (trip.departureMonths || []).join(' ')
          : '',
        isLiveOperatorTrip(trip) ? (trip.cities || []).join(' ') : '',
        isLiveOperatorTrip(trip) ? (trip.countries || []).join(' ') : '',
      ]
        .filter(Boolean)
        .join(' ')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();

      return searchable.includes(q);
    });
  }, [trips, activeCategory, activeOperator, searchQuery]);

  const displayedTrips = filteredTrips.slice(0, visibleCount);
  const hasMore = visibleCount < filteredTrips.length;

  return (
    <div className="flex flex-col min-h-screen bg-[#f7f5f8] pb-24">
      {/* 1. HERO SECTION */}
      <section className="relative -mt-[104px] pt-[150px] sm:pt-[180px] pb-28 sm:pb-36 px-5 sm:px-8 bg-[#2C0054] text-white overflow-hidden min-h-[460px] flex items-center">
        <div className="absolute inset-0 z-0">
          <Image
            src="/images/03_ tianas_bayou_adenture_disneyland_park_california.webp"
            alt="Viajes TrazaMapas"
            fill
            className="object-cover object-center"
            priority
          />
          <div className="absolute inset-0 bg-[#2C0054]/50" />
        </div>
        <div className="relative z-10 max-w-[1280px] mx-auto w-full">
          <div className="max-w-3xl animate-fadeIn">
            <h1 className="text-3xl sm:text-4xl lg:text-[45px] font-heading font-bold uppercase tracking-tight mb-4 leading-tight text-white">
              Experiencias de Viaje
            </h1>
            <p className="text-white/90 text-[15px] sm:text-[16px] font-sans font-light leading-relaxed">
              Encuentra tu próximo destino ideal. Desde la magia de Disney hasta playas cristalinas y aventuras internacionales, nosotros trazamos la ruta de tus vacaciones perfectas.
            </p>
          </div>
        </div>
      </section>

      {/* 2. CATEGORY, OPERATOR & SEARCH NAVIGATION */}
      <section className="relative bg-white border-b border-[#2c0054]/10 shadow-sm py-[36px] sm:py-[46px]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 flex flex-col gap-5">
          <div className="overflow-x-auto scrollbar-none">
            <div className="flex items-center gap-3 min-w-max">
              {categories.map((category) => {
                const Icon = category.icon;
                const isActive = activeCategory === category.id;

                return (
                  <button
                    key={category.id}
                    onClick={() => setActiveCategory(category.id)}
                    className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold transition-all duration-300 cursor-pointer ${
                      isActive
                        ? 'bg-[#2C0054] text-[#F4B92A] shadow-md border border-[#2C0054]'
                        : 'bg-white text-[#2C0054]/70 border border-[#2c0054]/15 hover:border-[#2C0054]/40 hover:text-[#2C0054] hover:bg-[#f7f5f8]'
                    }`}
                  >
                    <Icon
                      size={16}
                      className={isActive ? 'text-[#F4B92A]' : 'text-[#2C0054]/50'}
                    />
                    <span>{category.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-5 border-t border-[#2c0054]/10">
            {initialOperators.length > 0 && (
              <div className="overflow-x-auto scrollbar-none">
                <div className="flex items-center gap-3 min-w-max">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#2C0054]/60 flex items-center gap-1.5 mr-2">
                    <Briefcase size={14} className="text-[#F4B92A]" />
                    Operador:
                  </span>
                  {operators.map((op) => {
                    const isActive = activeOperator === op.id;
                    return (
                      <button
                        key={op.id}
                        onClick={() => setActiveOperator(op.id)}
                        className={`px-5 py-2 rounded-full text-sm font-bold transition-all duration-300 cursor-pointer ${
                          isActive
                            ? 'bg-[#F4B92A] text-[#2C0054] shadow-xs border border-[#F4B92A]'
                            : 'bg-[#f7f5f8] text-[#2C0054]/70 border border-[#2c0054]/10 hover:border-[#2C0054]/30 hover:text-[#2C0054]'
                        }`}
                      >
                        {op.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Search Input */}
            <div className="relative w-full lg:w-[320px] shrink-0">
              <Search
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#2C0054]/45 pointer-events-none"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar destino, país o ciudad..."
                aria-label="Buscar viajes por destino, país o ciudad"
                className="w-full pl-10 pr-9 py-2.5 rounded-full bg-[#f7f5f8] border border-[#2c0054]/15 text-sm text-[#2C0054] placeholder:text-[#2C0054]/45 focus:outline-none focus:border-[#2C0054] focus:ring-1 focus:ring-[#2C0054] transition"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-[#2C0054]/50 hover:text-[#2C0054] hover:bg-[#2C0054]/10 transition cursor-pointer"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 3. EXPERIENCES GRID */}
      <section className="py-[80px] sm:py-[110px] px-5 sm:px-8 relative z-10">
        <div className="max-w-[1280px] mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
            <p className="text-sm text-smoke font-sans">
              Mostrando{' '}
              <span className="font-bold text-[#2C0054]">{displayedTrips.length}</span> de{' '}
              <span className="font-bold text-[#2C0054]">{filteredTrips.length}</span>{' '}
              {filteredTrips.length === 1 ? 'viaje disponible' : 'viajes disponibles'}
            </p>
            {(activeCategory !== 'todos' || activeOperator !== 'todos' || searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setActiveCategory('todos');
                  setActiveOperator('todos');
                  setSearchQuery('');
                }}
                className="text-xs font-bold text-[#2C0054] hover:text-[#c58c00] underline cursor-pointer transition"
              >
                Limpiar filtros
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 items-start">
            {displayedTrips.map((exp, index) => {
              if (isLiveOperatorTrip(exp)) {
                const operatorLabel =
                  typeof exp.operator === 'object' && exp.operator?.title
                    ? exp.operator.title
                    : exp.source === 'nefertari'
                      ? 'Nefertari'
                      : 'MEGA Travel';

                return (
                  <motion.article
                    key={exp.id || exp.slug}
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-40px' }}
                    transition={{ duration: 0.4, delay: Math.min(index % 6, 5) * 0.05 }}
                    className="bg-surface-white border border-[#2c0054]/10 rounded-[24px] overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1.5 group flex flex-col h-full"
                  >
                    <Link
                      href={`/viajes/${exp.slug}`}
                      className="flex flex-col h-full cursor-pointer"
                    >
                      {/* Cover Photo */}
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#2C0054]/10">
                        <Image
                          src={getImageUrl(exp.featuredImage)}
                          alt={exp.title}
                          fill
                          unoptimized
                          className="object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#2C0054]/70 via-transparent to-black/15" />

                        {/* Duration Badge */}
                        <div className="absolute top-3.5 left-3.5 flex items-center gap-1.5 rounded-full bg-white/95 backdrop-blur-xs px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-[#2C0054] shadow-xs">
                          <Clock size={12} className="text-[#F4B92A]" />
                          <span>{exp.duration}</span>
                        </div>

                        {/* Region Badge */}
                        {exp.departmentLabel && (
                          <div className="absolute top-3.5 right-3.5 rounded-full bg-[#2C0054]/85 backdrop-blur-xs px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-[#F4B92A]">
                            {exp.departmentLabel}
                          </div>
                        )}

                        {/* Location overlay */}
                        <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between gap-2 text-white text-xs font-medium drop-shadow-xs">
                          <span className="flex items-center gap-1.5 min-w-0">
                            <MapPin size={13} className="text-[#F4B92A] shrink-0" />
                            <span className="truncate">{exp.location}</span>
                          </span>
                          <span className="shrink-0 rounded-full bg-black/45 backdrop-blur-xs px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white/95 border border-white/15">
                            {operatorLabel}
                          </span>
                        </div>
                      </div>

                      {/* Card Body */}
                      <div className="p-5 sm:p-6 flex flex-col flex-1">
                        <h3 className="font-heading font-bold text-lg text-[#2C0054] leading-snug line-clamp-2 group-hover:text-[#3d0075] transition-colors">
                          {exp.title}
                        </h3>

                        {exp.shortDesc && (
                          <p className="mt-2 text-xs sm:text-[13px] text-smoke font-sans font-light line-clamp-2 leading-relaxed">
                            {exp.shortDesc}
                          </p>
                        )}

                        {exp.airline ? (
                          <div className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#2C0054]/75 bg-[#f7f5f8] px-2.5 py-1 rounded-full self-start">
                            <Plane size={12} className="text-[#F4B92A] shrink-0" />
                            <span className="truncate max-w-[230px]">{exp.airline}</span>
                          </div>
                        ) : exp.source === 'nefertari' && exp.departureMonths && exp.departureMonths.length > 0 ? (
                          <div className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#2C0054]/75 bg-[#f7f5f8] px-2.5 py-1 rounded-full self-start">
                            <Calendar size={12} className="text-[#F4B92A] shrink-0" />
                            <span className="truncate max-w-[230px]">
                              Salidas: {exp.departureMonths.join(', ')}
                            </span>
                          </div>
                        ) : null}

                        {/* Price & CTA Footer */}
                        <div className="mt-auto pt-5 mt-5 border-t border-[#2c0054]/10 flex items-end justify-between gap-3">
                          <div>
                            {exp.priceFrom ? (
                              <>
                                <span className="block text-[10px] font-bold uppercase tracking-wider text-smoke">
                                  Desde · {exp.roomType || 'DBL'}
                                </span>
                                <span className="font-heading font-bold text-xl text-[#2C0054] leading-tight">
                                  ${new Intl.NumberFormat('en-US').format(exp.priceFrom)}{' '}
                                  <span className="text-xs font-bold text-[#2C0054]/70">
                                    {exp.currency || 'USD'}
                                  </span>
                                </span>
                                {exp.taxes ? (
                                  <span className="block text-[11px] text-smoke">
                                    + ${new Intl.NumberFormat('en-US').format(exp.taxes)} imp.
                                  </span>
                                ) : null}
                              </>
                            ) : (
                              <span className="font-heading font-bold text-sm text-[#2C0054]">
                                Consultar tarifa
                              </span>
                            )}
                          </div>

                          <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2C0054] text-white text-xs font-bold group-hover:bg-[#F4B92A] group-hover:text-[#2C0054] transition-colors shrink-0">
                            <span>Ver detalle</span>
                            <ArrowRight size={14} />
                          </span>
                        </div>
                      </div>
                    </Link>
                  </motion.article>
                );
              }

              // Payload CMS Flyer Card (diseño original preservado)
              return (
                <motion.article
                  key={exp.id || exp.slug}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-50px' }}
                  transition={{ duration: 0.5, delay: Math.min(index % 6, 5) * 0.08 }}
                  className="bg-surface-white border border-[#2c0054]/10 rounded-[24px] overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1.5 group"
                >
                  <Link
                    href={`/viajes/${exp.slug}`}
                    className="block w-full overflow-hidden cursor-pointer"
                    aria-label={exp.title}
                  >
                    <Image
                      src={getImageUrl(exp.featuredImage)}
                      alt={exp.title}
                      width={exp.featuredImage?.width || 894}
                      height={exp.featuredImage?.height || 1280}
                      unoptimized
                      className="w-full h-auto block group-hover:scale-[1.03] transition-transform duration-500"
                    />
                  </Link>
                </motion.article>
              );
            })}
          </div>

          {hasMore && (
            <div className="mt-12 text-center">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-[#2C0054] text-white font-bold text-sm hover:bg-[#3d0075] shadow-md transition cursor-pointer"
              >
                <span>
                  Ver más viajes ({filteredTrips.length - displayedTrips.length} restantes)
                </span>
                <ChevronDown size={18} className="text-[#F4B92A]" />
              </button>
            </div>
          )}

          {filteredTrips.length === 0 && (
            <div className="py-20 text-center">
              <Compass size={48} className="mx-auto text-[#2C0054]/20 mb-4" />
              <h3 className="text-xl font-heading font-bold text-[#2C0054]">
                No encontramos viajes con estos filtros
              </h3>
              <p className="text-smoke font-light mt-2">
                Prueba con otra categoría, operador o búsqueda diferente.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* 4. WORKFLOW / COMO FUNCIONA */}
      <section className="py-[140px] sm:py-[160px] bg-white border-t border-[#2c0054]/10">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-sm font-bold tracking-widest text-[#F4B92A] uppercase mb-2 block">
              Nuestro Proceso
            </span>
            <h2 className="text-3xl sm:text-4xl font-heading font-bold text-brand-primary">
              ¿Cómo planeamos tu viaje ideal?
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="bg-[#f7f5f8] border border-[#2c0054]/15 rounded-[24px] p-7 flex flex-col justify-between shadow-xs hover:shadow-md transition group relative"
            >
              <div>
                <div className="flex items-center justify-between mb-5">
                  <div className="w-[52px] h-[52px] rounded-full bg-[#2C0054] text-[#F4B92A] flex items-center justify-center shadow-md shrink-0 group-hover:scale-110 transition-transform">
                    <MapPin size={25} />
                  </div>
                  <span className="text-xs font-bold bg-[#F4B92A] text-[#2C0054] px-3 py-1 rounded-full border border-[#2C0054]/20">
                    Paso 01
                  </span>
                </div>
                <h4 className="text-lg font-heading font-bold text-brand-primary mb-2.5">
                  1. Asesoría Inicial
                </h4>
                <p className="text-smoke text-[14px] font-sans font-light leading-relaxed">
                  Nos cuentas tus fechas, presupuesto y expectativas. Como asesores certificados, te damos las mejores opciones y tips de viaje.
                </p>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="bg-[#f7f5f8] border border-[#2c0054]/15 rounded-[24px] p-7 flex flex-col justify-between shadow-xs hover:shadow-md transition group relative"
            >
              <div>
                <div className="flex items-center justify-between mb-5">
                  <div className="w-[52px] h-[52px] rounded-full bg-[#2C0054] text-[#F4B92A] flex items-center justify-center shadow-md shrink-0 group-hover:scale-110 transition-transform">
                    <CreditCard size={25} />
                  </div>
                  <span className="text-xs font-bold bg-[#F4B92A] text-[#2C0054] px-3 py-1 rounded-full border border-[#2C0054]/20">
                    Paso 02
                  </span>
                </div>
                <h4 className="text-lg font-heading font-bold text-brand-primary mb-2.5">
                  2. Reserva & Tarifas Congeladas
                </h4>
                <p className="text-smoke text-[14px] font-sans font-light leading-relaxed">
                  Te entregamos un presupuesto claro sin costos ocultos. Aseguras con un pago inicial mínimo y liquidas tu paquete en plazos cómodos.
                </p>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="bg-[#f7f5f8] border border-[#2c0054]/15 rounded-[24px] p-7 flex flex-col justify-between shadow-xs hover:shadow-md transition group relative"
            >
              <div>
                <div className="flex items-center justify-between mb-5">
                  <div className="w-[52px] h-[52px] rounded-full bg-[#2C0054] text-[#F4B92A] flex items-center justify-center shadow-md shrink-0 group-hover:scale-110 transition-transform">
                    <Plane size={25} />
                  </div>
                  <span className="text-xs font-bold bg-[#F4B92A] text-[#2C0054] px-3 py-1 rounded-full border border-[#2C0054]/20">
                    Paso 03
                  </span>
                </div>
                <h4 className="text-lg font-heading font-bold text-brand-primary mb-2.5">
                  3. Itinerario & Acompañamiento 360°
                </h4>
                <p className="text-smoke text-[14px] font-sans font-light leading-relaxed">
                  Recibes tus boletos, voucher y recomendaciones exclusivas. Te brindamos soporte continuo antes y durante toda tu estancia.
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function ViajesClient(props: any) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f7f5f8]" />}>
      <ViajesContent {...props} />
    </Suspense>
  );
}
