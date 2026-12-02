import { router, useLocalSearchParams } from "expo-router";
import { BarChart3, CalendarDays, ChevronRight, CircleCheck, CircleDollarSign, CreditCard, EllipsisVertical, FileText, MapPin, Pencil, Phone, Tag } from "lucide-react-native";
import { useState, type ReactNode } from "react";
import { Alert, Pressable, View } from "react-native";

import { AppScreen, AppText, Badge, Button, Card, Header, PageScroll } from "@/src/components/ui";
import { money, useMockData } from "@/src/data/mock-store";
import { billingStatements, formatDate, policyAt, weekdays } from "@/src/data/billing";
import { colors } from "@/src/theme";

const tabs = ["Fechamentos", "Pedidos", "Pagamentos", "Dados"] as const;
const brand = colors.brand.primary;

function dateKey(value: string) {
  const [day, month, year] = value.split("/").map(Number);
  return year * 10000 + month * 100 + day;
}

function HistoryCard({ title, action, children }: { title: string; action?: () => void; children: ReactNode }) {
  return (
    <Card className="flex-1 gap-1" style={{ paddingHorizontal: 9, paddingVertical: 8 }}>
      <View className="flex-row flex-wrap items-center justify-between gap-2">
        <AppText variant="label" style={{ color: brand }}>{title}</AppText>
        {action && (
          <Pressable accessibilityRole="button" accessibilityLabel={`Ver todos: ${title}`} hitSlop={8} onPress={action} className="flex-row items-center gap-1">
            <AppText variant="caption" style={{ color: brand, fontSize: 10 }}>Ver todos</AppText>
            <ChevronRight size={14} color={brand} />
          </Pressable>
        )}
      </View>
      {children}
    </Card>
  );
}

function HistoryRow({ title, description, value, onPress, children }: {
  title: string;
  description: string;
  value: string;
  onPress: () => void;
  children?: ReactNode;
}) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} className="flex-row items-center gap-2 border-t border-neutral-200 py-2">
      <View className="min-w-0 flex-1">
        <AppText variant="label">{title}</AppText>
        <AppText variant="caption" tone="secondary">{description}</AppText>
      </View>
      <View className="items-end gap-1">
        <AppText variant="label">{value}</AppText>
        {children}
      </View>
      <ChevronRight size={15} color={colors.text.secondary} />
    </Pressable>
  );
}

