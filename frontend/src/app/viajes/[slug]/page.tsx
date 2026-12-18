import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Clock,
  CheckCircle2,
  XCircle,
  Plane,
  Tag,
  Info,
  Briefcase,
  Building2,
  FileText,
  Mail,
  MessageCircle,
} from 'lucide-react';
import { getTripBySlug, getImageUrl } from '@/lib/payload';
import {
  extractMegaTravelCodeFromSlug,
  getMegaTravelTripDetail,
  type MegaTravelTripDetail,
} from '@/lib/megatravel';
import {
  extractNefertariSlug,
  getNefertariTripDetail,
  type NefertariTripDetail,
} from '@/lib/nefertari';
import CtaSection from '@/components/CtaSection';
import TripGallery from '@/components/TripGallery';

export const dynamic = 'force-dynamic';

function renderLexicalNode(node: any, index: number) {
  if (!node) return null;
  if (node.text) {
    let text: any = node.text;
    if (node.format & 1) text = <strong key={index}>{text}</strong>; // bold
    if (node.format & 2) text = <em key={index}>{text}</em>; // italic
    if (node.format & 4) text = <u key={index}>{text}</u>; // underline
    return text;
  }

  const children = node.children
    ? node.children.map((child: any, i: number) => renderLexicalNode(child, i))
    : null;

  switch (node.type) {
    case 'heading':
      if (node.tag === 'h1')
        return (
          <h1 key={index} className="text-3xl font-heading font-bold text-[#2C0054] my-6">
            {children}
          </h1>
        );
      if (node.tag === 'h2')
        return (
          <h2 key={index} className="text-2xl font-heading font-bold text-[#2C0054] my-5">
            {children}
          </h2>
        );
      if (node.tag === 'h3')
        return (
          <h3 key={index} className="text-xl font-heading font-bold text-[#2C0054] my-4">
            {children}
          </h3>
        );
      return (
        <h4 key={index} className="text-lg font-heading font-bold text-[#2C0054] my-3">
          {children}
        </h4>
      );
    case 'paragraph':
      return (
        <p key={index} className="text-[#333] text-base leading-relaxed mb-5 font-sans font-light">
          {children}
        </p>
      );
    case 'list':
      if (node.listType === 'number')
        return (
          <ol key={index} className="list-decimal pl-6 mb-5 space-y-2 text-[#333]">
            {children}
          </ol>
        );
      return (
        <ul key={index} className="list-disc pl-6 mb-5 space-y-2 text-[#333]">
          {children}
        </ul>
      );
    case 'listitem':
      return (
        <li key={index} className="text-base leading-relaxed">
          {children}
        </li>
      );
    default:
      return <div key={index}>{children}</div>;
  }
}

function renderContent(content: any) {
  if (!content) return null;
  if (typeof content === 'string') {
    return <div dangerouslySetInnerHTML={{ __html: content }} />;
  }
  if (content.root && content.root.children) {
    return content.root.children.map((node: any, index: number) => renderLexicalNode(node, index));
  }
  return null;
}

