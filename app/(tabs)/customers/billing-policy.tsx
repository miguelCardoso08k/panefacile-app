import { router, useLocalSearchParams } from "expo-router";
import {
  CalendarDays,
  ChevronRight,
  FileText,
  Info,
  Minus,
  Plus,
} from "lucide-react-native";
import { useState } from "react";
import { View } from "react-native";

import {
  AppScreen,
  AppText,
  Badge,
  Button,
  Card,
  Header,
  PageScroll,
} from "@/src/components/ui";
import { Choice } from "@/src/components/ui/catalog-controls";
import {
  billingPeriod,
  billingStatements,
  changeBillingPolicy,
  defaultBillingPolicy,
  formatDate,
  frequencies,
  policyAt,
  weekdays,
} from "@/src/data/billing";
import { useMockData } from "@/src/data/mock-store";
import { colors } from "@/src/theme";

export default function BillingPolicyScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { customers, orders, orderTotal, orderPaid, saveCustomer } =
    useMockData();
  const customer = customers.find((item) => item.id === id);
  const [policy, setPolicy] = useState(
    customer?.billingPolicy ?? defaultBillingPolicy,
  );
  const [showAll, setShowAll] = useState(false);
  const now = new Date();
  const current = billingPeriod(
    now,
    customer ? policyAt(customer, now) : policy,
  );
  const next = billingPeriod(current.issued, policy);
  const statements = customer
    ? billingStatements([customer], orders, orderTotal, orderPaid)
    : [];
  const brand = colors.brand.primary;
  const back = () =>
    router.canGoBack() ? router.back() : router.replace("/customers");

  return (
    <AppScreen>
      <Header title="Política de fechamento" back />
      <PageScroll className="gap-3 bg-white pt-3">
        {!customer ? (
          <AppText tone="secondary">Cliente não encontrado.</AppText>
        ) : (
          <>
            <Card className="flex-row items-center gap-3 !rounded-input !p-3">
              <View className="h-11 w-11 items-center justify-center rounded-full bg-brand">
                <AppText variant="cardTitle" tone="inverse">
                  {customer.tradeName
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((part) => part[0])
                    .join("")
                    .toUpperCase()}
                </AppText>
              </View>
              <AppText variant="cardTitle" className="flex-1">
                {customer.tradeName}
              </AppText>
              <Badge variant={customer.active ? "success" : "neutral"}>
                {customer.active ? "Ativo" : "Inativo"}
              </Badge>
            </Card>
            <View className="flex-row items-center gap-2">
              <FileText size={22} color={colors.brand.gold} />
              <AppText variant="sectionTitle" className="flex-1 !text-brand">
                Configuração de cobrança
              </AppText>
            </View>
            <Choice
              label="Tipo de fechamento"
              value={policy.frequency}
              options={frequencies}
              onChange={(frequency) => setPolicy({ ...policy, frequency })}
            />
            {policy.frequency === "Semanal" && (
              <Choice
                label="Dia de encerramento"
                value={weekdays[policy.closingDay]}
                options={weekdays}
                onChange={(day) =>
                  setPolicy({ ...policy, closingDay: weekdays.indexOf(day) })
                }
              />
            )}
            <View className="gap-1">
              <AppText variant="label">Emissão do fechamento</AppText>
              <View className="rounded-input border border-border bg-surface-muted p-3">
                <AppText variant="caption">
                  No dia seguinte ao encerramento
                </AppText>
              </View>
            </View>
            <View className="gap-1">
              <AppText variant="label">Tolerância para pagamento</AppText>
              <View className="flex-row items-center justify-between rounded-input border border-border">
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={policy.tolerance <= 0}
                  accessibilityLabel="Reduzir tolerância"
                  onPress={() =>
                    setPolicy({ ...policy, tolerance: policy.tolerance - 1 })
                  }
                >
                  <Minus size={16} color={brand} />
                </Button>
                <AppText variant="label">
                  {policy.tolerance} {policy.tolerance === 1 ? "dia" : "dias"}
                </AppText>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={policy.tolerance >= 30}
                  accessibilityLabel="Aumentar tolerância"
                  onPress={() =>
                    setPolicy({ ...policy, tolerance: policy.tolerance + 1 })
                  }
                >
                  <Plus size={16} color={brand} />
                </Button>
              </View>
            </View>
            <View className="gap-1">
              <AppText variant="label">Base de alocação dos pedidos</AppText>
              <View className="rounded-input border border-border bg-surface-muted p-3">
                <AppText variant="caption">Data de entrega</AppText>
              </View>
            </View>
            <View className="flex-row gap-2">
              <Card className="min-w-0 flex-1 gap-2 !p-2">
                <CalendarDays size={18} color={brand} />
                <AppText variant="label" className="!text-brand">
                  Período atual
                </AppText>
                <AppText variant="caption">
                  {formatDate(current.start)} – {formatDate(current.end)}
                </AppText>
              </Card>
              <Card className="min-w-0 flex-1 gap-2 !p-2">
                <CalendarDays size={18} color={brand} />
                <AppText variant="label" className="!text-brand">
                  Próximo fechamento
                </AppText>
                <AppText variant="caption">{formatDate(next.issued)}</AppText>
                <Badge variant="success">Previsto</Badge>
              </Card>
            </View>
            <View className="flex-row items-center justify-between gap-2">
              <AppText variant="cardTitle" className="flex-1 !text-brand">
                Histórico dos últimos períodos
              </AppText>
              {statements.length > 3 && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="!px-1"
                  onPress={() => setShowAll(!showAll)}
                >
                  {showAll ? "Ver menos" : "Ver mais"}
                </Button>
              )}
            </View>
            <Card className="gap-1 !p-2">
              {!statements.length && (
                <AppText variant="caption" tone="secondary">
                  Nenhum fechamento registrado.
                </AppText>
              )}
              {statements.slice(0, showAll ? undefined : 3).map((statement) => (
                <Button
                  key={statement.id}
                  size="sm"
                  variant="ghost"
                  leftIcon={<CalendarDays size={16} color={brand} />}
                  rightIcon={<ChevronRight size={14} color={brand} />}
                  onPress={() =>
                    router.push(
                      {
                        pathname: "/finance/statement",
                        params: { id: statement.id },
                      },
                      { withAnchor: true },
                    )
                  }
                >
                  {formatDate(statement.period.start)} –{" "}
                  {formatDate(statement.period.end)}
                </Button>
              ))}
            </Card>
            <Card className="flex-row items-start gap-2 !border-brand-gold !bg-brand-gold-light !p-3">
              <Info size={18} color={colors.brand.gold} />
              <AppText variant="caption" className="flex-1">
                Alterações na política entram em vigor no próximo período.
              </AppText>
            </Card>
            <Button variant="outline" size="md" onPress={back}>
              Cancelar
            </Button>
            <Button
              size="md"
              onPress={() => {
                saveCustomer({
                  ...customer,
                  ...changeBillingPolicy(customer, policy),
                });
                back();
              }}
            >
              Salvar política
            </Button>
          </>
        )}
      </PageScroll>
    </AppScreen>
  );
}
