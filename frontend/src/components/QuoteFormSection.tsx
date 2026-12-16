"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { 
  Send, 
  CheckCircle2, 
  User, 
  Mail, 
  Phone, 
  MapPin, 
  ArrowRight,
  Search,
  X,
  Check,
  ChevronDown,
  Compass,
  Sparkles
} from "lucide-react";
import { PayloadTrip, getImageUrl } from "@/lib/payload";

interface TripSearchComboboxProps {
  value: string;
  onChange: (value: string, trip?: PayloadTrip | null) => void;
  trips: PayloadTrip[];
  pyClass?: string;
  required?: boolean;
}

function TripThumbnail({ trip }: { trip: PayloadTrip }) {
  const [hasError, setHasError] = useState(false);
  const imageUrl = getImageUrl(trip.featuredImage);

  if (hasError || !imageUrl) {
    return (
      <div className="w-10 h-10 rounded-lg bg-[#2C0054]/10 flex items-center justify-center shrink-0 border border-[#2C0054]/15 text-brand-primary">
        <MapPin size={18} className="text-[#F4B92A]" />
      </div>
    );
  }

  return (
    <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 relative bg-gray-100 border border-black/5">
      <Image
        src={imageUrl}
        alt=""
        fill
        unoptimized
        onError={() => setHasError(true)}
        className="object-cover group-hover:scale-105 transition-transform duration-300"
        sizes="40px"
      />
    </div>
  );
}

