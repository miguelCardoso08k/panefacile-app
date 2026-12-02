import { router, useLocalSearchParams } from "expo-router";
import {
  Calendar,
  ChevronDown,
  Coins,
  Info,
  Lock,
  Minus,
  Plus,
  Repeat2,
  Save,
  Store,
  Tag,
} from "lucide-react-native";
import { useRef, useState } from "react";
import { Alert, Modal, Pressable, TextInput, View } from "react-native";

import { ProductImage } from "@/src/components/product-image";
import {
  AppScreen,
  AppText,
  Button,
  Card,
  Header,
  PageScroll,
} from "@/src/components/ui";
import { Input } from "@/src/components/ui/input";
import { SelectionDialog } from "@/src/components/ui/selection-dialog";
import { formatDate, parseDate, shiftDate } from "@/src/data/billing";
import {
  money,
  parseMoney,
  type OrderItem,
  useMockData,
} from "@/src/data/mock-store";
import { colors } from "@/src/theme";

const brand = colors.brand.primary;

export default function RegisterOrderScreen() {
  const { id, customerId: initialCustomer } = useLocalSearchParams<{
    id?: string;
    customerId?: string;
  }>();
  const { customers, products, orders, resolvePrice, saveOrder } =
    useMockData();
  const current = orders.find((order) => order.id === id);
  const [customerId, setCustomerId] = useState(
    current?.customerId ?? initialCustomer ?? "",
  );
  const [quantityDraft, setQuantityDraft] = useState<{ id: string; text: string }>();
  const [items, setItems] = useState<OrderItem[]>(current?.items ?? []);
  const [delivery, setDelivery] = useState(
    current?.deliveryDate ?? formatDate(new Date()),
  );
  const [due, setDue] = useState(
    current?.dueDate ?? formatDate(shiftDate(new Date(), 7)),
  );
  const [notes, setNotes] = useState(current?.notes ?? "");
  const [selector, setSelector] = useState<"customer" | "product">();
  const [itemEdit, setItemEdit] = useState<{
    id: string;
    price: string;
    notes: string;
  }>();
  const submitted = useRef(false);
  const customer = customers.find((entry) => entry.id === customerId);
  const total = items.reduce(
    (sum, item) => sum + item.quantity * item.unitPrice,
    0,
  );
  const availableProducts = products.filter((entry) => entry.active);

  function addProduct(productId: string) {
    const selectedProduct = availableProducts.find((product) => product.id === productId);
    if (!selectedProduct || !customer) return;
    setItems((previous) => {
      if (previous.some((item) => item.productId === selectedProduct.id)) {
        return previous.map((item) =>
          item.productId === selectedProduct.id
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      }
      return [
        ...previous,
        {
          id: `item-${Date.now()}-${selectedProduct.id}`,
          productId: selectedProduct.id,
          productName: selectedProduct.name,
          quantity: 1,
          unitPrice: resolvePrice(customer.id, selectedProduct.id),
        },
      ];
    });
    setSelector(undefined);
  }

  function changeQuantity(id: string, text: string, allowsDecimals: boolean) {
    const pattern = allowsDecimals ? /^\d*(?:[,.]\d*)?$/ : /^\d*$/;
    if (!pattern.test(text)) return;
    setQuantityDraft({ id, text });
    const quantity = Number(text.replace(",", "."));
    if (quantity > 0 && quantity <= Number.MAX_SAFE_INTEGER) {
      setItems((previous) =>
        previous.map((item) => item.id === id ? { ...item, quantity } : item),
      );
    }
  }

  function stepQuantity(id: string, step: number) {
    setQuantityDraft(undefined);
    setItems((previous) => previous
      .map((item) => item.id === id ? { ...item, quantity: item.quantity + step } : item)
      .filter((item) => item.quantity > 0));
  }

  function selectCustomer(next: string) {
    const apply = () => {
      if (next !== customerId) {
        setItems([]);
        setQuantityDraft(undefined);
      }
      setCustomerId(next);
      setSelector(undefined);
    };
    if (next !== customerId && items.length)
      Alert.alert(
        "Trocar cliente?",
        "Os itens atuais serão limpos para aplicar os preços do novo cliente.",
        [
          { text: "Cancelar", style: "cancel" },
          { text: "Trocar", onPress: apply },
        ],
      );
    else apply();
  }

  function repeatLast() {
    const previous = orders
      .filter(
        (order) =>
          order.customerId === customerId &&
          order.id !== id &&
          !["Cancelado", "Rascunho"].includes(order.status),
      )
      .sort(
        (left, right) =>
          parseDate(right.createdAt).getTime() -
          parseDate(left.createdAt).getTime(),
      )[0];
    const reusable =
      previous?.items.filter((item) =>
        availableProducts.some((product) => product.id === item.productId),
      ) ?? [];
    if (!reusable.length)
      return Alert.alert(
        "Sem itens para repetir",
        "Nenhum item ativo foi encontrado no último pedido do cliente.",
      );
    const apply = () => {
      setItems(
        reusable.map((item) => ({
          ...item,
          id: `item-${Date.now()}-${item.productId}`,
          unitPrice: resolvePrice(customerId, item.productId),
        })),
      );
      if (reusable.length !== previous?.items.length)
        Alert.alert(
          "Pedido atualizado",
          "Produtos indisponíveis ficaram fora da repetição.",
        );
    };
    if (items.length)
      Alert.alert(
        "Substituir itens?",
        "Os itens atuais serão substituídos pelos do último pedido.",
        [
          { text: "Cancelar", style: "cancel" },
          { text: "Repetir", onPress: apply },
        ],
      );
    else apply();
  }

  function saveItem() {
    if (!itemEdit) return;
    const price = parseMoney(itemEdit.price);
    const item = items.find((entry) => entry.id === itemEdit.id);
    const product = products.find((entry) => entry.id === item?.productId);
    if (price <= 0)
      return Alert.alert("Preço inválido", "Informe um valor maior que zero.");
    if (product && price < product.minimumPrice && !itemEdit.notes.trim()) {
      return Alert.alert(
        "Justificativa obrigatória",
        "Informe por que o preço está abaixo do mínimo.",
      );
    }
    setItems((previous) =>
      previous.map((entry) =>
        entry.id === itemEdit.id
          ? { ...entry, unitPrice: price, notes: itemEdit.notes.trim() }
          : entry,
      ),
    );
    setItemEdit(undefined);
  }

  function submit() {
    if (!customer || !items.length || submitted.current) return;
    const deliveryDate = parseDate(delivery);
    const dueDate = parseDate(due);
    if (
      !Number.isFinite(deliveryDate.getTime()) ||
      !Number.isFinite(dueDate.getTime()) ||
      formatDate(deliveryDate) !== delivery ||
      formatDate(dueDate) !== due ||
      dueDate < deliveryDate
    ) {
      return Alert.alert(
        "Revise as datas",
        "Use DD/MM/AAAA e informe um vencimento igual ou posterior à entrega.",
      );
    }
    const orderChanged =
      !!current &&
      (customerId !== current.customerId || items !== current.items);
    if (
      orderChanged &&
      current &&
      ["Em entrega", "Em rota", "Entregue"].includes(current.status)
    ) {
      return Alert.alert(
        "Carga em andamento",
        "O cliente e os itens da carga não podem ser alterados nesta etapa.",
      );
    }
    submitted.current = true;
    const savedId = saveOrder({
      ...current,
      id,
      customerId,
      status:
        orderChanged && current?.status === "Carregado"
          ? "Em separação"
          : (current?.status ?? "Confirmado"),
      deliveryDate: delivery,
      dueDate: due,
      notes: notes.trim(),
      items,
      load: orderChanged ? undefined : current?.load,
      createdAt: current?.createdAt ?? formatDate(new Date()),
    });
    if (current && router.canGoBack()) router.back();
    else
      router.replace({ pathname: "/orders/details", params: { id: savedId } });
  }

  if (id && !current)
    return (
      <AppScreen>
        <Header title="Editar pedido" back />
        <PageScroll>
          <AppText>Pedido não encontrado.</AppText>
        </PageScroll>
      </AppScreen>
    );
  return (
    <AppScreen>
      <Header title={current ? "Editar pedido" : "Novo pedido"} back />
      <PageScroll className="gap-3 bg-surface-muted pt-4">
        <View className="gap-1">
          <AppText variant="label">Cliente *</AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Selecionar cliente"
            onPress={() => setSelector("customer")}
            className={`min-h-12 flex-row items-center gap-2 rounded-input border bg-white px-3 ${customer ? "border-brand" : "border-border"}`}
          >
            {customer && <Store size={19} color={brand} />}
            <AppText className="flex-1" tone={customer ? "primary" : "muted"}>
              {customer?.tradeName ?? "Selecione um cliente"}
            </AppText>
            <ChevronDown size={17} color={brand} />
          </Pressable>
        </View>
        <View className="gap-2 pt-2">
          <AppText variant="sectionTitle">Itens</AppText>
          {customer && (
            <AppText variant="label" tone="secondary">
              Adicionar produto
            </AppText>
          )}
          <View className="min-h-12 flex-row items-center rounded-input border border-border bg-white">
            <Pressable
              disabled={!customer}
              accessibilityRole="button"
              accessibilityLabel="Selecionar produto"
              onPress={() => setSelector("product")}
              className="min-w-0 flex-1 flex-row items-center gap-2 px-3 py-3"
            >
              <AppText
                className="flex-1"
                tone="muted"
              >
                {customer ? "Selecione um produto" : "Selecione um cliente primeiro"}
              </AppText>
              {customer ? (
                <ChevronDown size={17} color={brand} />
              ) : (
                <Lock size={16} color={colors.text.muted} />
              )}
            </Pressable>
          </View>
          {!customer && (
            <View className="flex-row items-center gap-2">
              <Info size={17} color={brand} />
              <AppText variant="caption" tone="secondary">
                Selecione um cliente para liberar os produtos.
              </AppText>
            </View>
          )}
          {items.map((item) => {
            const product = products.find(
              (entry) => entry.id === item.productId,
            );
            const allowsDecimals = product?.unit.trim().toLowerCase() === "kg" || !Number.isInteger(item.quantity);
            const unit =
              product?.unit === "Unidade"
                ? "un"
                : product?.unit.startsWith("Pacote")
                  ? "pct"
                  : product?.unit;
            return (
              <Card
                key={item.id}
                className="flex-row items-start gap-2 !rounded-input !p-2"
              >
                {product && <ProductImage product={product} />}
                <View className="min-w-0 flex-1 gap-1">
                  <AppText variant="label">{item.productName}</AppText>
                  <AppText variant="caption" tone="secondary">
                    {money(item.unitPrice)}
                    {unit ? `/${unit}` : ""}
                  </AppText>
                  <Pressable
                    accessibilityRole="button"
                    className="flex-row items-center gap-1"
                    onPress={() =>
                      setItemEdit({
                        id: item.id,
                        price: money(item.unitPrice),
                        notes: item.notes ?? "",
                      })
                    }
                  >
                    <Tag size={13} color={colors.brand.gold} />
                    <AppText
                      variant="caption"
                      className="shrink !text-brand-gold"
                    >
                      Editar preço e detalhes
                    </AppText>
                  </Pressable>
                </View>
                <View className="items-end gap-1">
                  <View className="flex-row items-center overflow-hidden rounded-lg border border-border bg-brand-light">
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Diminuir quantidade de ${item.productName}`}
                      className="p-2"
                      onPress={() => stepQuantity(item.id, -1)}
                    >
                      <Minus size={14} color={brand} />
                    </Pressable>
                    <TextInput
                      accessibilityLabel={`Quantidade de ${item.productName}`}
                      className="min-h-8 w-14 rounded bg-white px-1 py-0 text-center font-inter-semibold text-label text-text-primary"
                      keyboardType={allowsDecimals ? "decimal-pad" : "number-pad"}
                      selectTextOnFocus
                      value={quantityDraft?.id === item.id ? quantityDraft.text : String(item.quantity).replace(".", ",")}
                      onChangeText={(text) => changeQuantity(item.id, text, allowsDecimals)}
                      onBlur={() => setQuantityDraft((draft) => draft?.id === item.id ? undefined : draft)}
                    />
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Aumentar quantidade de ${item.productName}`}
                      className="p-2"
                      onPress={() => stepQuantity(item.id, 1)}
                    >
                      <Plus size={14} color={brand} />
                    </Pressable>
                  </View>
                  <AppText variant="caption" tone="secondary">
                    Subtotal
                  </AppText>
                  <AppText variant="label" className="!text-brand">
                    {money(item.quantity * item.unitPrice)}
                  </AppText>
                </View>
              </Card>
            );
          })}
        </View>
        <View className={items.length ? "gap-3" : "flex-row gap-2"}>
          <Input
            label="Data de entrega"
            containerClassName={items.length ? "" : "min-w-0 flex-1"}
            value={delivery}
            onChangeText={setDelivery}
            rightElement={<Calendar size={16} color={colors.text.secondary} />}
            placeholder="DD/MM/AAAA"
          />
          <Input
            label="Vencimento"
            containerClassName={items.length ? "" : "min-w-0 flex-1"}
            value={due}
            onChangeText={setDue}
            rightElement={<Calendar size={16} color={colors.text.secondary} />}
            placeholder="DD/MM/AAAA"
          />
        </View>
        <Input
          label="Observações"
          placeholder="Digite observações sobre o pedido (opcional)"
          value={notes}
          onChangeText={setNotes}
          multiline
          textAlignVertical="top"
          inputContainerClassName="min-h-20"
        />
        <Card className="flex-row items-center gap-3 !rounded-input !bg-brand-light !p-3">
          <View className="rounded-full bg-white/60 p-2">
            <Coins size={22} color={brand} />
          </View>
          <View>
            <AppText variant="caption" tone="secondary">
              Total do pedido
            </AppText>
            <AppText variant="screenTitle" className="!text-brand">
              {money(total)}
            </AppText>
          </View>
        </Card>
        {customer && !current && (
          <Button
            size="md"
            variant="gold"
            leftIcon={<Repeat2 size={18} color="white" />}
            onPress={repeatLast}
          >
            Repetir último pedido
          </Button>
        )}
        <Button
          size="md"
          disabled={!customer || !items.length}
          leftIcon={<Save size={18} color="white" />}
          onPress={submit}
        >
          {current ? "Salvar alterações" : "Salvar pedido"}
        </Button>
      </PageScroll>
      {selector === "customer" && (
        <SelectionDialog
          title="Selecionar cliente"
          options={customers
            .filter((entry) => entry.active || entry.id === customerId)
            .map((entry) => ({
              id: entry.id,
              title: entry.tradeName,
              subtitle: entry.phone,
              search: entry.document,
            }))}
          initial={customerId ? [customerId] : []}
          onCancel={() => setSelector(undefined)}
          onConfirm={([next]) => selectCustomer(next)}
        />
      )}
      {selector === "product" && (
        <SelectionDialog
          title="Selecionar produto"
          options={availableProducts.map((entry) => ({
            id: entry.id,
            title: entry.name,
            subtitle: entry.unit,
            marker: entry.icon,
            value: money(resolvePrice(customerId, entry.id)),
          }))}
          onCancel={() => setSelector(undefined)}
          onConfirm={([next]) => addProduct(next)}
        />
      )}
      {itemEdit && (
        <Modal
          transparent
          animationType="fade"
          onRequestClose={() => setItemEdit(undefined)}
        >
          <View className="flex-1 justify-center bg-black/55 px-5">
            <View className="gap-3 rounded-modal bg-white p-4">
              <AppText variant="sectionTitle">Editar preço e detalhes</AppText>
              <Input
                label="Preço unitário"
                value={itemEdit.price}
                keyboardType="decimal-pad"
                onChangeText={(price) => setItemEdit({ ...itemEdit, price })}
              />
              <Input
                label="Detalhes ou justificativa"
                value={itemEdit.notes}
                multiline
                onChangeText={(value) =>
                  setItemEdit({ ...itemEdit, notes: value })
                }
              />
              <View className="flex-row gap-2">
                <Button
                  variant="outline"
                  size="md"
                  className="flex-1 !px-0"
                  onPress={() => setItemEdit(undefined)}
                >
                  Cancelar
                </Button>
                <Button size="md" className="flex-1 !px-0" onPress={saveItem}>
                  Salvar
                </Button>
              </View>
            </View>
          </View>
        </Modal>
      )}
    </AppScreen>
  );
}
