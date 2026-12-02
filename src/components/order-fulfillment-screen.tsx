import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { AppScreen, AppText, Badge, Button, Card, Header, PageScroll } from "@/src/components/ui";
import { money, useMockData } from "@/src/data/mock-store";

export function OrderFulfillmentScreen({ phase }: { phase: "loading" | "delivery" }) {
  const { id = "" } = useLocalSearchParams<{ id?: string }>();
  const { orders, customers, products, orderTotal, updateOrderStatus } = useMockData();
  const [checkedItems, setCheckedItems] = useState<Set<string>>(() => new Set());
  const order = orders.find((item) => item.id === id);
  const loading = phase === "loading";
  const starting = !loading && order?.status === "Carregado";
  const title = loading ? "Carregamento da carga" : starting ? "Iniciar entrega" : "Realizar entrega";
  const incompleteLoad = order?.load && order.items.some((item) => (order.load?.quantities[item.id] ?? 0) < item.quantity);
  const canConfirm = order && (loading ? order.status === "Em separação" : !incompleteLoad && ["Carregado", "Em entrega", "Em rota"].includes(order.status));
  const checkedCount = order?.items.filter((item) => checkedItems.has(item.id)).length ?? 0;
  const allChecked = !!order?.items.length && checkedCount === order.items.length;

  function confirm() {
    if (!canConfirm || !order.items.length || (loading && !allChecked)) return;
    updateOrderStatus(id, loading ? "Carregado" : starting ? "Em entrega" : "Entregue");
    if (router.canGoBack()) router.back();
    else router.replace({ pathname: "/orders/details", params: { id } });
  }

  return (
    <AppScreen>
      <Header title={title} back />
      <PageScroll className="gap-3 pt-3">
        {!order ? <AppText tone="secondary">Pedido não encontrado.</AppText> : (
          <>
            <Card className="gap-2">
              <AppText variant="pageTitle">{order.number}</AppText>
              <AppText variant="cardTitle">
                {customers.find((customer) => customer.id === order.customerId)?.tradeName ?? "Cliente não encontrado"}
              </AppText>
              <AppText tone="secondary">Entrega: {order.deliveryDate || "A definir"}</AppText>
              <Badge variant={order.status === "Entregue" ? "success" : "warning"}>{order.status}</Badge>
            </Card>

            <Card className="gap-2">
              <AppText variant="cardTitle">{loading ? "Itens para carregar" : "Itens da entrega"}</AppText>
              {loading && canConfirm && order.items.length > 0 && (
                <Button variant="ghost" size="sm" onPress={() => setCheckedItems(
                  allChecked ? new Set() : new Set(order.items.map((item) => item.id)),
                )}>{allChecked ? "Desmarcar todos" : "Selecionar todos"}</Button>
              )}
              {order.items.map((item) => {
                const product = products.find(({ id: productId }) => productId === item.productId);
                const checked = checkedItems.has(item.id);
                return (
                  <View key={item.id} className="flex-row items-center gap-2 border-t border-neutral-200 py-2">
                    <View className="flex-1">
                      <AppText variant="label">{product?.icon ? `${product.icon} ` : ""}{item.productName}</AppText>
                      <AppText variant="caption" tone="secondary">Quantidade: {item.quantity}</AppText>
                    </View>
                    {loading && canConfirm ? (
                      <Button size="sm" variant={checked ? "primary" : "outline"}
                        accessibilityRole="checkbox" accessibilityState={{ checked }}
                        accessibilityLabel={`Conferir ${item.productName}`}
                        onPress={() => setCheckedItems((previous) => {
                          const next = new Set(previous);
                          if (next.has(item.id)) next.delete(item.id);
                          else next.add(item.id);
                          return next;
                        })}>{checked ? "Conferido" : "Conferir"}</Button>
                    ) : <AppText variant="label">{money(item.quantity * item.unitPrice)}</AppText>}
                  </View>
                );
              })}
              {order.items.length === 0 && <AppText tone="secondary">Nenhum item neste pedido.</AppText>}
              {loading && canConfirm && <AppText tone="secondary">{checkedCount}/{order.items.length} itens conferidos</AppText>}
              {!loading && <AppText variant="cardTitle">Total do pedido: {money(orderTotal(order))}</AppText>}
            </Card>

            {canConfirm ? (
              <Button disabled={!order.items.length || (loading && !allChecked)} onPress={confirm}>
                {loading ? "Confirmar carregamento" : starting ? "Iniciar entrega" : "Concluir entrega"}
              </Button>
            ) : <AppText tone="secondary">{incompleteLoad
              ? "Complete o carregamento antes de confirmar a entrega."
              : "O status atual do pedido não permite esta etapa."}</AppText>}
          </>
        )}
      </PageScroll>
    </AppScreen>
  );
}
