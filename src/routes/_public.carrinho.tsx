import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { useCart } from "@/lib/commerce/cart";
import { isValidBrPhone } from "@/lib/core/format";
import {
  clearCustomerProfile,
  hasSavedCustomerData,
  loadCustomerProfile,
  saveCustomerProfile,
} from "@/lib/commerce/customer-profile";
import {
  couponQueryOptions,
  type PublicCoupon,
  useCouponByCode,
  useNeighborhoods,
  useProducts,
  useStoreSettings,
} from "@/data/queries";
import { useStoreOps } from "@/lib/store/store-ops";
import {
  checkStoreAvailability,
  getSavedCouponCode,
  saveAppliedCouponCode,
  validateAndCalculateCoupon,
} from "@/lib/store/store-hours";
import { CartItemsList } from "@/components/site/checkout/CartItemsList";
import { UpsellSuggestions } from "@/components/site/checkout/UpsellSuggestions";
import {
  CheckoutFormSection,
  type CheckoutFormValues,
} from "@/components/site/checkout/CheckoutFormSection";
import { OrderSummaryCard } from "@/components/site/checkout/OrderSummaryCard";
import {
  buildCheckoutWhatsAppUrl,
  formatPhoneMask,
  lookupAddressByCep,
  placeCheckoutOrder,
  type CheckoutWhatsAppInput,
} from "@/components/site/checkout/checkoutWhatsApp";

export const Route = createFileRoute("/_public/carrinho")({
  component: CartPage,
  head: () => ({
    meta: [
      { title: "Carrinho — Capricho Pizzaria" },
      {
        name: "description",
        content: "Revise seus itens e finalize o pedido pela Capricho Pizzaria.",
      },
      { property: "og:title", content: "Carrinho — Capricho Pizzaria" },
      { property: "og:description", content: "Finalize seu pedido de pizza artesanal." },
    ],
  }),
});

const INITIAL_FORM: CheckoutFormValues = {
  deliveryType: "delivery",
  cep: "",
  street: "",
  number: "",
  complement: "",
  reference: "",
  neighborhoodId: "",
  paymentMethod: "",
  changeFor: "",
  customerName: "",
  customerPhone: "",
  marketingOptIn: false,
};

