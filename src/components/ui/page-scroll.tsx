import type { ComponentRef, PropsWithChildren, Ref } from "react";
import { ScrollView } from "react-native";

export function PageScroll({
  children,
  className = "",
  scrollRef,
}: PropsWithChildren<{ className?: string; scrollRef?: Ref<ComponentRef<typeof ScrollView>> }>) {
  return (
    <ScrollView
      ref={scrollRef}
      className="flex-1"
      contentContainerClassName={`px-5 pb-8 ${className}`}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  );
}