function TripSearchCombobox({
  value,
  onChange,
  trips = [],
  pyClass = "py-3.5",
  required = true,
}: TripSearchComboboxProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState(value || "");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuery(value || "");
  }, [value]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredTrips = trips.filter((trip) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase().trim();
    const matchTitle = trip.title?.toLowerCase().includes(q);
    const matchLocation = trip.location?.toLowerCase().includes(q);
    const matchCategory = Array.isArray(trip.categories)
      ? trip.categories.some((c: any) =>
          (c?.title || c?.name || c)?.toLowerCase?.().includes(q)
        )
      : false;
    return matchTitle || matchLocation || matchCategory;
  });

  const selectedTrip = trips.find(
    (t) => t.title.toLowerCase().trim() === value.toLowerCase().trim()
  );

  const handleSelectTrip = (trip: PayloadTrip) => {
    setQuery(trip.title);
    onChange(trip.title, trip);
    setIsOpen(false);
  };

  const handleSelectCustom = (customText: string) => {
    const text = customText.trim() || "Destino personalizado";
    setQuery(text);
    onChange(text, null);
    setIsOpen(false);
  };

  const handleClear = () => {
    setQuery("");
    onChange("", null);
    setIsOpen(true);
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative flex items-center">
        <Search
          size={18}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-primary/50 pointer-events-none z-10"
        />
        <input
          type="text"
          required={required}
          role="combobox"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          aria-label="Buscar viaje o destino de interés"
          placeholder="Buscar viaje disponible (ej. Bahamas, Disney, Cancún)..."
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            onChange(e.target.value, null);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setIsOpen(false);
          }}
          className={`w-full pl-10 pr-16 ${pyClass} bg-[#f7f5f8] border border-[#2c0054]/15 rounded-[12px] text-sm text-cinder focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary transition`}
        />

        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1 z-10">
          {query && (
            <button
              type="button"
              onClick={handleClear}
              className="p-1 rounded-full text-smoke hover:text-brand-primary hover:bg-brand-primary/10 transition cursor-pointer"
              title="Limpiar búsqueda"
              aria-label="Limpiar búsqueda"
            >
              <X size={15} />
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            className="p-1 text-brand-primary/60 hover:text-brand-primary transition cursor-pointer"
            aria-label="Mostrar lista de viajes disponibles"
          >
            <ChevronDown
              size={18}
              className={`transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
            />
          </button>
        </div>
      </div>

      {/* Selected Trip Details Badge */}
      {selectedTrip && !isOpen && (
        <div className="mt-1.5 flex items-center gap-1.5 text-xs text-brand-primary font-medium pl-1">
          <MapPin size={13} className="text-[#F4B92A] shrink-0" />
          <span className="truncate">Destino: {selectedTrip.location}</span>
          {selectedTrip.duration && (
            <span className="text-smoke">({selectedTrip.duration})</span>
          )}
        </div>
      )}

      {/* Dropdown Suggestions */}
      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-2 bg-white rounded-[16px] border border-[#2c0054]/15 shadow-2xl overflow-hidden z-50 animate-in fade-in duration-150">
          {/* Header count */}
          <div className="px-3.5 py-2 bg-[#f7f5f8] border-b border-[#2c0054]/10 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-brand-primary/80">
            <span className="flex items-center gap-1.5">
              <Compass size={13} className="text-[#F4B92A]" />
              Viajes Disponibles ({filteredTrips.length})
            </span>
            <span className="text-[10px] text-smoke font-normal lowercase">
              selecciona o escribe
            </span>
          </div>

          {/* List of trips */}
          <div className="max-h-64 overflow-y-auto divide-y divide-gray-100">
            {filteredTrips.length > 0 ? (
              filteredTrips.map((trip) => {
                const isCurrent = trip.title.toLowerCase().trim() === value.toLowerCase().trim();
                return (
                  <button
                    key={trip.id}
                    type="button"
                    onClick={() => handleSelectTrip(trip)}
                    className={`w-full px-3.5 py-2.5 flex items-center gap-3 text-left transition group cursor-pointer ${
                      isCurrent ? "bg-[#2C0054]/10 text-brand-primary" : "hover:bg-[#2C0054]/5 text-cinder"
                    }`}
                  >
                    {/* Thumbnail with fallback */}
                    <TripThumbnail trip={trip} />

                    {/* Details */}
                    <div className="flex-1 min-w-0">
                      <div className="font-heading font-bold text-xs sm:text-sm text-brand-primary group-hover:text-[#3d0075] truncate">
                        {trip.title}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-smoke mt-0.5">
                        <span className="flex items-center gap-1 truncate">
                          <MapPin size={11} className="text-[#F4B92A] shrink-0" />
                          {trip.location}
                        </span>
                        {trip.duration && (
                          <span className="shrink-0 text-smoke/70 hidden sm:inline">• {trip.duration}</span>
                        )}
                      </div>
                    </div>

                    {/* Checkmark or arrow */}
                    {isCurrent ? (
                      <div className="w-6 h-6 rounded-full bg-brand-primary text-[#F4B92A] flex items-center justify-center shrink-0 shadow-xs">
                        <Check size={13} strokeWidth={3} />
                      </div>
                    ) : (
                      <ArrowRight
                        size={15}
                        className="text-brand-primary/30 group-hover:text-brand-primary group-hover:translate-x-0.5 transition-all shrink-0"
                      />
                    )}
                  </button>
                );
              })
            ) : (
              <div className="p-4 text-center">
                <p className="text-xs text-smoke">
                  No encontramos un viaje registrado para &ldquo;<span className="font-semibold text-cinder">{query}</span>&rdquo;.
                </p>
                <p className="text-[11px] text-brand-primary mt-1 font-medium">
                  ¡No te preocupes! Podemos cotizar cualquier destino personalizado.
                </p>
              </div>
            )}
          </div>

          {/* Custom Destination Option Footer */}
          <button
            type="button"
            onClick={() => handleSelectCustom(query)}
            className="w-full px-4 py-2.5 bg-gradient-to-r from-[#2C0054]/5 to-[#F4B92A]/10 hover:from-[#2C0054]/10 hover:to-[#F4B92A]/20 text-brand-primary flex items-center justify-between text-xs font-semibold border-t border-[#2c0054]/10 transition cursor-pointer"
          >
            <div className="flex items-center gap-2 truncate">
              <Sparkles size={14} className="text-[#F4B92A] shrink-0" />
              <span className="truncate">
                {query.trim()
                  ? `Cotizar destino personalizado: "${query.trim()}"`
                  : "Cotizar otro destino personalizado"}
              </span>
            </div>
            <ArrowRight size={14} className="text-brand-primary shrink-0 ml-2" />
          </button>
        </div>
      )}
    </div>
  );
}

interface QuoteFormSectionProps {
  categories?: any[];
  trips?: PayloadTrip[];
  variant?: "default" | "contactPage";
}

export default function QuoteFormSection({ 
  variant = "default", 
  categories = [], 
  trips = [] 
}: QuoteFormSectionProps) {
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    service: "",
    message: "",
  });

  const [fetchedTrips, setFetchedTrips] = useState<PayloadTrip[]>([]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const viajeParam = params.get("viaje");
    if (viajeParam) {
      setFormData((prev) => (prev.service ? prev : { ...prev, service: viajeParam }));
    }
  }, []);

  useEffect(() => {
    if (!trips || trips.length === 0) {
      const url = process.env.NEXT_PUBLIC_PAYLOAD_URL || "https://admin.trazamapas.com.mx";
      fetch(`${url}/api/trips?depth=2&limit=100`)
        .then(async (res) => {
          if (!res.ok) {
            return null;
          }
          const contentType = res.headers.get("content-type");
          if (!contentType || !contentType.includes("application/json")) {
            return null;
          }
          return res.json();
        })
        .then((data) => {
          if (data && data.docs) setFetchedTrips(data.docs);
        })
        .catch((err) => {
          console.warn("Could not load dynamic trips, using defaults:", err?.message || err);
        });
    }
  }, [trips]);

  const availableTrips = trips && trips.length > 0 ? trips : fetchedTrips;
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Ocurrió un error al enviar el mensaje.");
      }

      setSubmitted(true);
      setFormData({
        name: "",
        email: "",
        phone: "",
        service: "",
        message: "",
      });
    } catch (err: any) {
      setSubmitError(
        err?.message || "No se pudo enviar el mensaje. Intenta de nuevo o escríbenos por WhatsApp."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const isContactPage = variant === "contactPage";

  return (
    <section className={`relative bg-[#f7f5f8] ${isContactPage ? "py-[150px] sm:py-[170px] px-6 sm:px-10 lg:px-16" : "py-[140px] sm:py-[160px] px-5 sm:px-6"}`}>
      <div className={`${isContactPage ? "max-w-[1340px]" : "max-w-[1280px]"} mx-auto`}>
        
        {/* Section Header Centered (Only shown in default variant) */}
        {!isContactPage && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
            className="text-center mb-14"
          >
            <h2 className="text-2xl sm:text-3xl lg:text-[35px] font-heading font-bold text-brand-primary uppercase tracking-tight">
              ¿Tienes preguntas o quieres cotizar?
            </h2>
            <p className="text-smoke text-[15px] font-sans font-light max-w-xl mx-auto mt-2.5 leading-relaxed">
              Te brindaremos una solución personalizada a tu medida.
            </p>
          </motion.div>
        )}

        {isContactPage ? (
          /* Joined 2-Column Card Container for Contact Page (Matching reference design image) */
          <div className="bg-[#2C0054] rounded-[24px] sm:rounded-[28px] border border-[#2c0054]/15 overflow-hidden shadow-2xl grid grid-cols-1 lg:grid-cols-12">
            
            {/* Left Column (Colored Dark Purple, White text, Title moved here, Logo removed) */}
            <motion.div 
              initial={{ opacity: 0, x: -25 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-5 p-7 sm:p-[35px] text-white flex flex-col justify-between relative bg-gradient-to-b from-[#2C0054] to-[#1e003b]"
            >
              <div>
                {/* Title moved from centered header to Left Column */}
                <h2 className="text-2xl sm:text-3xl lg:text-[32px] font-heading font-bold text-white uppercase tracking-tight leading-snug mb-4">
                  ¿Tienes preguntas o quieres cotizar?
                </h2>

                <p className="text-white/85 text-[14px] sm:text-[15px] font-sans font-light leading-relaxed mb-6">
                  Te brindaremos una solución personalizada a tu medida. En TrazaMapas somos tu agencia de viajes de confianza al norte de Saltillo. Te asesoramos paso a paso en paquetes todo incluido, parques Disney, circuitos internacionales, cruceros y vuelos.
                </p>

                {/* Contact Info List with Circular Icon Badges */}
                <div className="space-y-5 mb-6 w-full">
                  {/* Address */}
                  <a 
                    href="https://maps.google.com/?q=Av.+La+Salle+437,+La+Salle,+25240+Saltillo,+Coah." 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex items-start gap-3.5 text-white/90 font-medium text-sm hover:text-[#F4B92A] transition group"
                  >
                    <div className="w-10 h-10 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-[#F4B92A] shrink-0 group-hover:bg-[#F4B92A] group-hover:text-[#2C0054] transition shadow-xs">
                      <MapPin size={18} />
                    </div>
                    <div>
                      <span className="block text-[11px] font-bold uppercase tracking-wider text-[#F4B92A] mb-0.5">Ubicación</span>
                      <span className="group-hover:underline leading-snug text-xs sm:text-sm">Av. La Salle #437, La Salle, 25240 Saltillo, Coah.</span>
                    </div>
                  </a>

                  {/* Phone */}
                  <a 
                    href="tel:8443409914" 
                    className="flex items-start gap-3.5 text-white/90 font-medium text-sm hover:text-[#F4B92A] transition group"
                  >
                    <div className="w-10 h-10 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-[#F4B92A] shrink-0 group-hover:bg-[#F4B92A] group-hover:text-[#2C0054] transition shadow-xs">
                      <Phone size={18} />
                    </div>
                    <div>
                      <span className="block text-[11px] font-bold uppercase tracking-wider text-[#F4B92A] mb-0.5">Teléfono / WhatsApp</span>
                      <span className="group-hover:underline leading-snug text-xs sm:text-sm">844-340-9914</span>
                    </div>
                  </a>

                  {/* Email */}
                  <a 
                    href="mailto:agenciadeviajes@trazamapas.com.mx" 
                    className="flex items-start gap-3.5 text-white/90 font-medium text-sm hover:text-[#F4B92A] transition group"
                  >
                    <div className="w-10 h-10 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-[#F4B92A] shrink-0 group-hover:bg-[#F4B92A] group-hover:text-[#2C0054] transition shadow-xs">
                      <Mail size={18} />
                    </div>
                    <div>
                      <span className="block text-[11px] font-bold uppercase tracking-wider text-[#F4B92A] mb-0.5">Correo Electrónico</span>
                      <span className="group-hover:underline break-all leading-snug text-xs sm:text-sm">agenciadeviajes@trazamapas.com.mx</span>
                    </div>
                  </a>
                </div>
              </div>

              {/* Social Media Icon Buttons */}
              <div className="flex items-center gap-3 pt-5 border-t border-white/15">
                <motion.a
                  whileHover={{ scale: 1.1, rotate: 3 }}
                  whileTap={{ scale: 0.95 }}
                  href="https://wa.me/528443409914"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9.5 h-9.5 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-[#F4B92A] hover:text-[#2C0054] transition-all border border-white/20 shadow-xs"
                  aria-label="WhatsApp TrazaMapas"
                  title="WhatsApp"
                >
                  <svg className="w-4.5 h-4.5 fill-current" viewBox="0 0 24 24">
                    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
                  </svg>
                </motion.a>

                <motion.a
                  whileHover={{ scale: 1.1, rotate: 3 }}
                  whileTap={{ scale: 0.95 }}
                  href="https://www.facebook.com/agenciadeviajessaltillotrazamapas/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9.5 h-9.5 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-[#F4B92A] hover:text-[#2C0054] transition-all border border-white/20 shadow-xs"
                  aria-label="Facebook TrazaMapas"
                  title="Facebook"
                >
                  <svg className="w-4.5 h-4.5 fill-current" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                  </svg>
                </motion.a>

                <motion.a
                  whileHover={{ scale: 1.1, rotate: 3 }}
                  whileTap={{ scale: 0.95 }}
                  href="https://www.instagram.com/trazamapas/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9.5 h-9.5 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-[#F4B92A] hover:text-[#2C0054] transition-all border border-white/20 shadow-xs"
                  aria-label="Instagram TrazaMapas"
                  title="Instagram"
                >
                  <svg className="w-4.5 h-4.5 fill-current" viewBox="0 0 24 24">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                  </svg>
                </motion.a>

                <motion.a
                  whileHover={{ scale: 1.1, rotate: 3 }}
                  whileTap={{ scale: 0.95 }}
                  href="https://www.tiktok.com/@trazamapas?is_from_webapp=1&sender_device=pc"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9.5 h-9.5 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-[#F4B92A] hover:text-[#2C0054] transition-all border border-white/20 shadow-xs"
                  aria-label="TikTok TrazaMapas"
                  title="TikTok"
                >
                  <svg className="w-4.5 h-4.5 fill-current" viewBox="0 0 24 24">
                    <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/>
                  </svg>
                </motion.a>
              </div>
            </motion.div>

            {/* Right Column (Form Column on Surface White) */}
            <motion.div 
              initial={{ opacity: 0, x: 25 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-7 bg-surface-white p-7 sm:p-[35px] flex flex-col justify-center"
            >
              {submitted ? (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="text-center py-12 flex flex-col items-center"
                >
                  <div className="w-16 h-16 rounded-full bg-[#F4B92A]/20 text-brand-primary flex items-center justify-center mb-4">
                    <CheckCircle2 size={36} className="text-brand-primary" />
                  </div>
                  <h3 className="text-2xl font-heading font-bold text-brand-primary mb-2">
                    ¡Solicitud Enviada con Éxito!
                  </h3>
                  <p className="text-smoke text-base max-w-md mx-auto font-sans font-light mb-6">
                    Gracias por comunicarte con TrazaMapas. Uno de nuestros asesores certificados te responderá a la brevedad.
                  </p>
                  <button
                    onClick={() => setSubmitted(false)}
                    className="px-6 py-2.5 bg-[#f7f5f8] border border-[#2c0054]/15 text-brand-primary font-semibold text-sm rounded-[12px] hover:bg-brand-primary hover:text-white transition"
                  >
                    Enviar otra cotización
                  </button>
                </motion.div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6 sm:space-y-7">
                  {/* Full Name Field */}
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-brand-primary mb-2.5">
                      Nombre completo *
                    </label>
                    <div className="relative">
                      <User size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-primary/50" />
                      <input
                        type="text"
                        required
                        placeholder="Nombre"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="w-full pl-10 pr-4 py-3.5 bg-[#f7f5f8] border border-[#2c0054]/15 rounded-[12px] text-sm text-cinder focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary transition"
                      />
                    </div>
                  </div>

                  {/* Email & Phone Fields Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-brand-primary mb-2.5">
                        Correo electrónico *
                      </label>
                      <div className="relative">
                        <Mail size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-primary/50" />
                        <input
                          type="email"
                          required
                          placeholder="Correo electrónico"
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          className="w-full pl-10 pr-4 py-3.5 bg-[#f7f5f8] border border-[#2c0054]/15 rounded-[12px] text-sm text-cinder focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary transition"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-brand-primary mb-2.5">
                        Teléfono / WhatsApp *
                      </label>
                      <div className="relative">
                        <Phone size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-primary/50" />
                        <input
                          type="tel"
                          required
                          placeholder="Teléfono"
                          value={formData.phone}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                          className="w-full pl-10 pr-4 py-3.5 bg-[#f7f5f8] border border-[#2c0054]/15 rounded-[12px] text-sm text-cinder focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary transition"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Trip / Service Searchable Combobox */}
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-brand-primary mb-2.5">
                      Viaje o Destino de Interés *
                    </label>
                    <TripSearchCombobox
                      value={formData.service}
                      onChange={(val) => setFormData({ ...formData, service: val })}
                      trips={availableTrips}
                      pyClass="py-3.5"
                      required
                    />
                  </div>

                  {/* Message / Details Field */}
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-brand-primary mb-2.5">
                      Mensaje / Detalles de tu viaje
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Mensaje o detalles del viaje"
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      className="w-full p-4 bg-[#f7f5f8] border border-[#2c0054]/15 rounded-[12px] text-sm text-cinder focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary transition resize-none"
                    />
                  </div>

                  {/* Submit Button */}
                  {submitError && (
                    <div className="p-3.5 rounded-[12px] bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                      {submitError}
                    </div>
                  )}
                  <div className="pt-4">
                    <motion.button
                      whileHover={{ scale: isSubmitting ? 1 : 1.02 }}
                      whileTap={{ scale: isSubmitting ? 1 : 0.98 }}
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full py-3.5 px-7 bg-brand-primary text-white font-bold text-sm rounded-[14px] hover:bg-[#3d0075] disabled:opacity-70 disabled:cursor-not-allowed border border-brand-primary transition shadow-md flex items-center justify-center gap-2.5 group cursor-pointer"
                    >
                      <span>{isSubmitting ? "Enviando..." : "Enviar Mensaje"}</span>
                      <ArrowRight size={18} className="text-[#F4B92A] group-hover:translate-x-1 transition-transform shrink-0" />
                    </motion.button>
                  </div>
                </form>
              )}
            </motion.div>

          </div>
        ) : (
          /* Default 2-Column Layout for Homepage Index */
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 items-center">
            
            {/* Left Column (50%): Vertically centered, left-aligned content */}
            <motion.div 
              initial={{ opacity: 0, x: -25 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 1.0, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col items-start text-left justify-center h-full pt-2"
            >
              {/* Logo */}
              <div className="w-full flex justify-start mb-6">
                <Image 
                  src="/images/trazamapas logo.webp" 
                  alt="TrazaMapas Logo" 
                  width={340} 
                  height={100} 
                  className="h-[80px] sm:h-[92px] w-auto object-contain"
                  style={{ width: 'auto' }}
                />
              </div>

              {/* Description Paragraph set to 15px */}
              <p className="text-smoke text-[15px] font-sans font-light leading-relaxed mb-8">
                En TrazaMapas somos tu agencia de viajes de confianza al norte de Saltillo. Te asesoramos paso a paso en paquetes todo incluido, parques Disney, circuitos internacionales, cruceros y vuelos. Déjanos tus datos o contáctanos para brindarte atención personalizada sin compromiso.
              </p>

              {/* Contact Details List with Clickable Links (Address, Phone, Email) */}
              <div className="space-y-4 mb-8 w-full">
                {/* Address Link to Google Maps */}
                <a 
                  href="https://maps.google.com/?q=Av.+La+Salle+437,+La+Salle,+25240+Saltillo,+Coah." 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 text-cinder font-medium text-sm hover:text-brand-primary transition group"
                >
                  <div className="w-9 h-9 rounded-[10px] bg-surface-white border border-[#2c0054]/15 flex items-center justify-center text-brand-primary shrink-0 shadow-xs group-hover:bg-brand-primary group-hover:text-white transition">
                    <MapPin size={18} />
                  </div>
                  <span className="group-hover:underline">Av. La Salle #437, La Salle, 25240 Saltillo, Coah.</span>
                </a>

                {/* Click to Call Phone Link */}
                <a 
                  href="tel:8443409914" 
                  className="flex items-center gap-3 text-cinder font-medium text-sm hover:text-brand-primary transition group"
                >
                  <div className="w-9 h-9 rounded-[10px] bg-surface-white border border-[#2c0054]/15 flex items-center justify-center text-brand-primary shrink-0 shadow-xs group-hover:bg-brand-primary group-hover:text-white transition">
                    <Phone size={18} />
                  </div>
                  <span className="group-hover:underline">844-340-9914</span>
                </a>

                {/* Click to Email Link */}
                <a 
                  href="mailto:agenciadeviajes@trazamapas.com.mx" 
                  className="flex items-center gap-3 text-cinder font-medium text-sm hover:text-brand-primary transition group"
                >
                  <div className="w-9 h-9 rounded-[10px] bg-surface-white border border-[#2c0054]/15 flex items-center justify-center text-brand-primary shrink-0 shadow-xs group-hover:bg-brand-primary group-hover:text-white transition">
                    <Mail size={18} />
                  </div>
                  <span className="group-hover:underline">agenciadeviajes@trazamapas.com.mx</span>
                </a>
              </div>

              {/* Squared Social Media Icon Buttons */}
              <div className="flex items-center gap-3 pt-1">
                {/* WhatsApp Button */}
                <motion.a
                  whileHover={{ scale: 1.1, rotate: 3 }}
                  whileTap={{ scale: 0.95 }}
                  href="https://wa.me/528443409914"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 rounded-[10px] bg-brand-primary text-white flex items-center justify-center hover:bg-[#3d0075] transition-all shadow-sm"
                  aria-label="WhatsApp TrazaMapas"
                  title="WhatsApp"
                >
                  <svg className="w-4.5 h-4.5 fill-current" viewBox="0 0 24 24">
                    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
                  </svg>
                </motion.a>

                {/* Facebook Button */}
                <motion.a
                  whileHover={{ scale: 1.1, rotate: 3 }}
                  whileTap={{ scale: 0.95 }}
                  href="https://www.facebook.com/agenciadeviajessaltillotrazamapas/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 rounded-[10px] bg-brand-primary text-white flex items-center justify-center hover:bg-[#3d0075] transition-all shadow-sm"
                  aria-label="Facebook TrazaMapas"
                  title="Facebook"
                >
                  <svg className="w-4.5 h-4.5 fill-current" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                  </svg>
                </motion.a>

                {/* Instagram Button */}
                <motion.a
                  whileHover={{ scale: 1.1, rotate: 3 }}
                  whileTap={{ scale: 0.95 }}
                  href="https://www.instagram.com/trazamapas/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 rounded-[10px] bg-brand-primary text-white flex items-center justify-center hover:bg-[#3d0075] transition-all shadow-sm"
                  aria-label="Instagram TrazaMapas"
                  title="Instagram"
                >
                  <svg className="w-4.5 h-4.5 fill-current" viewBox="0 0 24 24">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                  </svg>
                </motion.a>

                {/* TikTok Button */}
                <motion.a
                  whileHover={{ scale: 1.1, rotate: 3 }}
                  whileTap={{ scale: 0.95 }}
                  href="https://www.tiktok.com/@trazamapas?is_from_webapp=1&sender_device=pc"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 rounded-[10px] bg-brand-primary text-white flex items-center justify-center hover:bg-[#3d0075] transition-all shadow-sm"
                  aria-label="TikTok TrazaMapas"
                  title="TikTok"
                >
                  <svg className="w-4.5 h-4.5 fill-current" viewBox="0 0 24 24">
                    <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/>
                  </svg>
                </motion.a>
              </div>
            </motion.div>

            {/* Right Column (50%): Form Card Container */}
            <motion.div 
              initial={{ opacity: 0, x: 25 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 1.0, ease: [0.22, 1, 0.36, 1] }}
              className="bg-surface-white border border-[#2c0054]/15 rounded-[24px] p-6 sm:p-8 md:p-10 shadow-lg relative overflow-hidden"
            >
              {submitted ? (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="text-center py-12 flex flex-col items-center"
                >
                  <div className="w-16 h-16 rounded-full bg-[#F4B92A]/20 text-brand-primary flex items-center justify-center mb-4">
                    <CheckCircle2 size={36} className="text-brand-primary" />
                  </div>
                  <h3 className="text-2xl font-heading font-bold text-brand-primary mb-2">
                    ¡Solicitud Enviada con Éxito!
                  </h3>
                  <p className="text-smoke text-base max-w-md mx-auto font-sans font-light mb-6">
                    Gracias por comunicarte con TrazaMapas. Uno de nuestros asesores certificados te responderá a la brevedad.
                  </p>
                  <button
                    onClick={() => setSubmitted(false)}
                    className="px-6 py-2.5 bg-[#f7f5f8] border border-[#2c0054]/15 text-brand-primary font-semibold text-sm rounded-[12px] hover:bg-brand-primary hover:text-white transition"
                  >
                    Enviar otra cotización
                  </button>
                </motion.div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  {/* Full Name Field */}
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-brand-primary mb-2">
                      Nombre completo *
                    </label>
                    <div className="relative">
                      <User size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-primary/50" />
                      <input
                        type="text"
                        required
                        placeholder="Nombre"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="w-full pl-10 pr-4 py-3 bg-[#f7f5f8] border border-[#2c0054]/15 rounded-[12px] text-sm text-cinder focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary transition"
                      />
                    </div>
                  </div>

                  {/* Email & Phone Fields Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-brand-primary mb-2">
                        Correo electrónico *
                      </label>
                      <div className="relative">
                        <Mail size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-primary/50" />
                        <input
                          type="email"
                          required
                          placeholder="Correo electrónico"
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          className="w-full pl-10 pr-4 py-3 bg-[#f7f5f8] border border-[#2c0054]/15 rounded-[12px] text-sm text-cinder focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary transition"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-brand-primary mb-2">
                        Teléfono / WhatsApp *
                      </label>
                      <div className="relative">
                        <Phone size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-primary/50" />
                        <input
                          type="tel"
                          required
                          placeholder="Teléfono"
                          value={formData.phone}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                          className="w-full pl-10 pr-4 py-3 bg-[#f7f5f8] border border-[#2c0054]/15 rounded-[12px] text-sm text-cinder focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary transition"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Trip / Service Searchable Combobox */}
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-brand-primary mb-2">
                      Viaje o Destino de Interés *
                    </label>
                    <TripSearchCombobox
                      value={formData.service}
                      onChange={(val) => setFormData({ ...formData, service: val })}
                      trips={availableTrips}
                      pyClass="py-3"
                      required
                    />
                  </div>

                  {/* Message / Details Field */}
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-brand-primary mb-2">
                      Mensaje / Detalles de tu viaje
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Mensaje o detalles del viaje"
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      className="w-full p-3.5 bg-[#f7f5f8] border border-[#2c0054]/15 rounded-[12px] text-sm text-cinder focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary transition resize-none"
                    />
                  </div>

                  {/* Submit Button */}
                  {submitError && (
                    <div className="p-3.5 rounded-[12px] bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                      {submitError}
                    </div>
                  )}
                  <div className="pt-2">
                    <motion.button
                      whileHover={{ scale: isSubmitting ? 1 : 1.02 }}
                      whileTap={{ scale: isSubmitting ? 1 : 0.98 }}
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full py-3.5 px-7 bg-brand-primary text-white font-bold text-sm rounded-[14px] hover:bg-[#3d0075] disabled:opacity-70 disabled:cursor-not-allowed border border-brand-primary transition shadow-md flex items-center justify-center gap-2.5 group cursor-pointer"
                    >
                      <span>{isSubmitting ? "Enviando..." : "Enviar Mensaje"}</span>
                      <ArrowRight size={18} className="text-[#F4B92A] group-hover:translate-x-1 transition-transform shrink-0" />
                    </motion.button>
                  </div>
                </form>
              )}
            </motion.div>

          </div>
        )}

      </div>
    </section>
  );
}