export default function CustomerDetails() {
  const { id = "" } = useLocalSearchParams<{ id?: string }>();
  const { customers, orders, payments, customerBalance, orderTotal, orderPaid, deleteCustomer } = useMockData();
  const [tab, setTab] = useState<(typeof tabs)[number]>("Fechamentos");
  const customer = customers.find((entry) => entry.id === id);

  if (!customer) {
    return (
      <AppScreen>
        <Header title="Detalhes do cliente" back />
        <View className="flex-1 items-center justify-center"><AppText tone="secondary">Cliente não encontrado.</AppText></View>
      </AppScreen>
    );
  }

  const today = dateKey(new Date().toLocaleDateString("pt-BR"));
  const customerOrders = orders.filter((order) => order.customerId === id)
    .sort((left, right) => dateKey(right.createdAt) - dateKey(left.createdAt));
  const customerPayments = payments.filter((payment) => payment.customerId === id)
    .sort((left, right) => dateKey(right.paidAt) - dateKey(left.paidAt));
  const monthlyPayments = customerPayments.filter((payment) => !payment.canceled && Math.floor(dateKey(payment.paidAt) / 100) === Math.floor(today / 100));
  const openOrderCount = customerOrders.filter((order) =>
    order.status !== "Cancelado" && orderTotal(order) > orderPaid(order.id),
  ).length;
  const balance = customerBalance(id);
  const statements = billingStatements([customer], orders, orderTotal, orderPaid);
  const policy = policyAt(customer, new Date());
  const initials = customer.tradeName.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
  const summary = [
    { label: "Limite de crédito", value: money(customer.creditLimit), icon: CreditCard },
    { label: "Política de pagamento", value: policy.frequency, icon: Tag, detail: policy.frequency === "Semanal" ? weekdays[policy.closingDay] : undefined },
    { label: "Cliente desde", value: "—", icon: CalendarDays },
    { label: "Total em aberto", value: money(balance), icon: FileText, detail: `${openOrderCount} pedido(s)`, emphasis: balance > 0 },
    { label: "Total pago (mês)", value: money(monthlyPayments.reduce((total, payment) => total + payment.amount, 0)), icon: CircleCheck, detail: `${monthlyPayments.length} pagamento(s)` },
    { label: "Total de compras", value: money(customerOrders.filter(({ status }) => status !== "Cancelado" && status !== "Rascunho").reduce((total, order) => total + orderTotal(order), 0)), icon: BarChart3 },
  ];

  const openOrder = (orderId: string) => router.push({ pathname: "/orders/details", params: { id: orderId } }, { withAnchor: true });
  const renderOrders = (items: typeof customerOrders) => items.length ? items.map((order) => (
    <HistoryRow key={order.id} title={order.number} description={order.createdAt} value={money(orderTotal(order))} onPress={() => openOrder(order.id)} />
  )) : <AppText tone="secondary">Nenhum pedido cadastrado.</AppText>;
  const renderPayments = (items: typeof customerPayments) => items.length ? items.map((payment) => (
    <HistoryRow key={payment.id} title={payment.paidAt} description={payment.canceled ? `${payment.method} · Cancelado` : payment.method}
      value={money(payment.amount)} onPress={() => router.push({ pathname: "/finance/payment-receipt", params: { id: payment.id } })} />
  )) : <AppText tone="secondary">Nenhum pagamento registrado.</AppText>;

  function remove() {
    Alert.alert("Excluir cliente", "O cliente será removido dos dados desta sessão.", [
      { text: "Cancelar", style: "cancel" },
      { text: "Excluir", style: "destructive", onPress: () => { deleteCustomer(id); router.replace("/customers"); } },
    ]);
  }

  return (
    <AppScreen>
      <Header title="Detalhes do cliente" back action={
        <Pressable accessibilityRole="button" accessibilityLabel="Opções do cliente" hitSlop={10}
          onPress={() => Alert.alert("Opções do cliente", undefined, [
            { text: "Preços personalizados", onPress: () => router.push({ pathname: "/customers/pricing", params: { customerId: id } }) },
            { text: "Excluir cliente", style: "destructive", onPress: remove },
            { text: "Fechar", style: "cancel" },
          ])}>
          <EllipsisVertical size={20} color={brand} />
        </Pressable>
      } />
      <View className="flex-1 bg-white">
        <PageScroll className="gap-3 px-3 pt-2">
          <Card className="flex-row items-start gap-3" style={{ padding: 10 }}>
              <View className="h-14 w-14 items-center justify-center rounded-full" style={{ backgroundColor: colors.danger.light }}>
                <AppText variant="screenTitle" tone="danger">{initials}</AppText>
              </View>
              <View className="min-w-0 flex-1 gap-1">
                <AppText variant="sectionTitle">{customer.tradeName}</AppText>
                {customer.document ? <AppText tone="secondary">{customer.document}</AppText> : null}
                {customer.phone ? (
                  <View className="flex-row items-center gap-2"><Phone size={14} color={colors.text.secondary} /><AppText tone="secondary">{customer.phone}</AppText></View>
                ) : null}
                {customer.address ? (
                  <View className="flex-row items-start gap-2"><MapPin size={15} color={colors.text.secondary} /><AppText className="flex-1" tone="secondary">{customer.address}</AppText></View>
                ) : null}
              </View>
              <View className="items-end justify-between self-stretch gap-2">
                <Badge variant={customer.active ? "success" : "danger"}>{customer.active ? "Ativo" : "Inativo"}</Badge>
                <Button size="sm" variant="outline" style={{ paddingHorizontal: 8 }} leftIcon={<Pencil size={13} color={brand} />}
                  onPress={() => router.push({ pathname: "/customers/form", params: { id } })}>Editar</Button>
              </View>
          </Card>

          <View className="gap-2">
            {[summary.slice(0, 3), summary.slice(3)].map((row, index) => (
              <View key={index} className="flex-row gap-2">
                {row.map(({ label, value, icon: Icon, detail, emphasis }) => (
                  <Card key={label} className="min-w-0 flex-1 flex-row items-start gap-1.5" style={{ padding: 7 }}>
                    <View className="h-6 w-6 items-center justify-center rounded-full" style={{ backgroundColor: emphasis ? colors.danger.light : colors.brand.light }}>
                      <Icon size={13} color={emphasis ? colors.danger.default : brand} />
                    </View>
                    <View className="min-w-0 flex-1">
                      <AppText variant="caption" tone="secondary" style={{ fontSize: 10, lineHeight: 13 }}>{label}</AppText>
                      <AppText variant="label" style={{ color: emphasis ? colors.danger.default : brand, fontSize: 12, lineHeight: 16 }}>{value}</AppText>
                      {detail ? <AppText variant="caption" tone="secondary" style={{ fontSize: 10, lineHeight: 13 }}>{detail}</AppText> : null}
                    </View>
                  </Card>
                ))}
              </View>
            ))}
          </View>

          <View className="flex-row rounded-lg bg-neutral-100">
            {tabs.map((label) => (
              <Button key={label} size="sm" variant={tab === label ? "primary" : "ghost"} className="flex-1"
                style={{ paddingHorizontal: 0 }} accessibilityState={{ selected: tab === label }} onPress={() => setTab(label)}>
                <AppText variant="caption" tone={tab === label ? "inverse" : "secondary"}>{label}</AppText>
              </Button>
            ))}
          </View>

          {tab === "Fechamentos" && (
            <>
              <Card className="overflow-hidden" style={{ padding: 0 }}>
                <AppText variant="cardTitle" className="px-3 py-2" style={{ color: brand }}>Fechamentos</AppText>
                <View className="flex-row border-y border-neutral-200 px-2 py-2" style={{ backgroundColor: colors.surface.muted }}>
                  {["PERÍODO", "Nº", "VENCIMENTO", "VALOR", "STATUS", "AÇÕES"].map((label) => (
                    <AppText key={label} variant="caption" tone="secondary" className="flex-1 text-center"
                      style={{ flex: label === "VENCIMENTO" ? 1.5 : 1, fontSize: 9, lineHeight: 12 }}>{label}</AppText>
                  ))}
                </View>
                {!statements.length && <AppText variant="caption" tone="secondary" className="px-3 py-3">Nenhum fechamento registrado.</AppText>}
                {statements.map((statement) => (
                  <Pressable key={statement.id} accessibilityRole="button" accessibilityLabel={`Abrir ${statement.id}`}
                    className="flex-row items-center gap-1 border-t-hairline border-border px-2 py-2"
                    onPress={() => router.push({ pathname: "/finance/statement", params: { id: statement.id } }, { withAnchor: true })}>
                    <AppText variant="caption" className="flex-[1.2] text-center !text-[10px]">{formatDate(statement.period.start).slice(0, 5)}–{formatDate(statement.period.end).slice(0, 5)}</AppText>
                    <AppText variant="caption" numberOfLines={1} className="flex-1 text-center !text-[10px]">FEC-{statement.id.split("-")[1].slice(-4)}</AppText>
                    <AppText variant="caption" className="flex-[1.25] text-center !text-[10px]">{formatDate(statement.period.due)}</AppText>
                    <AppText variant="caption" className="flex-1 text-center !text-[10px]">{money(statement.amount)}</AppText>
                    <AppText variant="caption" className={`flex-1 text-center !text-[10px] ${statement.status === "Atrasado" ? "!text-danger" : "!text-brand"}`}>
                      {statement.status === "Pagamento parcial" ? "Parcial" : statement.status}
                    </AppText>
                    <View className="flex-[0.5] items-center"><ChevronRight size={12} color={brand} /></View>
                  </Pressable>
                ))}
              </Card>
              <View className="flex-row items-stretch gap-2">
                <View className="min-w-0 flex-1"><HistoryCard title="Últimos pedidos" action={() => setTab("Pedidos")}>{renderOrders(customerOrders.slice(0, 3))}</HistoryCard></View>
                <View className="min-w-0 flex-1"><HistoryCard title="Últimos pagamentos" action={() => setTab("Pagamentos")}>{renderPayments(customerPayments.slice(0, 3))}</HistoryCard></View>
              </View>
            </>
          )}
          {tab === "Pedidos" && <HistoryCard title="Pedidos">{renderOrders(customerOrders)}</HistoryCard>}
          {tab === "Pagamentos" && <HistoryCard title="Pagamentos">{renderPayments(customerPayments)}</HistoryCard>}
          {tab === "Dados" && (
            <HistoryCard title="Dados cadastrais">
              {[
                ["Razão social", customer.legalName], ["Documento", customer.document], ["Contato", customer.contactName],
                ["Telefone", customer.phone], ["E-mail", customer.email], ["Endereço", customer.address], ["Observações", customer.notes],
              ].map(([label, value]) => (
                <View key={label} className="border-t border-neutral-200 py-2">
                  <AppText variant="label">{label}</AppText><AppText tone="secondary">{value || "Não informado"}</AppText>
                </View>
              ))}
              <Button size="sm" variant="ghost" onPress={() => router.push({ pathname: "/customers/pricing", params: { customerId: id } })}>Preços personalizados</Button>
              <Button size="sm" variant="danger" onPress={remove}>Excluir cliente</Button>
            </HistoryCard>
          )}
          <View className="flex-row gap-2">
            <Button size="sm" className="flex-1" style={{ paddingHorizontal: 4 }} leftIcon={<CircleDollarSign size={15} color={colors.text.inverse} />}
              onPress={() => router.push({ pathname: "/finance/register-payment", params: { customerId: id } })}>
              <AppText variant="caption" tone="inverse">Registrar pagamento</AppText>
            </Button>
            <Button size="sm" variant="outline" className="flex-1 !px-1" leftIcon={<FileText size={15} color={brand} />}
              onPress={() => router.push({ pathname: "/finance/expense", params: { customerId: id } }, { withAnchor: true })}>
              <AppText variant="caption" style={{ color: brand }}>Registrar despesa</AppText>
            </Button>
          </View>
        </PageScroll>
      </View>
    </AppScreen>
  );
}
