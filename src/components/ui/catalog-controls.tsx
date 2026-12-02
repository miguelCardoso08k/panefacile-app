import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react-native";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { colors } from "@/src/theme";
import { AppText } from "./app-text";
import { Button } from "./button";

export function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly T[];
  onChange: (value: T) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  return (
    <View className="gap-1">
      <AppText variant="label">{label}</AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={`${label}: ${value}`}
        className="min-h-11 flex-row items-center justify-between gap-1 rounded-input border border-border bg-white px-2"
        onPress={() => setExpanded(!expanded)}
      >
        <AppText variant="caption" className="flex-1">
          {value}
        </AppText>
        <ChevronDown size={14} color={colors.text.secondary} />
      </Pressable>
      {expanded && (
        <View className="rounded-input border border-border bg-white">
          {options.map((option) => (
            <Pressable
              key={option}
              accessibilityRole="button"
              accessibilityState={{ selected: option === value }}
              className="px-2 py-2"
              onPress={() => {
                onChange(option);
                setExpanded(false);
              }}
            >
              <AppText variant="caption">{option}</AppText>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

export function Pagination({
  page,
  total,
  onChange,
  label,
}: {
  page: number;
  total: number;
  onChange: (page: number) => void;
  label: string;
}) {
  const pages = Math.ceil(total / 8);
  if (!total) return null;
  return (
    <View className="items-center gap-2 py-2">
      <View className="flex-row items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          className="!px-2"
          disabled={page <= 1}
          accessibilityLabel="Página anterior"
          onPress={() => onChange(page - 1)}
        >
          <ChevronLeft size={16} color={colors.brand.primary} />
        </Button>
        <AppText variant="label">
          {page} / {pages}
        </AppText>
        <Button
          size="sm"
          variant="outline"
          className="!px-2"
          disabled={page >= pages}
          accessibilityLabel="Próxima página"
          onPress={() => onChange(page + 1)}
        >
          <ChevronRight size={16} color={colors.brand.primary} />
        </Button>
      </View>
      <AppText variant="caption" tone="secondary">
        Mostrando {(page - 1) * 8 + 1} a {Math.min(page * 8, total)} de {total}{" "}
        {label}
      </AppText>
    </View>
  );
}
