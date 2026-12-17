import { type ChangeEvent, useState } from "react";
import { Camera, Home, Image as ImageIcon, Pizza, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import type { Product, StoreSettings } from "@/data/queries";
import { type StoredSiteMedia, resolveSiteMedia } from "@/lib/store/site-media";
import { getErrorMessage } from "./types";
import { uploadCatalogImage } from "./useCatalogMutations";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

interface PhotosTabProps {
  settings: StoreSettings | undefined;
  products: Product[] | undefined;
  isSaving: boolean;
  onSaveMedia: (media: StoredSiteMedia) => void;
  onSaveProductPhoto: (product: Pick<Product, "id" | "image_url">) => void;
}

interface UploadButtonProps {
  label: string;
  disabled: boolean;
  onFile: (file: File) => void;
}

function UploadButton({ label, disabled, onFile }: UploadButtonProps) {
  return (
    <label
      className={`inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white ${
        disabled ? "opacity-50" : "cursor-pointer hover:bg-red-700"
      }`}
    >
      <Upload size={13} aria-hidden="true" /> {label}
      <input
        type="file"
        accept="image/*"
        disabled={disabled}
        className="sr-only"
        onChange={(e: ChangeEvent<HTMLInputElement>) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) onFile(file);
        }}
      />
    </label>
  );
}

export function PhotosTab({
  settings,
  products,
  isSaving,
  onSaveMedia,
  onSaveProductPhoto,
}: PhotosTabProps) {
  const [uploading, setUploading] = useState(false);
  const [query, setQuery] = useState("");

  if (!settings) return <p className="text-sm text-gray-400">Carregando fotos...</p>;

  const stored = settings.site_media ?? {};
  const media = resolveSiteMedia(stored);
  const migrationMissing = settings.site_media === undefined;
  const busy = uploading || isSaving;
  const mediaDisabled = busy || migrationMissing;

  const upload = async (file: File, prefix: string, onUploaded: (url: string) => void) => {
    if (!file.type.startsWith("image/")) {
      toast.error("Escolha um arquivo de imagem.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("A imagem deve ter no máximo 5 MB.");
      return;
    }
    setUploading(true);
    try {
      onUploaded(await uploadCatalogImage(file, prefix));
    } catch (err: unknown) {
      toast.error("Erro no upload: " + getErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  // só a chave alterada: o banco junta com o resto do site_media (gatilho merge_site_media)
  const saveGallery = (gallery: string[]) => onSaveMedia({ gallery });
  const saveHouse = (index: number, url: string) => {
    const house: [string, string] = [stored.house?.[0] ?? "", stored.house?.[1] ?? ""];
    house[index] = url;
    onSaveMedia({ house });
  };

  const visibleProducts = (products ?? []).filter((p) =>
    p.name.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      {migrationMissing && (
        <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-300">
          Para editar o carrossel e A Casa, execute no Supabase a migração
          20261124033214_site_media.sql. As fotos das pizzas já podem ser alteradas.
        </p>
      )}

      <section className="rounded-xl border border-gray-800 bg-gray-950 p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <ImageIcon size={18} aria-hidden="true" /> Carrossel do topo
          </h2>
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-gray-300">
              {media.galleryActive ? "Ativado" : "Desativado"}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={media.galleryActive}
              aria-label="Exibir carrossel no site"
              disabled={mediaDisabled}
              onClick={() => onSaveMedia({ galleryActive: !media.galleryActive })}
              className={`relative inline-flex h-7 w-12 items-center rounded-full disabled:opacity-50 ${
                media.galleryActive ? "bg-green-500" : "bg-gray-700"
              }`}
            >
              <span
                className={`inline-block h-5 w-5 rounded-full bg-white transition-transform ${
                  media.galleryActive ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {media.gallery.map((src, index) => (
            <div key={`${src}-${index}`} className="space-y-2">
              <img
                src={src}
                alt={`Foto ${index + 1} do carrossel`}
                className="aspect-[4/3] w-full rounded-lg object-cover"
              />
              <div className="flex gap-2">
                <UploadButton
                  label="Trocar"
                  disabled={mediaDisabled}
                  onFile={(file) =>
                    upload(file, "carrossel_", (url) =>
                      saveGallery(media.gallery.map((old, i) => (i === index ? url : old))),
                    )
                  }
                />
                <button
                  type="button"
                  aria-label={`Remover foto ${index + 1}`}
                  disabled={mediaDisabled}
                  onClick={() => saveGallery(media.gallery.filter((_, i) => i !== index))}
                  className="rounded-lg bg-red-600/10 p-2 text-red-400 hover:bg-red-600/20 disabled:opacity-50"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4">
          <UploadButton
            label="Adicionar foto"
            disabled={mediaDisabled}
            onFile={(file) =>
              upload(file, "carrossel_", (url) => saveGallery([...media.gallery, url]))
            }
          />
        </div>
      </section>

      <section className="rounded-xl border border-gray-800 bg-gray-950 p-6">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-white">
          <Home size={18} aria-hidden="true" /> A Casa
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {media.house.map((src, index) => (
            <div key={index} className="space-y-2">
              <img
                src={src}
                alt={`Foto ${index + 1} de A Casa`}
                className="aspect-[4/3] w-full rounded-lg object-cover"
              />
              <div className="flex gap-2">
                <UploadButton
                  label="Trocar"
                  disabled={mediaDisabled}
                  onFile={(file) => upload(file, "casa_", (url) => saveHouse(index, url))}
                />
                {stored.house?.[index] && (
                  <button
                    type="button"
                    disabled={mediaDisabled}
                    onClick={() => saveHouse(index, "")}
                    className="rounded-lg bg-gray-800 px-3 py-2 text-xs text-gray-300 disabled:opacity-50"
                  >
                    Voltar ao padrão
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-gray-800 bg-gray-950 p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <Pizza size={18} aria-hidden="true" /> Fotos das pizzas e produtos
          </h2>
          <input
            type="search"
            aria-label="Buscar produto"
            placeholder="Buscar produto..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="rounded-lg border border-gray-800 bg-gray-900 px-4 py-2 text-sm text-white"
          />
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {visibleProducts.map((product) => (
            <div
              key={product.id}
              className="flex items-center gap-3 rounded-lg border border-gray-800 p-3"
            >
              {product.image_url ? (
                <img
                  src={product.image_url}
                  alt={product.name}
                  loading="lazy"
                  className="h-14 w-16 shrink-0 rounded-lg object-cover"
                />
              ) : (
                <div className="flex h-14 w-16 shrink-0 items-center justify-center rounded-lg bg-gray-900 text-gray-600">
                  <Camera size={18} aria-hidden="true" />
                </div>
              )}
              <span className="min-w-0 flex-1 truncate text-sm text-white">{product.name}</span>
              <UploadButton
                label={product.image_url ? "Trocar" : "Enviar"}
                disabled={busy}
                onFile={(file) =>
                  upload(file, "", (url) => onSaveProductPhoto({ id: product.id, image_url: url }))
                }
              />
              {product.image_url && (
                <button
                  type="button"
                  aria-label={`Remover foto de ${product.name}`}
                  disabled={busy}
                  onClick={() => onSaveProductPhoto({ id: product.id, image_url: null })}
                  className="rounded-lg bg-red-600/10 p-2 text-red-400 disabled:opacity-50"
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
