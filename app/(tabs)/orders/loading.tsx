import { router, useLocalSearchParams } from "expo-router";
import {
  ArrowLeft,
  Calendar,
  Check,
  FileText,
  Minus,
  Package,
  Plus,
  Truck,
  UserRound,
} from "lucide-react-native";
import { useState } from "react";
import { Alert, Pressable, TextInput, View } from "react-native";

import {
  AppScreen,
  AppText,
  Badge,
  Button,
  Card,
  Header,
  PageScroll,
} from "@/src/components/ui";
import { ProductImage } from "@/src/components/product-image";
import { type OrderItem, useMockData } from "@/src/data/mock-store";
import { colors } from "@/src/theme";

export default function OrderLoadingScreen() {
  const { id = "" } = useLocalSearchParams<{ id?: string }>();
  const { orders, customers, products, saveOrder } = useMockData();
  const order = orders.find((item) => item.id === id);
  const customer = customers.find((entry) => entry.id === order?.customerId);
  const [draft, setDraft] = useState(order?.load?.quantities ?? {});
  const [notes, setNotes] = useState(order?.load?.notes ?? "");
  const brand = colors.brand.primary;
  const editable =
    order?.status === "Em separação" || order?.status === "Carregado";

  function back() {
    if (router.canGoBack()) router.back();
    else if (order)
      router.replace({ pathname: "/orders/details", params: { id } });
    else router.replace("/orders");
  }

  const quantity = (item: OrderItem) =>
    Math.min(item.quantity, Math.max(0, draft[item.id] ?? 0));
  const items = order?.items ?? [];
  const marked = items.filter((item) => quantity(item) > 0).length;
  const volumes = items.reduce((sum, item) => sum + quantity(item), 0);
  const full =
    items.length > 0 && items.every((item) => quantity(item) === item.quantity);

  function changeQuantity(
    item: OrderItem,
    update: (current: number) => number,
  ) {
    setDraft((previous) => {
      const current = Math.min(
        item.quantity,
        Math.max(0, previous[item.id] ?? 0),
      );
      return {
        ...previous,
        [item.id]: Math.min(item.quantity, Math.max(0, update(current))),
      };
    });
  }

  function save() {
    if (!order || !editable || volumes <= 0) return;
    const commit = () => {
      saveOrder({
        ...order,
        status: "Carregado",
        load: {
          quantities: Object.fromEntries(
            items.map((item) => [item.id, quantity(item)]),
          ),
          notes: notes.trim(),
        },
      });
      back();
    };
    if (full) commit();
    else
      Alert.alert(
        "Carregamento parcial",
        "Algumas quantidades do pedido não foram carregadas. Confirmar a carga selecionada?",
        [
          { text: "Voltar", style: "cancel" },
          { text: "Confirmar", onPress: commit },
        ],
      );
  }

  return (
    <AppScreen>
      <Header title="Carregamento da carga" back />
      <PageScroll className="gap-2 bg-white pt-3">
        {!order ? (
          <AppText tone="secondary">Pedido não encontrado.</AppText>
        ) : (
          <>
            <AppText variant="pageTitle">{order.number}</AppText>
            <View className="flex-row flex-wrap gap-2">
              <Badge
                className="!rounded-lg"
                variant={editable ? "warning" : "neutral"}
              >
                <Truck size={14} color={brand} /> {order.status}
              </Badge>
              <Badge className="!rounded-lg">
                <FileText size={14} color={colors.text.secondary} /> Manual
              </Badge>
              {customer?.contactName && (
                <Badge className="!rounded-lg" variant="success">
                  <UserRound size={14} color={brand} /> {customer.contactName}
                </Badge>
              )}
            </View>
            <Card className="flex-row items-center gap-2 !rounded-input !p-3">
              <View className="h-10 w-10 items-center justify-center rounded-full bg-brand-light">
                <AppText variant="label" className="!text-brand">
                  {customer?.tradeName
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((part) => part[0])
                    .join("")
                    .toUpperCase() ?? "—"}
                </AppText>
              </View>
              <View className="min-w-0 flex-1">
                <AppText variant="label">
                  {customer?.tradeName ?? "Cliente não encontrado"}
                </AppText>
                <AppText variant="caption" tone="secondary">
                  {customer?.phone}
                </AppText>
              </View>
              <View className="w-[44%] gap-1 border-l border-border pl-2">
                <View className="flex-row items-center gap-1">
                  <Calendar size={14} color={colors.text.secondary} />
                  <AppText
                    variant="caption"
                    tone="secondary"
                    className="shrink"
                  >
                    Entrega: {order.deliveryDate || "A definir"}
                  </AppText>
                </View>
                <View className="flex-row items-center gap-1">
                  <Truck size={14} color={colors.text.secondary} />
                  <AppText variant="caption" tone="secondary">
                    Veículo: —
                  </AppText>
                </View>
              </View>
            </Card>
            <Card className="gap-1 !rounded-input !p-3">
              <View className="flex-row flex-wrap items-center justify-between gap-1">
                <AppText variant="cardTitle">Itens para carregar</AppText>
                {editable && items.length > 0 && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onPress={() =>
                      setDraft(
                        full
                          ? {}
                          : Object.fromEntries(
                              items.map((item) => [item.id, item.quantity]),
                            ),
                      )
                    }
                  >
                    {full ? "Desmarcar todos" : "Selecionar todos"}
                  </Button>
                )}
              </View>
              {items.map((item) => {
                const product = products.find(
                  (entry) => entry.id === item.productId,
                );
                const current = quantity(item);
                const unit =
                  product?.unit === "Unidade"
                    ? "un"
                    : product?.unit.startsWith("Pacote")
                      ? "pct"
                      : product?.unit;
                return (
                  <View
                    key={item.id}
                    className="flex-row items-center gap-1.5 border-t-hairline border-border py-2"
                  >
                    <Pressable
                      className={`h-6 w-6 items-center justify-center rounded border ${current > 0 ? "border-brand bg-brand" : "border-border bg-white"}`}
                      disabled={!editable}
                      accessibilityRole="checkbox"
                      accessibilityState={{
                        checked: current > 0,
                        disabled: !editable,
                      }}
                      accessibilityLabel={`Selecionar ${item.productName}`}
                      onPress={() =>
                        changeQuantity(item, (value) =>
                          value > 0 ? 0 : item.quantity,
                        )
                      }
                    >
                      {current > 0 && <Check size={16} color="white" />}
                    </Pressable>
                    {product && <ProductImage product={product} />}
                    <View className="min-w-0 flex-1">
                      <AppText variant="label">{item.productName}</AppText>
                      <AppText variant="caption" tone="secondary">
                        Pedido: {item.quantity} {unit}
                      </AppText>
                    </View>
                    <View className="flex-row items-center overflow-hidden rounded-lg border border-border">
                      <Pressable
                        className="h-9 w-7 items-center justify-center border-r border-border disabled:opacity-40"
                        accessibilityRole="button"
                        disabled={!editable || current <= 0}
                        accessibilityLabel={`Diminuir quantidade de ${item.productName}`}
                        onPress={() =>
                          changeQuantity(item, (value) => Math.ceil(value) - 1)
                        }
                      >
                        <Minus size={14} color={brand} />
                      </Pressable>
                      <AppText
                        variant="label"
                        className="min-w-8 px-1 text-center"
                      >
                        {current}
                      </AppText>
                      <Pressable
                        className="h-9 w-7 items-center justify-center border-l border-border disabled:opacity-40"
                        accessibilityRole="button"
                        disabled={!editable || current >= item.quantity}
                        accessibilityLabel={`Aumentar quantidade de ${item.productName}`}
                        onPress={() =>
                          changeQuantity(item, (value) => Math.floor(value) + 1)
                        }
                      >
                        <Plus size={14} color={brand} />
                      </Pressable>
                    </View>
                    {unit ? (
                      <AppText
                        variant="caption"
                        className="w-5"
                        numberOfLines={1}
                      >
                        {unit}
                      </AppText>
                    ) : null}
                  </View>
                );
              })}
              {items.length === 0 && (
                <AppText tone="secondary">Nenhum item neste pedido.</AppText>
              )}
              <View className="flex-row border-t border-border pt-3">
                <View className="flex-1 flex-row items-center gap-2">
                  <View className="rounded-lg bg-brand-light p-2">
                    <Package size={20} color={brand} />
                  </View>
                  <View>
                    <AppText variant="caption" tone="secondary">
                      Itens marcados
                    </AppText>
                    <AppText variant="cardTitle">
                      {marked}/{items.length}
                    </AppText>
                  </View>
                </View>
                <View className="flex-1 flex-row items-center gap-2 border-l border-border pl-2">
                  <View className="rounded-lg bg-brand-light p-2">
                    <Truck size={20} color={brand} />
                  </View>
                  <View className="shrink">
                    <AppText variant="caption" tone="secondary">
                      Carga selecionada
                    </AppText>
                    <AppText variant="cardTitle">{volumes} volumes</AppText>
                  </View>
                </View>
              </View>
            </Card>
            <Card className="gap-2 !rounded-input !p-3">
              <AppText variant="cardTitle">Observações do carregamento</AppText>
              <TextInput
                accessibilityLabel="Observações do carregamento"
                value={notes}
                onChangeText={setNotes}
                maxLength={500}
                editable={editable}
                multiline
                textAlignVertical="top"
                className="min-h-20 rounded-input border border-border bg-surface-muted p-3 font-inter text-caption text-text-primary"
                placeholderTextColor={colors.text.muted}
                placeholder="Adicione uma observação (opcional)"
              />
              <AppText
                variant="caption"
                tone="secondary"
                className="text-right"
              >
                {notes.length}/500
              </AppText>
            </Card>
            {!editable && (
              <AppText tone="secondary">
                O status atual do pedido não permite alterar a carga.
              </AppText>
            )}
            <View className="flex-row gap-2">
              <Button
                size="md"
                variant="outline"
                className="flex-1 !px-1"
                leftIcon={<ArrowLeft size={16} color={brand} />}
                onPress={back}
              >
                Voltar
              </Button>
              <Button
                size="md"
                className="flex-[1.25] !px-1"
                disabled={!editable || volumes <= 0}
                leftIcon={<Truck size={16} color="white" />}
                onPress={save}
              >
                <AppText
                  variant="caption"
                  tone="inverse"
                  className="shrink text-center"
                >
                  Confirmar carregamento
                </AppText>
              </Button>
            </View>
          </>
        )}
      </PageScroll>
    </AppScreen>
  );
}