function MegaTravelTripDetailView({ detail }: { detail: MegaTravelTripDetail }) {
  const durationLabel =
    detail.days && detail.nights
      ? `${detail.days} días · ${detail.nights} noches`
      : detail.days
        ? `${detail.days} días`
        : 'Consultar duración';

  const priceDisplay = detail.price
    ? `${detail.price} ${detail.currency || 'USD'}${detail.taxes ? ` ${detail.taxes}` : ''}`
    : undefined;

  const whatsappText = encodeURIComponent(
    `Hola TrazaMapas, me interesa cotizar el viaje "${detail.title}" (Código MT-${detail.mtCode}).`,
  );
  const whatsappHref = `https://wa.me/528443409914?text=${whatsappText}`;
  const contactHref = `/contacto?viaje=${encodeURIComponent(`${detail.title} (MT-${detail.mtCode})`)}`;

  const locationDisplay =
    detail.countries.length > 0
      ? detail.countries.join(', ')
      : detail.cities.slice(0, 4).join(', ');

  return (
    <main className="flex flex-col min-h-screen bg-[#f7f5f8]">
      {/* HERO SECTION */}
      <section className="relative -mt-[104px] pt-[150px] sm:pt-[180px] pb-24 sm:pb-32 px-5 sm:px-8 bg-[#2C0054] text-white overflow-hidden flex items-center min-h-[68vh]">
        <div className="absolute inset-0 z-0">
          <Image
            src={detail.coverImage}
            alt={detail.title}
            fill
            unoptimized
            className="object-cover object-center"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#2C0054]/90 via-[#2C0054]/55 to-[#2C0054]/40" />
        </div>

        <div className="relative z-10 max-w-[1280px] mx-auto w-full">
          <Link
            href="/viajes"
            className="inline-flex items-center gap-2 text-xs font-bold text-[#F4B92A] hover:text-white uppercase tracking-wider mb-6 transition"
          >
            <ArrowLeft size={16} />
            <span>Volver a todos los viajes</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2.5 mb-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4B92A] text-[#2C0054] px-3.5 py-1 text-xs font-bold uppercase tracking-wider">
              <Briefcase size={13} />
              MEGA Travel · MT-{detail.mtCode}
            </span>
            {detail.includesFlight && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-white px-3.5 py-1 text-xs font-bold uppercase tracking-wider">
                <Plane size={13} className="text-[#F4B92A]" />
                Incluye vuelo
              </span>
            )}
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-heading font-bold text-white leading-tight uppercase mb-4 max-w-4xl">
            {detail.title}
          </h1>

          {detail.subtitle && (
            <p className="text-white/90 text-base sm:text-lg font-sans font-light mb-6 max-w-2xl">
              {detail.subtitle}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3 text-white/90 text-sm font-medium">
            {locationDisplay && (
              <div className="flex items-center gap-1.5 bg-black/40 backdrop-blur-md px-5 py-2.5 rounded-full border border-white/15">
                <MapPin size={16} className="text-[#F4B92A]" />
                <span>{locationDisplay}</span>
              </div>
            )}
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white font-bold text-sm shadow-lg transition"
            >
              <MessageCircle size={17} />
              <span>Cotizar por WhatsApp</span>
            </a>
            <Link
              href={contactHref}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#F4B92A] hover:bg-[#e5a817] text-[#2C0054] font-bold text-sm shadow-lg transition"
            >
              <Mail size={16} />
              <span>Solicitar cotización</span>
            </Link>
          </div>
        </div>
      </section>

      {/* BODY CONTENT */}
      <section className="pt-[80px] sm:pt-[110px] pb-0 px-5 sm:px-8 relative bg-[#f7f5f8]">
        <div className="max-w-[1280px] mx-auto">
          <div className="bg-white border border-[#2c0054]/10 rounded-[24px] p-6 sm:p-10 lg:p-12 shadow-sm">
            {/* Meta Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-5 bg-[#f7f5f8] rounded-[16px] border border-[#2c0054]/10 mb-8 sm:mb-10">
              <div className="flex items-center gap-3 text-sm text-cinder font-sans">
                <Clock size={20} className="text-brand-primary shrink-0" />
                <div>
                  <span className="font-bold block text-brand-primary">Duración:</span>
                  <span>{durationLabel}</span>
                </div>
              </div>

              {priceDisplay && (
                <div className="flex items-center gap-3 text-sm text-cinder font-sans">
                  <Tag size={20} className="text-brand-primary shrink-0" />
                  <div>
                    <span className="font-bold block text-brand-primary">
                      {detail.roomNote || 'Tarifa Desde:'}
                    </span>
                    <span className="font-bold text-[#2C0054]">{priceDisplay}</span>
                  </div>
                </div>
              )}

              {detail.airlines.length > 0 && (
                <div className="flex items-center gap-3 text-sm text-cinder font-sans">
                  <Plane size={20} className="text-brand-primary shrink-0" />
                  <div>
                    <span className="font-bold block text-brand-primary">Aerolínea:</span>
                    <span>{detail.airlines.map((a) => a.name).join(' / ')}</span>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-3 text-sm text-cinder font-sans">
                <Calendar size={20} className="text-brand-primary shrink-0" />
                <div>
                  <span className="font-bold block text-brand-primary">Salidas:</span>
                  <span className="line-clamp-2">
                    {detail.departuresText || 'Salidas programadas'}
                  </span>
                </div>
              </div>
            </div>

            {/* Cities visited */}
            {detail.cities.length > 0 && (
              <div className="mb-10">
                <h2 className="text-sm font-heading font-bold uppercase tracking-wider text-[#2C0054] mb-3 flex items-center gap-2">
                  <MapPin size={16} className="text-[#F4B92A]" />
                  Ciudades que visita
                </h2>
                <div className="flex flex-wrap gap-2">
                  {detail.cities.map((city) => (
                    <span
                      key={city}
                      className="px-3.5 py-1.5 rounded-full bg-[#f7f5f8] border border-[#2c0054]/10 text-xs sm:text-sm font-medium text-[#2C0054]"
                    >
                      {city}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Main 2-Column Content */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
              {/* Left Column: Itinerary + Tables */}
              <div className="lg:col-span-2 space-y-10">
                {detail.itinerary.length > 0 && (
                  <div>
                    <h2 className="text-2xl font-heading font-bold text-[#2C0054] mb-6 uppercase">
                      Itinerario Día por Día
                    </h2>
                    <ol className="space-y-6">
                      {detail.itinerary.map((day, idx) => (
                        <li key={idx} className="flex gap-4">
                          <div className="flex flex-col items-center">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2C0054] text-xs font-bold text-[#F4B92A] shadow-xs">
                              {day.dayNumber}
                            </span>
                            {idx < detail.itinerary.length - 1 && (
                              <span className="mt-1.5 w-px grow bg-[#2C0054]/15" />
                            )}
                          </div>
                          <div className="pb-2 min-w-0">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-[#2C0054]/55">
                              {day.dayLabel}
                            </p>
                            {day.title && (
                              <h3 className="text-base font-heading font-bold text-[#2C0054] mt-0.5">
                                {day.title}
                              </h3>
                            )}
                            {day.description && (
                              <p className="mt-1.5 text-sm text-smoke font-sans font-light leading-relaxed whitespace-pre-line">
                                {day.description}
                              </p>
                            )}
                          </div>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                {/* Collapsible Tables & Additional Info */}
                <div className="space-y-4">
                  {detail.hotelsHtml && (
                    <details className="group rounded-[16px] border border-[#2c0054]/12 bg-[#f7f5f8] p-5">
                      <summary className="cursor-pointer list-none flex items-center justify-between font-heading font-bold text-base text-[#2C0054]">
                        <span className="flex items-center gap-2">
                          <Building2 size={18} className="text-[#F4B92A]" />
                          Hoteles Previstos o Similares
                        </span>
                        <span className="text-xs font-bold text-[#2C0054]/60 group-open:rotate-180 transition-transform">
                          ▼
                        </span>
                      </summary>
                      <div
                        className="mt-4 overflow-x-auto text-xs sm:text-sm text-cinder [&_table]:w-full [&_table]:border-collapse [&_td]:border [&_td]:border-[#2c0054]/15 [&_td]:p-2.5 [&_td]:bg-white"
                        dangerouslySetInnerHTML={{ __html: detail.hotelsHtml }}
                      />
                    </details>
                  )}

                  {detail.ratesHtml && (
                    <details className="group rounded-[16px] border border-[#2c0054]/12 bg-[#f7f5f8] p-5">
                      <summary className="cursor-pointer list-none flex items-center justify-between font-heading font-bold text-base text-[#2C0054]">
                        <span className="flex items-center gap-2">
                          <Tag size={18} className="text-[#F4B92A]" />
                          Tarifas y Salidas
                        </span>
                        <span className="text-xs font-bold text-[#2C0054]/60 group-open:rotate-180 transition-transform">
                          ▼
                        </span>
                      </summary>
                      <div
                        className="mt-4 overflow-x-auto text-xs sm:text-sm text-cinder [&_table]:w-full [&_table]:border-collapse [&_td]:border [&_td]:border-[#2c0054]/15 [&_td]:p-2.5 [&_td]:bg-white [&_p]:my-2"
                        dangerouslySetInnerHTML={{ __html: detail.ratesHtml }}
                      />
                    </details>
                  )}

                  {detail.visasHtml && (
                    <details className="group rounded-[16px] border border-[#2c0054]/12 bg-[#f7f5f8] p-5">
                      <summary className="cursor-pointer list-none flex items-center justify-between font-heading font-bold text-base text-[#2C0054]">
                        <span className="flex items-center gap-2">
                          <FileText size={18} className="text-[#F4B92A]" />
                          Requisitos de Visas y Documentación
                        </span>
                        <span className="text-xs font-bold text-[#2C0054]/60 group-open:rotate-180 transition-transform">
                          ▼
                        </span>
                      </summary>
                      <div
                        className="mt-4 text-xs sm:text-sm text-smoke leading-relaxed space-y-2 [&_ul]:list-disc [&_ul]:pl-5 [&_li]:my-1 [&_a]:text-[#2C0054] [&_a]:underline"
                        dangerouslySetInnerHTML={{ __html: detail.visasHtml }}
                      />
                    </details>
                  )}

                  {detail.notesHtml && (
                    <details className="group rounded-[16px] border border-[#2c0054]/12 bg-[#f7f5f8] p-5">
                      <summary className="cursor-pointer list-none flex items-center justify-between font-heading font-bold text-base text-[#2C0054]">
                        <span className="flex items-center gap-2">
                          <Info size={18} className="text-[#F4B92A]" />
                          Notas Importantes y Condiciones
                        </span>
                        <span className="text-xs font-bold text-[#2C0054]/60 group-open:rotate-180 transition-transform">
                          ▼
                        </span>
                      </summary>
                      <div
                        className="mt-4 text-xs sm:text-sm text-smoke leading-relaxed space-y-2 [&_ul]:list-disc [&_ul]:pl-5 [&_li]:my-1"
                        dangerouslySetInnerHTML={{ __html: detail.notesHtml }}
                      />
                    </details>
                  )}
                </div>

                {/* Terms Box */}
                <div className="p-4 sm:p-5 rounded-[16px] bg-[#f7f5f8] border border-[#2c0054]/10 flex items-start gap-3">
                  <Info size={18} className="text-[#2C0054]/60 shrink-0 mt-0.5" />
                  <div className="text-xs text-smoke font-sans leading-relaxed">
                    <span className="font-bold text-[#2C0054] block mb-0.5">
                      Términos y Condiciones:
                    </span>
                    <span>
                      Precios por persona sujetos a disponibilidad y cambios sin previo aviso.
                      Cotiza con tu asesor certificado de TrazaMapas para confirmar fechas exactas,
                      impuestos aéreos y suplementos de temporada.
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Sticky Column: Includes + Not Includes + Quote CTA */}
              <div className="lg:col-span-1">
                <div className="space-y-6 sticky top-28">
                  {detail.includes.length > 0 && (
                    <div className="bg-[#2C0054]/5 rounded-[20px] p-6 border border-[#2c0054]/10">
                      <h4 className="font-heading font-bold text-lg text-[#2C0054] uppercase tracking-wide mb-5">
                        Lo que Incluye:
                      </h4>
                      <ul className="space-y-3.5">
                        {detail.includes.map((item, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-3 text-sm font-sans text-smoke"
                          >
                            <CheckCircle2
                              size={18}
                              className="text-[#F4B92A] shrink-0 mt-0.5"
                            />
                            <span className="leading-relaxed">{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {detail.notIncludes.length > 0 && (
                    <div className="bg-white rounded-[20px] p-6 border border-[#2c0054]/10">
                      <h4 className="font-heading font-bold text-base text-[#2C0054] uppercase tracking-wide mb-4">
                        No Incluye:
                      </h4>
                      <ul className="space-y-3">
                        {detail.notIncludes.map((item, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2.5 text-xs sm:text-sm font-sans text-smoke"
                          >
                            <XCircle
                              size={16}
                              className="text-[#2C0054]/40 shrink-0 mt-0.5"
                            />
                            <span className="leading-relaxed">{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Conversion Card */}
                  <div className="bg-[#2C0054] text-white rounded-[20px] p-6 shadow-md space-y-3">
                    <h4 className="font-heading font-bold text-lg text-[#F4B92A]">
                      ¿Te interesa este viaje?
                    </h4>
                    <p className="text-xs sm:text-sm text-white/85 font-sans font-light leading-relaxed">
                      Reserva o personaliza tu salida con un asesor certificado de TrazaMapas.
                    </p>
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-3 px-4 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white font-bold text-sm flex items-center justify-center gap-2 transition"
                    >
                      <MessageCircle size={17} />
                      <span>Cotizar por WhatsApp</span>
                    </a>
                    <Link
                      href={contactHref}
                      className="w-full py-3 px-4 rounded-xl bg-[#F4B92A] hover:bg-[#e5a817] text-[#2C0054] font-bold text-sm flex items-center justify-center gap-2 transition"
                    >
                      <Mail size={16} />
                      <span>Solicitar por Correo</span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <CtaSection />
    </main>
  );
}

function NefertariTripDetailView({ detail }: { detail: NefertariTripDetail }) {
  const durationLabel =
    detail.days && detail.nights
      ? `${detail.days} días · ${detail.nights} noches`
      : detail.days
        ? `${detail.days} días`
        : 'Consultar duración';

  const fmt = (n: number) => `$${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(n)}`;
  const priceDisplay = detail.priceFrom
    ? `Desde ${fmt(detail.priceFrom)} ${detail.currency}${detail.taxes ? ` + ${fmt(detail.taxes)} imp.` : ''}`
    : undefined;

  const codeSuffix = detail.code ? ` (Clave ${detail.code})` : '';
  const whatsappText = encodeURIComponent(
    `Hola TrazaMapas, me interesa cotizar el viaje "${detail.title}"${codeSuffix} de Nefertari.`,
  );
  const whatsappHref = `https://wa.me/528443409914?text=${whatsappText}`;
  const contactHref = `/contacto?viaje=${encodeURIComponent(`${detail.title}${codeSuffix}`)}`;

  const locationDisplay =
    detail.countries.length > 0
      ? detail.countries.join(', ')
      : detail.cities.slice(0, 4).join(', ');

  const occupancyRates = [
    detail.doble ? { label: 'Doble', value: detail.doble } : null,
    detail.triple ? { label: 'Triple', value: detail.triple } : null,
    detail.cuadruple ? { label: 'Cuádruple', value: detail.cuadruple } : null,
    detail.sencilla ? { label: 'Sencilla', value: detail.sencilla } : null,
    detail.menorDe12 ? { label: 'Menor de 12', value: detail.menorDe12 } : null,
  ].filter((r): r is { label: string; value: number } => Boolean(r));

  const galleryItems = detail.gallery.map((url, idx) => ({
    id: `nf-gal-${idx}`,
    url,
    alt: `${detail.title} - Foto ${idx + 1}`,
  }));

  return (
    <main className="flex flex-col min-h-screen bg-[#f7f5f8]">
      {/* HERO SECTION */}
      <section className="relative -mt-[104px] pt-[150px] sm:pt-[180px] pb-24 sm:pb-32 px-5 sm:px-8 bg-[#2C0054] text-white overflow-hidden flex items-center min-h-[68vh]">
        <div className="absolute inset-0 z-0">
          <Image
            src={detail.coverImage}
            alt={detail.title}
            fill
            unoptimized
            className="object-cover object-center"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#2C0054]/90 via-[#2C0054]/55 to-[#2C0054]/40" />
        </div>

        <div className="relative z-10 max-w-[1280px] mx-auto w-full">
          <Link
            href="/viajes"
            className="inline-flex items-center gap-2 text-xs font-bold text-[#F4B92A] hover:text-white uppercase tracking-wider mb-6 transition"
          >
            <ArrowLeft size={16} />
            <span>Volver a todos los viajes</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2.5 mb-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4B92A] text-[#2C0054] px-3.5 py-1 text-xs font-bold uppercase tracking-wider">
              <Briefcase size={13} />
              Nefertari{detail.code ? ` · ${detail.code}` : ''}
            </span>
            {detail.departureMonths.length > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-white px-3.5 py-1 text-xs font-bold uppercase tracking-wider">
                <Calendar size={13} className="text-[#F4B92A]" />
                {detail.departureMonths.join(' · ')}
              </span>
            )}
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-heading font-bold text-white leading-tight uppercase mb-4 max-w-4xl">
            {detail.title}
          </h1>

          <div className="flex flex-wrap items-center gap-3 text-white/90 text-sm font-medium mt-6">
            {locationDisplay && (
              <div className="flex items-center gap-1.5 bg-black/40 backdrop-blur-md px-5 py-2.5 rounded-full border border-white/15">
                <MapPin size={16} className="text-[#F4B92A]" />
                <span>{locationDisplay}</span>
              </div>
            )}
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white font-bold text-sm shadow-lg transition"
            >
              <MessageCircle size={17} />
              <span>Cotizar por WhatsApp</span>
            </a>
            <Link
              href={contactHref}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#F4B92A] hover:bg-[#e5a817] text-[#2C0054] font-bold text-sm shadow-lg transition"
            >
              <Mail size={16} />
              <span>Solicitar cotización</span>
            </Link>
          </div>
        </div>
      </section>

      {/* BODY CONTENT */}
      <section className="pt-[80px] sm:pt-[110px] pb-0 px-5 sm:px-8 relative bg-[#f7f5f8]">
        <div className="max-w-[1280px] mx-auto">
          <div className="bg-white border border-[#2c0054]/10 rounded-[24px] p-6 sm:p-10 lg:p-12 shadow-sm">
            {/* Meta Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-5 bg-[#f7f5f8] rounded-[16px] border border-[#2c0054]/10 mb-8 sm:mb-10">
              <div className="flex items-center gap-3 text-sm text-cinder font-sans">
                <Clock size={20} className="text-brand-primary shrink-0" />
                <div>
                  <span className="font-bold block text-brand-primary">Duración:</span>
                  <span>{durationLabel}</span>
                </div>
              </div>

              {priceDisplay && (
                <div className="flex items-center gap-3 text-sm text-cinder font-sans">
                  <Tag size={20} className="text-brand-primary shrink-0" />
                  <div>
                    <span className="font-bold block text-brand-primary">Tarifa Desde:</span>
                    <span className="font-bold text-[#2C0054]">{priceDisplay}</span>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-3 text-sm text-cinder font-sans">
                <Calendar size={20} className="text-brand-primary shrink-0" />
                <div>
                  <span className="font-bold block text-brand-primary">Meses de Salida:</span>
                  <span>
                    {detail.departureMonths.length > 0
                      ? detail.departureMonths.join(', ')
                      : 'Salidas programadas'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 text-sm text-cinder font-sans">
                <Briefcase size={20} className="text-brand-primary shrink-0" />
                <div>
                  <span className="font-bold block text-brand-primary">Operador:</span>
                  <span>Nefertari Travel</span>
                </div>
              </div>
            </div>

            {/* Cities visited */}
            {detail.cities.length > 0 && (
              <div className="mb-10">
                <h2 className="text-sm font-heading font-bold uppercase tracking-wider text-[#2C0054] mb-3 flex items-center gap-2">
                  <MapPin size={16} className="text-[#F4B92A]" />
                  Ciudades que visita
                </h2>
                <div className="flex flex-wrap gap-2">
                  {detail.cities.map((city) => (
                    <span
                      key={city}
                      className="px-3.5 py-1.5 rounded-full bg-[#f7f5f8] border border-[#2c0054]/10 text-xs sm:text-sm font-medium text-[#2C0054]"
                    >
                      {city}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Main 2-Column Content */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
              {/* Left Column: Rates + Supplements + Itinerary + Accordions */}
              <div className="lg:col-span-2 space-y-10">
                {/* Occupancy Rates & Supplements */}
                {(occupancyRates.length > 0 || detail.supplements.length > 0) && (
                  <div className="space-y-4">
                    <h2 className="text-2xl font-heading font-bold text-[#2C0054] uppercase">
                      Tarifas y Fechas de Salida
                    </h2>

                    {occupancyRates.length > 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                        {occupancyRates.map((r) => (
                          <div
                            key={r.label}
                            className="rounded-[14px] border border-[#2c0054]/12 bg-[#f7f5f8] p-3.5 text-center"
                          >
                            <span className="block text-[11px] font-bold uppercase tracking-wider text-[#2C0054]/65">
                              {r.label}
                            </span>
                            <span className="mt-1 block text-lg font-heading font-bold text-[#2C0054] tabular-nums">
                              {fmt(r.value)}
                            </span>
                            <span className="text-[11px] font-semibold text-smoke">
                              {detail.currency}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {detail.taxes && (
                      <p className="text-xs sm:text-sm text-smoke font-sans">
                        <strong className="text-[#2C0054]">Impuestos aéreos:</strong>{' '}
                        {fmt(detail.taxes)} {detail.currency} por persona (no incluidos en la tarifa base).
                      </p>
                    )}

                    {detail.supplements.length > 0 && (
                      <div className="rounded-[16px] border border-[#2c0054]/12 bg-[#f7f5f8] p-4">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#2C0054] mb-3">
                          Fechas de salida y suplementos
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {detail.supplements.map((sup, idx) => (
                            <div
                              key={`${sup.fecha}-${idx}`}
                              className="inline-flex items-center gap-2 rounded-full bg-white border border-[#2c0054]/12 px-3.5 py-1.5 text-xs font-semibold text-[#2C0054]"
                            >
                              <Calendar size={13} className="text-[#F4B92A]" />
                              <span>{sup.fecha}</span>
                              {sup.costo > 0 && (
                                <span className="text-smoke font-normal">
                                  · Sup. {fmt(sup.costo)} {detail.currency}
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Itinerary */}
                {detail.itinerary.length > 0 && (
                  <div>
                    <h2 className="text-2xl font-heading font-bold text-[#2C0054] mb-6 uppercase">
                      Itinerario Día por Día
                    </h2>
                    <ol className="space-y-6">
                      {detail.itinerary.map((day, idx) => (
                        <li key={idx} className="flex gap-4">
                          <div className="flex flex-col items-center">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2C0054] text-xs font-bold text-[#F4B92A] shadow-xs">
                              {day.dayNumber}
                            </span>
                            {idx < detail.itinerary.length - 1 && (
                              <span className="mt-1.5 w-px grow bg-[#2C0054]/15" />
                            )}
                          </div>
                          <div className="pb-2 min-w-0">
                            <h3 className="text-base font-heading font-bold text-[#2C0054]">
                              {day.title}
                            </h3>
                            {day.description && (
                              <p className="mt-1.5 text-sm text-smoke font-sans font-light leading-relaxed whitespace-pre-line">
                                {day.description}
                              </p>
                            )}
                          </div>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                {/* Collapsible Extras */}
                <div className="space-y-4">
                  {detail.hotels.length > 0 && (
                    <details className="group rounded-[16px] border border-[#2c0054]/12 bg-[#f7f5f8] p-5">
                      <summary className="cursor-pointer list-none flex items-center justify-between font-heading font-bold text-base text-[#2C0054]">
                        <span className="flex items-center gap-2">
                          <Building2 size={18} className="text-[#F4B92A]" />
                          Hoteles Previstos o Similares
                        </span>
                        <span className="text-xs font-bold text-[#2C0054]/60 group-open:rotate-180 transition-transform">
                          ▼
                        </span>
                      </summary>
                      <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm text-cinder">
                        {detail.hotels.map((hotel, idx) => (
                          <li
                            key={idx}
                            className="rounded-[10px] bg-white border border-[#2c0054]/10 px-3.5 py-2.5 font-medium"
                          >
                            {hotel}
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}

                  {detail.optionals.length > 0 && (
                    <details className="group rounded-[16px] border border-[#2c0054]/12 bg-[#f7f5f8] p-5">
                      <summary className="cursor-pointer list-none flex items-center justify-between font-heading font-bold text-base text-[#2C0054]">
                        <span className="flex items-center gap-2">
                          <Tag size={18} className="text-[#F4B92A]" />
                          Tours y Experiencias Opcionales ({detail.optionals.length})
                        </span>
                        <span className="text-xs font-bold text-[#2C0054]/60 group-open:rotate-180 transition-transform">
                          ▼
                        </span>
                      </summary>
                      <div className="mt-4 space-y-3">
                        {detail.optionals.map((opt, idx) => (
                          <div
                            key={idx}
                            className="rounded-[12px] bg-white border border-[#2c0054]/10 p-4 text-xs sm:text-sm text-smoke leading-relaxed"
                          >
                            {opt.cost ? (
                              <span className="inline-block mb-1.5 rounded-full bg-[#2C0054] text-[#F4B92A] px-2.5 py-0.5 text-[11px] font-bold">
                                {fmt(opt.cost)} {opt.currency || detail.currency}
                              </span>
                            ) : null}
                            <p className="whitespace-pre-line">{opt.text}</p>
                          </div>
                        ))}
                      </div>
                    </details>
                  )}

                  {detail.flyerUrl && (
                    <details className="group rounded-[16px] border border-[#2c0054]/12 bg-[#f7f5f8] p-5">
                      <summary className="cursor-pointer list-none flex items-center justify-between font-heading font-bold text-base text-[#2C0054]">
                        <span className="flex items-center gap-2">
                          <FileText size={18} className="text-[#F4B92A]" />
                          Ver Flyer Promocional
                        </span>
                        <span className="text-xs font-bold text-[#2C0054]/60 group-open:rotate-180 transition-transform">
                          ▼
                        </span>
                      </summary>
                      <div className="mt-4 flex justify-center">
                        <img
                          src={detail.flyerUrl}
                          alt={`Flyer ${detail.title}`}
                          className="max-w-full sm:max-w-md rounded-[14px] shadow-md border border-[#2c0054]/10"
                        />
                      </div>
                    </details>
                  )}

                  {detail.notes.length > 0 && (
                    <details className="group rounded-[16px] border border-[#2c0054]/12 bg-[#f7f5f8] p-5">
                      <summary className="cursor-pointer list-none flex items-center justify-between font-heading font-bold text-base text-[#2C0054]">
                        <span className="flex items-center gap-2">
                          <Info size={18} className="text-[#F4B92A]" />
                          Notas Importantes y Condiciones
                        </span>
                        <span className="text-xs font-bold text-[#2C0054]/60 group-open:rotate-180 transition-transform">
                          ▼
                        </span>
                      </summary>
                      <ul className="mt-4 list-disc pl-5 space-y-2 text-xs sm:text-sm text-smoke leading-relaxed">
                        {detail.notes.map((note, idx) => (
                          <li key={idx}>{note}</li>
                        ))}
                      </ul>
                    </details>
                  )}
                </div>

                {/* Terms Box */}
                <div className="p-4 sm:p-5 rounded-[16px] bg-[#f7f5f8] border border-[#2c0054]/10 flex items-start gap-3">
                  <Info size={18} className="text-[#2C0054]/60 shrink-0 mt-0.5" />
                  <div className="text-xs text-smoke font-sans leading-relaxed">
                    <span className="font-bold text-[#2C0054] block mb-0.5">
                      Términos y Condiciones:
                    </span>
                    <span>
                      Precios por persona sujetos a disponibilidad y cambios sin previo aviso.
                      Cotiza con tu asesor certificado de TrazaMapas para confirmar fechas exactas,
                      impuestos aéreos y suplementos de temporada.
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Sticky Column */}
              <div className="lg:col-span-1">
                <div className="space-y-6 sticky top-28">
                  {detail.includes.length > 0 && (
                    <div className="bg-[#2C0054]/5 rounded-[20px] p-6 border border-[#2c0054]/10">
                      <h4 className="font-heading font-bold text-lg text-[#2C0054] uppercase tracking-wide mb-5">
                        Lo que Incluye:
                      </h4>
                      <ul className="space-y-3.5">
                        {detail.includes.map((item, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-3 text-sm font-sans text-smoke"
                          >
                            <CheckCircle2
                              size={18}
                              className="text-[#F4B92A] shrink-0 mt-0.5"
                            />
                            <span className="leading-relaxed">{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {detail.notIncludes.length > 0 && (
                    <div className="bg-white rounded-[20px] p-6 border border-[#2c0054]/10">
                      <h4 className="font-heading font-bold text-base text-[#2C0054] uppercase tracking-wide mb-4">
                        No Incluye:
                      </h4>
                      <ul className="space-y-3">
                        {detail.notIncludes.map((item, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2.5 text-xs sm:text-sm font-sans text-smoke"
                          >
                            <XCircle
                              size={16}
                              className="text-[#2C0054]/40 shrink-0 mt-0.5"
                            />
                            <span className="leading-relaxed">{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="bg-[#2C0054] text-white rounded-[20px] p-6 shadow-md space-y-3">
                    <h4 className="font-heading font-bold text-lg text-[#F4B92A]">
                      ¿Te interesa este viaje?
                    </h4>
                    <p className="text-xs sm:text-sm text-white/85 font-sans font-light leading-relaxed">
                      Reserva o personaliza tu salida con un asesor certificado de TrazaMapas.
                    </p>
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-3 px-4 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white font-bold text-sm flex items-center justify-center gap-2 transition"
                    >
                      <MessageCircle size={17} />
                      <span>Cotizar por WhatsApp</span>
                    </a>
                    <Link
                      href={contactHref}
                      className="w-full py-3 px-4 rounded-xl bg-[#F4B92A] hover:bg-[#e5a817] text-[#2C0054] font-bold text-sm flex items-center justify-center gap-2 transition"
                    >
                      <Mail size={16} />
                      <span>Solicitar por Correo</span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {galleryItems.length > 0 && (
        <TripGallery images={galleryItems} tripTitle={detail.title} />
      )}

      <CtaSection />
    </main>
  );
}

export default async function TripDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const resolvedParams = await params;

  // 1. Verificar si corresponde a un viaje en vivo de Mega Travel (slug: mt-{codigo}-...)
  const mtCode = extractMegaTravelCodeFromSlug(resolvedParams.slug);
  if (mtCode) {
    const megaDetail = await getMegaTravelTripDetail(mtCode);
    if (megaDetail) {
      return <MegaTravelTripDetailView detail={megaDetail} />;
    }
  }

  // 2. Verificar si corresponde a un viaje en vivo de Nefertari Travel (slug: nf-{slug})
  const nfSlug = extractNefertariSlug(resolvedParams.slug);
  if (nfSlug) {
    const nefertariDetail = await getNefertariTripDetail(nfSlug);
    if (nefertariDetail) {
      return <NefertariTripDetailView detail={nefertariDetail} />;
    }
  }

  // 3. Flujo normal de Payload CMS
  const trip = await getTripBySlug(resolvedParams.slug);

  if (!trip) {
    return (
      <main className="flex flex-col min-h-screen bg-[#f7f5f8]">
        <section className="relative -mt-[104px] pt-[150px] pb-20 px-5 bg-[#2C0054] text-white flex items-center justify-center min-h-[350px]">
          <h1 className="text-3xl font-heading font-bold uppercase">Viaje no encontrado</h1>
        </section>
        <section className="py-20 px-5 text-center">
          <p className="text-smoke mb-6">El viaje que buscas no existe o ha sido movido.</p>
          <Link
            href="/viajes"
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#2C0054] text-[#F4B92A] font-bold rounded-xl hover:bg-black transition"
          >
            <ArrowLeft size={16} />
            <span>Volver a Viajes</span>
          </Link>
        </section>
      </main>
    );
  }

  const imageUrl = getImageUrl(trip.featuredImage);

  return (
    <main className="flex flex-col min-h-screen bg-[#f7f5f8]">
      {/* HERO SECTION */}
      <section className="relative -mt-[104px] pt-[150px] sm:pt-[180px] pb-24 sm:pb-32 px-5 sm:px-8 bg-[#2C0054] text-white overflow-hidden flex items-center min-h-[70vh]">
        <div className="absolute inset-0 z-0">
          <Image
            src={imageUrl}
            alt={trip.title}
            fill
            unoptimized
            className="object-cover object-center"
            priority
          />
          <div className="absolute inset-0 bg-[#2C0054]/50" />
        </div>

        <div className="relative z-10 max-w-[1280px] mx-auto w-full">
          <Link
            href="/viajes"
            className="inline-flex items-center gap-2 text-xs font-bold text-[#F4B92A] hover:text-white uppercase tracking-wider mb-6 transition"
          >
            <ArrowLeft size={16} />
            <span>Volver a todos los viajes</span>
          </Link>

          <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-heading font-bold text-white leading-tight uppercase mb-6">
            {trip.title}
          </h1>

          <div className="flex flex-wrap items-center gap-4 text-white/90 text-sm font-medium">
            <div className="flex items-center gap-1.5 bg-black/40 backdrop-blur-md px-6 py-2.5 rounded-full border border-white/10">
              <MapPin size={16} className="text-[#F4B92A]" />
              <span>{trip.location}</span>
            </div>
          </div>
        </div>
      </section>

      {/* ARTICLE CONTENT BODY */}
      <section className="pt-[100px] sm:pt-[130px] pb-0 px-5 sm:px-8 relative bg-[#f7f5f8]">
        <div className="max-w-[1280px] mx-auto">
          <div className="bg-white border border-[#2c0054]/10 rounded-[24px] p-6 sm:p-10 lg:p-12 shadow-sm">
            {/* Meta Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-5 bg-[#f7f5f8] rounded-[16px] border border-[#2c0054]/10 mb-8 sm:mb-10">
              <div className="flex items-center gap-3 text-sm text-cinder font-sans">
                <Clock size={20} className="text-brand-primary shrink-0" />
                <div>
                  <span className="font-bold block text-brand-primary">Duración Sugerida:</span>
                  <span>{trip.duration}</span>
                </div>
              </div>
              <div className="flex items-center gap-3 text-sm text-cinder font-sans">
                <Calendar size={20} className="text-brand-primary shrink-0" />
                <div>
                  <span className="font-bold block text-brand-primary">
                    Mejor Época para Viajar:
                  </span>
                  <span>{trip.bestTime}</span>
                </div>
              </div>
              {trip.price && (
                <div className="flex items-center gap-3 text-sm text-cinder font-sans">
                  <Tag size={20} className="text-brand-primary shrink-0" />
                  <div>
                    <span className="font-bold block text-brand-primary">Precio:</span>
                    <span className="font-semibold text-[#2C0054]">{trip.price}</span>
                  </div>
                </div>
              )}
              {trip.airline && (
                <div className="flex items-center gap-3 text-sm text-cinder font-sans">
                  <Plane size={20} className="text-brand-primary shrink-0" />
                  <div>
                    <span className="font-bold block text-brand-primary">Aerolínea:</span>
                    <span>{trip.airline}</span>
                  </div>
                </div>
              )}
              {trip.operator && typeof trip.operator === 'object' && trip.operator.title && (
                <div className="flex items-center gap-3 text-sm text-cinder font-sans">
                  <Briefcase size={20} className="text-brand-primary shrink-0" />
                  <div>
                    <span className="font-bold block text-brand-primary">Operador:</span>
                    <span>{trip.operator.title}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Content & Features Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
              {/* Left Column: Long Description */}
              <div className="lg:col-span-2 flex flex-col justify-between">
                <div>
                  <h3 className="text-2xl font-heading font-bold text-[#2C0054] mb-4 uppercase">
                    Descripción del Viaje
                  </h3>
                  <div className="prose prose-lg max-w-none prose-headings:font-heading prose-headings:text-[#2C0054] prose-a:text-[#2C0054] prose-a:font-bold prose-img:rounded-xl">
                    {renderContent(trip.longDesc)}
                  </div>
                </div>

                {/* Terms & Conditions Box */}
                <div className="mt-8 p-4 sm:p-5 rounded-[16px] bg-[#f7f5f8] border border-[#2c0054]/10 flex items-start gap-3">
                  <Info size={18} className="text-[#2C0054]/60 shrink-0 mt-0.5" />
                  <div className="text-xs text-smoke font-sans leading-relaxed">
                    <span className="font-bold text-[#2C0054] block mb-0.5">
                      Términos y Condiciones:
                    </span>
                    <span>
                      {trip.termsAndConditions ||
                        'Precios por persona en habitación doble o triple (DBL ó TPL P/P). Suplemento según fecha de salida. Tarifas sujetas a disponibilidad y cambios sin previo aviso.'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Column: Features List */}
              <div className="lg:col-span-1">
                <div className="bg-[#2C0054]/5 rounded-[20px] p-6 border border-[#2c0054]/10 sticky top-28">
                  <h4 className="font-heading font-bold text-lg text-[#2C0054] uppercase tracking-wide mb-5">
                    Lo que Incluye:
                  </h4>
                  <ul className="space-y-4">
                    {trip.features?.map((feat, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-3 text-sm font-sans text-smoke"
                      >
                        <CheckCircle2
                          size={18}
                          className="text-[#F4B92A] shrink-0 mt-0.5"
                        />
                        <span className="leading-relaxed">{feat.feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* GALLERY SECTION */}
      <TripGallery images={trip.gallery || []} tripTitle={trip.title} />

      {/* CTA SECTION */}
      <CtaSection />
    </main>
  );
}