function CartPage() {
  const queryClient = useQueryClient();
  const { items, add, setQty, remove, clear, total, count } = useCart();
  const { data: settings } = useStoreSettings();
  const { data: neighborhoods } = useNeighborhoods();
  const { data: products } = useProducts();
  const { ops } = useStoreOps();

  const [form, setForm] = useState<CheckoutFormValues>(INITIAL_FORM);
  const [fetchingCep, setFetchingCep] = useState(false);
  const [lastPlacedOrder, setLastPlacedOrder] = useState<{
    id: string;
    orderNumber: number;
    payload?: typeof checkoutPayload;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const [profileRestored, setProfileRestored] = useState(false);

  const hasHydratedProfileRef = useRef(false);
  const lastFetchedCepRef = useRef<string>("");

  const updateField = useCallback(
    <K extends keyof CheckoutFormValues>(field: K, value: CheckoutFormValues[K]) => {
      setForm((prev) => ({ ...prev, [field]: value }));
    },
    [],
  );

  useEffect(() => {
    const savedProfile = loadCustomerProfile();
    if (savedProfile && hasSavedCustomerData(savedProfile)) {
      const cleanSavedCep = (savedProfile.cep || "").replace(/\D/g, "");
      if (cleanSavedCep.length === 8 && savedProfile.street?.trim()) {
        lastFetchedCepRef.current = cleanSavedCep;
      }
      setForm((prev) => ({
        ...prev,
        deliveryType: savedProfile.deliveryType || prev.deliveryType,
        customerName: prev.customerName || savedProfile.customerName || "",
        customerPhone: prev.customerPhone || savedProfile.customerPhone || "",
        cep: prev.cep || savedProfile.cep || "",
        street: prev.street || savedProfile.street || "",
        number: prev.number || savedProfile.number || "",
        complement: prev.complement || savedProfile.complement || "",
        reference: prev.reference || savedProfile.reference || "",
        neighborhoodId: prev.neighborhoodId || savedProfile.neighborhoodId || "",
      }));
      setProfileRestored(true);
    }
    hasHydratedProfileRef.current = true;
  }, []);

  useEffect(() => {
    if (!hasHydratedProfileRef.current) return;
    if (!hasSavedCustomerData(form)) return;
    saveCustomerProfile({
      deliveryType: form.deliveryType,
      customerName: form.customerName,
      customerPhone: form.customerPhone,
      cep: form.cep,
      street: form.street,
      number: form.number,
      complement: form.complement,
      reference: form.reference,
      neighborhoodId: form.neighborhoodId,
    });
  }, [form]);

  const handleClearSavedProfile = useCallback(() => {
    clearCustomerProfile();
    lastFetchedCepRef.current = "";
    setForm(INITIAL_FORM);
    setProfileRestored(false);
    toast.info("Dados salvos do checkout removidos deste aparelho.");
  }, []);

  useEffect(() => {
    const saved = getSavedCouponCode();
    if (saved) {
      setCouponInput(saved);
      setAppliedCoupon(saved);
    }
    const onCouponEvent = (e: Event) => {
      const code = (e as CustomEvent<string>).detail || getSavedCouponCode();
      setCouponInput(code);
      setAppliedCoupon(code);
    };
    window.addEventListener("capricho_coupon_updated", onCouponEvent);
    return () => window.removeEventListener("capricho_coupon_updated", onCouponEvent);
  }, []);

  const availability = useMemo(() => checkStoreAvailability(settings), [settings]);
  const hasValidPhone = isValidBrPhone(form.customerPhone);

  const handlePhoneChange = useCallback((val: string) => {
    setForm((prev) => ({ ...prev, customerPhone: formatPhoneMask(val) }));
  }, []);

  const fetchCep = useCallback(
    async (cepCode: string) => {
      setFetchingCep(true);
      try {
        const result = await lookupAddressByCep(cepCode, neighborhoods);
        if (result) {
          setForm((prev) => ({
            ...prev,
            street: result.street,
            neighborhoodId: result.neighborhoodId ?? prev.neighborhoodId,
          }));
        }
      } catch (e) {
        console.error(e);
      } finally {
        setFetchingCep(false);
      }
    },
    [neighborhoods],
  );

  useEffect(() => {
    const cleanCep = form.cep.replace(/\D/g, "");
    if (
      cleanCep.length === 8 &&
      neighborhoods &&
      neighborhoods.length > 0 &&
      cleanCep !== lastFetchedCepRef.current
    ) {
      lastFetchedCepRef.current = cleanCep;
      fetchCep(cleanCep);
    }
  }, [form.cep, neighborhoods, fetchCep]);

  const handleManualFetchCep = useCallback(() => {
    const cleanCep = form.cep.replace(/\D/g, "");
    lastFetchedCepRef.current = cleanCep;
    fetchCep(cleanCep);
  }, [form.cep, fetchCep]);

  const selectedNeighborhood = useMemo(
    () => neighborhoods?.find((n) => n.id === form.neighborhoodId),
    [neighborhoods, form.neighborhoodId],
  );

  const subtotal = total;
  const deliveryFee = selectedNeighborhood?.fee || 0;
  const { data: appliedCouponRow, error: appliedCouponError } = useCouponByCode(appliedCoupon);
  const coupons = useMemo(() => (appliedCouponRow ? [appliedCouponRow] : []), [appliedCouponRow]);
  // Limite por telefone é conferido pelo banco no place_order (a consulta antecipada vazava dados)
  const couponResult = useMemo(
    () =>
      appliedCouponError
        ? {
            valid: false,
            code: appliedCoupon,
            discountAmount: 0,
            discountLabel: "",
            message: appliedCouponError.message || "Não foi possível validar o cupom agora.",
          }
        : validateAndCalculateCoupon(appliedCoupon, subtotal, settings, coupons),
    [appliedCoupon, appliedCouponError, subtotal, settings, coupons],
  );
  const discountAmount = couponResult.valid ? couponResult.discountAmount : 0;
  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const finalTotal =
    form.deliveryType === "delivery" ? discountedSubtotal + deliveryFee : discountedSubtotal;

  const previewOrderNumber = lastPlacedOrder?.orderNumber ?? null;

  const canCheckout = Boolean(
    hasValidPhone &&
    (form.deliveryType === "pickup" ||
      (form.deliveryType === "delivery" && form.street && form.number && form.neighborhoodId)) &&
    form.paymentMethod !== "",
  );

  const handleApplyCoupon = useCallback(async () => {
    const cleanInput = couponInput.trim().toUpperCase();
    if (cleanInput.length < 2 || cleanInput.length > 40) {
      toast.error("Digite um código de cupom válido.");
      return;
    }
    let matched: PublicCoupon | null = null;
    try {
      // fetchQuery guarda no cache: o useCouponByCode do cupom aplicado não consulta de novo
      matched = await queryClient.fetchQuery(couponQueryOptions(cleanInput));
    } catch (err) {
      // Mostra a mensagem do banco (ex.: limite de tentativas); senão, uma genérica
      toast.error(
        (err as { message?: string })?.message ||
          "Não foi possível validar o cupom agora. Tente de novo.",
      );
      return;
    }
    const res = validateAndCalculateCoupon(
      couponInput,
      subtotal,
      settings,
      matched ? [matched] : [],
    );
    if (!res.valid) {
      toast.error(res.message);
      return;
    }
    setAppliedCoupon(res.code);
    saveAppliedCouponCode(res.code);
    toast.success(res.message);
  }, [couponInput, subtotal, settings, queryClient]);

  const handleRemoveCoupon = useCallback(() => {
    setAppliedCoupon("");
    setCouponInput("");
    saveAppliedCouponCode("");
    toast.info("Cupom removido.");
  }, []);

  const checkoutPayload = useMemo<CheckoutWhatsAppInput>(
    () => ({
      customerName: form.customerName,
      customerPhone: form.customerPhone,
      items,
      deliveryType: form.deliveryType,
      street: form.street,
      number: form.number,
      complement: form.complement,
      neighborhoodName: selectedNeighborhood?.name,
      reference: form.reference,
      cep: form.cep,
      subtotal,
      couponCode: couponResult.valid ? couponResult.code : undefined,
      discountAmount,
      deliveryFee,
      finalTotal,
      paymentMethod: form.paymentMethod,
      changeFor: form.changeFor,
      whatsappNumber: settings?.whatsapp_number,
      marketingOptIn: form.marketingOptIn,
    }),
    [
      form,
      items,
      selectedNeighborhood?.name,
      subtotal,
      couponResult,
      discountAmount,
      deliveryFee,
      finalTotal,
      settings?.whatsapp_number,
    ],
  );

  const handleCheckout = useCallback(
    async (e: MouseEvent) => {
      e.preventDefault();
      if (!availability.isOpen) {
        toast.error(availability.reason);
        return;
      }
      if (!hasValidPhone) {
        toast.warning(
          "Por favor, informe um número de WhatsApp válido com DDD (mínimo 10 dígitos) para prosseguir com o pedido.",
        );
        return;
      }
      if (!canCheckout) {
        toast.warning(
          form.paymentMethod === ""
            ? "Por favor, selecione uma forma de pagamento."
            : "Preencha todos os campos obrigatórios do endereço (Rua, Nº e Bairro) antes de concluir o pedido.",
        );
        return;
      }
      if (
        form.paymentMethod === "dinheiro" &&
        form.changeFor &&
        parseFloat(form.changeFor) < finalTotal
      ) {
        toast.warning("O valor informado para troco é menor que o total do pedido!");
        return;
      }
      if (submitting) return;
      // Abre a aba já no clique: depois de um await o celular bloqueia pop-up.
      const popup = window.open("", "_blank");
      setSubmitting(true);
      try {
        const placed = await placeCheckoutOrder(checkoutPayload, popup);
        setLastPlacedOrder({ ...placed, payload: checkoutPayload });
      } catch (err) {
        popup?.close();
        toast.error(err instanceof Error ? err.message : "Não foi possível registrar o pedido.");
        queryClient.invalidateQueries({ queryKey: ["store-settings"] });
        return;
      } finally {
        setSubmitting(false);
      }
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ["coupon"] });
      }, 1000);
    },
    [
      availability,
      hasValidPhone,
      canCheckout,
      form.paymentMethod,
      form.changeFor,
      finalTotal,
      submitting,
      checkoutPayload,
      queryClient,
    ],
  );

  const handleClearCartAndCoupon = useCallback(() => {
    clear();
    setAppliedCoupon("");
    setCouponInput("");
    saveAppliedCouponCode("");
  }, [clear]);

  const handleReopenWhatsApp = useCallback(() => {
    if (!lastPlacedOrder) return;
    window.open(
      // mesma mensagem do pedido gravado: depois do pedido o cupom pode ter esgotado
      buildCheckoutWhatsAppUrl({
        ...(lastPlacedOrder.payload ?? checkoutPayload),
        orderNumber: lastPlacedOrder.orderNumber,
        orderId: lastPlacedOrder.id,
      }),
      "_blank",
    );
  }, [lastPlacedOrder, checkoutPayload]);

  return (
    <div className="mx-auto max-w-4xl px-6 pb-24 pt-32">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.4em] text-accent">Seu pedido</p>
          <h1 className="mt-2 font-display text-4xl md:text-5xl">Carrinho</h1>
        </div>
        {items.length > 0 && (
          <button
            type="button"
            onClick={handleClearCartAndCoupon}
            className="text-xs uppercase tracking-wider text-muted-foreground hover:text-accent"
          >
            Limpar
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="mt-16 flex flex-col items-center rounded-2xl border border-border bg-card p-12 text-center">
          <ShoppingBag size={48} className="text-muted-foreground/50" />
          <p className="mt-4 font-display text-2xl">Seu carrinho está vazio</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Escolha suas pizzas favoritas no cardápio.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex rounded-full bg-accent px-6 py-3 text-sm font-semibold text-accent-foreground"
          >
            Ver cardápio
          </Link>
        </div>
      ) : (
        <>
          <CartItemsList items={items} onSetQty={setQty} onRemove={remove} />
          <UpsellSuggestions
            items={items}
            products={products}
            pausedProductIds={ops.pausedProductIds}
            dayPromos={ops.dayPromos}
            onAdd={add}
          />
          {(profileRestored || hasSavedCustomerData(form)) && (
            <div className="mt-6 flex items-center justify-between gap-3 rounded-xl border border-border/60 bg-black/20 px-4 py-2.5 text-xs text-muted-foreground">
              <span>
                {profileRestored
                  ? "Seus dados do último pedido foram preenchidos automaticamente."
                  : "Seus dados estão sendo salvos neste aparelho para os próximos pedidos."}
              </span>
              <button
                type="button"
                onClick={handleClearSavedProfile}
                className="shrink-0 font-semibold text-accent hover:underline cursor-pointer"
              >
                Limpar dados salvos
              </button>
            </div>
          )}
          <CheckoutFormSection
            values={form}
            onFieldChange={updateField}
            onPhoneChange={handlePhoneChange}
            hasValidPhone={hasValidPhone}
            fetchingCep={fetchingCep}
            onFetchCep={handleManualFetchCep}
            neighborhoods={neighborhoods}
            finalTotal={finalTotal}
            previewOrderNumber={previewOrderNumber}
            settings={settings}
          />
          <OrderSummaryCard
            couponInput={couponInput}
            onCouponInputChange={setCouponInput}
            couponResult={couponResult}
            onApplyCoupon={handleApplyCoupon}
            onRemoveCoupon={handleRemoveCoupon}
            settings={settings}
            subtotal={subtotal}
            discountAmount={discountAmount}
            deliveryType={form.deliveryType}
            selectedNeighborhood={selectedNeighborhood}
            deliveryFee={deliveryFee}
            count={count}
            finalTotal={finalTotal}
            availability={availability}
            canCheckout={canCheckout}
            hasValidPhone={hasValidPhone}
            street={form.street}
            number={form.number}
            neighborhoodId={form.neighborhoodId}
            paymentMethod={form.paymentMethod}
            onCheckout={handleCheckout}
            lastPlacedOrder={lastPlacedOrder}
            submitting={submitting}
            onReopenWhatsApp={handleReopenWhatsApp}
            onClearCart={handleClearCartAndCoupon}
          />
        </>
      )}
    </div>
  );
}
