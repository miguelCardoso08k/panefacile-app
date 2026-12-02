import { Check, X } from "lucide-react-native";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  View,
} from "react-native";

import { colors } from "@/src/theme";
import { searchText } from "@/src/data/product-catalog";
import { AppText } from "./app-text";
import { Button } from "./button";
import { SearchInput } from "./search-input";

export type SelectionOption = {
  id: string;
  title: string;
  subtitle?: string;
  search?: string;
  value?: string;
  marker?: string;
};

export function SelectionDialog({
  title,
  options,
  initial = [],
  multiple = false,
  searchable = true,
  onCancel,
  onConfirm,
}: {
  title: string;
  options: SelectionOption[];
  initial?: string[];
  multiple?: boolean;
  searchable?: boolean;
  onCancel: () => void;
  onConfirm: (ids: string[]) => void;
}) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(initial);
  const results = options.filter((option) =>
    searchText(
      `${option.title} ${option.search ?? ""} ${option.subtitle ?? ""}`,
    ).includes(searchText(query)),
  );

  function toggle(id: string) {
    setSelected((previous) =>
      multiple
        ? previous.includes(id)
          ? previous.filter((key) => key !== id)
          : [...previous, id]
        : [id],
    );
  }

  return (
    <Modal animationType="fade" onRequestClose={onCancel} transparent>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1 items-center justify-center bg-black/55 px-5"
      >
        <Pressable
          className="absolute inset-0"
          onPress={onCancel}
          accessible={false}
        />
        <View
          accessibilityViewIsModal
          className="w-full max-w-lg gap-3 rounded-modal bg-white p-4"
        >
          <View className="flex-row items-center justify-between gap-2">
            <AppText variant="sectionTitle" className="flex-1 !text-brand">
              {title}
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Fechar seleção"
              hitSlop={10}
              onPress={onCancel}
            >
              <X size={20} color={colors.text.secondary} />
            </Pressable>
          </View>
          {searchable && (
            <SearchInput
              value={query}
              onChangeText={setQuery}
              placeholder="Buscar..."
            />
          )}
          <ScrollView
            className="max-h-72"
            contentContainerClassName="gap-2"
            keyboardShouldPersistTaps="handled"
          >
            {results.map((option) => {
              const checked = selected.includes(option.id);
              return (
                <Pressable
                  key={option.id}
                  accessibilityRole={multiple ? "checkbox" : "radio"}
                  accessibilityState={{ checked }}
                  className={`min-h-12 flex-row items-center gap-2 rounded-input border px-3 py-2 ${checked ? "border-brand bg-brand-light" : "border-border bg-white"}`}
                  onPress={() => toggle(option.id)}
                >
                  {option.marker && (
                    <View className="h-8 w-8 items-center justify-center rounded-full bg-brand-light">
                      <AppText variant="caption" className="!text-brand">
                        {option.marker}
                      </AppText>
                    </View>
                  )}
                  <View className="min-w-0 flex-1">
                    <AppText variant="label">{option.title}</AppText>
                    {option.subtitle && (
                      <AppText variant="caption" tone="secondary">
                        {option.subtitle}
                      </AppText>
                    )}
                  </View>
                  {option.value && (
                    <AppText variant="label" className="!text-brand">
                      {option.value}
                    </AppText>
                  )}
                  <View
                    className={`h-5 w-5 items-center justify-center rounded-full border ${checked ? "border-brand bg-brand" : "border-border"}`}
                  >
                    {checked && <Check size={13} color="white" />}
                  </View>
                </Pressable>
              );
            })}
            {!results.length && (
              <AppText
                variant="caption"
                tone="secondary"
                className="py-4 text-center"
              >
                Nenhum resultado encontrado.
              </AppText>
            )}
          </ScrollView>
          <View className="flex-row gap-2">
            <Button
              size="md"
              variant="outline"
              className="flex-1 !px-1"
              onPress={onCancel}
            >
              Cancelar
            </Button>
            <Button
              size="md"
              className="flex-1 !px-1"
              disabled={!selected.length}
              onPress={() => onConfirm(selected)}
            >
              Confirmar
            </Button>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
